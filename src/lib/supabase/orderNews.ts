import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';

type OrderRow = { id: string; order_number: string; customer_id: string; retailer_id: string; payment_method: string; payment_status: string; order_status: string };

/** Everyone who can look after this part of the admin dashboard. */
export async function tellAdmins(database: SupabaseClient, title: string, message: string, action_url: string) {
  const admins = await database.from('admin_users').select('user_id').eq('is_active', true).in('role_key', ['super_admin', 'admin']);
  if (admins.data?.length) await database.from('notifications').insert(admins.data.map((row) => ({ user_id: row.user_id, title, message, action_url })));
}

/** After an order moves on: cash is counted as received, and the other side hears about it. Never undoes the move itself. */
export async function afterOrderMove(database: SupabaseClient, order: OrderRow, actorId: string) {
  const pickup = order.payment_method === 'in_store_pickup';
  const status = order.order_status;
  if (status === 'delivered' && ['cod', 'in_store_pickup'].includes(order.payment_method) && order.payment_status === 'pending') {
    const paid = await database.from('orders').update({ payment_status: 'paid' }).eq('id', order.id).eq('payment_status', 'pending');
    if (paid.error) console.error('Cash payment not marked:', paid.error.message);
    else order.payment_status = 'paid';
  }
  const shop = (await database.from('retailer_profiles').select('customer_id,business_name').eq('id', order.retailer_id).maybeSingle()).data;
  const shopName = shop?.business_name || 'The shop';
  const refund = status === 'cancelled' && order.payment_status === 'paid';
  const words: Record<string, [string, string]> = {
    confirmed: ['Order accepted', `${shopName} accepted your order ${order.order_number}.`],
    packed: ['Order packed', `${shopName} has packed your order ${order.order_number}.`],
    shipped: ['Order on the way', `Your order ${order.order_number} from ${shopName} is on the way.`],
    out_for_delivery: pickup
      ? ['Ready to collect', `Your order ${order.order_number} is ready. Collect it from ${shopName}.`]
      : ['Out for delivery', `Your order ${order.order_number} from ${shopName} is out for delivery.`],
    delivered: [pickup ? 'Order collected' : 'Order delivered', `Your order ${order.order_number} from ${shopName} is complete. You can now write a review.`],
    cancelled: ['Order cancelled', `Your order ${order.order_number} from ${shopName} was cancelled.${refund ? ' Needora has been asked to return your payment.' : ''}`],
  };
  if (words[status] && actorId !== order.customer_id) {
    await database.from('notifications').insert({ user_id: order.customer_id, title: words[status][0], message: words[status][1], action_url: `/orders/${order.order_number}` });
  }
  if (status === 'cancelled' && shop && shop.customer_id !== actorId) {
    await database.from('notifications').insert({ user_id: shop.customer_id, title: 'Order cancelled', message: `Order ${order.order_number} was cancelled. Don’t pack or send it. Any stock you count has gone back up.`, action_url: `/business?tab=orders&business=${order.retailer_id}` });
  }
  if (refund) await tellAdmins(database, 'Refund needed', `Order ${order.order_number} was paid online and then cancelled. Return the payment in Razorpay.`, '/admin/orders');
}
