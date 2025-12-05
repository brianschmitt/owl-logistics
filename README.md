# Owl Logistics - Twilio Voice & Chat Reference App

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Supabase](https://img.shields.io/badge/Supabase-181818?style=for-the-badge&logo=supabase&logoColor=white)
![Twilio](https://img.shields.io/badge/Twilio-F22F46?style=for-the-badge&logo=twilio&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)

**Owl Logistics** is a comprehensive reference application demonstrating how to build a secure, real-world logistics communication platform. It enables drivers to view deliveries and communicate with customers using **In-App Voice (VoIP)**, **PSTN Fallback**, and **Masked Chat** without revealing personal phone numbers.

## 🚀 Features

### 🔐 Authentication & Data
*   **Driver Login:** Secure authentication via Supabase Auth.
*   **Order Management:** Row Level Security (RLS) ensures drivers only access their assigned orders.

### 📞 Advanced Voice Capabilities
*   **In-App VoIP:** High-quality IP calling using the **Twilio Voice React Native SDK**.
*   **Network Preflight:** Automatically checks network quality before placing a call.
*   **Smart Fallback:** If the data connection is poor, the app offers two fallback options:
    1.  **PSTN Proxy:** Opens the native phone dialer with a Twilio Proxy number.
    2.  **Call Me Back:** Triggers the server to call the driver first, then bridge to the customer.
*   **Active Call Screen:** Custom in-call UI with Mute, Speaker, and Keypad controls.

### 💬 Masked Messaging
*   **Bridge Logic:** Drivers chat in-app; Customers receive SMS.
*   **Twilio Conversations:** Manages the participant mapping and masking automatically.
*   **Landline Detection:** Automatically detects and alerts if the customer number cannot receive SMS.

### 📊 Analytics & Compliance
*   **Event Streams:** Ingests raw Twilio Call/SMS events into the database.
*   **Compliance Reports:** Correlates client-side intent (Button Clicks) with server-side truth (Twilio Logs) to prove calls were made within delivery windows.

---

## 🏗 Architecture

The app uses a hybrid architecture. The mobile app communicates directly with Supabase for data/auth, while Twilio handles the media plane.

| Component | Tech | Responsibilities |
| :--- | :--- | :--- |
| **Mobile App** | React Native (0.72+) | UI, Voice SDK, Chat UI, Navigation. |
| **Database** | PostgreSQL | Users, Orders, Event Logs. |
| **Backend** | Supabase Edge Functions (Deno) | Vending Tokens, TwiML Webhooks, Chat Orchestration. |
| **Telephony** | Twilio | SIP Trunking, SMS Gateway, Media Relay. |
| **Local Dev** | Docker & Ngrok | Hosting the DB locally and tunneling webhooks. |

---

## 🛠️ Getting Started

### Prerequisites
*   **Node.js** (v18+) & **Yarn**
*   **Docker Desktop** (Running)
*   **Supabase CLI** (`brew install supabase/tap/supabase`)
*   **Ngrok** (Account required)
*   **Android Studio** (Emulator configured)
*   **Twilio Account** (Account SID & Auth Token)

### 1. Configure Credentials
Create a file at `scripts/.env` with your master credentials. This allows the automation scripts to provision resources for you.

```env
# scripts/.env
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
NGROK_AUTHTOKEN=...
# Optional: If you have a specific phone number SID to configure
TWILIO_PHONE_NUMBER_SID=PN...
```

### 2. Run the "One-Command" Dev Environment
We have consolidated the entire stack (Supabase, Ngrok, Twilio Updates, App Launch) into a single command:

```bash
npm run dev
```

**What this does:**
1.  Checks if **Supabase** is running (starts it if not).
2.  Starts a persistent **Ngrok** tunnel.
3.  **Provisions/Updates Twilio:**
    *   Updates your TwiML App Voice URL to the new Ngrok URL.
    *   Updates your Event Stream Sink URL.
    *   Generates/Updates `supabase/functions/.env` with valid keys.
4.  Starts **Supabase Edge Functions**.
5.  Starts **Metro Bundler**.
6.  Builds and launches the **Android App**.

---

## 📂 Key Backend Functions

Located in `supabase/functions/`:

*   **`get-token`**: Vends Twilio Access Tokens for the SDK.
*   **`voice-webhook`**: The "Brain" of the voice logic. Handles TwiML generation for:
    *   *VoIP Outbound* (routing based on `callee` param).
    *   *PSTN Inbound* (Driver calling Proxy -> database lookup -> Customer).
    *   *Callbacks* (Server dialing Driver -> Customer).
*   **`manage-conversation`**: Creates chat threads and adds the SMS proxy participant.
*   **`twilio-event-stream`**: Webhook sink for logging raw call data.

---

## 📱 Mobile App Structure

**Key** Files Located in `OwlLogistics/src/`:

*   **`screens/`**:
    *   `DeliveryDetailsScreen.tsx`: Logic for Preflight checks and Call Strategy selection.
    *   `ActiveCallScreen.tsx`: Custom in-call UI state management.
    *   `ChatScreen.tsx`: GiftedChat integration with Twilio Conversations.
*   **`services/`**:
    *   `voiceBackendService.ts`: API wrapper for Edge Functions.
    *   `eventService.ts`: Client-side analytics logging.
*   **`utils/`**:
    *   `voiceClient.ts`: Singleton for the Twilio Voice SDK instance and global event listeners.

---

## 📚 Documentation

*   [**Running Locally Guide**](./docs/running_local.md): Detailed breakdown of the local dev environment.
*   [**Twilio Setup Guide**](./docs/twilio_setup.md): Manual instructions for Twilio Console configuration if not using scripts.

## TODO

*   Inbound Calling
*   General Cleanup
*   Move VoiceClient to a provider
*   Chat initialization optimize
*   Move Preflight test to background on screen load
*   Cleanup automation / setup

## Screenshots

![Login](/docs/images/login.png)
![Delivery List](/docs/images/deliveries.png)
![Delivery Details](/docs/images/delivery_details.png)
![Chat](/docs/images/chat.png)
![VOIP Call](/docs/images/voip_call.png)
![PSTN Fallback](/docs/images/pstn_fallback.png)