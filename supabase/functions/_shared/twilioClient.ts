import Twilio from "twilio";

export const config = {
  accountSid: Deno.env.get("TWILIO_ACCOUNT_SID")!,
  authToken: Deno.env.get("TWILIO_AUTH_TOKEN")!,
  apiKey: Deno.env.get("TWILIO_API_KEY")!,
  apiSecret: Deno.env.get("TWILIO_API_SECRET")!,
  twimlAppSid: Deno.env.get("TWIML_APP_SID")!,
  chatServiceSid: Deno.env.get("TWILIO_CONVERSATIONS_SERVICE_SID")!,
  callerId: Deno.env.get("TWILIO_CALLER_ID")!,
};

export const validateTwilioConfig = () => {
  const missing = Object.entries(config)
    .filter(([_, value]) => !value)
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Missing Twilio Environment Variables: ${missing.join(", ")}`,
    );
  }
};

let clientInstance: Twilio.Twilio | null = null;
export const getTwilioClient = () => {
  validateTwilioConfig();
  if (!clientInstance) {
    clientInstance = new Twilio.Twilio(config.apiKey, config.apiSecret, {
      accountSid: config.accountSid,
    });
  }
  return clientInstance;
};

export const createAccessToken = (identity: string) => {
  validateTwilioConfig();
  const { AccessToken } = Twilio.jwt;
  const { VoiceGrant, ChatGrant } = AccessToken;

  const token = new AccessToken(
    config.accountSid,
    config.apiKey,
    config.apiSecret,
    { identity },
  );

  token.addGrant(
    new VoiceGrant({
      outgoingApplicationSid: config.twimlAppSid,
      incomingAllow: true,
    }),
  );

  token.addGrant(
    new ChatGrant({
      serviceSid: config.chatServiceSid,
    }),
  );

  return token.toJwt();
};

export const validateTwilioWebhook = async (req: Request) => {
  const signature = req.headers.get("X-Twilio-Signature");

  // For local testing skip validation
  if (Deno.env.get("ENV") === "development") {
    return true;
  }

  if (!signature) {
    return false;
  }

  const url = req.url;
  const params: Record<string, string> = {};

  const contentType = req.headers.get("Content-Type") || "";

  if (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  ) {
    const clonedReq = req.clone();
    const formData = await clonedReq.formData();
    formData.forEach((value, key) => {
      params[key] = value.toString();
    });
  }

  return Twilio.validateRequest(
    config.authToken,
    signature,
    url,
    params,
  );
};

export const createConversation = async (friendlyName: string) => {
  // TODO: create or find?
  // TODO : handle existing conversation, errors...
  const client = getTwilioClient();
  const conversation = await client.conversations.v1.services(
    config.chatServiceSid,
  )
    .conversations
    .create({ friendlyName });
  return conversation;
};

export const addParticipant = async (
  conversationSid: string,
  identity: string,
) => {
  const client = getTwilioClient();
  try {
    await client.conversations.v1.services(config.chatServiceSid)
      .conversations(conversationSid)
      .participants
      .create({ identity });
  } catch (e: any) {
    // Ignore "Participant already exists" (50377)
    if (e.code !== 50377) throw e;
  }
};

export const addProxyParticipant = async (
  conversationSid: string,
  realNumber: string,
) => {
  const client = getTwilioClient();

  try {
    await client.conversations.v1.services(config.chatServiceSid)
      .conversations(conversationSid)
      .participants
      .create({
        "messagingBinding.address": realNumber,
        "messagingBinding.proxyAddress": config.callerId,
      });
  } catch (e: any) {
    // need to use a real valid number - twilio will error out for 555 numbers
    if (e.code === 50416) {
      console.warn(`Number ${realNumber} is already linked to proxy phone conversation and cannot be added to another.`);
      // Throw a specific error message we can check for in the UI
      throw new Error("MULTIPLE_CONVERSATIONS");
    }
    if (e.code !== 50377) throw e;
  }
};
