import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent, DemoConfig } from "./_types";
import { isValidTwilioWebhook } from "./_webhook-validate";

const VoiceResponse = require("twilio").twiml.VoiceResponse;

type Event = BaseEvent & { DialCallStatus?: string; target?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = function (context, event, callback) {
  if (!isValidTwilioWebhook(context, event, "pstn-fallback")) {
    const twiml = new VoiceResponse();
    twiml.say("Request validation failed.");
    return callback(null, twiml.toString());
  }

  const twiml = new VoiceResponse();
  const { DialCallStatus, target } = event;
  const { logEvent } = require(Runtime.getAssets()["/helpers.js"].path);

  if (DialCallStatus === "completed") {
    return callback(null, twiml.toString());
  }

  const config: DemoConfig = JSON.parse(
    Runtime.getAssets()["/demo-config.json"].open()
  );
  const validNumbers = config.users.map((u) => u.phone);

  if (!target || !validNumbers.includes(target)) {
    twiml.say("Unable to connect. Invalid recipient.");
    twiml.hangup();
    return callback(null, twiml.toString());
  }

  twiml.say("The app is unavailable. Trying their phone number.");
  const dial = twiml.dial({ callerId: context.PROXY_NUMBER, answerOnBridge: true });
  dial.number(target);

  logEvent(context, "pstn-fallback", "system", {
    reason: DialCallStatus,
    target,
  });

  callback(null, twiml.toString());
};
