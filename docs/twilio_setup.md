# Twilio Configuration

The automated `npm run setup` script handles all Twilio resource provisioning. This doc explains what it creates and how to configure manually if needed.

## Automated Setup

```bash
npm run setup +15551234567
```

Requires `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` as environment variables.

### What It Creates

| Resource | SID Prefix | Purpose |
|----------|-----------|---------|
| API Key | SK | Token vending for Voice/Conversations/Sync SDKs |
| TwiML App | AP | Routes outbound Voice SDK calls to webhook |
| Conversations Service | IS | Isolated chat service per demo |
| Sync Service | IS | Event logging (Lists) + AMD state coordination (Documents) |
| Sync List `event-log` | -- | Stores all app/voice/AMD events |

### What It Configures

- Phone number voice URL → placeholder (updated by `npm run dev`)
- Captures prior phone number config for teardown restoration

### Output

- `backend/.env` -- all SIDs and secrets
- `.demo-state.json` -- prior state for teardown

## Manual Setup (Console)

If you prefer to configure manually:

### 1. API Key

1. Console → Account → API keys & tokens
2. Create Standard key, name: `owl-demo-key`
3. Save the SID (`SK...`) and Secret

### 2. TwiML App

1. Console → Voice → TwiML → TwiML Apps
2. Create app, name: `owl-demo-app`
3. Voice Request URL: `https://YOUR_NGROK/voice-webhook` (POST)
4. Save the SID (`AP...`)

### 3. Conversations Service

1. Console → Conversations → Services
2. Create service, name: `owl-demo-conversations`
3. Save the SID (`IS...`)

### 4. Sync Service

1. Console → Sync → Services
2. Create service, name: `owl-demo-sync`
3. Create a Sync List with unique name `event-log` (TTL: 86400)
4. Save the Service SID (`IS...`)

Note: Sync Documents are also created at runtime for AMD voicemail coordination (auto-expire via TTL, no manual setup needed).

### 5. Phone Number

1. Console → Phone Numbers → your number
2. Voice Configuration: set voice URL to your ngrok + `/voice-webhook`
3. Clear any TwiML App SID (voice URL takes priority when no app is set)

### 6. Write backend/.env

```env
ACCOUNT_SID=AC...
AUTH_TOKEN=...
API_KEY=SK...
API_SECRET=...
TWIML_APP_SID=AP...
PROXY_NUMBER=+15551234567
CONVERSATIONS_SERVICE_SID=IS...
SYNC_SERVICE_SID=IS...
```

## Teardown

```bash
npm run teardown
```

Deletes: API Key, TwiML App, Conversations Service, Sync Service, Serverless deployment.
Restores: phone number to prior voice/SMS URLs.
Cleans: `backend/.env`, `.demo-state.json`.
