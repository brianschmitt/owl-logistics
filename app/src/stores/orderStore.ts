import { create } from 'zustand';
import { Order } from '../types';
import { orderService } from '../services/orderService';

interface OrderState {
  orders: Order[];
  selectedOrder: Order | null;
  loadOrders: (userId: string) => void;
  selectOrder: (orderId: string) => void;
}

export const useOrderStore = create<OrderState>((set) => ({
  orders: [],
  selectedOrder: null,
  loadOrders: (userId) => {
    const orders = orderService.getDeliveries(userId);
    set({ orders });
  },
  selectOrder: (orderId) => {
    const order = orderService.getOrderDetails(orderId);
    set({ selectedOrder: order });
  },
}));
