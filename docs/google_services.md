### Step 1: Create a Firebase Project
1.  Go to the [Firebase Console](https://console.firebase.google.com/).
2.  Click **Add project** and name it `Owl Logistics`.
3.  Disable Google Analytics (to keep it simple) and create the project.

### Step 2: Add Android App to Firebase
1.  Click the **Android Icon** (droid logo) in the center of the project overview.
2.  **Android package name:** Enter `com.owllogistics` (This **must** match the `namespace` or `applicationId` in your `android/app/build.gradle`).
3.  **App nickname:** `Owl Logistics Android`.
4.  **Debug signing certificate SHA-1:** (Optional but recommended).
    *   To find this, run this in your project terminal:
        ```bash
        cd android
        ./gradlew signingReport
        ```
    *   Look for `Task :app:signingReport`, find the `debug` variant, and copy the `SHA1` key.
5.  Click **Register app**.

### Step 3: Download and Replace Config
1.  Click **Download google-services.json**.
2.  Move this file into your project, overwriting the dummy file:
    *   **Path:** `OwlLogistics/android/app/google-services.json`

### Step 4: Clean and Rebuild
Since this is a build configuration change, you must rebuild the Android app.

1.  Stop the Metro Bundler (`Ctrl+C`).
2.  Run:
    ```bash
    cd android
    ./gradlew clean
    cd ..
    npm run android
    ```

### Step 5: Verify
1.  Launch the app.
2.  Log in.
3.  Check your Metro terminal logs. You should now see:
    `[Bootstrap] Voice Client Registered Successfully`

### Troubleshooting
If you still get the error after using a real file, check the **Android Emulator**:
*   **Google Play Services:** Ensure your Emulator target is "Google APIs" or "Google Play", not AOSP. FCM requires Google Play Services.
*   **Internet:** Ensure the emulator has internet access (try opening Chrome inside the emulator).