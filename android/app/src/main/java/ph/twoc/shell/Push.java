package ph.twoc.shell;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.core.app.NotificationCompat;

import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Map;

/**
 * Notifications while the phone is locked or the app is closed. Google (Firebase Cloud Messaging) brings them to PushService.
 * The numbers of the Firebase project come from push/config.json on the page's own site and are kept on the phone, so setting
 * Firebase up needs no new APK. An app that is not in that file, or a phone without Google Play services, works as before.
 */
final class Push {
    private static final String CHANNEL = "2c";

    interface Ready { void is(boolean yes); }

    static SharedPreferences kept(Context c) { return c.getSharedPreferences("push", Context.MODE_PRIVATE); }
    static boolean on(Context c) { return kept(c).getBoolean("on", false); }

    /** Starts Firebase with the numbers kept on the phone. Also when a notification wakes the app up. */
    static boolean start(Context c) {
        try {
            if (!FirebaseApp.getApps(c).isEmpty()) return true;
            JSONObject j = new JSONObject(kept(c).getString("cfg", "{}")), apps = j.optJSONObject("android");
            String app = apps == null ? "" : apps.optString(BuildConfig.APP_ID);
            if (app.isEmpty() || j.optString("apiKey").isEmpty()) return false;
            FirebaseApp.initializeApp(c, new FirebaseOptions.Builder().setApplicationId(app).setApiKey(j.getString("apiKey"))
                    .setProjectId(j.getString("projectId")).setGcmSenderId(j.getString("senderId")).build());
            return true;
        } catch (Exception e) { Log.w("2C", "notifications not started", e); return false; }
    }

    /** Reads push/config.json again (kept copy without internet), then says whether notifications are set up for this app. */
    static void config(Context context, Ready then) {
        Context c = context.getApplicationContext();
        new Thread(() -> {
            try {
                Uri u = Uri.parse(BuildConfig.APP_URL);
                HttpURLConnection h = (HttpURLConnection) new URL(u.getScheme() + "://" + u.getAuthority() + "/push/config.json").openConnection();
                h.setConnectTimeout(8000); h.setReadTimeout(8000);
                try (InputStream in = h.getInputStream()) {
                    ByteArrayOutputStream o = new ByteArrayOutputStream();
                    byte[] b = new byte[4096]; int r;
                    while ((r = in.read(b)) > 0 && o.size() < 65536) o.write(b, 0, r);
                    kept(c).edit().putString("cfg", new JSONObject(o.toString("UTF-8")).toString()).apply();
                } finally { h.disconnect(); }
            } catch (Exception e) { Log.i("2C", "push/config.json not read: " + e); }
            new Handler(Looper.getMainLooper()).post(() -> then.is(start(c)));
        }).start();
    }

    /** The screen of the page a notification is about: a short word, nothing else. */
    static String screen(String go) { return go != null && go.matches("[a-z]{2,12}") ? go : ""; }

    static NotificationManager channel(Context c) {
        NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, T.CHANNEL, NotificationManager.IMPORTANCE_HIGH);
            ch.enableVibration(true);
            ch.setLockscreenVisibility(NotificationCompat.VISIBILITY_PRIVATE);
            m.createNotificationChannel(ch);
        }
        return m;
    }

    /** Off in the settings of the phone: the whole app, or this kind of notification. */
    static boolean blocked(Context c) {
        NotificationManager m = channel(c);
        if (!m.areNotificationsEnabled()) return true;
        return Build.VERSION.SDK_INT >= 26 && m.getNotificationChannel(CHANNEL) != null && m.getNotificationChannel(CHANNEL).getImportance() == NotificationManager.IMPORTANCE_NONE;
    }

    /** d: t title, b words, go screen, tag (the next one with the same tag takes its place). */
    static void show(Context c, Map<String, String> d) {
        String title = d.get("t"), body = d.get("b"), tag = d.get("tag");
        if (title == null || title.isEmpty()) return;
        if (tag == null || tag.isEmpty()) tag = "n" + System.currentTimeMillis();
        Intent open = new Intent(c, MainActivity.class).setAction("ph.twoc.OPEN").putExtra("go", screen(d.get("go"))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent tap = PendingIntent.getActivity(c, tag.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder n = new NotificationCompat.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_notify).setColor(c.getColor(R.color.bar))
                .setLargeIcon(BitmapFactory.decodeResource(c.getResources(), R.mipmap.ic_page))
                .setContentTitle(title).setContentText(body).setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setContentIntent(tap).setAutoCancel(true)
                .setPriority(NotificationCompat.PRIORITY_HIGH).setDefaults(NotificationCompat.DEFAULT_ALL).setCategory(NotificationCompat.CATEGORY_MESSAGE);
        try { channel(c).notify(tag, 1, n.build()); } catch (SecurityException ignored) { }      // not allowed any more
    }

    private Push() { }
}
