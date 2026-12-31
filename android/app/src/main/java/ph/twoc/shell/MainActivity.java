package ph.twoc.shell;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Message;
import android.os.PowerManager;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.Settings;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.MimeTypeMap;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.core.content.FileProvider;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import com.google.firebase.messaging.FirebaseMessaging;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;

/**
 * One 2C web page (BuildConfig.APP_URL) as an Android app: full screen, with the phone's camera, gallery, microphone and
 * location. What the page shows always comes from the web, so a new version of the portal needs no new APK. Updater asks the
 * user to install a new version of the app itself.
 */
public class MainActivity extends Activity {

    private static final int REQ_FILE = 51, REQ_PERM = 61;

    private FrameLayout box;
    private WebView web, printing;
    private View problem;                       // "could not open", with Try again
    private View full;                          // a video in full screen
    private WebChromeClient.CustomViewCallback fullDone;
    private ValueCallback<Uri[]> fileCallback;
    private Uri cameraUri;
    private File cameraFile;
    private int renderGone;
    private Updater updater;
    private final Chrome chrome = new Chrome();
    private JavaScriptReplyProxy page;          // the open page, once it asked about notifications

    private interface Answer { void got(boolean yes); }
    private static final class Ask { String[] what; Answer then; }
    private final ArrayDeque<Ask> asks = new ArrayDeque<>();      // Android shows one permission question at a time

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        updater = new Updater(this);
        box = new FrameLayout(this);
        setContentView(box);
        buildWeb();
        // opened by a tap on a notification; not when Android brings the app back later with that old tap
        web.loadUrl(state == null && (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0 ? address(getIntent()) : BuildConfig.APP_URL);
    }

    // ---- the page ----

    /** The page, on the screen that a tapped notification is about (?open=…). */
    private String address(Intent i) {
        String go = Push.screen(i.getStringExtra("go"));
        return BuildConfig.APP_URL + (go.isEmpty() ? "" : (BuildConfig.APP_URL.contains("?") ? "&" : "?") + "open=" + go);
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String go = Push.screen(i.getStringExtra("go"));
        if (go.isEmpty()) return;
        if (page == null) { web.loadUrl(address(i)); return; }
        try { page.postMessage(new JSONObject().put("k", "push").put("open", go).toString()); } catch (JSONException ignored) { }
    }

    private void buildWeb() {
        if (web != null) { box.removeView(web); web.destroy(); }
        web = new WebView(this);
        box.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setSupportMultipleWindows(true);      // links to a new window: onCreateWindow
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        // The pages offer "Open in Chrome" inside other apps' browsers ("; wv" in the name). This one is their own app, and says so.
        s.setUserAgentString(s.getUserAgentString().replace("; wv", "") + " 2CApp/" + BuildConfig.VERSION_NAME + " (" + BuildConfig.APP_ID + ")");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);      // the app is in a frame of the page
        web.setWebViewClient(new Client());
        web.setWebChromeClient(chrome);
        web.setDownloadListener((url, agent, disposition, type, length) -> { if (url.startsWith("http")) openOutside(Uri.parse(url)); });
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addWebMessageListener(web, "Shell2C", Hosts.rules(), (view, message, origin, mainFrame, reply) -> fromPage(message.getData(), mainFrame ? reply : null));
            WebViewCompat.addDocumentStartJavaScript(web, asset("shell.js"), Hosts.rules());
        }
    }

    private String asset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192]; int r;
            while ((r = in.read(b)) > 0) o.write(b, 0, r);
            return o.toString("UTF-8");
        } catch (IOException e) { return ""; }
    }

    private class Client extends WebViewClient {
        private boolean failed;

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest r) {
            Uri u = r.getUrl();
            boolean page = "https".equals(u.getScheme()) || "http".equals(u.getScheme());
            if (page && (!r.isForMainFrame() || Hosts.ours(u))) return false;
            if (!page && !r.isForMainFrame() && !r.hasGesture()) return true;
            openOutside(u);
            return true;
        }

        @Override
        public void onPageStarted(WebView view, String url, Bitmap icon) { failed = false; page = null; RadioService.page(false); }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) { failed = true; showProblem(); }
        }

        @Override
        public void onPageFinished(WebView view, String url) { if (!failed) hideProblem(); }

        /** The phone closed the page (little memory, often while the camera is open): start it again, not a white screen. */
        @android.annotation.TargetApi(26)
        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view != web) { if (view == printing) printing = null; view.destroy(); return true; }
            if (fileCallback != null) fileCallback = null;
            getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            RadioService.page(false);
            buildWeb();
            if (++renderGone <= 3) web.loadUrl(BuildConfig.APP_URL); else showProblem();
            return true;
        }
    }

    private void showProblem() {
        web.setVisibility(View.INVISIBLE);
        if (problem != null) return;
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setGravity(Gravity.CENTER);
        l.setPadding(48, 48, 48, 48);
        l.setBackgroundColor(0xFFFFFFFF);
        TextView t = new TextView(this);
        t.setText(String.format(T.NO_SIGNAL, getString(R.string.app_name)));
        t.setTextSize(18); t.setTextColor(0xFF18181B); t.setGravity(Gravity.CENTER); t.setPadding(0, 0, 0, 40);
        Button b = new Button(this);
        b.setText(T.AGAIN); b.setAllCaps(false);
        b.setOnClickListener(v -> { renderGone = 0; web.loadUrl(BuildConfig.APP_URL); });
        l.addView(t); l.addView(b, new LinearLayout.LayoutParams(-2, -2));
        problem = l;
        box.addView(l, new FrameLayout.LayoutParams(-1, -1));
    }

    private void hideProblem() {
        web.setVisibility(View.VISIBLE);
        if (problem != null) { box.removeView(problem); problem = null; }
    }

    /** Phone, SMS, Viber, maps and every page that is not 2C's: the app of the phone that handles it. */
    private void openOutside(Uri u) {
        Intent i;
        String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase(java.util.Locale.ROOT);
        if (scheme.isEmpty() || scheme.equals("file") || scheme.equals("content") || scheme.equals("javascript") || scheme.equals("about") || scheme.equals("blob") || scheme.equals("data")) return;
        String fallback = null;
        if (scheme.equals("intent")) {
            try { i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME); } catch (Exception e) { return; }
            fallback = i.getStringExtra("browser_fallback_url");
            // only what a browser would allow: no named component, no access to this app's files
            i.setComponent(null); i.setSelector(null); i.setFlags(0); i.setClipData(null);
            i = new Intent(i.getAction() == null ? Intent.ACTION_VIEW : i.getAction(), i.getData()).setPackage(i.getPackage());
            String inner = i.getScheme();
            if ("content".equals(inner) || "file".equals(inner)) return;
        } else i = new Intent(Intent.ACTION_VIEW, u);
        i.addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(i); }
        catch (ActivityNotFoundException | SecurityException e) {
            if (fallback != null && fallback.startsWith("https://")) openOutside(Uri.parse(fallback));
            else Toast.makeText(this, T.NO_APP, Toast.LENGTH_LONG).show();
        }
    }

    // ---- camera, microphone, location, files ----

    private boolean has(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }

    private void need(Answer then, String... what) {
        Ask a = new Ask(); a.what = what; a.then = then;
        asks.add(a);
        if (asks.size() == 1) nextAsk();
    }

    private void nextAsk() {
        while (!asks.isEmpty()) {
            Ask a = asks.peek();
            ArrayList<String> missing = new ArrayList<>();
            for (String p : a.what) if (!has(p)) missing.add(p);
            if (!missing.isEmpty()) { requestPermissions(missing.toArray(new String[0]), REQ_PERM); return; }
            asks.poll(); a.then.got(true);
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != REQ_PERM) return;
        Ask a = asks.poll();
        if (a != null) {
            boolean ok = true;
            for (String p : a.what) if (!has(p)) ok = false;
            a.then.got(ok);
        }
        nextAsk();
    }

    private class Chrome extends WebChromeClient {
        @Override
        public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
            if (!Hosts.ours(Uri.parse(origin))) { callback.invoke(origin, false, false); return; }
            // "approximate" only is also an answer: the page then gets that
            need(yes -> callback.invoke(origin, yes || has(Manifest.permission.ACCESS_COARSE_LOCATION), false),
                    Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION);
        }

        @Override
        public void onPermissionRequest(PermissionRequest r) {
            if (!Hosts.ours(r.getOrigin())) { r.deny(); return; }
            ArrayList<String> what = new ArrayList<>(), grant = new ArrayList<>();
            for (String x : r.getResources()) {
                if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x)) { what.add(Manifest.permission.RECORD_AUDIO); grant.add(x); }
                if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(x)) { what.add(Manifest.permission.CAMERA); grant.add(x); }
            }
            if (grant.isEmpty()) { r.deny(); return; }
            need(yes -> { if (yes) r.grant(grant.toArray(new String[0])); else r.deny(); }, what.toArray(new String[0]));
        }

        /** A link to a new window. The new window is never shown: its address opens here (2C pages) or outside. */
        @Override
        public boolean onCreateWindow(WebView view, boolean dialog, boolean gesture, Message result) {
            if (!gesture) return false;
            WebView w = new WebView(MainActivity.this);
            w.setWebViewClient(new WebViewClient() {
                private boolean done;
                private void go(WebView v, Uri u) {
                    if (done || u == null || "about".equals(u.getScheme())) return;
                    done = true; v.stopLoading();
                    openOutside(u);
                    v.postDelayed(v::destroy, 500);
                }
                @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { go(v, r.getUrl()); return true; }
                @Override public void onPageStarted(WebView v, String url, Bitmap icon) { go(v, Uri.parse(url)); }
            });
            ((WebView.WebViewTransport) result.obj).setWebView(w);
            result.sendToTarget();
            return true;
        }

        @Override
        public void onShowCustomView(View v, CustomViewCallback done) {
            if (full != null) { done.onCustomViewHidden(); return; }
            full = v; fullDone = done;
            v.setBackgroundColor(0xFF000000);
            box.addView(v, new FrameLayout.LayoutParams(-1, -1));
            box.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }

        @Override
        public void onHideCustomView() {
            if (full == null) return;
            box.removeView(full); full = null;
            box.setSystemUiVisibility(0);
            if (fullDone != null) fullDone.onCustomViewHidden();
            fullDone = null;
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            ArrayList<String> types = new ArrayList<>();
            boolean image = false, any = false;
            if (params.getAcceptTypes() != null) for (String list : params.getAcceptTypes()) for (String t : list.split(",")) {
                t = t.trim().toLowerCase(java.util.Locale.ROOT);
                if (t.startsWith(".")) t = MimeTypeMap.getSingleton().getMimeTypeFromExtension(t.substring(1));
                if (t == null) { any = true; continue; }      // an ending this phone does not know: show every file
                if (t.isEmpty()) continue;
                types.add(t);
                if (t.startsWith("image/") || t.equals("*/*")) image = true;
            }
            if (types.isEmpty() || any) { types.clear(); image = true; }
            boolean camera = image && getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY);
            if (!camera) { choose(params, types, false); return true; }
            need(yes -> choose(params, types, yes), Manifest.permission.CAMERA);
            return true;
        }
    }

    private void choose(WebChromeClient.FileChooserParams params, ArrayList<String> types, boolean camera) {
        if (fileCallback == null) return;
        cameraUri = null; cameraFile = null;
        Intent cam = null;
        if (camera) try {
            File dir = new File(getCacheDir(), "camera");
            dir.mkdirs();
            File[] old = dir.listFiles();
            if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 86400000L) f.delete();
            cameraFile = File.createTempFile("photo_", ".jpg", dir);
            cameraUri = FileProvider.getUriForFile(this, getPackageName() + ".files", cameraFile);
            cam = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
            cam.setClipData(ClipData.newRawUri("photo", cameraUri));
            cam.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } catch (Exception e) { cam = null; cameraUri = null; cameraFile = null; }

        if (cam != null && params.isCaptureEnabled()) {      // the page asks for the camera itself, not for a file
            try { startActivityForResult(cam, REQ_FILE); return; } catch (Exception ignored) { }
        }
        Intent pick = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE);
        pick.setType(types.size() == 1 ? types.get(0) : "*/*");
        if (types.size() > 1) pick.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
        if (params.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        Intent chooser = Intent.createChooser(pick, T.CHOOSE);
        if (cam != null) chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{cam});
        try { startActivityForResult(chooser, REQ_FILE); }
        catch (Exception e) { fileCallback.onReceiveValue(null); fileCallback = null; Toast.makeText(this, T.NO_APP, Toast.LENGTH_LONG).show(); }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != REQ_FILE || fileCallback == null) return;
        Uri[] got = null;
        if (result == RESULT_OK) {
            if (data != null && data.getClipData() != null && data.getClipData().getItemCount() > 0 && !data.getClipData().getItemAt(0).getUri().equals(cameraUri)) {
                ClipData c = data.getClipData();
                got = new Uri[c.getItemCount()];
                for (int i = 0; i < got.length; i++) got[i] = c.getItemAt(i).getUri();
            } else if (data != null && data.getData() != null) got = new Uri[]{data.getData()};
            else if (cameraFile != null && cameraFile.length() > 0) got = new Uri[]{cameraUri};
        }
        fileCallback.onReceiveValue(got);
        fileCallback = null;
    }

    // ---- what the page asks of the app (assets/shell.js) ----

    /** reply: only for the page itself, not for a frame in it. */
    private void fromPage(String json, JavaScriptReplyProxy reply) {
        try {
            JSONObject m = new JSONObject(json);
            switch (m.optString("k")) {
                case "awake":
                    if (m.optBoolean("on")) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    break;
                case "save": save(m.optString("name"), m.optString("type"), m.optString("data")); break;
                case "saveFailed": Toast.makeText(this, T.SAVE_FAILED, Toast.LENGTH_LONG).show(); break;
                case "print": print(m.optString("title"), m.optString("base"), m.optString("html")); break;
                case "push": if (reply != null) push(m.optString("what"), m.optString("id"), reply); break;
                case "radio": radio(m.optString("what"), m.optString("url"), m.optString("token")); break;
                default:
            }
        } catch (Exception ignored) { }
    }

    // ---- the radio while the phone is locked (RadioService) ----

    private void radio(String what, String url, String token) {
        if (what.equals("off")) RadioService.off(this);
        if (what.equals("mine")) RadioService.page(true);
        if (!what.equals("on")) return;
        RadioService.on(this, url, token);
        // once: Android's own question whether 2C may stay on in the background; without the yes some phones stop it after a while
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (!RadioService.wanted(this) || pm.isIgnoringBatteryOptimizations(getPackageName()) || RadioService.kept(this).getBoolean("asked", false)) return;
        RadioService.kept(this).edit().putBoolean("asked", true).apply();
        try { startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) { }
    }

    private void save(String name, String type, String data) {
        final String mime = type.split(";")[0].trim().isEmpty() ? "application/octet-stream" : type.split(";")[0].trim();
        String n = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "-").trim();
        if (n.isEmpty() || n.startsWith(".")) {
            String ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mime);
            n = "2C-" + System.currentTimeMillis() + (ext == null ? "" : "." + ext);
        }
        final String file = n;
        new Thread(() -> {
            Uri u = null;
            try {
                byte[] b = Base64.decode(data, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, file);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    Uri x = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (x != null) try (OutputStream o = getContentResolver().openOutputStream(x)) { o.write(b); u = x; }
                } else {
                    File dir = getExternalFilesDir("saved");
                    File f = new File(dir, file);
                    try (FileOutputStream o = new FileOutputStream(f)) { o.write(b); }
                    u = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
                }
            } catch (Throwable e) { u = null; }
            final Uri done = u;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                if (done == null) { Toast.makeText(this, T.SAVE_FAILED, Toast.LENGTH_LONG).show(); return; }
                new AlertDialog.Builder(this).setTitle(T.SAVED).setMessage(file)
                        .setPositiveButton(T.OPEN, (d, w) -> {
                            try { startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(done, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); }
                            catch (Exception e) { Toast.makeText(this, T.NO_APP, Toast.LENGTH_LONG).show(); }
                        })
                        .setNegativeButton(T.OK, null).show();
            });
        }, "save").start();
    }

    /** window.print(): the frame's page in a window of its own, so that the whole of it prints and not only what is on screen. */
    private void print(String title, String base, String html) {
        if (printing != null) printing.destroy();
        printing = new WebView(this);
        printing.getSettings().setAllowFileAccess(false);
        printing.setWebViewClient(new WebViewClient() {
            private boolean done;
            @Override public void onPageFinished(WebView v, String url) {
                if (done || v != printing) return;
                done = true;
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                if (pm != null) pm.print(title, v.createPrintDocumentAdapter(title), new PrintAttributes.Builder().build());
            }
        });
        printing.loadDataWithBaseURL(base.isEmpty() ? null : base, html, "text/html", StandardCharsets.UTF_8.name(), null);
    }

    // ---- notifications (Push.java): the page asks "state", "on", "off" or "settings" and hears how it stands ----

    private void push(String what, String id, JavaScriptReplyProxy reply) {
        page = reply;
        if (what.equals("off")) Push.kept(this).edit().putBoolean("on", false).apply();
        if (what.equals("settings")) {
            Intent i = Build.VERSION.SDK_INT >= 26 ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())
                    : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
            try { startActivity(i); } catch (Exception ignored) { }
        }
        Push.config(this, ready -> {
            if (isDestroyed()) return;
            if (!ready) { pushSay(id, reply, false, "nocfg", null); return; }
            if (!what.equals("on") || pushRefused()) { pushState(id, reply); return; }
            Answer then = yes -> {
                if (yes) Push.kept(this).edit().putBoolean("on", true).apply();
                pushState(id, reply);
            };
            if (Build.VERSION.SDK_INT < 33) { then.got(true); return; }
            Push.kept(this).edit().putBoolean("asked", true).apply();
            need(then, Manifest.permission.POST_NOTIFICATIONS);
        });
    }

    /** Android does not ask a third time: from then on only the phone's settings can allow it. */
    private boolean pushRefused() {
        if (Build.VERSION.SDK_INT >= 33 && !has(Manifest.permission.POST_NOTIFICATIONS))
            return Push.kept(this).getBoolean("asked", false) && !shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS);
        return Push.blocked(this);
    }

    private void pushState(String id, JavaScriptReplyProxy reply) {
        if (pushRefused()) { pushSay(id, reply, false, "blocked", null); return; }
        if (!Push.on(this) || Push.blocked(this)) { pushSay(id, reply, true, null, null); return; }
        FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> {
            if (t.isSuccessful()) { pushSay(id, reply, true, null, t.getResult()); return; }
            String why = String.valueOf(t.getException());
            android.util.Log.w("2C", "no address for notifications: " + why);
            boolean noPlay = why.contains("MISSING_INSTANCEID_SERVICE");
            pushSay(id, reply, !noPlay, noPlay ? "noplay" : "fail", null);
        });
    }

    private void pushSay(String id, JavaScriptReplyProxy reply, boolean can, String why, String token) {
        try {
            JSONObject st = new JSONObject().put("kind", "Android app").put("can", can).put("on", token != null).put("why", why).put("token", token);
            if ("fail".equals(why)) st.put("fail", true);
            reply.postMessage(new JSONObject().put("k", "push").put("id", id).put("st", st).toString());
        } catch (Exception ignored) { }      // the page is gone
    }

    // ---- the app itself ----

    @Override
    public void onBackPressed() {
        if (full != null) chrome.onHideCustomView();
        else if (problem == null && web.canGoBack()) web.goBack();
        else moveTaskToBack(true);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        updater.onResume();
    }

    @Override
    protected void onPause() {
        web.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onStart() { super.onStart(); RadioService.screen(this, true); }

    @Override
    protected void onStop() { RadioService.screen(this, false); super.onStop(); }

    @Override
    protected void onDestroy() {
        if (printing != null) printing.destroy();
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
