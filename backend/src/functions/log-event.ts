import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { jsonResponse, corsPreflightResponse } from "./_response";
import { validateRequired } from "./_validate";
import { verifyAppToken, unauthorizedResponse } from "./_auth";

type Event = BaseEvent & { eventType?: string; identity?: string; payload?: any };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = async function (context, event, callback) {
  if (event.request?.method === "OPTIONS") return corsPreflightResponse(callback);
  if (!verifyAppToken(context, event)) return unauthorizedResponse(callback);

  const error = validateRequired(event, ["eventType"]);
  if (error) return jsonResponse(callback, 400, { error });

  try {
    const client = context.getTwilioClient();
    await client.sync.v1
      .services(context.SYNC_SERVICE_SID)
      .syncLists("event-log")
      .syncListItems.create({
        data: {
          eventType: event.eventType,
          identity: event.identity || "system",
          payload: event.payload || {},
          timestamp: new Date().toISOString(),
        },
      });

    jsonResponse(callback, 200, { success: true });
  } catch (err: any) {
    jsonResponse(callback, 500, { error: err.message });
  }
};
