package ph.twoc.shell;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import java.util.HashMap;
import java.util.Map;

/** Test builds only: shows a notification as if it came from the portal (test/emulator.py). */
public class TestPush extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Map<String, String> d = new HashMap<>();
        for (String k : new String[]{"t", "b", "go", "tag"}) if (i.getStringExtra(k) != null) d.put(k, i.getStringExtra(k));
        Push.show(c, d);
    }
}
