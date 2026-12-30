# 2C Android apps

One small Android app (APK) for each 2C web page. The app shows the web page full screen and gives it the phone's camera, gallery, microphone and location. What it shows comes from the web, so **a new version of the portal needs no new APK**. A new APK is needed only when something in this folder changes.

- `apps.json`: the list of apps (name, page, colour, download name). After a change run `python3 android/make.py`: it makes the icons, `/apk.js` and `/apps/`.
- `app/`: the one code of all the apps. `Hosts.java` lists the addresses that open inside the app and may use the camera, microphone and location. If a page or its frame moves to another domain, add it there.
- Every download: https://app.2ctechsystems.com/apps/

## Install and update

- **Install:** on an Android phone the web pages ask to install their app (`/apk.js`, one script line in the head of a page). "Not now" is quiet for a day.
- **Update:** on opening, and every 30 minutes when it comes back on screen, the app reads `latest.json` of the newest release here. When it is newer, the app asks, downloads and opens Android's installer. "Later" is quiet for 12 hours.

## Publishing

Every change of `android/` on `main` runs the workflow **Android apps**: it signs the apps and publishes them as the newest release, and every installed app then asks its user to update. Do not publish other releases as "latest" in this repository: the apps read the latest one.

The signing key is in two repository secrets, `KEYSTORE_B64` and `KEYSTORE_PASSWORD`. **Keep a copy of the key.** Without it no update can be installed over the apps that are already on the phones: every user would have to uninstall and install again.

## Tests

On a pull request the workflow builds every app and tries them on an Android 14 emulator (`test/emulator.py`): the update from question to installed, saving, printing, location, choosing a photo, and each app on its real page. The screenshots are in the run's artifacts.
