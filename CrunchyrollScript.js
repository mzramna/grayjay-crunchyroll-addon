// Grayjay source for Crunchyroll - playback MVP.
// Adapted from futo-org/grayjay-plugin-crunchyroll (AGPL-3.0).
//
// Scope of this branch: play one episode from a /watch/ URL, plus a small
// home feed so you can reach an episode inside the app.

const PLATFORM = "Crunchyroll";
const BASE_URL = "https://www.crunchyroll.com";
const AUTH_TOKEN_URL = "https://www.crunchyroll.com/auth/v1/token";
const OBJECT_URL =
  "https://www.crunchyroll.com/content/v2/cms/objects/{objectId}?ratings=true&{queryString}";
const PLAY_URL =
  "https://cr-play-service.prd.crunchyrollsvc.com/v1/{video_id}/web/firefox/play";
const BROWSE_URL =
  "https://www.crunchyroll.com/content/v2/discover/browse?{queryString}";
const WIDEVINE_LICENSE_URL =
  "https://cr-license-proxy.prd.crunchyrollsvc.com/v1/license/widevine?specConform=true";

const CONTENT_DETAIL_REGEX =
  /^https:\/\/www\.crunchyroll\.com\/(?:[a-z]{2}-[a-z]{2}\/)?watch\/([A-Z0-9]+)(?:\/.*)?$/;

const LOCALE = "pt-BR";
const AUDIO_LOCALE = "ja-JP";

let config = {};
let local_state = { headers: {}, expiresAt: 0, deviceId: randomId() };

// Desktop builds reject the default TLS fingerprint; use httpimp when present.
const http_client =
  bridge.buildPlatform === "desktop" && typeof httpimp !== "undefined"
    ? httpimp
    : http;

// ---------------------------------------------------------------- source API

source.enable = function (conf, settings, saved_state) {
  config = conf;
  if (saved_state) {
    try {
      local_state = JSON.parse(saved_state);
    } catch (e) {
      log("Crunchyroll: cannot read saved state: " + e);
    }
  }
};

source.disable = function () {};

source.saveState = function () {
  return JSON.stringify(local_state);
};

source.isContentDetailsUrl = function (url) {
  return CONTENT_DETAIL_REGEX.test(url);
};

source.getHome = function () {
  const queryString = buildQuery({
    locale: LOCALE,
    preferred_audio_language: AUDIO_LOCALE,
    type: "episode",
    n: 20,
    start: 0,
    sort_by: "newly_added",
    ratings: true,
  });

  const response = http_client.GET(
    replaceUrlPlaceholders(BROWSE_URL, { queryString }),
    getHeaders(),
    false
  );

  if (!response.isOk) {
    throw new ScriptException("Home request failed: " + response.code);
  }

  const episodes = JSON.parse(response.body)?.data ?? [];
  const videos = episodes
    .map((episode) => episodeToPlatformVideo(episode))
    .filter(Boolean);

  return new ContentPager(videos, false);
};

source.getContentDetails = function (url) {
  const videoId = url.match(CONTENT_DETAIL_REGEX)?.[1];
  if (!videoId) {
    throw new ScriptException("Invalid Crunchyroll URL: " + url);
  }

  const responses = http_client
    .batch()
    .GET(
      replaceUrlPlaceholders(OBJECT_URL, {
        objectId: videoId,
        queryString: buildQuery({ locale: LOCALE, preferred_audio_language: AUDIO_LOCALE }),
      }),
      getHeaders(),
      false
    )
    .GET(
      replaceUrlPlaceholders(PLAY_URL, { video_id: videoId }),
      getHeaders(),
      false
    )
    .execute();

  const metaResponse = responses[0];
  const playResponse = responses[1];

  if (!metaResponse || !metaResponse.isOk) {
    throw new ScriptException(
      "Episode metadata request failed: " + (metaResponse ? metaResponse.code : "no response")
    );
  }

  const metadata = JSON.parse(metaResponse.body)?.data?.[0];
  if (!metadata) {
    throw new UnavailableException("This episode is not available");
  }

  if (!playResponse || !playResponse.isOk) {
    const code = playResponse ? playResponse.code : 0;
    if (code === 401 || code === 403) {
      throw new LoginRequiredException(
        "Login with a Crunchyroll account to watch this episode"
      );
    }
    throw new ScriptException("Play request failed: " + code);
  }

  const play = JSON.parse(playResponse.body);
  if (!play.url || !play.token) {
    throw new ScriptException("Play response has no manifest or token");
  }

  const meta = metadata.episode_metadata ?? {};
  const duration = (meta.duration_ms ?? 0) / 1000;
  const seriesUrl = meta.series_id
    ? `${BASE_URL}/series/${meta.series_id}/${meta.series_slug_title ?? ""}`
    : "";

  const thumbnails = new Thumbnails(
    (metadata.images?.thumbnail?.[0] ?? []).map(
      (image) => new Thumbnail(image.source, image.height)
    )
  );

  return new PlatformVideoDetails({
    id: new PlatformID(PLATFORM, metadata.id, config.id),
    name: metadata.title,
    thumbnails,
    author: new PlatformAuthorLink(
      new PlatformID(PLATFORM, meta.series_id ?? "", config.id),
      meta.series_title ?? "",
      seriesUrl
    ),
    datetime: meta.upload_date ? new Date(meta.upload_date).getTime() / 1000 : 0,
    url,
    duration,
    isLive: false,
    shareUrl: url,
    description: metadata.description ?? "",
    video: new VideoSourceDescriptor(buildSources(play, videoId, duration)),
  });
};

// ------------------------------------------------------------------ playback

function buildSources(play, videoId, duration) {
  const makeSource = (name, url, priority) =>
    new DashWidevineSource({
      priority,
      name,
      duration,
      url,
      requestModifier: { headers: getHeaders() },
      licenseUri: WIDEVINE_LICENSE_URL,
      getLicenseRequestExecutor: () => ({
        executeRequest: (licenseUrl, _headers, _method, licenseRequestData) => {
          if (!licenseRequestData) {
            throw new ScriptException("Missing license request data");
          }
          const response = http_client.POST(
            licenseUrl,
            licenseRequestData,
            {
              ...getHeaders(),
              "X-Cr-Content-Id": videoId,
              "X-Cr-Video-Token": play.token,
              "Content-Type": "application/octet-stream",
            },
            false,
            true
          );
          if (!response.isOk || !response.body) {
            throw new ScriptException("License request failed: " + response.code);
          }
          return response.body;
        },
      }),
    });

  const sources = [
    makeSource(play.audioLocale ?? AUDIO_LOCALE, play.url, true),
  ];

  Object.values(play.hardSubs ?? {}).forEach((hardSub) => {
    if (hardSub?.url) {
      sources.push(makeSource(`Hard Sub - ${hardSub.hlang}`, hardSub.url, false));
    }
  });

  return sources;
}

// --------------------------------------------------------------------- utils

function episodeToPlatformVideo(episode) {
  const meta = episode.episode_metadata ?? {};
  const url = `${BASE_URL}/watch/${episode.id}/${episode.slug_title ?? ""}`;
  const season = meta.season_number ? `S${meta.season_number}` : "";
  const number = meta.episode_number ? `E${meta.episode_number}` : "";
  const name = [
    `${season}${number}`.trim(),
    meta.audio_locale ? `[${meta.audio_locale.toUpperCase()}]` : "",
    episode.title ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return new PlatformVideo({
    id: new PlatformID(PLATFORM, episode.id, config.id),
    name,
    thumbnails: new Thumbnails(
      (episode.images?.thumbnail?.[0] ?? []).map(
        (image) => new Thumbnail(image.source, image.height)
      )
    ),
    author: new PlatformAuthorLink(
      new PlatformID(PLATFORM, meta.series_id ?? "", config.id),
      meta.series_title ?? "",
      meta.series_id ? `${BASE_URL}/series/${meta.series_id}` : ""
    ),
    datetime: meta.upload_date ? new Date(meta.upload_date).getTime() / 1000 : 0,
    url,
    duration: (meta.duration_ms ?? 0) / 1000,
    isLive: false,
    shareUrl: url,
  });
}

// Get the client id from the Crunchyroll page, then a bearer token.
function getBearer() {
  const page = http_client.GET(
    BASE_URL,
    { "User-Agent": config.authentication.userAgent },
    false
  );
  if (!page.body) {
    throw new ScriptException("Cannot load the Crunchyroll home page");
  }

  const match = page.body.match(/"accountAuthClientId":"([_a-z0-9]+)"/);
  if (!match) {
    throw new ScriptException("Cannot find accountAuthClientId on the page");
  }

  const basic = utility.toBase64(stringToBytes(match[1] + ":"));
  const headers = {
    Authorization: `Basic ${basic}`,
    "Content-Type": "application/x-www-form-urlencoded",
  };

  const response = bridge.isLoggedIn()
    ? http_client.POST(
        AUTH_TOKEN_URL,
        buildQuery({
          device_id: local_state.deviceId,
          device_type: "Firefox on Windows",
          grant_type: "etp_rt_cookie",
        }),
        headers,
        true
      )
    : http_client.POST(
        AUTH_TOKEN_URL,
        "grant_type=client_id",
        headers,
        false
      );

  if (!response.isOk) {
    throw new ScriptException(`Token request failed: ${response.code}`);
  }

  return JSON.parse(response.body);
}

function renewSession() {
  const token = getBearer();
  if (!token.access_token) {
    throw new LoginRequiredException("Cannot renew the Crunchyroll session");
  }
  local_state.expiresAt = Date.now() + (token.expires_in ?? 300) * 1000;
  local_state.headers = {
    Authorization: `Bearer ${token.access_token}`,
    "User-Agent": config.authentication.userAgent,
  };
}

function getHeaders() {
  if (
    !local_state.headers.Authorization ||
    Date.now() > local_state.expiresAt - 60 * 1000
  ) {
    renewSession();
  }
  return local_state.headers;
}

function stringToBytes(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    bytes.push(str.charCodeAt(i));
  }
  return new Uint8Array(bytes);
}

function randomId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function buildQuery(values) {
  return Object.entries(values)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join("&");
}

function replaceUrlPlaceholders(template, values) {
  return template.replace(/\{(\w+)\}/g, (_match, key) => values[key] ?? "");
}
