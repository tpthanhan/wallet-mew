package expo.modules.mewinbox

import android.app.Notification
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import org.json.JSONObject
import java.security.MessageDigest
import java.util.UUID

private const val MAX_DRAFTS = 100
private const val MAX_TEXT = 2048
private const val MAX_AMOUNT = 99_999_999_999_999L

private object Inbox {
  fun store(context: Context) = context.getSharedPreferences("mew.bank", Context.MODE_PRIVATE)
  fun config(context: Context) = JSONObject(store(context).getString("config", "{}") ?: "{}")
  fun pending(context: Context, owner: String) = JSONArray(store(context).getString("queue.$owner", "[]") ?: "[]")
  var changed: (() -> Unit)? = null

  @Synchronized fun capture(context: Context, sbn: StatusBarNotification) {
    val config = config(context)
    val source = config.optJSONObject("routes")?.optString(sbn.packageName).orEmpty()
    if (source.isEmpty()) return
    val notification = sbn.notification
    if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return
    val extras = notification.extras ?: return
    val body = extras.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: extras.getCharSequence(Notification.EXTRA_TEXT) ?: return
    val text = "${extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()} $body"
    if (text.length > MAX_TEXT || Regex(config.getString("reject"), RegexOption.IGNORE_CASE).containsMatchIn(text)) return
    val match = Regex(config.getString("pattern"), RegexOption.IGNORE_CASE).findAll(text).singleOrNull() ?: return
    val amount = match.groupValues[2].filter { it in '0'..'9' }.toLongOrNull() ?: return
    if (amount !in 1L..MAX_AMOUNT) return
    val owner = config.getString("owner")
    val prefs = store(context)
    val fingerprint = MessageDigest.getInstance("SHA-256").digest("${sbn.key}:${sbn.postTime}:$text".toByteArray()).joinToString("") { "%02x".format(it) }
    val seen = prefs.getStringSet("seen.$owner", emptySet()).orEmpty()
    if (fingerprint in seen) return
    val drafts = pending(context, owner)
    if (drafts.length() >= MAX_DRAFTS) return
    drafts.put(JSONObject().put("id", UUID.randomUUID().toString()).put("sourceId", source)
      .put("amount", amount).put("income", match.groupValues[1] == "+").put("time", sbn.postTime))
    val recent = if (seen.size >= MAX_DRAFTS * 3) setOf(fingerprint) else seen + fingerprint
    prefs.edit().putString("queue.$owner", drafts.toString()).putStringSet("seen.$owner", recent).apply()
    changed?.invoke()
  }
}

class BankNotificationListener : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification) {
    Inbox.capture(this, sbn)
  }
}

class MewInboxModule : Module() {
  private val context: Context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private fun granted(): Boolean {
    val component = ComponentName(context, BankNotificationListener::class.java)
    if (Build.VERSION.SDK_INT >= 27) {
      return context.getSystemService(NotificationManager::class.java).isNotificationListenerAccessGranted(component)
    }
    val enabled = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners").orEmpty()
    return enabled.split(':').any { ComponentName.unflattenFromString(it) == component }
  }

  override fun definition() = ModuleDefinition {
    Name("MewInbox")
    Events("changed")
    OnStartObserving { Inbox.changed = { sendEvent("changed") } }
    OnStopObserving { Inbox.changed = null }
    Function("settings") {
      context.startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
    Function("configure") { json: String ->
      synchronized(Inbox) { Inbox.store(context).edit().putString("config", json).apply() }
    }
    Function("snapshot") { owner: String ->
      val config = Inbox.config(context)
      val routes = if (config.optString("owner") == owner) config.optJSONObject("routes") else null
      JSONObject().put("granted", granted()).put("routes", routes ?: JSONObject())
        .put("drafts", Inbox.pending(context, owner)).toString()
    }
    Function("remove") { owner: String, id: String ->
      synchronized(Inbox) {
        val drafts = Inbox.pending(context, owner)
        for (i in drafts.length() - 1 downTo 0) {
          if (drafts.getJSONObject(i).getString("id") == id) drafts.remove(i)
        }
        Inbox.store(context).edit().putString("queue.$owner", drafts.toString()).apply()
      }
    }
  }
}
