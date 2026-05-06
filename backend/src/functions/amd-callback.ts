import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { isValidTwilioWebhook } from "./_webhook-validate";

type Event = BaseEvent & {
  CallSid?: string;
  AnsweredBy?: string;
  confName?: string;
  callerName?: string;
};

export const handler: ServerlessFunctionSignature<BaseContext, Event> = async function (context, event, callback) {
  if (!isValidTwilioWebhook(context, event, "amd-callback")) {
    return callback(null, "");
  }

  const { CallSid, AnsweredBy, confName, callerName } = event;
  const { logEvent } = require(Runtime.getAssets()["/helpers.js"].path);

  logEvent(context, "amd-result", "system", {
    callSid: CallSid,
    answeredBy: AnsweredBy,
    confName,
  });

  // Only act on machine_end (greeting finished, beep has sounded)
  if (!AnsweredBy?.startsWith("machine_end")) {
    return callback(null, "");
  }

  // Store AMD result in Sync so driver-disconnected can check it
  const client = context.getTwilioClient();
  try {
    try {
      await client.sync.v1
        .services(context.SYNC_SERVICE_SID)
        .documents.create({
          uniqueName: `amd_${confName}`,
          data: { beepDetected: true, customerCallSid: CallSid, callerName },
          ttl: 300,
        });
    } catch {
      await client.sync.v1
        .services(context.SYNC_SERVICE_SID)
        .documents(`amd_${confName}`)
        .update({ data: { beepDetected: true, customerCallSid: CallSid, callerName } });
    }

    // Check if driver already left (conference has only the customer)
    const conferences = await client.conferences.list({
      friendlyName: confName,
      status: "in-progress",
    });

    if (conferences.length > 0) {
      const participants = await client.conferences(conferences[0].sid)
        .participants.list();
      // Only customer remains (1 participant) -- driver already left
      if (participants.length <= 1) {
        await redirectToVoicemail(client, CallSid!, callerName || "Your driver");
        await client.sync.v1
          .services(context.SYNC_SERVICE_SID)
          .documents(`amd_${confName}`)
          .remove();
      }
    } else {
      // Conference already ended -- redirect immediately
      await redirectToVoicemail(client, CallSid!, callerName || "Your driver");
    }
  } catch (err: any) {
    console.error("AMD callback error:", err.message);
  }

  callback(null, "");
};

async function redirectToVoicemail(client: any, callSid: string, callerName: string) {
  const message = `Hi, this is a message from ${callerName} at Owl Logistics. ` +
    `Your delivery is on the way and should arrive shortly. ` +
    `If you need to reach us, please call this number back. Thank you!`;

  await client.calls(callSid).update({
    twiml: `<Response><Say voice="Polly.Joanna">${message}</Say><Hangup/></Response>`,
  });
}
