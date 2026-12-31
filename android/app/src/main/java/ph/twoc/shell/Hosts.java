package ph.twoc.shell;

import android.net.Uri;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/** The addresses the 2C pages are served from. Only these open inside the app and may use the camera, the microphone,
 *  the location and the app's own functions (shell.js). Every other address opens in the phone's browser. */
final class Hosts {
    private static final String[] EXACT = {"2ctechsystems.com", "manuobueniii.github.io", "script.google.com"};
    private static final String[] UNDER = {".2ctechsystems.com", ".googleusercontent.com"};

    static boolean ours(Uri u) {
        if (u == null || u.getScheme() == null || u.getHost() == null) return false;
        String h = u.getHost().toLowerCase(java.util.Locale.ROOT);
        if (BuildConfig.DEBUG && (h.equals(Uri.parse(BuildConfig.APP_URL).getHost()) || h.equals("10.0.2.2"))) return true;      // the computer that runs the emulator
        if (!"https".equalsIgnoreCase(u.getScheme())) return false;
        for (String e : EXACT) if (h.equals(e)) return true;
        for (String e : UNDER) if (h.endsWith(e)) return true;
        return false;
    }

    /** The same list, written the way WebViewCompat wants it. */
    static Set<String> rules() {
        Set<String> r = new HashSet<>();
        for (String e : EXACT) r.add("https://" + e);
        for (String e : UNDER) r.add("https://*" + e);
        if (BuildConfig.DEBUG) {
            Uri t = Uri.parse(BuildConfig.APP_URL);
            r.addAll(Arrays.asList(t.getScheme() + "://" + t.getAuthority()));
        }
        return r;
    }

    private Hosts() { }
}
