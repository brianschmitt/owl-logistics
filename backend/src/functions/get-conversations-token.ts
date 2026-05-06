import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent, DemoConfig } from "./_types";
import { jsonResponse, corsPreflightResponse } from "./_response";
import { validateRequired } from "./_validate";
import { verifyAppToken, unauthorizedResponse } from "./_auth";

const AccessToken = require("twilio").jwt.AccessToken;
const ChatGrant = AccessToken.ChatGrant;

type Event = BaseEvent & { identity?: string; orderId?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = async function (context, event, callback) {
  if (event.request?.method === "OPTIONS") return corsPreflightResponse(callback);
  if (!verifyAppToken(context, event)) return unauthorizedResponse(callback);

  const error = validateRequired(event, ["identity"]);
  if (error) return jsonResponse(callback, 400, { error });

  const { identity, orderId } = event;

  try {
    const token = new AccessToken(context.ACCOUNT_SID, context.API_KEY, context.API_SECRET, { identity });
    const chatGrant = new ChatGrant({
      serviceSid: context.CONVERSATIONS_SERVICE_SID || "default",
    });
    token.addGrant(chatGrant);

    let conversationSid: string | null = null;
    if (orderId) {
      const demoConfig: DemoConfig = require(Runtime.getAssets()["/demo-config.json"].path);
      const order = demoConfig.orders.find((o) => o.id === orderId);
      if (order?.conversation_sid) {
        conversationSid = order.conversation_sid;
      }
    }

    jsonResponse(callback, 200, { token: token.toJwt(), identity, conversationSid });
  } catch (err: any) {
    jsonResponse(callback, 500, { error: err.message });
  }
};
