import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent } from "./_types";
import { jsonResponse } from "./_response";
import { verifyAppToken, unauthorizedResponse } from "./_auth";

type Event = BaseEvent;

export const handler: ServerlessFunctionSignature<BaseContext, Event> = async function (context, event, callback) {
  if (!verifyAppToken(context, event)) return unauthorizedResponse(callback);
  try {
    const client = context.getTwilioClient();
    const items = await client.sync.v1
      .services(context.SYNC_SERVICE_SID)
      .syncLists("event-log")
      .syncListItems.list({ order: "desc", limit: 50 });

    const events = items.map((item: any) => ({ index: item.index, ...item.data }));
    jsonResponse(callback, 200, { events });
  } catch (err: any) {
    jsonResponse(callback, 500, { error: err.message });
  }
};
