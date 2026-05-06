import { ServerlessFunctionSignature } from "@twilio-labs/serverless-runtime-types/types";
import { BaseContext, BaseEvent, DemoConfig, DemoOrder } from "./_types";
import { isValidTwilioWebhook } from "./_webhook-validate";

const VoiceResponse = require("twilio").twiml.VoiceResponse;

type Event = BaseEvent & { To?: string; From?: string };

export const handler: ServerlessFunctionSignature<BaseContext, Event> = function (context, event, callback) {
  if (!isValidTwilioWebhook(context, event, "voice-webhook")) {
    const twiml = new VoiceResponse();
    twiml.say("Request validation failed.");
    return callback(null, twiml.toString());
  }

  const twiml = new VoiceResponse();
  const { To, From } = event;

  // Preflight test -- no To param, return silent TwiML for network quality measurement
  if (!To) {
    twiml.pause({ length: 5 });
    twiml.hangup();
    return callback(null, twiml.toString());
  }

  const demoConfig: DemoConfig = require(Runtime.getAssets()["/demo-config.json"].path);
  const { logEvent } = require(Runtime.getAssets()["/helpers.js"].path);

  // --- SCENARIO 1: VoIP outbound (from app, To=orderId) ---
  const order = demoConfig.orders.find((o) => o.id === To);
  if (order) {
    const caller = demoConfig.users.find((u) => u.id === From);
    const calleeId = caller?.role === "driver" ? order.customer_id : order.driver_id;
    const callee = demoConfig.users.find((u) => u.id === calleeId);

    if (!callee) {
      twiml.say("Could not find the other party.");
      return callback(null, twiml.toString());
    }

    // Put driver in a conference so we can keep customer leg alive for voicemail
    const confName = `call_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const baseUrl = `https://${context.DOMAIN_NAME}`;
    const dial = twiml.dial({
      callerId: context.PROXY_NUMBER,
    });
    dial.conference(confName, {
      startConferenceOnEnter: true,
      endConferenceOnExit: false,
      beep: false,
      statusCallback: `${baseUrl}/driver-disconnected?confName=${encodeURIComponent(confName)}`,
      statusCallbackEvent: "leave",
    });

    // Async: dial customer into conference with AMD
    const client = context.getTwilioClient();
    client.calls.create({
      to: callee.phone,
      from: context.PROXY_NUMBER,
      url: `${baseUrl}/conference-join?confName=${encodeURIComponent(confName)}`,
      machineDetection: "DetectMessageEnd",
      machineDetectionTimeout: 30,
      asyncAmd: "true",
      asyncAmdStatusCallback: `${baseUrl}/amd-callback?confName=${encodeURIComponent(confName)}&callerName=${encodeURIComponent(caller?.name || "Your driver")}`,
      statusCallback: `${baseUrl}/call-status?confName=${encodeURIComponent(confName)}`,
      statusCallbackEvent: ["completed"],
    }).catch((err: any) => console.error("Failed to dial customer:", err.message));

    logEvent(context, "call-outbound", caller?.id || From, {
      from: caller?.name || From,
      to: callee.name,
      orderId: To,
      confName,
    });

    return callback(null, twiml.toString());
  }

  // --- SCENARIO 2: Inbound PSTN (caller dials the proxy number) ---
  const callerByPhone = demoConfig.users.find((u) => u.phone === From);

  if (!callerByPhone) {
    twiml.say("This number is not recognized.");
    return callback(null, twiml.toString());
  }

  let activeOrder: DemoOrder | undefined;
  if (callerByPhone.role === "customer") {
    activeOrder = demoConfig.orders.find(
      (o) => o.customer_id === callerByPhone.id && o.status === "assigned"
    );
  } else {
    activeOrder = demoConfig.orders.find(
      (o) => o.driver_id === callerByPhone.id && o.status === "assigned"
    );
  }

  if (!activeOrder) {
    twiml.say("No active orders found.");
    return callback(null, twiml.toString());
  }

  if (callerByPhone.role === "customer") {
    const driver = demoConfig.users.find((u) => u.id === activeOrder!.driver_id);
    if (!driver) {
      twiml.say("Could not find the driver for this order.");
      return callback(null, twiml.toString());
    }
    twiml.say("Connecting you to your driver.");
    const dial = twiml.dial({
      callerId: context.PROXY_NUMBER,
      answerOnBridge: true,
      timeout: 15,
      action: `/pstn-fallback?target=${encodeURIComponent(driver.phone)}`,
    });
    const client = dial.client();
    client.identity(activeOrder.driver_id);
    client.parameter({ name: "callerName", value: callerByPhone.name });
    client.parameter({ name: "orderId", value: activeOrder.id });

    logEvent(context, "call-inbound", callerByPhone.id, {
      from: callerByPhone.name,
      to: activeOrder.driver_id,
      direction: "customer-to-driver",
    });
  } else {
    const customer = demoConfig.users.find((u) => u.id === activeOrder!.customer_id);
    if (!customer) {
      twiml.say("Could not find the customer for this order.");
      return callback(null, twiml.toString());
    }
    twiml.say("Connecting you to your customer.");
    const dial = twiml.dial({ callerId: context.PROXY_NUMBER, answerOnBridge: true });
    dial.number(customer.phone);

    logEvent(context, "call-inbound", callerByPhone.id, {
      from: callerByPhone.name,
      to: customer.name,
      direction: "driver-to-customer",
    });
  }

  callback(null, twiml.toString());
};
