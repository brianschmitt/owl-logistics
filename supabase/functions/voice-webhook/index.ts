import Twilio from "twilio";
import { config } from "../_shared/twilioClient.ts";
import { getAdminClient } from "../_shared/supabaseClient.ts";
import {
  findActiveOrderForCustomer,
  findActiveOrderForDriver,
  findProfileByPhone,
} from "../_shared/database.ts";

Deno.serve(async (req) => {
  try {
    const url = new URL(req.url);
    const formData = await req.formData();

    const callStatus = formData.get("CallStatus");
    if (callStatus) {
      const callSid = formData.get("CallSid");
      const duration = formData.get("CallDuration") || 0;
      const sequence = formData.get("SequenceNumber");

      console.log(
        `📣 Status Update [${sequence}]: ${callSid} is ${callStatus} (${duration}s)`,
      );

      // Optional: If you want to see the full data Twilio sends
      // const data = Object.fromEntries(formData.entries());
      // console.log(JSON.stringify(data, null, 2));
    }

    const caller = formData.get("From")?.toString() || "";
    const customCallee = formData.get("callee")?.toString();
    const callbackDestination = url.searchParams.get("connectTo");

    const VoiceResponse = Twilio.twiml.VoiceResponse;
    const response = new VoiceResponse();

    let destination = "";
    let isClientDestination = false;

    // --- SCENARIO 1: VoIP Call / Preflight ---
    if (caller.startsWith("client:") || customCallee) {
      console.log("VoIP or Preflight call from:", caller);
      if (!customCallee) {
        response.say("Preflight test successful.");
        return new Response(response.toString(), {
          headers: { "Content-Type": "text/xml" },
        });
      }
      destination = customCallee;
    } // --- SCENARIO 2: Server-Initiated Callback ---
    else if (callbackDestination) {
      console.log("Callback to:", callbackDestination);

      response.say("Please wait while we connect you to your customer.");
      destination = callbackDestination;
    } // --- SCENARIO 3: Inbound PSTN (Driver OR Customer) ---
    else {
      console.log("Inbound PSTN call from:", caller);
      const supabaseAdmin = getAdminClient();

      const profile = await findProfileByPhone(supabaseAdmin, caller);

      if (!profile) {
        response.say("Phone number not recognized.");
        return new Response(response.toString(), {
          headers: { "Content-Type": "text/xml" },
        });
      }

      if (profile.role === "driver") {
        const order = await findActiveOrderForDriver(supabaseAdmin, profile.id);
        const customerNumber = (order?.profiles as any)?.phone_number;

        if (!customerNumber) {
          response.say("You have no active orders.");
          return new Response(response.toString(), {
            headers: { "Content-Type": "text/xml" },
          });
        }

        response.say("Please wait while we connect you to your customer.");
        destination = customerNumber;
      } else if (profile.role === "customer") {
        const order = await findActiveOrderForCustomer(
          supabaseAdmin,
          profile.id,
        );

        if (!order?.driver_id) {
          response.say("We could not find a driver for your order.");
          return new Response(response.toString(), {
            headers: { "Content-Type": "text/xml" },
          });
        }

        response.say("Please wait while we connect you to your driver.");
        destination = order.driver_id;
        isClientDestination = true;
        console.log("Dialing driver client ID:", destination);
      } else {
        response.say("Your account type is not authorized to make calls.");
        return new Response(response.toString(), {
          headers: { "Content-Type": "text/xml" },
        });
      }
    }

    // --- FINAL STEP: Create Dial Verb ---
    // Now that <Say> has been added (if applicable), we append <Dial>
    if (destination) {
      const dial = response.dial({
        callerId: config.callerId,
        answerOnBridge: true,
      });

      if (isClientDestination || destination.startsWith("client:")) {
        // Handle case where destination string itself contains 'client:' prefix
        const cleanDest = destination.startsWith("client:")
          ? destination.split(":")[1]
          : destination;
        dial.client(cleanDest);
      } else {
        dial.number(destination);
      }
    }

    return new Response(response.toString(), {
      headers: { "Content-Type": "text/xml" },
    });
  } catch (error) {
    console.error("Voice Webhook Error:", error);
    return new Response("<Response><Say>Application error.</Say></Response>", {
      headers: { "Content-Type": "text/xml" },
    });
  }
});
