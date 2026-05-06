import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { jsonResponse, corsPreflightResponse } from "./_response";
import { validateRequired } from "./_validate";
import { verifyAppToken, unauthorizedResponse } from "./_auth";

const AccessToken = require("twilio").jwt.AccessToken;
const SyncGrant = AccessToken.SyncGrant;

type Event = BaseEvent & { identity?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = function (context, event, callback) {
  if (event.request?.method === "OPTIONS") return corsPreflightResponse(callback);
  if (!verifyAppToken(context, event)) return unauthorizedResponse(callback);

  const error = validateRequired(event, ["identity"]);
  if (error) return jsonResponse(callback, 400, { error });

  const { identity } = event;

  try {
    const token = new AccessToken(context.ACCOUNT_SID, context.API_KEY, context.API_SECRET, { identity });
    const syncGrant = new SyncGrant({ serviceSid: context.SYNC_SERVICE_SID });
    token.addGrant(syncGrant);

    jsonResponse(callback, 200, { token: token.toJwt(), identity });
  } catch (err: any) {
    jsonResponse(callback, 500, { error: err.message });
  }
};
