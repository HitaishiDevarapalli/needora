/** Orders the list has just loaded, by number. Opening one shows it at once, while the newest copy loads. Gone when the page is refreshed. */
const recent = new Map<string, any>();

export const rememberOrders = (orders: { orderNumber: string }[]) => orders.forEach((order) => recent.set(order.orderNumber, order));
export const recentOrder = (orderNumber: string) => recent.get(orderNumber) || null;
