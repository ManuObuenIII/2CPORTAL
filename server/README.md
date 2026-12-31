# 2C server

Runs the five 2C systems (portal, yard dashboard, MyMekaniko, security portal, calculator) on one Google Cloud machine. The code is the same Apps Script code; this server stands in for the Apps Script services, and the data lives in Postgres instead of Google Sheets.

**It is a rehearsal until `2c go-live`.** Until then it only reads Google: it changes no Sheet and no Drive file there, sends no email, runs no timer, and every page carries a banner.

| Stays in Google | Moves to the server |
|---|---|
| Photos and PDFs (Drive), the sheets of other parties (OCL dispatch, Masterlists, Incoming, 2C MOVEMENTS, the DSBER sheets) | DATABASE 2C, the MyMekaniko database, the calculator's two spreadsheets, the settings, the timers |

No code of the other apps, no key and no file id belongs in this folder: the repository is public. `2c get-code` brings the code from the owner's Drive.

## Install

A machine of its own: Ubuntu 24.04, 2 vCPU, 4 GB (e2-medium) or more, 30 GB disk, Singapore, HTTP and HTTPS allowed, a **static** IP address.

```
git clone https://github.com/ManuObuenIII/2CPORTAL.git && sudo bash 2CPORTAL/server/deploy/install.sh
```

It asks for the two Google accounts and the domain. DNS: an A record for `portal`, `yard`, `mekaniko`, `security`, `calculator` and `server` under that domain, all to the machine's address. With no domain it uses a free test address (sslip.io).

Moving to other names later: put the new domain in `DOMAIN=` and the old one in `ALSO_DOMAIN=` in `/etc/2c.env`, then `2c address`. The server answers on both sets of names; the links the apps make themselves use `DOMAIN`. The OAuth client needs the redirect address of each name on which the setup page is used.

1. `2c setup-link` opens the page where the OAuth client is saved and the two Google sign-ins are made (one for Sheets and Drive, one for email). APIs to turn on: Sheets, Drive, Gmail. While the OAuth app is in "Testing", Google ends each sign-in after 7 days, so it has to be "In production" or "Internal".
2. `2c get-code`
3. Add `google/ServerMove.gs` as the last file of each Apps Script project, make a new version of each deployment, run `exportSettings`.
4. Put the ids of the old links in `/etc/2c.env` (`OLD_PORTAL=` …), then `2c address`.
5. Emails with an address of their own: `MAIL_PREADVISE=` (pre-advice requests and follow-ups), `MAIL_TALA=` (the report on imported TALA files), `MAIL_MEKANIKO=` (MyMekaniko) in `/etc/2c.env`. Each must be a "Send mail as" address of the mailbox, and what is sent to it must arrive in the mailbox, because the server reads the answers there. Until then those emails leave from the mailbox itself; `2c status` names the addresses that are not allowed yet.
6. `2c copy-data`, then `2c check-data`.
7. Maps: `google/maps-helper.gs` as a new Apps Script project, `2c maps-key`, `2c maps-helper <link>`. Or `MAPS_API_KEY=` in `/etc/2c.env`.
8. In Google Cloud: an uptime check on `https://server.<domain>/health` with an email alert. The server's own hourly check cannot speak when the whole machine is down.

## The switch

The portal, the yard and the security portal write the same spreadsheet, so they switch together.

1. `closeOld` in every old project, then `exportSettings`.
2. `2c copy-data`, `2c check-data`, `2c go-live --check`
3. `2c go-live`
4. `SERVER_ADDRESS` and `openNew` in every old project; the pages on GitHub Pages point to the new addresses.

**Back again:** `2c writeback`, stop the server (`sudo systemctl disable --now 2c`), `reopenOld` in every project. The nightly copy back keeps the Sheets at most a day behind; the timers of the old projects were never removed.

## Good to know

- After the switch, a change typed by hand in DATABASE 2C does not reach the apps, and the nightly copy writes over it.
- New app code: save it in the Apps Script editor as today, then `2c get-code portal`. Code that does not load is refused.
- One request runs at a time, as the scripts expect. Most take a few milliseconds.
- The sheets that stay in Google (OCL dispatch, Incoming, Masterlists, 2C MOVEMENTS) are kept ready in memory and read again in the background when they change. A tab that a request needs for the very first time is read while that request waits, and every other request waits behind it (seen on the rehearsal: 42 seconds for the first reading of the Incoming sheets). So the server remembers which tabs are in use and reads them again by itself after every start; the log then says `sheets in Google ready`. A tab not used for 26 hours is let go (`REMOTE_KEEP_HOURS` in /etc/2c.env changes that). `sheet … was read inside a request` in the log names a tab that made a request wait. A tab whose grid is far longer than what is filled (OCL's dispatch sheet has 101,004 rows) is read only as far as it is filled.
- The radio of the portal is live: the voices go through `src/radio.js` (a thread of its own on port 8081, the address `/radio` of each app), are kept nowhere, and need about 8 KB a second for each phone that listens while somebody talks. Who may use it, the portal says (`radioLive_` in Code.gs). An update or a restart ends the connections; the phones connect again by themselves.
- How fast it is: `2c speed` (or `2c speed portal`) lists every function the pages asked for since the server started, with the number of calls, the usual time (a function that serves many actions, such as MyMekaniko's `api`, is listed per action), the time 9 of 10 calls stayed under, the longest and the errors, in milliseconds. The time includes waiting in line behind other requests. Each answer to a page also says how long the server took (the `Server-Timing` line, shown by a browser's network tools), which separates the server's share from the network's. A request over 3 seconds is also written to the log as `slow`.
- `2c` alone lists the commands.

## Test

`TEST_DATABASE_URL=postgres://…/c2test npm test` runs the server and its tools against a stand-in of Google with two made-up apps. It empties that database.
