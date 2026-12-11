# Grayjay Crunchyroll add-on (experiment)

A Grayjay source plugin for Crunchyroll, built in small steps.

Base: [mzramna/GrayjayCrunchyroll](https://github.com/mzramna/GrayjayCrunchyroll)
(fork of [futo-org/grayjay-plugin-crunchyroll](https://github.com/futo-org/grayjay-plugin-crunchyroll)).

## Status

| Item | Where |
| --- | --- |
| Config file (`CrunchyrollConfig.json`) | `main` |
| Script skeleton (stubs only) | `main` |
| Playback of one episode + home feed | `feat/playback-mvp` |

`main` loads in Grayjay but has no playback. Use the feature branch to watch
an episode.

## Layout

```
CrunchyrollConfig.json   plugin config (id, version, URLs, packages)
CrunchyrollScript.js     plugin code
CrunchyrollIcon.png      icon (not in repo yet, config points to the fork)
docs/plugin-notes.md     research notes: API, DRM, test steps
CONTRIBUTING.md          branch rules
```

## Test in Grayjay

1. Open Grayjay on Android, go to **More > Settings**, tap **Version Code** many times.
2. Open **Developer Settings > Start Server**.
3. In a browser on the same Wi-Fi, open `http://<phone-ip>:11337/dev`.
4. Paste the config URL (hosted, or `http://<pc-ip>:3000/CrunchyrollConfig.json`
   after `npx serve`) and click **Load Plugin**.
5. Use the **Testing** tab for single calls, **Integration** for the app.

## Limits

- Crunchyroll streams use Widevine DRM. Playback works on the Android app.
  A desktop build needs Widevine support.
- Premium episodes need a Crunchyroll account (login cookie `etp_rt`).
- The plugin is not signed. Add `scriptSignature` and `scriptPublicKey`
  before you share it with other users.

## License

AGPL-3.0, same as the upstream plugin. See `LICENSE`.
