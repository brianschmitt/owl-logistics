import { TypedSupabaseClient } from "./supabaseClient.ts";

/**
 * Fetches an order by ID, including Driver and Customer phone numbers.
 */
export const getOrderDetails = async (
  client: TypedSupabaseClient,
  orderId: string,
) => {
  const { data, error } = await client
    .from("orders")
    .select(`
      conversation_sid,
      customer_id,
      driver_id,
      customer:profiles!customer_id(phone_number),
      driver:profiles!driver_id(phone_number)
    `)
    .eq("id", orderId)
    .single();

    console.log("Fetched order details:", data);
  if (error) throw error;
  return data;
};

/**
 * Updates the Conversation SID for a specific order.
 */
export const updateOrderConversationSid = async (
  client: TypedSupabaseClient,
  orderId: string,
  conversationSid: string,
) => {
  const { error } = await client
    .from("orders")
    .update({ conversation_sid: conversationSid })
    .eq("id", orderId);

  if (error) throw error;
};

/**
 * Finds a Driver profile ID based on a phone number.
 * Used for PSTN Fallback.
 */
export const findDriverByPhone = async (
  client: TypedSupabaseClient,
  phoneNumber: string,
) => {
  const { data, error } = await client
    .from("profiles")
    .select("id")
    .eq("phone_number", phoneNumber)
    .single();

  // We return null if not found instead of throwing, to let the caller handle the 404 logic
  if (error) return null;
  return data;
};

/**
 * Finds an active order ('assigned' or 'picked_up') for a specific driver ID.
 * Used for PSTN Fallback.
 */
export const findActiveOrderForDriver = async (
  client: TypedSupabaseClient,
  driverId: string,
) => {
  const { data, error } = await client
    .from("orders")
    .select("customer_id, profiles!customer_id(phone_number)")
    .eq("driver_id", driverId)
    .in("status", ["assigned", "picked_up"])
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (error) return null;
  return data;
};

/**
 * Finds an active order for a specific Customer ID.
 * Used when a Customer calls the Proxy Number to find the Driver.
 */
export const findActiveOrderForCustomer = async (client: TypedSupabaseClient, customerId: string) => {
  const { data, error } = await client
    .from('orders')
    .select('driver_id') // We just need the driver ID to dial their Client
    .eq('customer_id', customerId)
    .in('status', ['assigned', 'picked_up'])
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (error) return null;
  return data;
};

// Helper to find any profile by phone (Driver OR Customer)
export const findProfileByPhone = async (client: TypedSupabaseClient, phoneNumber: string) => {
  const { data, error } = await client
    .from('profiles')
    .select('id, role')
    .eq('phone_number', phoneNumber)
    .single();

  if (error) return null;
  return data;
};

/**
 * Logs an application event (from the React Native app).
 */
export const insertAppEvent = async (
  client: TypedSupabaseClient,
  userId: string,
  type: string,
  payload: any,
  meta: any,
) => {
  const { error } = await client
    .from("events")
    .insert({
      user_id: userId,
      event_type: type,
      payload: payload || {},
      meta: meta || {},
    });

  if (error) throw error;
};

/**
 * Bulk inserts raw Twilio events (from Event Streams).
 */
export const insertTwilioEvents = async (
  client: TypedSupabaseClient,
  events: any[],
) => {
  const rowsToInsert = events.map((evt: any) => ({
    event_id: evt.id,
    event_type: evt.type,
    event_source: evt.source,
    payload: evt.data || evt,
  }));

  const { error } = await client
    .from("twilio_event_logs")
    .insert(rowsToInsert);

  if (error) throw error;
};
