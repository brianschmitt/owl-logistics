# Owl Logistics - Twilio Voice & Messaging Reference App

![React Native](https://img.shields.io/badge/React_Native-0.85-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Twilio](https://img.shields.io/badge/Twilio-F22F46?style=for-the-badge&logo=twilio&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)

A reference app demonstrating Twilio Voice, Conversations, and Sync in a logistics scenario. Drivers view deliveries and communicate with customers via in-app VoIP, PSTN fallback, and masked messaging -- without revealing personal phone numbers.

## Twilio Products Used

| Product | Purpose |
|:--------|:--------|
| **Voice** (Programmable Voice) | In-app VoIP, PSTN fallback, AMD, TwiML call routing |
| **Voice React Native SDK** | Mobile VoIP client (outbound + inbound calls) |
| **Conversations** | In-app chat between driver and customer |
| **Sync** | Real-time event logging + AMD state coordination |
| **Phone Numbers** | Proxy number for masked caller ID |
| **TwiML Apps** | Routes outbound SDK calls to voice-webhook |
| **Serverless (twilio-run)** | Hosts backend Functions locally (deployable to Twilio Functions) |

> See [docs/proxy_alternative.md](docs/proxy_alternative.md) for how Twilio Proxy could replace the manual number masking in this app.

## Features

### Voice
- **In-App VoIP** -- Twilio Voice React Native SDK with conference-based call model
- **Network Preflight** -- checks connection quality on screen mount, warns before calling
- **PSTN Fallback** -- if SDK client is unavailable, falls back to driver's phone number
- **Callback Mode** -- server calls driver first, then bridges to customer
- **Inbound Routing** -- customer calls proxy number, routed to driver's SDK client or PSTN
- **AMD + Voicemail Drop** -- Answering Machine Detection (`DetectMessageEnd`); if driver hangs up without leaving a message, auto-plays TTS: "Your delivery is on the way..."
- **Active Call UI** -- mute, speaker, DTMF keypad

### Messaging
- **Twilio Conversations** -- in-app chat between driver and customer
- **Masked Numbers** -- proxy number as caller ID on all calls

### Security
- **JWT Authentication** -- backend issues JWT on login, all app endpoints validate Bearer token
- **Webhook Validation** -- X-Twilio-Signature check on all Twilio-facing endpoints
- **Input Validation** -- dial targets validated against demo-config (no arbitrary number dialing)

### Observability
- **Event Logging** -- all voice/messaging/AMD events logged to Twilio Sync List
- **Event Log Screen** -- real-time polling display of all system events
- **Registration Status** -- voice SDK registration state surfaced in UI

## Architecture

```
owl-logistics/
├── app/                 # React Native mobile app
│   └── src/
│       ├── stores/      # Zustand state (auth, voice, orders)
│       ├── hooks/       # useVoice(), useChat(), useOrders()
│       ├── services/    # API layer (voiceBackendService, authService, etc)
│       ├── screens/     # UI screens
│       ├── types/       # Consolidated TypeScript types
│       ├── boot.ts      # Post-login initialization
│       └── theme.ts     # Design tokens
├── backend/             # Twilio Serverless Functions
│   ├── functions/       # Token vending, webhooks, event logging
│   └── assets/          # demo-config (copied from root)
├── scripts/             # setup, teardown, dev, sync-config
└── demo-config.json     # Single source of truth for demo data
```

| Layer | Tech | Purpose |
|:------|:-----|:--------|
| Mobile App | React Native 0.85, Zustand, Voice SDK | UI, calling, chat |
| Backend | Twilio Functions (twilio-run) | Token vending, TwiML webhooks, AMD, Conversations |
| Tunnel | ngrok | Local webhook exposure |
| State | Twilio Sync | Event logging + AMD coordination (Sync Documents) |
| Messaging | Twilio Conversations | In-app chat |
| Auth | JWT (jsonwebtoken) | App-to-backend authentication |

## Prerequisites

- Node.js 20+
- ngrok (`brew install ngrok`)
- Android Studio (physical device or emulator)
- Twilio account with a phone number

## Quick Start

```bash
# 1. Install all dependencies
npm install                    # root (twilio SDK for scripts)
cd app && npm install && cd ..
cd backend && npm install && cd ..

# 2. Create your demo config from the example
cp demo-config.example.json demo-config.json
# Edit demo-config.json -- replace placeholder phone numbers with real ones

# 3. Set Twilio credentials
export TWILIO_ACCOUNT_SID=AC...
export TWILIO_AUTH_TOKEN=...

# 4. Setup Twilio resources (creates API key, TwiML App, Conversations & Sync services)
npm run setup +15551234567     # your Twilio phone number

# 5. Start development
npm run dev                    # starts ngrok + backend, wires webhooks

# 6. Run the app (separate terminal)
cd app && npx react-native run-android --no-packager
```

> **Note:** `npm run dev` automatically writes the ngrok tunnel URL to `app/src/config/backend.json` so the app connects to the correct backend -- no manual IP configuration needed.

## What `npm run setup` Creates

- API Key + Secret (for token vending)
- TwiML App (for Voice SDK outbound calls)
- Conversations Service (for chat)
- Sync Service + `event-log` list (for observability)
- Writes `backend/.env` with all SIDs/secrets

## What `npm run dev` Does

1. Syncs `demo-config.json` to app + backend
2. Starts ngrok tunnel on port 3000
3. Writes ngrok URL to `app/src/config/backend.json` (app reads this at runtime)
4. Updates TwiML App voice URL to ngrok
5. Updates phone number voice URL to ngrok
6. Clears any stale `voiceApplicationSid` on the phone number
7. Starts Twilio Functions backend on port 3000
8. On Ctrl+C: restores all URLs and removes `backend.json`

## Backend Functions

| Function | Purpose |
|:---------|:--------|
| `login` | Validates credentials, issues JWT for app auth |
| `get-token` | Vends Voice SDK access tokens |
| `get-conversations-token` | Vends Conversations access tokens |
| `get-sync-token` | Vends Sync access tokens |
| `voice-webhook` | Conference-based outbound VoIP (with AMD), inbound PSTN routing |
| `pstn-fallback` | Falls back to PSTN if SDK client doesn't answer |
| `initiate-callback` | Server-initiated call: dials driver then bridges to customer |
| `callback-connect` | TwiML for callback bridge leg |
| `conference-join` | TwiML for customer joining a call conference |
| `amd-callback` | AMD status callback -- detects voicemail beep |
| `driver-disconnected` | Conference participant leave -- triggers voicemail drop |
| `call-status` | Call completion cleanup |
| `manage-conversation` | Creates/reuses Conversations per order |
| `log-event` | Appends events to Sync List |
| `get-events` | Returns recent events from Sync List |

## Demo Config

Copy the example and fill in real phone numbers:

```bash
cp demo-config.example.json demo-config.json
```

```json
{
  "company": { "name": "Owl Logistics", "type": "Last-mile delivery" },
  "users": [
    { "id": "driver-1", "name": "Alex Rivera", "role": "driver", "pin": "1234", "phone": "+1YOUR_DRIVER_NUMBER" },
    { "id": "customer-1", "name": "Jordan Chen", "role": "customer", "pin": "5678", "phone": "+1YOUR_CUSTOMER_NUMBER" }
  ],
  "orders": [
    { "id": "order-1", "status": "assigned", "dropoff_address": "742 Evergreen Terrace", "customer_id": "customer-1", "driver_id": "driver-1", "delivery_type": "Standard" }
  ]
}
```

`demo-config.json` is gitignored (contains real phone numbers). The example file has safe placeholders.

Changes are synced to app + backend automatically via `npm run sync-config` (runs before dev/build).

## Teardown

```bash
npm run teardown
```

Restores the phone number to its prior configuration, deletes the TwiML App, API Key, Conversations Service, Sync Service, and Serverless deployment. Cleans up `backend/.env` and `.demo-state.json`.

## Documentation

| Doc | Description |
|:----|:------------|
| [docs/running_local.md](docs/running_local.md) | Full step-by-step local dev setup |
| [docs/twilio_setup.md](docs/twilio_setup.md) | Twilio resource details (automated + manual) |
| [docs/google_services.md](docs/google_services.md) | Firebase/FCM setup for inbound call push notifications |
| [docs/proxy_alternative.md](docs/proxy_alternative.md) | How to use Twilio Proxy instead of manual number masking |

## Known Limitations

- **Inbound calls require FCM** -- Android Voice SDK needs Firebase Cloud Messaging for push-based call invites. Without `google-services.json`, inbound calls won't ring.
- **GiftedChat keyboard issue on Android SDK < 35** -- patched via `postinstall` script that removes the internal `KeyboardProvider` wrapper.
- **Single device testing** -- calling from the same phone that runs the app will show busy on PSTN fallback (phone is already on the line).
