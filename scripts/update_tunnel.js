const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const fs = require('fs');
const Twilio = require('twilio');

// CONFIGURATION
const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const STATE_FILE = path.join(__dirname, 'twilio-resources.json');
const NGROK_API = 'http://127.0.0.1:4040/api/tunnels';

if (!ACCOUNT_SID || !AUTH_TOKEN) {
  console.error('❌ Error: Missing TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN in .env');
  process.exit(1);
}

if (!fs.existsSync(STATE_FILE)) {
  console.error(`❌ Error: ${STATE_FILE} not found. Run 'node setup.js' first.`);
  process.exit(1);
}

const client = new Twilio(ACCOUNT_SID, AUTH_TOKEN);
const resources = JSON.parse(fs.readFileSync(STATE_FILE));

async function getNgrokUrl() {
  try {
    const response = await fetch(NGROK_API);
    const data = await response.json();

    // Find the HTTPS tunnel
    const tunnel = data.tunnels.find((t) => t.proto === 'https');
    if (!tunnel) {
      throw new Error('No HTTPS tunnel found.');
    }
    return tunnel.public_url;
  } catch (error) {
    console.error('❌ Could not connect to Ngrok API. Is Ngrok running?');
    process.exit(1);
  }
}

async function main() {
  const baseUrl = await getNgrokUrl();
  console.log(`\n🔗 New Ngrok URL detected: ${baseUrl}\n`);

  try {
    // 1. Update TwiML App (Voice)
    if (resources.twimlAppSid) {
      const voiceUrl = `${baseUrl}/functions/v1/voice-webhook`;
      await client.applications(resources.twimlAppSid).update({
        voiceUrl: voiceUrl,
        statusCallback: voiceUrl,
        statusCallbackMethod: 'POST',
        statusCallbackEvent: ['initiated', 'ringing', 'answered', 'completed'],
      });
      console.log(`✅ Updated TwiML App Voice URL: ${voiceUrl}`);
    }

    // 2. Update Event Stream Sink
    if (resources.sinkSid) {
      const sinkUrl = `${baseUrl}/functions/v1/twilio-event-stream`;

      // Delete the old sink
      try {
        await client.events.v1.sinks(resources.sinkSid).remove();
        console.log(`✅ Deleted old Event Sink: ${resources.sinkSid}`);
      } catch (err) {
        console.warn(`⚠️ Could not delete old sink: ${resources.sinkSid} (${err.message})`);
      }

      // Create a new sink
      const newSink = await client.events.v1.sinks.create({
        description: 'Owl-Logistics',
        sinkConfiguration: {
          destination: sinkUrl,
          method: 'POST',
          batch_events: true,
        },
        sinkType: 'webhook'
      });
      resources.sinkSid = newSink.sid;
      fs.writeFileSync(STATE_FILE, JSON.stringify(resources, null, 2));
      console.log(`✅ Created new Event Sink: ${newSink.sid} (${sinkUrl})`);

      const subscription = await client.events.v1.subscriptions.create({
      description: 'All Voice/Messaging Events',
      sinkSid: newSink.sid,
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
    }

    // 3. Reminder for Local Env
    console.log('\n⚠️  ACTION REQUIRED:');
    console.log(
      'You must update your supabase/functions/.env file with this new URL for the Callback logic to work:'
    );
    console.log(`\nAPP_BASE_URL=${baseUrl}\n`);
    console.log('After updating the file, restart supabase functions:');
    console.log(
      'Ctrl+C -> npx supabase functions serve --no-verify-jwt --env-file supabase/functions/.env'
    );
  } catch (error) {
    console.error('❌ Failed to update Twilio resources:', error.message);
  }
}

main();
