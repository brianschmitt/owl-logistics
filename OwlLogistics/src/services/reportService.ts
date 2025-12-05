import { supabase } from '../utils/supabaseClient';

export interface ComplianceReport {
  order_id: string;
  call_attempts: number;
  actual_calls_placed: number;
  customer_answered: boolean;
  total_talk_time_seconds: number;
  calls_within_window: number;
  is_compliant: boolean;
  window_start: string;
  window_end: string;
}

export const reportService = {
  async getOrderComplianceReport(orderId: string): Promise<ComplianceReport> {
    const { data, error } = await supabase
      .rpc('get_order_compliance_report', { target_order_id: orderId });

    if (error) throw error;
    return data as ComplianceReport;
  }
};