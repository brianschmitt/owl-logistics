# Firebase Setup (FCM for Inbound Calls)

The Twilio Voice SDK on Android requires Firebase Cloud Messaging (FCM) to receive incoming call invites. Without this, outbound calls work but inbound calls won't ring the device.

## Step 1: Create a Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/)
2. Click **Add project**, name it `Owl Logistics`
3. Disable Google Analytics (optional), create the project

## Step 2: Add Android App

1. Click the Android icon in the project overview
2. **Package name:** `com.owllogistics` (must match `applicationId` in `app/android/app/build.gradle`)
3. **App nickname:** `Owl Logistics Android`
4. **Debug signing cert SHA-1** (optional):
   ```bash
   cd app/android && ./gradlew signingReport
   ```
   Find the `debug` variant SHA1.
5. Click **Register app**

## Step 3: Download Config

1. Download `google-services.json`
2. Place it at: `app/android/app/google-services.json`

## Step 4: Rebuild

```bash
cd app/android && ./gradlew clean && cd ../..
cd app && npx react-native run-android
```

## Step 5: Verify

After login, check device logs:
```bash
adb logcat -d | grep "ReactNativeJS" | grep "Bootstrap"
```

You should see:
```
[Boot] Voice registered successfully
```

Instead of the FCM error:
```
[Boot] Voice registration failed: Fetching FCM registration token failed...
```

## Troubleshooting

**Still getting FCM error?**
- Ensure emulator/device has Google Play Services (use "Google APIs" or "Google Play" system image, not AOSP)
- Ensure device has internet access
- Verify `google-services.json` is in the correct location and matches your package name

**Inbound calls still don't ring?**
- The Voice SDK must successfully register (check logs above)
- The webhook must dial `<Client>driver-1</Client>` (verify with `curl` against your voice-webhook)
- PSTN fallback will activate after 15s timeout if SDK client is unreachable
