import { Tables } from "./supabase";

export type RootStackParamList = {
  DeliveryList: undefined;
  DeliveryDetails: { orderId: string };
  Chat: { orderId: string };
  ActiveCall: { recipientName: string };
  IncomingCall: { callerName: string };
  Report: { orderId: string };
};

export interface Order {
  id: string;
  dropoff_address: string;
  status: Tables<'orders'>['status'];
  customer: Tables<'profiles'> | null;
}