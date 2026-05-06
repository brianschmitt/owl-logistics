package com.owllogistics

import android.content.Intent
import android.os.Bundle
import android.widget.Toast
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
// Import Twilio Proxy
import com.twiliovoicereactnative.VoiceActivityProxy

class MainActivity : ReactActivity() {

  // 1. Initialize Proxy and handle permission requests
  private val voiceActivityProxy: VoiceActivityProxy = VoiceActivityProxy(
    this
  ) { permission ->
      // This block runs if a permission is denied/needs rationale
      Toast.makeText(this, "Permission needed: $permission", Toast.LENGTH_LONG).show()
  }

  override fun getMainComponentName(): String = "OwlLogistics"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  // 2. Hook onCreate
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    voiceActivityProxy.onCreate(savedInstanceState)
  }

  // 3. Hook onDestroy
  override fun onDestroy() {
    super.onDestroy()
    voiceActivityProxy.onDestroy()
  }

  // 4. Hook onNewIntent (for handling notification taps while app is open)
  override fun onNewIntent(intent: Intent?) {
    super.onNewIntent(intent)
    voiceActivityProxy.onNewIntent(intent)
  }
}