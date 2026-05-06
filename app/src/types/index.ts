export type RootStackParamList = {
  DeliveryList: undefined;
  DeliveryDetails: { orderId: string };
  Chat: { orderId: string };
  ActiveCall: { recipientName: string };
  IncomingCall: { callerName: string };
  Report: { orderId: string };
  EventLog: undefined;
};

export interface DemoUser {
  id: string;
  name: string;
  role: string;
  pin: string;
  phone: string;
}

export interface Order {
  id: string;
  status: string;
  dropoff_address: string;
  customer_id: string;
  driver_id: string;
  delivery_type?: string;
  delivery_window_start?: string;
  delivery_window_end?: string;
  customer?: { id: string; name: string; role: string; phone: string };
}

export interface CompanyConfig {
  name: string;
  type: string;
}

export type CallState = 'idle' | 'connecting' | 'connected' | 'disconnected';
