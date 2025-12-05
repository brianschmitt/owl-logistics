import { config, getTwilioClient } from "../_shared/twilioClient.ts";
import { corsHeaders, handleCors } from "../_shared/cors.ts";
import {
  config as supabaseConfig,
  getAuthenticatedClient,
} from "../_shared/supabaseClient.ts";
import { getOrderDetails } from "../_shared/database.ts";

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const { supabase } = await getAuthenticatedClient(req);
    const { orderId } = await req.json();

    // 1. Get Order from DB
    const order = await getOrderDetails(supabase, orderId);

    const driverPhone = order?.driver?.phone_number;
    const customerPhone = order?.customer?.phone_number;

    if (!driverPhone || !customerPhone) {
      throw new Error(`Missing phone numbers for driver (${driverPhone}) or customer (${customerPhone}).`);
    }

    // 2. Trigger Call
    const client = getTwilioClient();

    const baseUrl = supabaseConfig.baseUrl;
    const params = new URLSearchParams({
      connectTo: customerPhone
    });
    const callbackUrl = `${baseUrl}/functions/v1/voice-webhook?${params.toString()}`;
    const voiceWebhook = `${baseUrl}/functions/v1/voice-webhook`;

    await client.calls.create({
      url: callbackUrl,
      to: driverPhone,
      from: config.callerId,
      statusCallback: voiceWebhook,
      statusCallbackEvent: ['initiated', 'ringing', 'answered', 'completed'],
      statusCallbackMethod: 'POST'
    });

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error: unknown) {
    console.error("Log Event Error:", error);
    const message =
      typeof error === "object" && error !== null && "message" in error
        ? String((error as { message: unknown }).message)
        : "Unknown error";
    const status = message === "Unauthorized" ? 401 : 400;
    return new Response(
      JSON.stringify({ error: message }),
      {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
