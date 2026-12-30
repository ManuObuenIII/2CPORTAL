package ph.twoc.shell;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/** A notification from the portal (pushSend_ in Code.gs), also while the app is closed. */
public class PushService extends FirebaseMessagingService {
    @Override
    public void onMessageReceived(RemoteMessage m) { if (Push.on(this)) Push.show(this, m.getData()); }

    /** A new address of this phone: the page hands it to the portal when the app is opened next (state). */
    @Override
    public void onNewToken(String token) { }
}
