import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent, DemoConfig } from "./_types";
import { isValidTwilioWebhook } from "./_webhook-validate";

const VoiceResponse = require("twilio").twiml.VoiceResponse;

type Event = BaseEvent & { target?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = function (context, event, callback) {
  if (!isValidTwilioWebhook(context, event, "callback-connect")) {
    const twiml = new VoiceResponse();
    twiml.say("Request validation failed.");
    return callback(null, twiml.toString());
  }

  const twiml = new VoiceResponse();
  const { target } = event;

  const config: DemoConfig = JSON.parse(
    Runtime.getAssets()["/demo-config.json"].open()
  );
  const validNumbers = config.users.map((u) => u.phone);

  if (!target || !validNumbers.includes(target)) {
    twiml.say("Unable to connect. Invalid recipient.");
    twiml.hangup();
    return callback(null, twiml.toString());
  }

  twiml.say("Connecting you now.");
  const dial = twiml.dial({ callerId: context.PROXY_NUMBER });
  dial.number(target);

  callback(null, twiml.toString());
};
