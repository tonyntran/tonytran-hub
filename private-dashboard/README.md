# Private dashboard

One page linking to all my apps, showing which are up. It runs in its own container
behind Tailscale, which is the only access control. It is not part of the Next.js
site: Vercel never serves anything in this folder.

## What it does

- `/` renders one card per app in `config/apps.json`, in file order. The list is read
  on every load.
- The page then asks `/status?app=<name>` once per app. Each check runs on the server
  and answers `{"up": true, "detail": ""}`, so a slow app never holds up the others.
- A broken app list shows an error on the page naming the bad entry.

## Files

| File | What it holds |
| --- | --- |
| `page.html` | All page layout, styles and browser code. Start here for a redesign. |
| `server.ts` | Status checks, app list validation, and the card markup (`renderApps`). |
| `config/apps.json` | The real app list (gitignored). |
| `compose.yaml` | Port and container settings. |

The browser code in `page.html` finds cards by `data-app` and `.status[data-state]`.
Keep those when changing the markup, or change both files together.

## Add an app

Add one entry to `config/apps.json` and reload the page. No restart needed.

| Field | What it is |
| --- | --- |
| `name` | Card title. Must be unique. |
| `description` | One short line. |
| `url` | Where the card goes. |
| `healthUrl` | Optional. Address the server checks, if it differs from `url`. |

`config/apps.json` is gitignored because this repo is public. Never commit it.

An app is up if it answers within 5 seconds with a normal page, a redirect, or a
login wall (401/403). Anything else is down.

## Deploy (Linux with Docker and Tailscale)

1. Get this folder onto the machine, then create the app list:

   ```sh
   cd private-dashboard
   cp config/apps.example.json config/apps.json
   nano config/apps.json
   ```

2. Check that port 3100 is free (no output means free). If not, change `PORT` in
   `compose.yaml` and use the new number below.

   ```sh
   sudo ss -ltnp 'sport = :3100'
   ```

3. Start it:

   ```sh
   docker compose up -d --build
   curl -sI http://127.0.0.1:3100 | head -1    # HTTP/1.1 200 OK
   ```

4. Put Tailscale in front on port 8444. This leaves an existing app on 443 alone.
   Use `serve`, never `funnel`: funnel would make the page public.

   ```sh
   sudo tailscale serve --bg --https=8444 http://127.0.0.1:3100
   tailscale serve status
   ```

5. Open `https://<machine>.<tailnet>.ts.net:8444` on a device in the tailnet.

Update: get the new code, then run `docker compose up -d --build`.
Remove: `docker compose down` and `sudo tailscale serve --https=8444 off`.

## How it reaches the other apps

The container uses Linux host networking, so `127.0.0.1` inside it is the machine's
own loopback. An app published on `127.0.0.1:3000` is checked with
`"healthUrl": "http://127.0.0.1:3000"`. On Docker's default bridge network that
address would be the container itself, and `host.docker.internal` cannot reach
ports published only on loopback.

Nothing needs opening in the firewall. The server listens on `127.0.0.1` only, so
the LAN cannot reach it.

A check through `healthUrl` tests the app itself, not the Tailscale address in front
of it.

## Run locally

Needs Node 24 and a `config/apps.json`:

```sh
node private-dashboard/server.ts    # http://127.0.0.1:3100
```

Or in Docker on a Mac, where host networking is not the default:

```sh
cd private-dashboard
docker build -t private-dashboard .
docker run --rm -p 127.0.0.1:3100:3100 -e HOST=0.0.0.0 \
  -v "$PWD/config:/app/config:ro" private-dashboard
```

Tests run with the rest of the repo: `npm test`.
