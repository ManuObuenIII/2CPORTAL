package ph.twoc.shell;

import android.app.Application;

/** Starts Firebase before anything else, also when a notification wakes the app up while it is closed. */
public class App extends Application {
    @Override
    public void onCreate() { super.onCreate(); Push.start(this); }
}
