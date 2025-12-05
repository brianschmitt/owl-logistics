import { config, createAccessToken } from "../_shared/twilioClient.ts";
import { corsHeaders, handleCors } from "../_shared/cors.ts";
import { getAuthenticatedClient } from "../_shared/supabaseClient.ts";

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const { user } = await getAuthenticatedClient(req);

    const accessToken = createAccessToken(user.id);

    return new Response(
      JSON.stringify({
        accessToken,
        identity: user.id,
        proxyNumber: config.callerId,
      }),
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
