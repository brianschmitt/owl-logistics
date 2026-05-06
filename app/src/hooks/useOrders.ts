import { useCallback } from 'react';
import { useOrderStore } from '../stores/orderStore';
import { useAuthStore } from '../stores/authStore';

export function useOrders() {
  const { orders, selectedOrder, loadOrders, selectOrder } = useOrderStore();
  const user = useAuthStore((s) => s.user);

  const refreshOrders = useCallback(() => {
    if (user) loadOrders(user.id);
  }, [user, loadOrders]);

  return { orders, selectedOrder, selectOrder, refreshOrders };
}
