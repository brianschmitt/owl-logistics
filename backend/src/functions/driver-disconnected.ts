import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { isValidTwilioWebhook } from "./_webhook-validate";

type Event = BaseEvent & {
  StatusCallbackEvent?: string;
  confName?: string;
};

export const handler: ServerlessFunctionSignature<BaseContext, Event> = async function (context, event, callback) {
  if (!isValidTwilioWebhook(context, event, "driver-disconnected")) {
    return callback(null, "");
  }

  const { confName } = event;
  if (!confName) return callback(null, "");

  const client = context.getTwilioClient();
  const { logEvent } = require(Runtime.getAssets()["/helpers.js"].path);

  // Check if AMD detected a machine beep for this conference
  try {
    const doc = await client.sync.v1
      .services(context.SYNC_SERVICE_SID)
      .documents(`amd_${confName}`)
      .fetch();

    const { beepDetected, customerCallSid, callerName } = doc.data;

    if (beepDetected && customerCallSid) {
      // Driver hung up and machine was detected -- play voicemail
      const message = `Hi, this is a message from ${callerName || "your driver"} at Owl Logistics. ` +
        `Your delivery is on the way and should arrive shortly. ` +
        `If you need to reach us, please call this number back. Thank you!`;

      await client.calls(customerCallSid).update({
        twiml: `<Response><Say voice="Polly.Joanna">${message}</Say><Hangup/></Response>`,
      });

      logEvent(context, "voicemail-dropped", "system", { confName, customerCallSid });

      // Clean up
      await client.sync.v1
        .services(context.SYNC_SERVICE_SID)
        .documents(`amd_${confName}`)
        .remove();
    }
  } catch (err: any) {
    // No AMD document means human answered or AMD hasn't fired yet -- no voicemail needed
    if (err.status !== 404) {
      console.error("driver-disconnected error:", err.message);
    }
  }

  callback(null, "");
};
