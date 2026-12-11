# Branch rules

- `main` keeps only base files. It must always load in Grayjay.
- Every feature, fix or doc change starts in its own branch.
- Branch names: `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>`.
- Open a pull request into `main`. Do not commit feature work to `main`.
- One topic per branch. Keep the diff small.
- Change the `version` field in `CrunchyrollConfig.json` only when you publish.

## Local setup

```sh
git clone https://github.com/mzramna/grayjay-crunchyroll-addon.git
cd grayjay-crunchyroll-addon
git checkout -b feat/my-change
npx serve        # then load http://<pc-ip>:3000/CrunchyrollConfig.json
```
