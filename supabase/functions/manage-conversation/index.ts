import {
  addParticipant,
  addProxyParticipant,
  createConversation,
} from "../_shared/twilioClient.ts";
import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { getAuthenticatedClient } from "../_shared/supabaseClient.ts";
import {
  getOrderDetails,
  updateOrderConversationSid,
} from "../_shared/database.ts";

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const { supabase, user } = await getAuthenticatedClient(req);
    const { orderId } = await req.json();

    // 1. Get Order from DB
    const order = await getOrderDetails(supabase, orderId);

    if (order?.conversation_sid) {
      return new Response(
        JSON.stringify({ conversationSid: order.conversation_sid }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // 2. Create Conversation
    const conversation = await createConversation(`Order ${orderId}`);

    // 3. Add Participants
    await addParticipant(conversation.sid, user.id);

    const customerPhone = order?.customer?.phone_number;
    if (!customerPhone) throw new Error("Customer phone number not found.");

    await addProxyParticipant(conversation.sid, customerPhone);

    // 4. Update DB
    await updateOrderConversationSid(supabase, orderId, conversation.sid);

    return new Response(
      JSON.stringify({ conversationSid: conversation.sid }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error: any) {
    console.error("Manage Conversation Error:", error);

    // Robust message extraction
    const message = error?.message || String(error);

    // FIX: Return 200 OK for specific business logic errors.
    // This ensures the client receives the JSON body ({ error: "..." }) in the 'data' object,
    // rather than a generic HTTP exception.
    if (message === "MULTIPLE_CONVERSATIONS") {
       return new Response(
        JSON.stringify({ error: message }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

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
