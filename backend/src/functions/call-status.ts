import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { isValidTwilioWebhook } from "./_webhook-validate";

type Event = BaseEvent & {
  CallSid?: string;
  CallStatus?: string;
  confName?: string;
};

export const handler: ServerlessFunctionSignature<BaseContext, Event> = async function (context, event, callback) {
  if (!isValidTwilioWebhook(context, event, "call-status")) {
    return callback(null, "");
  }

  const { confName, CallStatus } = event;
  const { logEvent } = require(Runtime.getAssets()["/helpers.js"].path);

  logEvent(context, "call-status", "system", {
    confName,
    status: CallStatus,
  });

  // Clean up AMD sync document if it exists
  if (confName) {
    const client = context.getTwilioClient();
    try {
      await client.sync.v1
        .services(context.SYNC_SERVICE_SID)
        .documents(`amd_${confName}`)
        .remove();
    } catch {}
  }

  callback(null, "");
};
