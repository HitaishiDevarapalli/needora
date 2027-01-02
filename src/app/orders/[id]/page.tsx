import OrderDetails from '@/components/orders/OrderDetails';

/** The page itself holds nothing private: the order is loaded in the browser. So it can be kept ready, and opens at once. */
export function generateStaticParams() {
  return [];
}

export default function OrderPage() {
  return <OrderDetails />;
}
