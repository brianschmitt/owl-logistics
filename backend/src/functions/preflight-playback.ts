import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { isValidTwilioWebhook } from "./_webhook-validate";

const VoiceResponse = require("twilio").twiml.VoiceResponse;

type Event = BaseEvent & { RecordingUrl?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = function (context, event, callback) {
  if (!isValidTwilioWebhook(context, event, "preflight-playback")) {
    const twiml = new VoiceResponse();
    twiml.say("Request validation failed.");
    return callback(null, twiml.toString());
  }
  const twiml = new VoiceResponse();

  twiml.say("Playing back.");
  if (event.RecordingUrl) {
    twiml.play(event.RecordingUrl);
  }
  twiml.say("Measuring quality.");
  twiml.pause({ length: 3 });
  twiml.say("Done.");

  callback(null, twiml.toString());
};
