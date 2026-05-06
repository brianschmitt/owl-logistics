#!/usr/bin/env node

const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const statePath = path.join(ROOT, '.demo-state.json');
const envPath = path.join(ROOT, 'backend', '.env');
const backendConfigPath = path.join(ROOT, 'app', 'src', 'config', 'backend.json');

// Check prerequisites
function checkCommand(cmd) {
  try {
    execSync(`which ${cmd}`, { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

if (!checkCommand('ngrok')) {
  console.error('Error: ngrok not found. Install it: brew install ngrok');
  process.exit(1);
}

if (!fs.existsSync(envPath)) {
  console.error('Error: backend/.env not found. Run `npm run setup` first.');
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf-8');
const accountSid = envContent.match(/ACCOUNT_SID=(.*)/)?.[1]?.trim();
const authToken = envContent.match(/AUTH_TOKEN=(.*)/)?.[1]?.trim();
const twimlAppSid = envContent.match(/TWIML_APP_SID=(.*)/)?.[1]?.trim();

if (!accountSid || !authToken || !twimlAppSid) {
  console.error('Error: backend/.env missing required vars. Run `npm run setup` first.');
  process.exit(1);
}

let ngrokUrl = null;
let priorTwimlVoiceUrl = null;
const procs = [];

async function start() {
  console.log('Starting local dev environment...\n');

  // 1. Start ngrok
  console.log('[ngrok] Starting tunnel on port 3000...');
  const ngrok = spawn('ngrok', ['http', '3000'], {
    stdio: 'ignore',
    shell: true,
  });
  procs.push(ngrok);

  // Poll ngrok local API for tunnel URL
  ngrokUrl = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('ngrok took too long to start')), 15000);
    const poll = setInterval(async () => {
      try {
        const res = await fetch('http://127.0.0.1:4040/api/tunnels');
        const data = await res.json();
        const tunnel = data.tunnels?.find((t) => t.proto === 'https');
        if (tunnel) {
          clearInterval(poll);
          clearTimeout(timeout);
          resolve(tunnel.public_url);
        }
      } catch {}
    }, 500);
  });

  console.log(`[ngrok] Tunnel: ${ngrokUrl}\n`);

  // Write backend URL for the app to consume
  fs.mkdirSync(path.dirname(backendConfigPath), { recursive: true });
  fs.writeFileSync(backendConfigPath, JSON.stringify({ url: ngrokUrl }, null, 2));
  console.log(`[config] Wrote backend URL → ${backendConfigPath}`);

  // 2. Save prior TwiML App URL and update it
  console.log('[twilio] Updating TwiML App voice URL...');
  const client = require('twilio')(accountSid, authToken);
  const app = await client.applications(twimlAppSid).fetch();
  priorTwimlVoiceUrl = app.voiceUrl || '';

  await client.applications(twimlAppSid).update({
    voiceUrl: `${ngrokUrl}/voice-webhook`,
    voiceMethod: 'POST',
  });
  console.log(`[twilio] TwiML App → ${ngrokUrl}/voice-webhook`);

  // Also update phone number if we have state
  if (fs.existsSync(statePath)) {
    const state = JSON.parse(fs.readFileSync(statePath, 'utf-8'));
    if (state.phoneNumberSid) {
      await client.incomingPhoneNumbers(state.phoneNumberSid).update({
        voiceUrl: `${ngrokUrl}/voice-webhook`,
        voiceMethod: 'POST',
        voiceApplicationSid: '',
      });
      console.log(`[twilio] Phone number → ${ngrokUrl}/voice-webhook`);
    }
  }

  // 3. Build + start backend
  console.log('\n[backend] Building TypeScript...');
  execSync('npm run build', { cwd: path.join(ROOT, 'backend'), stdio: 'inherit' });

  console.log('[backend] Starting on port 3000...');
  const backend = spawn('npx', ['twilio-run', '--port', '3000', '--functions-folder', 'functions'], {
    cwd: path.join(ROOT, 'backend'),
    stdio: 'inherit',
    shell: true,
  });
  procs.push(backend);

  console.log('\n========================================');
  console.log(`  Backend:   http://localhost:3000`);
  console.log(`  Tunnel:    ${ngrokUrl}`);
  console.log(`  Webhooks:  ${ngrokUrl}/voice-webhook`);
  console.log('========================================');
  console.log('\nRun RN app separately: cd app && npx react-native start');
  console.log('Press Ctrl+C to stop and restore TwiML App config.\n');
}

async function cleanup() {
  console.log('\n\nShutting down...');

  // Restore TwiML App URL
  if (priorTwimlVoiceUrl !== null) {
    try {
      const client = require('twilio')(accountSid, authToken);
      await client.applications(twimlAppSid).update({
        voiceUrl: priorTwimlVoiceUrl,
        voiceMethod: 'POST',
      });

      // Restore phone number if we have state
      if (fs.existsSync(statePath)) {
        const state = JSON.parse(fs.readFileSync(statePath, 'utf-8'));
        if (state.phoneNumberSid && state.deployedUrl) {
          await client.incomingPhoneNumbers(state.phoneNumberSid).update({
            voiceUrl: `${state.deployedUrl}/voice-webhook`,
            voiceMethod: 'POST',
          });
        }
      }

      console.log('[twilio] TwiML App restored to prior URL.');
    } catch (err) {
      console.error('[twilio] Failed to restore TwiML App:', err.message);
    }
  }

  // Clean up generated backend config
  try { fs.unlinkSync(backendConfigPath); } catch {}

  // Kill all processes
  for (const proc of procs) {
    proc.kill();
  }
  process.exit();
}

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

start().catch((err) => {
  console.error('Dev startup failed:', err.message);
  for (const proc of procs) proc.kill();
  process.exit(1);
});
