import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent, DemoConfig } from "./_types";
import { jsonResponse, corsPreflightResponse } from "./_response";
import { verifyAppToken, unauthorizedResponse } from "./_auth";

type Event = BaseEvent & { orderId?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = async function (context, event, callback) {
  if (event.request?.method === "OPTIONS") return corsPreflightResponse(callback);
  if (!verifyAppToken(context, event)) return unauthorizedResponse(callback);

  const { orderId } = event;
  const demoConfig: DemoConfig = require(Runtime.getAssets()["/demo-config.json"].path);
  const { logEvent } = require(Runtime.getAssets()["/helpers.js"].path);

  const order = demoConfig.orders.find((o) => o.id === orderId);
  if (!order) return jsonResponse(callback, 404, { error: "Order not found" });

  const client = context.getTwilioClient();
  const serviceSid = context.CONVERSATIONS_SERVICE_SID;
  const uniqueName = `order-${orderId}`;

  try {
    let conversation: any;
    try {
      conversation = await client.conversations.v1
        .services(serviceSid)
        .conversations(uniqueName)
        .fetch();
    } catch (e: any) {
      if (e.status !== 404) throw e;
    }

    if (conversation) {
      return jsonResponse(callback, 200, { conversationSid: conversation.sid });
    }

    conversation = await client.conversations.v1
      .services(serviceSid)
      .conversations.create({
        friendlyName: `Order ${orderId}`,
        uniqueName,
      });

    const driver = demoConfig.users.find((u) => u.id === order.driver_id);
    const customer = demoConfig.users.find((u) => u.id === order.customer_id);

    if (!driver || !customer) {
      return jsonResponse(callback, 500, { error: "Demo config missing driver or customer for this order" });
    }

    await client.conversations.v1
      .services(serviceSid)
      .conversations(conversation.sid)
      .participants.create({ identity: driver.id });

    await client.conversations.v1
      .services(serviceSid)
      .conversations(conversation.sid)
      .participants.create({ identity: customer.id });

    logEvent(context, "conversation-created", driver.id, {
      orderId,
      conversationSid: conversation.sid,
      participants: [driver.name, customer.name],
    });

    jsonResponse(callback, 200, { conversationSid: conversation.sid });
  } catch (err: any) {
    jsonResponse(callback, 500, { error: err.message });
  }
};
