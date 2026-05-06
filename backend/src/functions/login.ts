import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent, DemoConfig } from "./_types";
import { jsonResponse, corsPreflightResponse } from "./_response";
import * as jwt from "jsonwebtoken";

type Event = BaseEvent & { userId?: string; pin?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = function (context, event, callback) {
  if (event.request?.method === "OPTIONS") return corsPreflightResponse(callback);

  const { userId, pin } = event;
  if (!userId || !pin) {
    return jsonResponse(callback, 400, { error: "userId and pin are required" });
  }

  const demoConfig: DemoConfig = JSON.parse(
    Runtime.getAssets()["/demo-config.json"].open()
  );

  const user = demoConfig.users.find(
    (u) => (u.id === userId || u.name.toLowerCase() === userId.toLowerCase()) && u.pin === pin
  );

  if (!user) {
    return jsonResponse(callback, 401, { error: "Invalid credentials" });
  }

  const token = jwt.sign(
    { sub: user.id, role: user.role },
    context.API_SECRET,
    { expiresIn: "24h" }
  );

  jsonResponse(callback, 200, { token, user });
};
