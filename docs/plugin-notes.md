# Plugin notes (research)

## How a Grayjay plugin works

A plugin is two files plus an icon:

- `*Config.json`: name, `id` (UUID), `version`, `scriptUrl`, `iconUrl`,
  `sourceUrl`, `packages`, `allowUrls`, optional `authentication` and `settings`.
- `*Script.js`: JavaScript that fills the global `source` object.

The app calls `source.enable(config, settings, savedState)` first, then the
methods the user opens. Return values come from the engine helpers:
`ContentPager`, `VideoPager`, `PlatformVideo`, `PlatformVideoDetails`,
`PlatformChannel`, `PlatformPlaylist`, `PlatformID`, `PlatformAuthorLink`,
`Thumbnail`/`Thumbnails`, `DashWidevineSource`, `HlsWidevineSource`.

Docs:
- https://gitlab.futo.org/videostreaming/grayjay/-/blob/master/plugin-development.md
- https://gitlab.futo.org/videostreaming/grayjay/-/tree/master/docs
- Example plugin: https://github.com/b-risk/Grayjay-Example

## Crunchyroll endpoints used by the upstream plugin

| What | URL |
| --- | --- |
| Login page (client id, bearer) | `https://www.crunchyroll.com/` with regex `accountAuthClientId` |
| Token | `POST https://www.crunchyroll.com/auth/v1/token` |
| Metadata + ratings | `GET /content/v2/cms/objects/{id}?ratings=true` |
| Play manifest | `GET https://cr-play-service.prd.crunchyrollsvc.com/v1/{video_id}/web/firefox/play` |
| Widevine license | `POST https://cr-license-proxy.prd.crunchyrollsvc.com/v1/license/widevine?specConform=true` |
| Home browse | `GET /content/v2/discover/browse?type=episode&sort_by=newly_added...` |
| Series seasons | `GET /content/v2/cms/series/{id}/seasons` |

Auth: the plugin finds the client id in the Crunchyroll HTML page, gets a
bearer token, and sends `Authorization: Bearer <token>` on each request.
With a logged in user it sends the `etp_rt` cookie (`grant_type=etp_rt_cookie`).

## Playback and DRM

Crunchyroll streams are DASH + Widevine. The upstream plugin creates a
`DashWidevineSource` with:

- `url`: the manifest URL from the play response,
- `licenseUri`: the license proxy above,
- `getLicenseRequestExecutor()`: POST the license challenge with headers
  `X-Cr-Content-Id` and `X-Cr-Video-Token` (token from the play response).

Widevine works on the Android app. A desktop build needs Widevine support.

## Test loop

1. Enable developer mode in the app, start the DevServer (port 11337).
2. Serve the repo with `npx serve` and load the config URL in the DevServer.
3. Test methods on **Testing**; inject into the app on **Integration**.
4. Bump `version` when you reload a signed plugin.

## Before publishing

Sign the script (`sign.sh` in the upstream repo shows the flow), increment
`version`, host the files, and make a QR code for the config URL.
