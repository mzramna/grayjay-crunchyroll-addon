# Branch: feat/playback-mvp

Goal: play one Crunchyroll episode inside Grayjay.

## What the branch adds

- Bearer token from `accountAuthClientId` + `/auth/v1/token`.
- `getHome`: first page of `discover/browse` (episodes), newest first, `pt-BR`,
  audio `ja-JP`.
- `getContentDetails`: episode metadata + play manifest, returned as
  `DashWidevineSource` with the license proxy and the headers
  `X-Cr-Content-Id` / `X-Cr-Video-Token`.

## How to try it

1. Serve this branch: `npx serve` (use the network URL, not localhost).
2. Load `http://<pc-ip>:3000/CrunchyrollConfig.json` in the DevServer.
3. Inject the plugin, open the source, pick an episode.
4. If the app asks for login, log in with a Crunchyroll account in the app.

Widevine playback needs the Android app (or a desktop build with Widevine).

## Known limits

- Playback tracker, subtitles, chapters, search and series pages are not here.
- The token is renewed only when it is near expiry; a 401 mid-session is not retried.
- The home feed is one page and not filtered by audio language.
