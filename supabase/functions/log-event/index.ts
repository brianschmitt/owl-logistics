import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { getAuthenticatedClient } from "../_shared/supabaseClient.ts";
import { insertAppEvent } from "../_shared/database.ts";

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const { supabase, user } = await getAuthenticatedClient(req);
    const { type, payload, meta } = await req.json();

    if (!type) throw new Error("Event type is required");

    await insertAppEvent(supabase, user.id, type, payload, meta);

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error: unknown) {
    console.error("Log Event Error:", error);
    const message = typeof error === "object" && error !== null && "message" in error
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
