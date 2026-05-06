# Running Owl Logistics Locally

## Prerequisites

- Node.js 20+
- ngrok (`brew install ngrok`)
- Android Studio + physical device or emulator
- Twilio account with a phone number

## Step 1: Install Dependencies

```bash
npm install              # root (twilio SDK for scripts)
cd app && npm install    # React Native app
cd ../backend && npm install  # Twilio Functions
cd ..
```

## Step 2: Setup Twilio Resources

Run the setup script with your Twilio phone number:

```bash
npm run setup +15551234567
```

This creates:
- API Key + Secret
- TwiML App
- Conversations Service
- Sync Service + event-log list
- Writes `backend/.env`

You need `TWILIO_ACCOUNT_SID` and `TWILIO_AUTH_TOKEN` set as environment variables, or in `backend/.env` from a prior run.

## Step 3: Configure Demo Data

Copy the example and fill in real phone numbers:

```bash
cp demo-config.example.json demo-config.json
```

Edit `demo-config.json`:

```json
{
  "users": [
    { "id": "driver-1", "name": "Alex", "role": "driver", "pin": "1234", "phone": "+1YOURPHONE" },
    { "id": "customer-1", "name": "Jordan", "role": "customer", "pin": "5678", "phone": "+1OTHERPHONE" }
  ],
  "orders": [
    { "id": "order-1", "status": "assigned", "dropoff_address": "742 Evergreen Terrace", "customer_id": "customer-1", "driver_id": "driver-1" }
  ]
}
```

`demo-config.json` is gitignored since it contains real phone numbers.

## Step 4: Start Development

```bash
npm run dev
```

This:
1. Syncs demo-config to app + backend
2. Starts ngrok tunnel on port 3000
3. Writes ngrok URL to `app/src/config/backend.json`
4. Updates TwiML App + phone number to ngrok URL
5. Starts Twilio Functions backend on port 3000

## Step 5: Run the App

In a separate terminal:

```bash
cd app && npx react-native run-android --no-packager
```

Or if Metro is already running:

```bash
cd app && npx react-native run-android
```

## Step 6: Verify

1. Login with driver PIN (default: `1234`) -- this authenticates against the backend and issues a JWT
2. You should see assigned orders (with delivery type and company name)
3. Tap an order -- preflight check runs automatically on screen mount
4. Call or Message customer
5. Check `npm run dev` terminal for webhook logs (AMD events, call status, etc.)

## Backend URL Configuration

`npm run dev` writes the ngrok tunnel URL to `app/src/config/backend.json`. The app reads this at startup -- no manual IP configuration needed. If you're running the backend without `npm run dev`, create this file manually:

```json
{ "url": "http://10.0.2.2:3000" }
```

Use `10.0.2.2` for Android emulator, or your Mac's LAN IP for a physical device.

## Stopping

Press `Ctrl+C` in the `npm run dev` terminal. This automatically restores the TwiML App and phone number to their prior configuration.

## Troubleshooting

**App crashes on launch?**
- Check `adb logcat -d | grep ReactNativeJS`
- Ensure `google-services.json` exists in `app/android/app/` (see `docs/google_services.md`)

**Calls show "Application Error"?**
- Check ngrok is running: `curl http://127.0.0.1:4040/api/tunnels`
- Verify TwiML App URL matches: check Twilio Console or run setup again

**Chat spinner forever?**
- Backend must be running (`npm run dev`)
- Check that Conversations Service SID is in `backend/.env`

**"Busy" on inbound calls?**
- Don't call from the same phone that's receiving the PSTN fallback
- Ensure phone number voice URL points to current ngrok URL

**Voice registration fails (FCM)?**
- Expected without Firebase configured. Outbound calls still work.
- See `docs/google_services.md` to enable inbound calls.

**401 Unauthorized on API calls?**
- Login must succeed against the backend (not just local config). Ensure `npm run dev` is running.
- JWT expires after 24h -- log out and back in to refresh.

**AMD/voicemail not triggering?**
- AMD only activates on outbound VoIP calls (driver calling customer via app).
- Customer must be a real phone number (not a VoIP client) for AMD to detect machines.
- Check event log for `amd-result` events to see what AMD detected.
