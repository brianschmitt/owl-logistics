#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

async function main() {
  const statePath = path.resolve(__dirname, '..', '.demo-state.json');
  if (!fs.existsSync(statePath)) {
    console.error('Error: .demo-state.json not found. Nothing to tear down.');
    process.exit(1);
  }

  const state = JSON.parse(fs.readFileSync(statePath, 'utf-8'));
  const envPath = path.resolve(__dirname, '..', 'backend', '.env');
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const accountSid = envContent.match(/ACCOUNT_SID=(.*)/)?.[1]?.trim();
  const authToken = envContent.match(/AUTH_TOKEN=(.*)/)?.[1]?.trim();

  const client = require('twilio')(accountSid, authToken);

  console.log('Tearing down demo environment...\n');

  // 1. Restore phone number to prior config
  console.log(`Restoring phone number ${state.phoneNumber} to prior config...`);
  await client.incomingPhoneNumbers(state.phoneNumberSid).update({
    voiceUrl: state.priorVoiceUrl || '',
    voiceMethod: state.priorVoiceMethod || 'POST',
    voiceFallbackUrl: state.priorVoiceFallbackUrl || '',
    smsUrl: state.priorSmsUrl || '',
    smsMethod: state.priorSmsMethod || 'POST',
  });
  console.log('  Phone number restored.');

  // 2. Delete TwiML App
  if (state.twimlAppSid) {
    console.log(`Deleting TwiML App ${state.twimlAppSid}...`);
    await client.applications(state.twimlAppSid).remove();
    console.log('  TwiML App deleted.');
  }

  // 3. Delete API Key
  if (state.apiKeySid) {
    console.log(`Deleting API Key ${state.apiKeySid}...`);
    await client.keys(state.apiKeySid).remove();
    console.log('  API Key deleted.');
  }

  // 4. Delete Conversations Service
  if (state.conversationsServiceSid) {
    console.log(`Deleting Conversations Service ${state.conversationsServiceSid}...`);
    await client.conversations.v1.services(state.conversationsServiceSid).remove();
    console.log('  Conversations Service deleted.');
  }

  // 5. Delete Sync Service
  if (state.syncServiceSid) {
    console.log(`Deleting Sync Service ${state.syncServiceSid}...`);
    await client.sync.v1.services(state.syncServiceSid).remove();
    console.log('  Sync Service deleted.');
  }

  // 6. Delete Serverless Service
  console.log(`Deleting Serverless service "${state.serviceName}"...`);
  const services = await client.serverless.v1.services.list();
  const service = services.find((s) => s.friendlyName === state.serviceName);
  if (service) {
    await client.serverless.v1.services(service.sid).remove();
    console.log('  Service deleted.');
  } else {
    console.log('  Service not found (may not have been deployed).');
  }

  // 7. Clean up local files
  fs.unlinkSync(statePath);
  if (fs.existsSync(envPath)) fs.unlinkSync(envPath);
  console.log('  Removed .demo-state.json and backend/.env');

  console.log('\nTeardown complete. Account restored to prior state.');
}

main().catch((err) => {
  console.error('Teardown failed:', err.message);
  process.exit(1);
});
