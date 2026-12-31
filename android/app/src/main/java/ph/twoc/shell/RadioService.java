package ph.twoc.shell;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

/**
 * The radio while the phone is locked, the app is behind another one, or it was swiped away: a line of its own to the 2C server that plays what comes in.
 * While the page is on the screen the page itself has the radio (RAD in Index.html) and this only stands by. The page says what is so with
 * {k:"radio", what:"on", url, token} (logged in, radio on), "mine" (the page hears it now) and "off" (logged out, or turned off on the board).
 */
public class RadioService extends Service {
    private static final String CHANNEL = "radio", TAG = "2C";
    private static final int ID = 7;

    private static RadioService now;
    private static boolean pageHas, onScreen;      // the page hears it; the app is on the screen. Main thread only

    static SharedPreferences kept(Context c) { return c.getSharedPreferences("radio", Context.MODE_PRIVATE); }
    static boolean wanted(Context c) { return !kept(c).getString("url", "").isEmpty(); }

    // ---- what the page and the app say ----

    static void on(Context c, String url, String token) {
        Uri u = Uri.parse(url.replaceFirst("^ws", "http"));
        if (!url.matches("wss?://.*") || !Hosts.ours(u) || token.isEmpty()) return;
        boolean same = url.equals(kept(c).getString("url", "")) && token.equals(kept(c).getString("token", ""));
        kept(c).edit().putString("url", url).putString("token", token).apply();
        if (!same && now != null) now.cut();
        start(c);
    }

    static void off(Context c) {
        kept(c).edit().remove("url").remove("token").apply();
        pageHas = false;
        if (now != null) now.stop();
    }

    static void page(boolean has) { pageHas = has && onScreen; if (now != null) now.look(); }
    static void screen(Context c, boolean on) { onScreen = on; if (!on) pageHas = false; if (on && wanted(c)) start(c); else if (now != null) now.look(); }

    static void start(Context c) {
        if (now != null) { now.look(); return; }
        try { ContextCompat.startForegroundService(c, new Intent(c, RadioService.class)); }
        catch (RuntimeException e) { Log.w(TAG, "radio not started: " + e); }      // not allowed from the background: the next time the app is opened
    }

    /** The phone was switched on, or the app got its update: the radio is there again without opening the app. */
    public static class Again extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) { if (wanted(c)) start(c); }
    }

    // ---- the service ----

    private final Handler main = new Handler(Looper.getMainLooper());
    private final RadioSound sound = new RadioSound();
    private RadioLine line;
    private Thread player;
    private PowerManager.WakeLock awake;
    private WifiManager.WifiLock wifi;
    private ConnectivityManager.NetworkCallback net;
    private Network had;
    private String shown;
    private final Runnable open = this::open;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        now = this;
        awake = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "2c:radio");
        awake.setReferenceCounted(false);
        wifi = ((WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE)).createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "2c:radio");
        wifi.setReferenceCounted(false);
        ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        had = cm.getActiveNetwork();
        net = new ConnectivityManager.NetworkCallback() {
            @Override public void onAvailable(Network n) { main.post(() -> { boolean other = !n.equals(had); had = n; if (other && line != null) line.network(); }); }
            @Override public void onLost(Network n) { main.post(() -> { if (n.equals(had)) had = null; }); }
        };
        try { cm.registerDefaultNetworkCallback(net); } catch (RuntimeException e) { net = null; }
    }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        try { ServiceCompat.startForeground(this, ID, note(shown = ""), Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0); }
        catch (RuntimeException e) { Log.w(TAG, "radio not in front: " + e); stopSelf(); return START_NOT_STICKY; }
        if (!wanted(this)) { stop(); return START_NOT_STICKY; }
        look();
        return START_STICKY;
    }

    /** Who has the radio now? The page gets a few seconds to take it when the app comes on the screen, so that nobody is heard twice. */
    private void look() {
        main.removeCallbacks(open);
        if (pageHas) { cut(); return; }
        if (line == null) main.postDelayed(open, onScreen ? 8000 : 0);
    }

    private void open() {
        if (line != null || pageHas || !wanted(this)) return;
        awake.acquire(); wifi.acquire();
        Log.i(TAG, "radio: this app hears it now");
        final RadioLine[] me = new RadioLine[1];
        me[0] = line = new RadioLine(kept(this).getString("url", ""), kept(this).getString("token", ""), new RadioLine.To() {
            private void mine(Runnable r) { main.post(() -> { if (line != null && line == me[0]) r.run(); }); }
            @Override public void linked(boolean yes) { Log.i(TAG, "radio: line " + yes); if (!yes) sound.allOver(); }
            @Override public void talk(int n, String name) { mine(() -> { sound.talk(n, name); tell(); play(); }); }
            @Override public void over(int n) { mine(() -> sound.over(n)); }
            @Override public void piece(byte[] d) { mine(() -> sound.piece(d)); }
            @Override public void refused(String why) { mine(() -> { Log.i(TAG, "radio refused: " + why); off(RadioService.this); }); }
        });
    }

    private void cut() {
        if (line == null) return;
        line.close(); line = null; sound.clear(); tell();
        awake.release(); wifi.release();
        Log.i(TAG, "radio: stands by");
        if (!pageHas) look();      // another log-in
    }

    private void stop() {
        main.removeCallbacks(open);
        if (line != null) { line.close(); line = null; awake.release(); wifi.release(); }
        sound.clear();
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override
    public void onDestroy() {
        if (now == this) now = null;
        stop();
        if (net != null) try { ((ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE)).unregisterNetworkCallback(net); } catch (RuntimeException ignored) { }
        super.onDestroy();
    }

    // ---- the sound ----

    private void play() {
        if (player != null) return;
        player = new Thread(this::run, "radio");
        player.start();
    }

    private void run() {
        android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_AUDIO);
        AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
        AudioAttributes how = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
        AudioFocusRequest focus = null; AudioTrack t = null; int n = 0;
        try {
            if (Build.VERSION.SDK_INT >= 26) { focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(how).build(); am.requestAudioFocus(focus); }      // music goes softer meanwhile
            AudioFormat f = new AudioFormat.Builder().setSampleRate(RadioSound.RATE).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build();
            int room = Math.max(AudioTrack.getMinBufferSize(RadioSound.RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT), RadioSound.N * 2 * 3);
            t = new AudioTrack(how, f, room, AudioTrack.MODE_STREAM, AudioManager.AUDIO_SESSION_ID_GENERATE);
            t.play();
            short[] b = new short[RadioSound.N];
            for (int quiet = 0; quiet < 8; ) {      // a third of a second of silence at the end, so that the last word is not cut
                quiet = sound.mix(b) ? 0 : quiet + 1;
                if (am.getMode() == AudioManager.MODE_IN_CALL || am.getMode() == AudioManager.MODE_IN_COMMUNICATION) java.util.Arrays.fill(b, (short) 0);      // a phone call goes first
                if (t.write(b, 0, b.length) < 0) break;
                n++;
            }
        } catch (RuntimeException e) { Log.w(TAG, "radio sound", e); sound.clear(); }
        if (t != null) t.release();
        if (focus != null) am.abandonAudioFocusRequest(focus);
        Log.i(TAG, "radio: played " + n + " pieces");
        main.post(() -> { player = null; tell(); if (sound.any()) play(); });
    }

    // ---- the line in the notifications: Android wants one for what works behind a locked screen ----

    private void tell() {
        String w = sound.who();
        if (w.equals(shown)) return;
        try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(ID, note(shown = w)); } catch (RuntimeException ignored) { }
    }

    private Notification note(String who) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, T.RADIO, NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class).setAction("ph.twoc.OPEN").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return new NotificationCompat.Builder(this, CHANNEL).setSmallIcon(R.drawable.ic_notify).setColor(getColor(R.color.bar))
                .setContentTitle(who.isEmpty() ? T.RADIO : "🔊 " + who).setContentText(T.RADIO_ON)
                .setContentIntent(PendingIntent.getActivity(this, ID, open, PendingIntent.FLAG_IMMUTABLE))
                .setOngoing(true).setSilent(true).setShowWhen(false).setPriority(NotificationCompat.PRIORITY_LOW).setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE).build();
    }
}
