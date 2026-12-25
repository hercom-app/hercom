package expo.modules.hercomsystemchecks

import android.app.NotificationManager
import android.content.Context
import android.media.AudioManager
import android.os.PowerManager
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
      val audible =
        audio.getStreamVolume(AudioManager.STREAM_RING)
          .coerceAtLeast(audio.getStreamVolume(AudioManager.STREAM_NOTIFICATION))
      mapOf(
        "ringerNormal" to (audio.ringerMode == AudioManager.RINGER_MODE_NORMAL),
        "ringVolume" to audible,
      )
    }

    AsyncFunction("isDoNotDisturbActive") {
      val notifications =
        context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      when (notifications.currentInterruptionFilter) {
        NotificationManager.INTERRUPTION_FILTER_PRIORITY,
        NotificationManager.INTERRUPTION_FILTER_NONE,
        NotificationManager.INTERRUPTION_FILTER_ALARMS -> true
        else -> false
      }
    }

    AsyncFunction("isPowerSaveMode") {
      val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      power.isPowerSaveMode
    }

    AsyncFunction("prepareCallAudio") {
      val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      audio.mode = AudioManager.MODE_IN_COMMUNICATION
    }

    AsyncFunction("setSpeakerphoneOn") { enabled: Boolean ->
      val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      audio.mode = AudioManager.MODE_IN_COMMUNICATION
      audio.isSpeakerphoneOn = enabled
    }

    AsyncFunction("resetCallAudio") {
      val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      audio.isSpeakerphoneOn = false
      audio.mode = AudioManager.MODE_NORMAL
    }
  }
}
