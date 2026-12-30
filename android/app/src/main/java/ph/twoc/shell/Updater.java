package ph.twoc.shell;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * "New update": asks GitHub for the newest version of this app (latest.json of the newest release), asks the user, downloads
 * the APK and hands it to Android's installer. Android installs it only when it is signed with the same key as this app.
 */
final class Updater {
    private static final long EVERY = 30 * 60 * 1000L, AFTER_LATER = 12 * 60 * 60 * 1000L;

    private final Activity act;
    private long lastCheck = -EVERY;      // time since the phone started
    private boolean busy;                 // checking, asking or downloading
    private volatile boolean cancelled;

    Updater(Activity a) { act = a; }

    private File file() { return new File(new File(act.getCacheDir(), "update"), BuildConfig.APP_FILE); }

    /** The update is downloaded and the user is on the "Allow from this source" screen. Kept on the phone, not in memory:
     *  Android may close the app meanwhile, and the user has already said yes. */
    private void waiting(boolean on) {
        SharedPreferences.Editor e = act.getSharedPreferences("update", 0).edit();
        if (on) e.putLong("at", System.currentTimeMillis()).putInt("from", BuildConfig.VERSION_CODE); else e.clear();
        e.commit();
    }

    private boolean wasWaiting() {
        SharedPreferences s = act.getSharedPreferences("update", 0);
        long at = s.getLong("at", 0), ago = System.currentTimeMillis() - at;
        if (at == 0) return false;
        boolean ok = ago >= 0 && ago < 15 * 60_000L && s.getInt("from", 0) == BuildConfig.VERSION_CODE && file().isFile();
        waiting(false);
        return ok;
    }

    /** App opened, or came back to the screen. */
    void onResume() {
        if (wasWaiting() && canInstall()) { install(file()); return; }
        long now = SystemClock.elapsedRealtime();
        if (busy || now - lastCheck < EVERY) return;
        lastCheck = now; busy = true;
        new Thread(() -> {
            try {
                JSONObject j = new JSONObject(new String(get(BuildConfig.RELEASES + "latest/download/latest.json", 200_000), "UTF-8"));
                JSONObject a = j.getJSONObject("apps").optJSONObject(BuildConfig.APP_ID);
                if (a == null || j.getLong("code") <= BuildConfig.VERSION_CODE) { busy = false; return; }
                act.runOnUiThread(() -> ask(j, a));
            } catch (Throwable e) {
                busy = false; lastCheck = SystemClock.elapsedRealtime() - EVERY + 60_000;      // no signal: again after a minute
            }
        }, "update-check").start();
    }

    private void ask(JSONObject j, JSONObject a) {
        if (gone()) { busy = false; return; }
        long size = a.optLong("size");
        new AlertDialog.Builder(act)
                .setTitle(T.UPDATE_TITLE)
                .setMessage(String.format(T.UPDATE_TEXT, j.optString("name"), act.getString(R.string.app_name),
                        String.format(java.util.Locale.US, "%.1f MB", size / 1048576.0)))
                .setPositiveButton(T.UPDATE_NOW, (d, w) -> download(j, a))
                .setNegativeButton(T.LATER, (d, w) -> later())
                .setOnCancelListener(d -> later())
                .show();
    }

    private void later() { busy = false; lastCheck = SystemClock.elapsedRealtime() + AFTER_LATER - EVERY; }

    @SuppressWarnings("deprecation")
    private void download(JSONObject j, JSONObject a) {
        cancelled = false;
        ProgressDialog p = new ProgressDialog(act);
        p.setMessage(T.GETTING);
        p.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL);
        p.setMax(100);
        p.setProgressNumberFormat(null);
        p.setCancelable(false);
        p.setButton(AlertDialog.BUTTON_NEGATIVE, T.CANCEL, (d, w) -> cancelled = true);
        p.show();
        new Thread(() -> {
            File ok = null;
            try {
                File f = file(), dir = f.getParentFile();
                File[] old = dir.listFiles();
                if (old != null) for (File x : old) x.delete();
                dir.mkdirs();
                // the file of that very release, also when a newer one comes out in the meantime
                String sum = fetch(BuildConfig.RELEASES + "download/" + Uri.encode(j.getString("tag")) + "/" + BuildConfig.APP_FILE, f, a.getLong("size"), p);
                if (!sum.equalsIgnoreCase(a.getString("sha256"))) throw new IOException("not the whole file");
                PackageInfo pi = act.getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
                if (pi == null || !act.getPackageName().equals(pi.packageName)) throw new IOException("not this app");
                ok = f;
            } catch (Throwable ignored) { }
            final File done = ok;
            act.runOnUiThread(() -> {
                busy = false;
                if (gone()) return;
                try { p.dismiss(); } catch (Exception ignored) { }
                if (cancelled) { later(); return; }
                if (done == null) { lastCheck = -EVERY; Toast.makeText(act, T.FAILED, Toast.LENGTH_LONG).show(); return; }
                if (canInstall()) install(done); else allow(done);
            });
        }, "update-get").start();
    }

    private boolean gone() { return act.isFinishing() || act.isDestroyed(); }

    private boolean canInstall() { return Build.VERSION.SDK_INT < 26 || act.getPackageManager().canRequestPackageInstalls(); }

    private void allow(File f) {
        new AlertDialog.Builder(act)
                .setTitle(T.ALLOW_TITLE)
                .setMessage(String.format(T.ALLOW_TEXT, act.getString(R.string.app_name)))
                .setPositiveButton(T.GO_ON, (d, w) -> {
                    waiting(true);
                    try { act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName()))); }
                    catch (Exception e) { waiting(false); install(f); }
                })
                .setNegativeButton(T.LATER, (d, w) -> later())
                .setOnCancelListener(d -> later())
                .show();
    }

    private void install(File f) {
        later();      // closed the installer without installing: not again right away
        try {
            Uri u = FileProvider.getUriForFile(act, act.getPackageName() + ".files", f);
            act.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception e) { Toast.makeText(act, T.FAILED, Toast.LENGTH_LONG).show(); }
    }

    private static HttpURLConnection open(String url) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15_000); c.setReadTimeout(30_000); c.setUseCaches(false);
        if (c.getResponseCode() != 200) { c.disconnect(); throw new IOException("HTTP " + c.getResponseCode()); }
        return c;
    }

    private static byte[] get(String url, int max) throws IOException {
        HttpURLConnection c = open(url);
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192]; int r;
            while ((r = in.read(b)) > 0) { o.write(b, 0, r); if (o.size() > max) throw new IOException("too big"); }
            return o.toByteArray();
        } finally { c.disconnect(); }
    }

    private String fetch(String url, File to, long size, ProgressDialog p) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        HttpURLConnection c = open(url);
        try (InputStream in = c.getInputStream(); FileOutputStream o = new FileOutputStream(to)) {
            byte[] b = new byte[32768]; int r; long n = 0;
            while ((r = in.read(b)) > 0) {
                if (cancelled) throw new IOException("cancelled");
                n += r; if (n > size) throw new IOException("too big");
                o.write(b, 0, r); md.update(b, 0, r);
                p.setProgress((int) (100 * n / Math.max(1, size)));
            }
        } finally { c.disconnect(); }
        StringBuilder s = new StringBuilder();
        for (byte x : md.digest()) s.append(String.format("%02x", x));
        return s.toString();
    }
}
