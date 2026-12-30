# Phone notifications: the public part

- `config.json`: the public numbers of the Firebase project, read by the 2C Driver and 2C Board pages and by the Android apps. `{}` = not set up: nobody is asked for notifications. Filled in it is:

  ```json
  { "apiKey": "…", "projectId": "…", "senderId": "…",
    "web": { "appId": "1:…:web:…", "vapidKey": "…" },
    "android": { "driver": "1:…:android:…", "board": "1:…:android:…" } }
  ```

  These are not secret: Google gives them to every page that uses Firebase. **The key file of the service account (the one that sends) never goes into this repository.** An Admin pastes it on the office board: Check, the card Phone notifications.
- `firebase-app-compat.js`, `firebase-messaging-compat.js`: Google's own files, npm package `firebase` 12.4.0, not changed (Apache License 2.0, github.com/firebase/firebase-js-sdk).

`docs/push/` is a copy made by `docs/make_pages.py`. The rest is in `app/SETUP.md`, item 268.
