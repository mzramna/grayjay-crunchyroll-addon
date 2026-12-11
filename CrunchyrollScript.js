// Grayjay source for Crunchyroll - base skeleton.
// Derived from futo-org/grayjay-plugin-crunchyroll (AGPL-3.0).
//
// main holds the base only. Playback lives in a feature branch.
// Next step: feat/playback-mvp.

const PLATFORM = "Crunchyroll";
const CONTENT_DETAIL_REGEX =
  /^https:\/\/www\.crunchyroll\.com\/(?:[a-z]{2}-[a-z]{2}\/)?watch\/([A-Z0-9]+)(?:\/.*)?$/;

let config = {};

source.enable = function (conf) {
  config = conf;
};

source.disable = function () {};

source.saveState = function () {
  return "";
};

source.getHome = function () {
  bridge.toast("Crunchyroll: home feed is not implemented on main yet.");
  return new ContentPager([], false);
};

source.search = function () {
  return new ContentPager([], false);
};

source.isContentDetailsUrl = function (url) {
  return CONTENT_DETAIL_REGEX.test(url);
};

source.getContentDetails = function (url) {
  throw new ScriptException(
    "Playback is not implemented on main. Use branch feat/playback-mvp."
  );
};
