# 2C Portal: 2C Driver and 2C Board

The web apps of 2C Crystal Trucking, in one Google Apps Script project bound to the spreadsheet DATABASE 2C:

| App | Address | File |
|---|---|---|
| **2C Driver** (driver app, in Tagalog) | `…/exec` | `app/Index.html` |
| **2C Board** (office board) | `…/exec?page=board` | `app/Board.html` |
| Container tracking (clients and brokers) | `…/exec?page=track` | made by `Code.gs` |

`app/Code.gs` is the server of all three. `app/SETUP.md` is the full guide: first-time setup, every update step, the switches near the top of `Code.gs` and the Script Properties.

## Putting a new version in Apps Script

1. Open the spreadsheet → Extensions → Apps Script.
2. Replace the content of `Code.gs`, `Index.html` and `Board.html` with the files of `app/` (same names in the editor).
3. Deploy → Manage deployments → edit each deployment → Version: New version → Deploy, the drivers' link first.

Without a computer: the workflow **Publish to Apps Script** does the same, after MANU's yes. See `publish/README.md`.

The number at the top of both apps (for example **v71**) is the version; pressing it shows what changed.

Since version 74 an app that is open while a new version is deployed updates itself: "Updating the system…", then "The system is updated" with what is new. The installed apps (below) reload by themselves; in a browser tab the last step takes one tap. For the next version, raise `APP_BUILD` in `Code.gs` and `PAGE_BUILD` in `Index.html` and `Board.html` (`tests/board.src.html`) together.

## Install as an app (GitHub Pages)

| App | Link to send |
|---|---|
| 2C Driver | https://app.2ctechsystems.com/driver/ (https://app.2ctechsystems.com/ goes there too) |
| 2C Board | https://app.2ctechsystems.com/board/ |
| 2C Broker | https://app.2ctechsystems.com/broker/ (the brokers: sign-in with the 2C calculator account) |
| 2C Shipper | https://app.2ctechsystems.com/shipper/ (the shippers, the clients: sign-in with the account 2C gave them) |
| 2C Checker | https://app.2ctechsystems.com/checker/ (the CY checker: the Container yard dashboard alone; `…/exec?page=checker`) |
| 2C Rider | https://app.2ctechsystems.com/rider/ (the rider: gate pass and budget to the driver before the port, gate in; `…/exec?page=rider`) |
| 2C Portal | https://app.2ctechsystems.com/login/ (one log-in for everyone: it opens the app of the account; `…/exec?page=login`) |

Since version 78 the log-in of every app takes any 2C account and opens the app of that account (a driver's ID number, an office username, a broker's or shipper's email).

Each page is an installable web app (manifest and service worker) with its own name and icon: on Android and on a computer, Chrome or Edge offers **Install** (the coloured bar at the top, or the install icon in the address bar); on an iPhone or iPad: Share → Add to Home Screen. Inside, the app runs full screen from Apps Script (`…/exec?pwa=1`), in a frame that may use the GPS, the camera and the microphone. Opened inside Viber or Facebook on Android, the bar offers Chrome.

The pages are made by `docs/make_pages.py` and written to both `/` and `/docs`, so either Pages folder works (Settings → Pages, branch `main`). If the Apps Script link ever changes, change `APP_URL` there and run it again.

## Icons

`icons/` holds the icons of the apps: `2c-driver-*.png` (red band DRIVER), `2c-board-*.png` (black band BOARD), `2c-broker-*.png` (blue band BROKER) and `2c-shipper-*.png` (green band SHIPPER), in 512, 192, 180 and 32 pixels, drawn from the 2C logo by `icons/make_icons.py`.
`Code.gs` sets them as the icon of the browser tab and of a phone's home screen from `APP_ICON_BASE` (this repository's `icons/` folder, which works while the repository is public), or from the Script Properties `APP_ICON_DRIVER_URL` / `APP_ICON_BOARD_URL`.

## Tests

`tests/` runs the apps against a stand-in of Google's services with made-up data only (no real sheet is opened):
`node servertest.js` (the server), then `python3 build.py`, `python3 make_yard_report.py`, `node drv.js` and `node brd.js` (both apps in a browser, with Playwright). `tests/README.md` explains them.

No password, token or key is kept in the code: they are Script Properties of the Apps Script project.
