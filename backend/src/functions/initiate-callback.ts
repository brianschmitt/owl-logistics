import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent, DemoConfig } from "./_types";
import { jsonResponse, corsPreflightResponse } from "./_response";
import { verifyAppToken, unauthorizedResponse } from "./_auth";

type Event = BaseEvent & { orderId?: string; callerId?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = async function (context, event, callback) {
  if (event.request?.method === "OPTIONS") return corsPreflightResponse(callback);
  if (!verifyAppToken(context, event)) return unauthorizedResponse(callback);

  const { orderId, callerId } = event;
  const demoConfig: DemoConfig = require(Runtime.getAssets()["/demo-config.json"].path);
  const { logEvent } = require(Runtime.getAssets()["/helpers.js"].path);

  const order = demoConfig.orders.find((o) => o.id === orderId);
  if (!order) return jsonResponse(callback, 404, { error: "Order not found" });

  const caller = demoConfig.users.find((u) => u.id === callerId);
  if (!caller) return jsonResponse(callback, 404, { error: "Caller not found" });

  const calleeId = caller.role === "driver" ? order.customer_id : order.driver_id;
  const callee = demoConfig.users.find((u) => u.id === calleeId);
  if (!callee) return jsonResponse(callback, 404, { error: "Callee not found" });

  try {
    const client = context.getTwilioClient();
    const call = await client.calls.create({
      to: caller.phone,
      from: context.PROXY_NUMBER,
      url: `https://${context.DOMAIN_NAME}/callback-connect?target=${encodeURIComponent(callee.phone)}`,
    });

    logEvent(context, "callback-initiated", callerId, {
      orderId,
      from: caller.name,
      to: callee.name,
      callSid: call.sid,
    });

    jsonResponse(callback, 200, { callSid: call.sid });
  } catch (err: any) {
    jsonResponse(callback, 500, { error: err.message });
  }
};
