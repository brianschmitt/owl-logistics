const path = require('path');
const fs = require('fs');

require('dotenv').config();

const Twilio = require('twilio');

const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const BACKEND_URL = process.env.BACKEND_URL;
const PHONE_NUMBER_SID = process.env.TWILIO_PHONE_NUMBER_SID;

const STATE_FILE_PATH = path.join(__dirname, 'twilio-resources.json');
const SUPABASE_ENV_PATH = path.join(__dirname, '../supabase/functions/.env');

if (!ACCOUNT_SID || !AUTH_TOKEN || !BACKEND_URL) {
  console.error('Error: Missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or BACKEND_URL.');
  console.error('Ensure scripts/.env exists and BACKEND_URL is passed to the script.');
  process.exit(1);
}

const client = new Twilio(ACCOUNT_SID, AUTH_TOKEN);

async function main() {
  const resources = {};
  console.log('🦉 Starting Owl Logistics Twilio Setup...\n');

  try {
    // 1. Create API Key
    console.log('Creating API Key...');
    const apiKey = await client.newKeys.create({ friendlyName: 'Owl Logistics App' });
    resources.apiKey = { sid: apiKey.sid, secret: apiKey.secret };
    console.log(`✅ API Key created: ${apiKey.sid}`);

    // 2. Create TwiML App (Voice)
    console.log('Creating TwiML App...');
    const twimlApp = await client.applications.create({
      friendlyName: 'Owl Logistics Voice',
      voiceMethod: 'POST',
      voiceUrl: `${BACKEND_URL}/functions/v1/voice-webhook`,
    });
    resources.twimlAppSid = twimlApp.sid;
    console.log(`✅ TwiML App created: ${twimlApp.sid}`);

    // 3. Create Conversations Service (Chat)
    console.log('Creating Conversations Service...');
    const chatService = await client.conversations.v1.services.create({
      friendlyName: 'Owl Logistics Chat',
    });
    resources.chatServiceSid = chatService.sid;
    console.log(`✅ Chat Service created: ${chatService.sid}`);

    // 4. Create Event Stream Sink & Subscription
    console.log('Creating Event Stream Sink...');
    const sink = await client.events.v1.sinks.create({
      description: 'Owl Logistics Supabase',
      sinkConfiguration: {
        destination: `${BACKEND_URL}/functions/v1/twilio-event-stream`,
        method: 'POST',
        batch_events: true,
      },
      sinkType: 'webhook',
    });
    resources.sinkSid = sink.sid;
    console.log(`✅ Event Sink created: ${sink.sid}`);

    console.log('Creating Event Subscription...');
    const subscription = await client.events.v1.subscriptions.create({
      description: 'All Voice/Messaging Events',
      sinkSid: sink.sid,
      types: [
        { type: 'com.twilio.messaging.inbound-message.received', schema_version: 6 },
        { type: 'com.twilio.messaging.message.delivered', schema_version: 7 },
        { type: 'com.twilio.messaging.message.failed', schema_version: 7 },
        { type: 'com.twilio.messaging.message.queued', schema_version: 7 },
        { type: 'com.twilio.messaging.message.read', schema_version: 7 },
        { type: 'com.twilio.messaging.message.sent', schema_version: 7 },
        { type: 'com.twilio.messaging.message.undelivered', schema_version: 7 },

        { type: 'com.twilio.voice.api-request.call.created', schema_version: 2 },
        { type: 'com.twilio.voice.api-request.call.modified', schema_version: 2 },

        { type: 'com.twilio.voice.insights.call-summary.complete', schema_version: 5 },
        { type: 'com.twilio.voice.insights.call-summary.partial', schema_version: 5 },
        { type: 'com.twilio.voice.insights.call-summary.predicted-complete', schema_version: 5 },

        { type: 'com.twilio.voice.status-callback.amd.detected', schema_version: 2 },
        { type: 'com.twilio.voice.status-callback.announcement.processed', schema_version: 2 },
        {
          type: 'com.twilio.voice.status-callback.conference.participant.updated',
          schema_version: 2,
        },
        { type: 'com.twilio.voice.status-callback.conference.updated', schema_version: 2 },
        { type: 'com.twilio.voice.status-callback.gather.partial.captured', schema_version: 2 },
        { type: 'com.twilio.voice.status-callback.recording.processed', schema_version: 2 },
        { type: 'com.twilio.voice.status-callback.stream.updated', schema_version: 2 },
        { type: 'com.twilio.voice.status-callback.transcription.processed', schema_version: 2 },

        { type: 'com.twilio.voice.status-callback.call.answered', schema_version: 2 },
        { type: 'com.twilio.voice.status-callback.call.completed', schema_version: 2 },
        { type: 'com.twilio.voice.status-callback.call.initiated', schema_version: 2 },
        { type: 'com.twilio.voice.status-callback.call.ringing', schema_version: 2 },
      ],
    });
    resources.subscriptionSid = subscription.sid;
    console.log(`✅ Subscription created: ${subscription.sid}`);

    // 5. Configure Phone Number (Optional)
    let phoneNumberE164 = 'NOT_CONFIGURED';
    if (PHONE_NUMBER_SID) {
      console.log(`Configuring Phone Number (${PHONE_NUMBER_SID})...`);
      const phone = await client.incomingPhoneNumbers(PHONE_NUMBER_SID).update({
        voiceApplicationSid: twimlApp.sid,
        smsApplicationSid: '',
      });

      // Link number to Conversation Service
      try {
        await client.conversations.v1
          .services(chatService.sid)
          .phoneNumbers.create({ phoneNumberSid: PHONE_NUMBER_SID });
      } catch (e) {
        // Ignore if already linked
      }

      phoneNumberE164 = phone.phoneNumber;
      console.log(`✅ Phone Number configured: ${phone.phoneNumber}`);
    } else {
      console.warn('⚠️ Skipped Phone Number config (TWILIO_PHONE_NUMBER_SID not provided).');
    }

    // --- FILE WRITES ---

    // 1. Save State (For Teardown)
    fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(resources, null, 2));
    console.log(`\n💾 Resources saved to ${STATE_FILE_PATH}`);

    // 2. Generate Supabase .env
    console.log('Generating Supabase .env file...');

    // We preserve existing Supabase keys if they exist, but overwrite Twilio keys
    let existingEnv = '';
    if (fs.existsSync(SUPABASE_ENV_PATH)) {
      existingEnv = fs.readFileSync(SUPABASE_ENV_PATH, 'utf8');
    }

    // Filter out old Twilio keys to avoid duplicates
    const nonTwilioKeys = existingEnv
      .split('\n')
      .filter(
        (line) =>
          line.trim() !== '' &&
          !line.startsWith('TWILIO_') &&
          !line.startsWith('TWIML_') &&
          !line.startsWith('APP_BASE_URL')
      )
      .join('\n');

    const newEnvContent = `${nonTwilioKeys}

# --- Twilio Configuration (Generated) ---
TWILIO_ACCOUNT_SID=${ACCOUNT_SID}
TWILIO_AUTH_TOKEN=${AUTH_TOKEN}
TWILIO_API_KEY=${resources.apiKey.sid}
TWILIO_API_SECRET=${resources.apiKey.secret}
TWIML_APP_SID=${resources.twimlAppSid}
TWILIO_CONVERSATIONS_SERVICE_SID=${resources.chatServiceSid}
TWILIO_CALLER_ID=${phoneNumberE164}
APP_BASE_URL=${BACKEND_URL}
`;

    fs.writeFileSync(SUPABASE_ENV_PATH, newEnvContent.trim() + '\n');
    console.log(`✅ Supabase .env file created/updated at: ${SUPABASE_ENV_PATH}`);
  } catch (error) {
    console.error('❌ Setup Failed:', error);
    // Save partial state for teardown
    if (Object.keys(resources).length > 0) {
      fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(resources, null, 2));
    }
    process.exit(1);
  }
}

main();
