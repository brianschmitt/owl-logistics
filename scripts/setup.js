#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

async function main() {
  const argv = process.argv.slice(2);

  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(`
Usage: npm run setup +15550001111 [service-name]

Arguments:
  phone-number   Existing Twilio number to use (required)
  service-name   Unique service name (default: owl-demo)

Requires TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN env vars, or a .env file in backend/.
`);
    process.exit(0);
  }

  const phoneNumber = argv.find((a) => a.startsWith('+'));
  if (!phoneNumber) {
    console.error('Error: phone number is required. Usage: npm run setup +15550001111');
    process.exit(1);
  }

  const serviceName = argv.find((a) => !a.startsWith('+')) || 'owl-demo';
  const envPath = path.resolve(__dirname, '..', 'backend', '.env');

  let accountSid = process.env.TWILIO_ACCOUNT_SID;
  let authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf-8');
      accountSid = accountSid || envContent.match(/ACCOUNT_SID=(.*)/)?.[1]?.trim();
      authToken = authToken || envContent.match(/AUTH_TOKEN=(.*)/)?.[1]?.trim();
    }
  }

  if (!accountSid || !authToken) {
    console.error('Error: TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN must be set (env or backend/.env)');
    process.exit(1);
  }

  const client = require('twilio')(accountSid, authToken);
  const statePath = path.resolve(__dirname, '..', '.demo-state.json');

  console.log('Setting up demo environment...\n');

  // 1. Capture current phone number config
  console.log(`Capturing current config for ${phoneNumber}...`);
  const numbers = await client.incomingPhoneNumbers.list({ phoneNumber });
  if (numbers.length === 0) {
    console.error(`Error: ${phoneNumber} not found in this account`);
    process.exit(1);
  }
  const number = numbers[0];

  const priorState = {
    phoneNumberSid: number.sid,
    phoneNumber: number.phoneNumber,
    priorVoiceUrl: number.voiceUrl || '',
    priorVoiceMethod: number.voiceMethod || 'POST',
    priorVoiceFallbackUrl: number.voiceFallbackUrl || '',
    priorSmsUrl: number.smsUrl || '',
    priorSmsMethod: number.smsMethod || 'POST',
    serviceName,
  };

  // 2. Create API Key for token vending
  console.log('Creating API key...');
  const apiKey = await client.newKeys.create({ friendlyName: `${serviceName}-key` });
  priorState.apiKeySid = apiKey.sid;

  // 3. Create TwiML App
  console.log('Creating TwiML App...');
  const twimlApp = await client.applications.create({
    friendlyName: `${serviceName}-app`,
    voiceUrl: 'https://placeholder.twil.io/voice-webhook',
    voiceMethod: 'POST',
  });
  priorState.twimlAppSid = twimlApp.sid;

  // 4. Create Conversations Service
  console.log('Creating Conversations Service...');
  const convService = await client.conversations.v1.services.create({
    friendlyName: `${serviceName}-conversations`,
  });
  priorState.conversationsServiceSid = convService.sid;

  // 5. Create Sync Service + event log list
  console.log('Creating Sync Service...');
  const syncService = await client.sync.v1.services.create({
    friendlyName: `${serviceName}-sync`,
  });
  priorState.syncServiceSid = syncService.sid;

  console.log('Creating Sync List for event log...');
  await client.sync.v1.services(syncService.sid).syncLists.create({
    uniqueName: 'event-log',
    ttl: 86400,
  });

  // 6. Save state for teardown
  fs.writeFileSync(statePath, JSON.stringify(priorState, null, 2));
  console.log(`Prior state saved to .demo-state.json\n`);

  // 7. Write backend/.env
  const envContent = `ACCOUNT_SID=${accountSid}
AUTH_TOKEN=${authToken}
API_KEY=${apiKey.sid}
API_SECRET=${apiKey.secret}
TWIML_APP_SID=${twimlApp.sid}
PROXY_NUMBER=${phoneNumber}
CONVERSATIONS_SERVICE_SID=${convService.sid}
SYNC_SERVICE_SID=${syncService.sid}
`;
  fs.writeFileSync(envPath, envContent);
  console.log('Wrote backend/.env');

  console.log(`
Setup complete!

  Local dev:  npm run dev
  Deploy:     npm run deploy && npm run post-deploy
`);
}

main().catch((err) => {
  console.error('Setup failed:', err.message);
  process.exit(1);
});
