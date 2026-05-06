import demoConfig from '../config/demo.json';
import { Order } from '../types';

export const orderService = {
  getDeliveries(userId: string): Order[] {
    return demoConfig.orders
      .filter((o) => o.driver_id === userId || o.customer_id === userId)
      .map(enrichOrder);
  },

  getOrderDetails(orderId: string): Order | null {
    const order = demoConfig.orders.find((o) => o.id === orderId);
    if (!order) return null;
    return enrichOrder(order);
  },
};

function enrichOrder(order: any): Order {
  const customer = demoConfig.users.find((u) => u.id === order.customer_id);
  return {
    ...order,
    customer: customer ? { id: customer.id, name: customer.name, role: customer.role, phone: customer.phone } : undefined,
  };
}
