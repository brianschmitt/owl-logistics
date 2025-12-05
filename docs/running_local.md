# Running Owl Logistics Locally

This guide covers how to run the full stack (React Native App + Supabase Backend) on your local machine using Docker and the Android Emulator.

## Prerequisites

Ensure you have the following installed:

1.  **Node.js** (v18+) & **Yarn**
2.  **Docker Desktop** (Required for local Supabase)
3.  **Supabase CLI** (`brew install supabase/tap/supabase` or `npm install -g supabase`)
4.  **Android Studio** & **Android Emulator**
5.  **Twilio Account** (Account SID & Auth Token)

---

## Step 1: One-Time Configuration

### 1. Install Script Dependencies
We use local automation scripts to handle Ngrok tunnels and Twilio configuration.

```bash
cd scripts
npm install
cd ..
```

### 2. Create Master Credentials File
Create a file at `scripts/.env` to store your master credentials. The automation scripts use this to provision resources and update your backend environment automatically.

**File:** `scripts/.env`
```env
# Twilio Secrets
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...

# Ngrok Auth (Required for tunneling)
# Get this from https://dashboard.ngrok.com/get-started/your-authtoken
NGROK_AUTHTOKEN=...

# Optional: Existing Phone Number SID to auto-configure
# TWILIO_PHONE_NUMBER_SID=PN...
```

### 3. Initialize Supabase
Initialize the local database tables and auth services.

```bash
npx supabase start
```

**Copy the `ANON KEY`** from the output. You will need it for the React Native app in Step 3.

### 4. Seed Data
Run the SQL migrations and seed data to create a test driver and order.

1.  Go to the local dashboard: [http://localhost:54323](http://localhost:54323).
2.  Navigate to **SQL Editor**.
3.  Click "New Query" and paste the contents of `supabase/seed.sql`.
4.  **Run** the query.

---

## Step 2: Start the Development Environment

We have consolidated Supabase Functions, Ngrok Tunneling, Twilio URL Updates, and the Metro Bundler into a single command.

**Run this from the root directory:**

```bash
npm run dev
```

**What this command does automatically:**
1.  Checks if Supabase Docker is running.
2.  Starts a persistent **Ngrok** tunnel on port 54321.
3.  **Updates Twilio:**
    *   Sets the TwiML App Voice URL to the new Ngrok URL.
    *   Sets the Event Stream Sink URL to the new Ngrok URL.
    *   Configures Status Callbacks.
4.  **Updates Local Config:** Generates `supabase/functions/.env` with the correct URLs and Keys.
5.  Starts **Supabase Edge Functions**.
6.  Starts **Metro Bundler**.
7.  Builds and launches the **Android App**.

---

## Step 3: Client Setup (React Native)

### 1. Configure Client Connection
Open `app/src/utils/supabaseClient.ts` and ensure it points to the Android Emulator's special localhost IP (`10.0.2.2`).

```typescript
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import Config from "react-native-config";

const supabaseUrl = Platform.select({
  android: 'http://10.0.2.2:54321', // Special IP for Android Emulator
  ios: 'http://127.0.0.1:54321',
});

// Use the ANON KEY from Step 1.3
const supabaseAnonKey = 'eyJhbG...';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### 2. Install Dependencies
```bash
cd app
yarn install
```

*(Note: The `npm run dev` command in Step 2 tries to launch the app, but if you haven't installed dependencies inside `app/` yet, you should do that first).*

---

## Step 4: Verification Workflow

1.  **Login:** Log in with the seed credentials (e.g., `driver1@owllogistics.com` / `password1!`).
2.  **Delivery List:** You should see 2 assigned orders.
3.  **Delivery Details:** Click an order.
4.  **Voice Test:**
    *   Click **"Call Customer"**.
    *   Watch the terminal where `npm run dev` is running. You should see logs like `[FUNCTIONS] Preflight test successful` or `[FUNCTIONS] Voice Webhook: From=...`.
    *   **TTY Mode:** Toggle the switch to test G.711 codec forcing (logs will show `PCMU`).
5.  **Chat Test:**
    *   Click **"Message"**.
    *   Type "Hello".
    *   Watch terminal for `[FUNCTIONS] Customer added successfully`.

---

## Troubleshooting

**App crashes on launch?**
*   Check `adb logcat *:S AndroidRuntime:E`.
*   Ensure `google-services.json` exists in `app/android/app/` (Required for Firebase/Android build).

**"Ngrok error: 4018"?**
*   Your `NGROK_AUTHTOKEN` in `scripts/.env` is missing or invalid.

**Calls fail with "Busy"?**
*   If using a Trial Account, ensure the customer number in `supabase/seed.sql` is a **Verified Caller ID**.
*   Check that your Twilio Phone Number (Caller ID) has Geo Permissions enabled for the region you are dialing.

**Chat says "Forbidden"?**
*   The `TWILIO_CONVERSATIONS_SERVICE_SID` might be missing. Run `npm run dev` again to force a re-sync of the `.env` file.
