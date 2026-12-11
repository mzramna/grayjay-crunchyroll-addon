# Grayjay Crunchyroll add-on (experiment)

A Grayjay source plugin for Crunchyroll, built in small steps.

Base: [mzramna/GrayjayCrunchyroll](https://github.com/mzramna/GrayjayCrunchyroll)
(fork of [futo-org/grayjay-plugin-crunchyroll](https://github.com/futo-org/grayjay-plugin-crunchyroll)).

## Status

`main` has only the base files. It loads in Grayjay, but playback is not
implemented yet. Each feature goes in its own branch.

| Item | State |
| --- | --- |
| Config file (`CrunchyrollConfig.json`) | done |
| Script skeleton (`CrunchyrollScript.js`) | done |
| Login (cookie `etp_rt`) | config ready |
| Playback of one episode | branch `feat/playback-mvp` |
| Home feed | branch `feat/playback-mvp` (minimal) |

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
4. Paste `CrunchyrollConfig.json` (hosted URL or `http://<pc-ip>:3000/CrunchyrollConfig.json`)
   and click **Load Plugin**.
5. Use the **Testing** tab for single calls, **Integration** for the app.

Local server: `npx serve` in the repo folder.

## Limits

- Crunchyroll streams use Widevine DRM. Playback works on the Android app.
  A desktop build needs Widevine support.
- Premium episodes need a Crunchyroll account. Login is done with the cookie
  `etp_rt` on the Crunchyroll login page.
- The plugin is not signed. Add a signature (`scriptSignature`,
  `scriptPublicKey`) before you share it with other users.

## License

AGPL-3.0, same as the upstream plugin. See `LICENSE`.
