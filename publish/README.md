# Putting a version live without a computer

The workflow **Publish to Apps Script** (`.github/workflows/publish.yml`) puts a commit of this repository live on both links of the Apps Script project "2C DRIVER PORTAL". It never starts by itself: **only after MANU's yes on that exact version.**

| Action | What it does |
|---|---|
| `check` | Signs in, looks at the editor and both links. Changes nothing. |
| `publish` | Puts `commit` live. Needs `live_commit`, the commit that is live now: if somebody saved in the editor by hand, it stops. |
| `rollback` | Puts both links back on an older Apps Script `version` number. The files in the editor stay. |

Start it (always on `main`; the version itself may be on any branch), first with `check`, then with `publish`:

```
gh api -X POST repos/ManuObuenIII/2CPORTAL/actions/workflows/publish.yml/dispatches \
  -f ref=main -f 'inputs[action]=check' -f 'inputs[commit]=<full id>' -f 'inputs[live_commit]=<full id>'
gh api 'repos/ManuObuenIII/2CPORTAL/actions/workflows/publish.yml/runs?per_page=1'
```

By hand: GitHub → Actions → Publish to Apps Script → Run workflow.

## What it does in order

1. Stops before any change if: the editor is not equal to `live_commit`, there are not exactly two links, a link has other access settings than the project, the new code has a syntax error, or its `APP_BUILD` is not higher.
2. Replaces `Code.gs`, `Index.html` and `Board.html`. The other files and the project settings stay as they are.
3. Makes one Apps Script version and moves both links to it.
4. Opens both links and waits until they answer with the new number. If anything fails, it puts the links and the editor back.

It does not know about new Google permissions: a version that uses a new Google service still has to be opened once in the editor by the owner, who allows it.

## The keys

They are secrets of the environment `live` (GitHub → Settings → Environments), typed in by MANU, never in a file or a chat: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`. The environment must allow the branch `main` only, so that a workflow changed on another branch cannot read them.

To take the access away: remove the app at https://myaccount.google.com/connections, or delete the environment.

## Test

`node publish/test.mjs` runs the tool against a stand-in of Google.
