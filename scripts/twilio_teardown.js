const path = require('path');
const fs = require('fs');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const Twilio = require('twilio');
const ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const STATE_FILE = path.join(__dirname, 'twilio-resources.json');

if (!ACCOUNT_SID || !AUTH_TOKEN) {
  console.error('Error: Missing TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN.');
  process.exit(1);
}

if (!fs.existsSync(STATE_FILE)) {
  console.error(`Error: State file ${STATE_FILE} not found. Nothing to teardown.`);
  process.exit(1);
}

const client = new Twilio(ACCOUNT_SID, AUTH_TOKEN);
const resources = JSON.parse(fs.readFileSync(STATE_FILE));

async function main() {
  console.log('🗑️  Starting Teardown...\n');

  // 1. Delete Event Stream Subscription
  if (resources.subscriptionSid) {
    try {
      await client.events.v1.subscriptions(resources.subscriptionSid).remove();
      console.log(`Deleted Subscription: ${resources.subscriptionSid}`);
    } catch (e) { console.error(`Failed to delete subscription: ${e.message}`); }
  }

  // 2. Delete Event Stream Sink
  if (resources.sinkSid) {
    try {
      await client.events.v1.sinks(resources.sinkSid).remove();
      console.log(`Deleted Sink: ${resources.sinkSid}`);
    } catch (e) { console.error(`Failed to delete sink: ${e.message}`); }
  }

  // 3. Delete Conversations Service
  if (resources.chatServiceSid) {
    try {
      await client.conversations.v1.services(resources.chatServiceSid).remove();
      console.log(`Deleted Chat Service: ${resources.chatServiceSid}`);
    } catch (e) { console.error(`Failed to delete chat service: ${e.message}`); }
  }

  // 4. Delete TwiML App
  if (resources.twimlAppSid) {
    try {
      await client.applications(resources.twimlAppSid).remove();
      console.log(`Deleted TwiML App: ${resources.twimlAppSid}`);
    } catch (e) { console.error(`Failed to delete TwiML App: ${e.message}`); }
  }

  // 5. Delete API Key
  if (resources.apiKey && resources.apiKey.sid) {
    try {
      await client.keys(resources.apiKey.sid).remove();
      console.log(`Deleted API Key: ${resources.apiKey.sid}`);
    } catch (e) { console.error(`Failed to delete API Key: ${e.message}`); }
  }

  // 6. Cleanup File
  fs.unlinkSync(STATE_FILE);
  console.log('\n✨ Teardown Complete. State file deleted.');
}

main();