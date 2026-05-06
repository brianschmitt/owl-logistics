import "@twilio-labs/serverless-runtime-types";

export type BaseContext = {
  ACCOUNT_SID: string;
  AUTH_TOKEN: string;
  API_KEY: string;
  API_SECRET: string;
  TWIML_APP_SID: string;
  PROXY_NUMBER: string;
  CONVERSATIONS_SERVICE_SID: string;
  SYNC_SERVICE_SID: string;
  DOMAIN_NAME: string;
  [key: string]: string | undefined;
};

export type BaseEvent = {
  request: { method: string; headers: Record<string, string>; cookies: Record<string, string> };
};

export type DemoUser = {
  id: string;
  name: string;
  role: "driver" | "customer";
  pin: string;
  phone: string;
};

export type DemoOrder = {
  id: string;
  status: string;
  dropoff_address: string;
  customer_id: string;
  driver_id: string;
  delivery_window_start: string;
  delivery_window_end: string;
  conversation_sid?: string;
};

export type DemoConfig = {
  users: DemoUser[];
  orders: DemoOrder[];
};
