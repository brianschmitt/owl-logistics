import { getAdminClient } from "../_shared/supabaseClient.ts";
import { insertTwilioEvents } from "../_shared/database.ts";
import { validateTwilioWebhook } from "../_shared/twilioClient.ts";

Deno.serve(async (req) => {
  try {
    const isValid = await validateTwilioWebhook(req);
    if (!isValid) {
      console.error("Voice Webhook: Invalid Twilio Signature");
      return new Response("Forbidden", { status: 403 });
    }

    const supabaseAdmin = getAdminClient();

    const events = await req.json();
    const eventBatch = Array.isArray(events) ? events : [events];

    await insertTwilioEvents(supabaseAdmin, eventBatch);

    return new Response("Accepted", { status: 200 });
  } catch (error) {
    console.error("Webhook Error:", error);
    return new Response("Server Error", { status: 500 });
  }
});
