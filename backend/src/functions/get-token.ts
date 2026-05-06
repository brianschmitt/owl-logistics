import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { jsonResponse, corsPreflightResponse } from "./_response";
import { validateRequired } from "./_validate";
import { verifyAppToken, unauthorizedResponse } from "./_auth";

const AccessToken = require("twilio").jwt.AccessToken;
const VoiceGrant = AccessToken.VoiceGrant;

type Event = BaseEvent & { identity?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = function (context, event, callback) {
  if (event.request?.method === "OPTIONS") return corsPreflightResponse(callback);
  if (!verifyAppToken(context, event)) return unauthorizedResponse(callback);

  const error = validateRequired(event, ["identity"]);
  if (error) return jsonResponse(callback, 400, { error });

  const { identity } = event;
  const { logEvent } = require(Runtime.getAssets()["/helpers.js"].path);

  try {
    const token = new AccessToken(context.ACCOUNT_SID, context.API_KEY, context.API_SECRET, { identity, ttl: 3600 });
    const voiceGrant = new VoiceGrant({
      outgoingApplicationSid: context.TWIML_APP_SID,
      incomingAllow: true,
    });
    token.addGrant(voiceGrant);

    logEvent(context, "token-vended", identity, { type: "voice" });

    jsonResponse(callback, 200, {
      token: token.toJwt(),
      identity,
      proxyNumber: context.PROXY_NUMBER,
    });
  } catch (err: any) {
    jsonResponse(callback, 500, { error: err.message });
  }
};
