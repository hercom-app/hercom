package expo.modules.hercomsystemchecks

import android.app.NotificationManager
import android.content.Context
import android.media.AudioManager
import android.os.PowerManager
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class HercomSystemChecksModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("HercomSystemChecks")

    AsyncFunction("getSoundState") {
      val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      mapOf(
        "ringerNormal" to (audio.ringerMode == AudioManager.RINGER_MODE_NORMAL),
        "ringVolume" to audio.getStreamVolume(AudioManager.STREAM_RING),
      )
    }

    AsyncFunction("isDoNotDisturbActive") {
      val notifications =
        context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      notifications.currentInterruptionFilter != NotificationManager.INTERRUPTION_FILTER_ALL
    }

    AsyncFunction("isPowerSaveMode") {
      val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      val lowPowerSetting =
        Settings.Global.getInt(context.contentResolver, "low_power", 0) == 1
      power.isPowerSaveMode || lowPowerSetting
    }
  }
}
