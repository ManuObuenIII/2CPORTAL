# 2C Android apps

One small Android app (APK) for each 2C web page. The app shows the web page full screen and gives it the phone's camera, gallery, microphone and location. What it shows comes from the web, so **a new version of the portal needs no new APK**. A new APK is needed only when something in this folder changes.

- `apps.json`: the list of apps (name, page, colour, download name). After a change run `python3 android/make.py`: it makes the icons, `/apk.js` and `/apps/`.
- `app/`: the one code of all the apps. `Hosts.java` lists the addresses that open inside the app and may use the camera, microphone and location. If a page or its frame moves to another domain, add it there.
- Every download: https://app.2ctechsystems.com/apps/

## Install and update

- **Install:** on an Android phone the web pages ask to install their app (`/apk.js`, one script line in the head of a page). "Not now" is quiet for a day.
- **Update:** on opening, and every 30 minutes when it comes back on screen, the app reads `latest.json` of the newest release here. When it is newer, the app asks, downloads and opens Android's installer. "Later" is quiet for 12 hours.

## Notifications

`Push.java` and `PushService.java`: notifications while the phone is locked or the app is closed (Firebase Cloud Messaging). The page asks through `Shell2C` (`k: "push"`), the app asks Android, gets the phone's address from Google and hands it to the page, which keeps it with the portal. The numbers of the Firebase project are read from `https://app.2ctechsystems.com/push/config.json` each time the page asks, so setting Firebase up needs no new APK; an app that is not named there never asks. Firebase stays on 24.x: newer versions retire the address (token) the portal sends to.

## Radio while the phone is locked

`RadioService.java` (with `RadioLine` and `RadioSound`): while the page is on the screen, the page itself has the radio. When the phone is locked, another app is in front, or the app was swiped away, this service keeps a line of its own to `/radio` of the 2C server and plays what comes in. Android shows a quiet line for it in the notifications ("Radyo ng 2C"). It also starts after the phone was switched on and after an update of the app. The page tells it where and as whom (`k: "radio"`: on, mine, off), so it stops at Log out. Once, the app asks Android's own question whether it may stay on in the background. It only listens: to talk, the app must be open. During a phone call it is silent. "Force stop" in the phone's settings ends it until the app is opened again.

## Publishing

Every change of `android/` on `main` runs the workflow **Android apps**: it signs the apps and publishes them as the newest release, and every installed app then asks its user to update. Do not publish other releases as "latest" in this repository: the apps read the latest one.

The signing key is in two repository secrets, `KEYSTORE_B64` and `KEYSTORE_PASSWORD`. **Keep a copy of the key.** Without it no update can be installed over the apps that are already on the phones: every user would have to uninstall and install again.

## Tests

On a pull request the workflow builds every app and tries them on an Android 14 emulator (`test/emulator.py`): the update from question to installed, saving, printing, location, choosing a photo, a notification on the locked phone and the tap on it, the radio on a locked, sleeping phone, and each app on its real page. The screenshots are in the run's artifacts.

`node test/radio.js <folder with the jars okhttp 4.12.0, okio-jvm 3.6.0, kotlin-stdlib, org.json>` tries the radio's own code against the real relay of `../server`, without a phone.
