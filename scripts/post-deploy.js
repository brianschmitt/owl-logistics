#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

async function main() {
  const statePath = path.resolve(__dirname, '..', '.demo-state.json');
  if (!fs.existsSync(statePath)) {
    console.error('Error: .demo-state.json not found. Run setup.js first.');
    process.exit(1);
  }

  const state = JSON.parse(fs.readFileSync(statePath, 'utf-8'));
  const envPath = path.resolve(__dirname, '..', 'backend', '.env');
  const envContent = fs.readFileSync(envPath, 'utf-8');
  const accountSid = envContent.match(/ACCOUNT_SID=(.*)/)?.[1]?.trim();
  const authToken = envContent.match(/AUTH_TOKEN=(.*)/)?.[1]?.trim();

  const client = require('twilio')(accountSid, authToken);

  // Find deployed service URL
  console.log(`Looking up deployed service "${state.serviceName}"...`);
  const services = await client.serverless.v1.services.list();
  const service = services.find((s) => s.friendlyName === state.serviceName);
  if (!service) {
    console.error(`Error: service "${state.serviceName}" not found. Deploy first.`);
    process.exit(1);
  }

  const environments = await client.serverless.v1
    .services(service.sid)
    .environments.list();
  const env = environments[0];
  if (!env) {
    console.error('Error: no environment found for service');
    process.exit(1);
  }

  const baseUrl = `https://${env.domainName}`;
  console.log(`Service URL: ${baseUrl}\n`);

  // Update TwiML App to point to deployed voice-webhook
  console.log('Updating TwiML App voice URL...');
  await client.applications(state.twimlAppSid).update({
    voiceUrl: `${baseUrl}/voice-webhook`,
    voiceMethod: 'POST',
  });

  // Update phone number to point to deployed voice-webhook
  console.log('Updating phone number webhook...');
  await client.incomingPhoneNumbers(state.phoneNumberSid).update({
    voiceUrl: `${baseUrl}/voice-webhook`,
    voiceMethod: 'POST',
  });

  // Save base URL to state
  state.deployedUrl = baseUrl;
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2));

  console.log(`
Post-deploy complete!

Demo URL: ${baseUrl}/index.html
Voice webhook: ${baseUrl}/voice-webhook
Phone number ${state.phoneNumber} now routes to this demo.
`);
}

main().catch((err) => {
  console.error('Post-deploy failed:', err.message);
  process.exit(1);
});
