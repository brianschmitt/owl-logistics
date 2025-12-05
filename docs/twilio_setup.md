# Twilio Configuration Guide

This guide explains how to provision the Twilio resources required for Owl Logistics (Voice, Chat, and Event Streams).

**Recommended:** Use the automated setup script.
**Alternative:** Configure manually using the Console steps below.

---

## 🤖 Option 1: Automated Setup (Recommended)

We have included a script that uses the Twilio API to create all necessary resources, link them together, and generate your local environment file.

### 1. Configure Master Credentials
Create a file at `scripts/.env`:

```env
# Found at https://console.twilio.com
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...

# Required for webhook tunneling
NGROK_AUTHTOKEN=...

# Optional: ID of a phone number you own to auto-configure
TWILIO_PHONE_NUMBER_SID=PN...
```

### 2. Run the Script
From the root directory:

```bash
npm run setup-twilio
```

**What this does:**
1.  Creates an **API Key** (for the Mobile SDK).
2.  Creates a **TwiML App** (for Voice routing).
3.  Creates a **Conversations Service** (for Chat).
4.  Creates an **Event Stream Sink & Subscription** (for Analytics).
5.  Generates `supabase/functions/.env` with the new SIDs.
6.  Creates `scripts/twilio-resources.json` to track state.

---

## 🖐️ Option 2: Manual Console Setup

If you prefer to configure Twilio manually, follow these steps exactly.

### Step 1: API Keys
*Required for generating Access Tokens.*

1.  Navigate to **Account** > **API keys & tokens**.
2.  Click **Create API key**.
3.  **Friendly name:** `Owl Logistics App`.
4.  **Key type:** `Standard`.
5.  **Save** the **SID** (starts with `SK...`) and **Secret**.

### Step 2: Voice Configuration (TwiML App)
*Required for outbound VoIP calls.*

1.  Navigate to **Voice** > **TwiML** > **TwiML Apps**.
2.  Click **Create new TwiML App**.
3.  **Friendly Name:** `Owl Logistics Voice`.
4.  **Voice Configuration:**
    *   **Request URL:** `https://<YOUR_NGROK_URL>/functions/v1/voice-webhook` (Method: POST)
    *   **Status Callback URL:** `https://<YOUR_NGROK_URL>/functions/v1/voice-webhook` (Method: POST)
    *   **Status Callback Events:** Check `Initiated`, `Ringing`, `Answered`, `Completed`.
5.  **Save** the **SID** (starts with `AP...`).

### Step 3: Conversations Configuration (Chat)
*Required for masked messaging.*

1.  Navigate to **Conversations** > **Services**.
2.  Click **Create new Service**.
3.  **Friendly Name:** `Owl Logistics Chat`.
4.  **Save** the **SID** (starts with `IS...`).

### Step 4: Event Streams
*Required for the Compliance Report feature.*

1.  Navigate to **Event Streams**.
2.  **Create a Sink:**
    *   **Description:** `Owl Logistics Supabase`.
    *   **Type:** `Webhook`.
    *   **Destination:** `https://<YOUR_NGROK_URL>/functions/v1/twilio-event-stream` (Method: POST).
3.  **Create a Subscription:**
    *   **Sink:** Select the sink created above.
    *   **Event Types:**
        *   `com.twilio.voice.webhook.status-callback.call.*` (All voice status events)
        *   `com.twilio.messaging.message.*` (All message events)
4.  **Save**.

### Step 5: Phone Number Configuration
*Connects your phone number to the services above.*

1.  Navigate to **Phone Numbers** > **Manage** > **Active numbers**.
2.  Click your phone number.
3.  **Voice Configuration:**
    *   **Configure with:** `TwiML App`.
    *   **TwiML App:** Select `Owl Logistics Voice`.
4.  **Messaging Configuration:**
    *   **Configure with:** `Conversations Service` (or "Service").
    *   **Service:** Select `Owl Logistics Chat`.
5.  **Save**.

---

## 📝 Configuration Checklist

If you performed **Option 2 (Manual)**, you must manually update your `supabase/functions/.env` file with these values:

```env
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_API_KEY=SK...
TWILIO_API_SECRET=...
TWIML_APP_SID=AP...
TWILIO_CONVERSATIONS_SERVICE_SID=IS...
TWILIO_CALLER_ID=+1... (Your Twilio Phone Number)
```