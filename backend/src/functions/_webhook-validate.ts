import "@twilio-labs/serverless-runtime-types";
import { BaseContext, BaseEvent } from "./_types";

const twilio = require("twilio");

type WebhookEvent = BaseEvent & Record<string, any>;

export function isValidTwilioWebhook(
  context: BaseContext,
  event: WebhookEvent,
  functionPath: string
): boolean {
  // Skip validation in local dev (twilio-run doesn't sign requests)
  if (!context.DOMAIN_NAME || context.DOMAIN_NAME.includes("localhost")) {
    return true;
  }

  const signature = event.request?.headers?.["x-twilio-signature"];
  if (!signature) return false;

  const url = `https://${context.DOMAIN_NAME}/${functionPath}`;

  // Extract POST params (everything except the request object)
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(event)) {
    if (key !== "request" && typeof value === "string") {
      params[key] = value;
    }
  }

  return twilio.validateRequest(context.AUTH_TOKEN, signature, url, params);
}
