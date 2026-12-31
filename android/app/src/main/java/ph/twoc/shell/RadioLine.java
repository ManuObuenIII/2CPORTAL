package ph.twoc.shell;

import org.json.JSONObject;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.WebSocket;
import okhttp3.WebSocketListener;
import okio.ByteString;

/** The line to the radio of the 2C server (server/src/radio.js), only to hear. Connects again by itself until close(). No Android in here. */
final class RadioLine {
    interface To {
        void linked(boolean yes);
        void talk(int n, String name);
        void over(int n);
        void piece(byte[] d);
        /** The portal says no: the log-in ran out, or this account has no radio. */
        void refused(String why);
    }

    private static final OkHttpClient WEB = new OkHttpClient.Builder().pingInterval(25, TimeUnit.SECONDS).connectTimeout(15, TimeUnit.SECONDS).build();
    private final ScheduledExecutorService one = Executors.newSingleThreadScheduledExecutor();      // everything below happens on this thread
    private final String url, token;
    private final To to;
    private WebSocket ws;
    private boolean linked, closed;
    private int tries;
    private ScheduledFuture<?> again;

    RadioLine(String url, String token, To to) { this.url = url; this.token = token; this.to = to; run(this::connect); }

    private void run(Runnable r) { try { one.execute(r); } catch (java.util.concurrent.RejectedExecutionException ignored) { } }      // closed

    void close() {
        run(() -> { closed = true; if (again != null) again.cancel(false); WebSocket w = ws; ws = null; if (w != null) { w.close(1000, null); w.cancel(); } one.shutdownNow(); });
    }

    /** The phone has another network now: do not wait for the next try, and do not trust the old line. */
    void network() { run(() -> { if (closed) return; tries = 0; WebSocket w = ws; ws = null; if (w != null) w.cancel(); if (linked) { linked = false; to.linked(false); } connect(); }); }

    private void connect() {
        if (closed || ws != null) return;
        if (again != null) again.cancel(false);
        ws = WEB.newWebSocket(new Request.Builder().url(url).build(), new WebSocketListener() {
            @Override public void onOpen(WebSocket w, Response r) {
                try { w.send(new JSONObject().put("k", "hi").put("token", token).toString()); } catch (org.json.JSONException ignored) { }
            }
            @Override public void onMessage(WebSocket w, String s) { run(() -> { if (w == ws) said(s); }); }
            @Override public void onMessage(WebSocket w, ByteString b) { run(() -> { if (w == ws) to.piece(b.toByteArray()); }); }
            @Override public void onClosing(WebSocket w, int code, String why) { w.close(1000, null); run(() -> lost(w)); }
            @Override public void onFailure(WebSocket w, Throwable t, Response r) { run(() -> lost(w)); }
        });
    }

    private void said(String s) {
        try {
            JSONObject m = new JSONObject(s);
            switch (m.optString("k")) {
                case "in": linked = true; tries = 0; to.linked(true); break;
                case "talk": to.talk(m.getInt("n"), m.optString("name") + (m.optBoolean("office") ? " (Dispatch)" : "")); break;
                case "over": to.over(m.getInt("n")); break;
                case "out": closed = true; to.refused(m.optString("why")); break;
                default:
            }
        } catch (org.json.JSONException ignored) { }
    }

    private void lost(WebSocket w) {
        if (w != ws || closed) return;
        ws = null;
        if (linked) { linked = false; to.linked(false); }
        long wait = (long) (Math.min(60000, 1000L << Math.min(6, tries++)) * (0.7 + Math.random() * 0.6));
        again = one.schedule(this::connect, wait, TimeUnit.MILLISECONDS);
    }
}
