import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { isValidTwilioWebhook } from "./_webhook-validate";

const VoiceResponse = require("twilio").twiml.VoiceResponse;

type Event = BaseEvent & { confName?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = function (context, event, callback) {
  if (!isValidTwilioWebhook(context, event, "conference-join")) {
    const twiml = new VoiceResponse();
    twiml.say("Request validation failed.");
    return callback(null, twiml.toString());
  }

  const twiml = new VoiceResponse();
  const dial = twiml.dial();
  dial.conference(event.confName || "unknown", {
    startConferenceOnEnter: true,
    endConferenceOnExit: true,
    beep: false,
  });

  callback(null, twiml.toString());
};
