import { Order } from '../types/types';
import { supabase } from '../utils/supabaseClient';

export const orderService = {
  /**
   * Fetches all orders visible to the current user.
   */
  async getDeliveries() : Promise<Order[]> {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        customer:profiles!customer_id (*)
      `)
      //.eq('status', 'assigned')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  /**
   * Fetches a single order by ID with customer details.
   */
  async getOrderDetails(orderId: string) : Promise<Order> {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        customer:profiles!customer_id (*)
      `)
      .eq('id', orderId)
      .single();

    if (error) throw error;
    return data;
  }
};