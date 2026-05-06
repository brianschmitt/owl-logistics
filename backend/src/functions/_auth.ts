import "@twilio-labs/serverless-runtime-types";
import { BaseContext, BaseEvent } from "./_types";
import * as jwt from "jsonwebtoken";

type Callback = (err: null, response: any) => void;

export function verifyAppToken(context: BaseContext, event: BaseEvent): string | null {
  const authHeader = event.request?.headers?.authorization;
  if (!authHeader) return null;

  const [type, token] = authHeader.split(" ");
  if (type.toLowerCase() !== "bearer" || !token) return null;

  try {
    const decoded = jwt.verify(token, context.API_SECRET) as jwt.JwtPayload;
    return decoded.sub || null;
  } catch {
    return null;
  }
}

export function unauthorizedResponse(callback: Callback): void {
  const response = new Twilio.Response();
  response.setStatusCode(401);
  response.appendHeader("Content-Type", "application/json");
  response.appendHeader("Access-Control-Allow-Origin", "*");
  response.setBody({ error: "Unauthorized" });
  callback(null, response);
}
