// parser.js - Riconoscimento universale per Anime, Film e Serie TV su tutti i siti

const KNOWN_EPISODES = {
  "darling in the franxx": 24,
  "my dress-up darling": 12,
  "inazuma eleven": 127,
  "naruto shippuden": 500,
  "naruto": 220,
  "dragon ball daima": 20,
  "dragon ball super": 131,
  "dragon ball z": 291,
  "dragon ball": 153,
  "re:zero -starting life in another world- 2": 25,
  "re:zero -starting life in another world-": 25,
  "re:zero": 25,
  "attack on titan": 89,
  "death note": 37,
  "demon slayer": 26,
  "jujutsu kaisen": 24,
  "chainsaw man": 12,
  "spy x family": 25,
  "solo leveling": 12,
  "one piece": 1120,
  "bleach": 366,
  "hunter x hunter": 148,
  "tokyo ghoul": 12,
  "vinland saga": 24,
  "cyberpunk: edgerunners": 10,
  "dandadan": 12,
  "dan da dan": 12,
  "blue lock": 24,
  "kaiju no. 8": 12,
  "frieren": 28,
  "mushoku tensei": 23,
  "black clover": 170,
  "haikyuu!!": 85,
  "fullmetal alchemist: brotherhood": 64,
  "sword art online": 25,
  "one punch man": 24,
  "mob psycho 100": 37,
  "mobile suit gundam: the witch from mercury": 24
};

function getKnownTotalEpisodes(title) {
  if (!title) return null;
  const lower = title.toLowerCase().trim();
  if (KNOWN_EPISODES[lower]) return KNOWN_EPISODES[lower];
  for (const [k, v] of Object.entries(KNOWN_EPISODES)) {
    if (lower === k || lower.startsWith(k) || k.startsWith(lower)) {
      return v;
    }
  }
  return null;
}

// Rilevamento piattaforma dal dominio
function detectPlatform(url) {
  if (!url) return null;
  const u = url.toLowerCase();

  // Anime
  if (u.includes("animesaturn")) return { name: "AnimeSaturn", icon: "⛩️", defaultType: "anime" };
  if (u.includes("animeworld")) return { name: "AnimeWorld", icon: "🌍", defaultType: "anime" };
  if (u.includes("animeunity")) return { name: "AnimeUnity", icon: "🌸", defaultType: "anime" };
  if (u.includes("crunchyroll")) return { name: "Crunchyroll", icon: "🟠", defaultType: "anime" };
  
  // Streaming Film & Serie
  if (u.includes("streamingcommunity") || u.includes("streaming-community")) return { name: "StreamingCommunity", icon: "🎬", defaultType: "serie" };
  if (u.includes("cb01") || u.includes("cineblog")) return { name: "CB01", icon: "🍿", defaultType: "film" };
  if (u.includes("altadefinizione")) return { name: "Altadefinizione", icon: "🎥", defaultType: "film" };
  if (u.includes("tantifilm")) return { name: "TantiFilm", icon: "🎬", defaultType: "film" };
  if (u.includes("eurostreaming")) return { name: "Eurostreaming", icon: "📺", defaultType: "serie" };
  if (u.includes("guardaserie")) return { name: "GuardaSerie", icon: "📺", defaultType: "serie" };
  if (u.includes("geniodellostreaming")) return { name: "IlGenioDelloStreaming", icon: "🧞", defaultType: "film" };
  if (u.includes("filmsenzalimiti")) return { name: "FilmSenzaLimiti", icon: "🎬", defaultType: "film" };
  if (u.includes("guardahd")) return { name: "GuardaHD", icon: "🎥", defaultType: "film" };
  
  // Contenuti 18+ (Sezione Nascosta) — controllare PRIMA di "mangaworld"
  if (u.includes("mangaworldadult")) return { name: "MangaWorldAdult", icon: "🔞", defaultType: "hentai" };
  if (u.includes("hentaisaturn")) return { name: "HentaiSaturn", icon: "🔞", defaultType: "hentai" };

  // Manga & Webtoon
  if (u.includes("mangaworld")) return { name: "MangaWorld", icon: "📖", defaultType: "manga" };
  if (u.includes("mangadex")) return { name: "MangaDex", icon: "📖", defaultType: "manga" };

  // Servizi Ufficiali
  if (u.includes("netflix")) return { name: "Netflix", icon: "🔴", defaultType: "serie" };
  if (u.includes("primevideo") || u.includes("amazon.it/gp/video")) return { name: "Prime Video", icon: "🔵", defaultType: "serie" };
  if (u.includes("disneyplus")) return { name: "Disney+", icon: "✨", defaultType: "film" };
  if (u.includes("raiplay")) return { name: "RaiPlay", icon: "📺", defaultType: "serie" };

  return null;
}

function cleanTitle(raw) {
  if (!raw) return "";
  let t = raw.trim();

  // Rimuovi prefissi dei siti
  t = t.replace(/^(AnimeSaturn|StreamingCommunity|Streaming-Community|AnimeWorld|AnimeUnity|MangaWorldAdult|MangaWorld|MangaDex|HentaiSaturn|CB01|Altadefinizione|Netflix|Crunchyroll)\s*[-–|:]\s*/i, "");

  // Rimuovi suffissi dei siti
  t = t.replace(/\s*[-–|:]\s*(AnimeSaturn|StreamingCommunity|Streaming-Community|AnimeWorld|AnimeUnity|MangaWorldAdult|MangaWorld|MangaDex|HentaiSaturn|CB01|Altadefinizione|Eurostreaming|GuardaSerie|TantiFilm|IlGenioDelloStreaming|Netflix|Crunchyroll).*$/i, "");
  t = t.replace(/\s*[-–|:]\s*Streaming.*$/i, "");
  t = t.replace(/\s*[-–|:]\s*Guarda Serie.*$/i, "");
  t = t.replace(/\s+Streaming.*$/i, "");

  // Rimuovi tag episodio, capitolo e stagione se presenti nel titolo
  t = t.replace(/\s*(?:Episodio|Ep\.?|Episode)\s*\d+.*$/i, "");
  t = t.replace(/\s*(?:Capitolo|Cap\.?|Chapter|Ch\.?)\s*\d+(?:\.\d+)?.*$/i, "");
  t = t.replace(/\s*[-–]\s*Stagione\s*\d+.*$/i, "");
  t = t.replace(/\s*[-–]\s*Season\s*\d+.*$/i, "");

  // Rimuovi suffissi o tag tipici dei manga (Scan, Scans, Manga, Lettura, ecc.)
  t = t.replace(/\s*[-–|:]\s*(?:Scan|Scans|Capitoli|Lettura|Manga).*$/i, "");
  t = t.replace(/\s*\(\s*(?:Scan|Scans|Manga|Webtoon)\s*\)/gi, "");
  t = t.replace(/\s*\[\s*(?:Scan|Scans|Manga|Webtoon)\s*\]/gi, "");
  t = t.replace(/\b(?:Scan\s*ITA|Scans\s*ITA|Scan|Scans)\b/gi, "");

  // Rimuovi tag di lingua e formato comuni (solo come parole intere o tra parentesi)
  t = t.replace(/\s*\(\s*(Sub\s*ITA|ITA|FHD|HD|4K|BDRip|BD)\s*\)/gi, "");
  t = t.replace(/\s*\[\s*(Sub\s*ITA|ITA|FHD|HD|4K|BDRip|BD)\s*\]/gi, "");
  t = t.replace(/\b(?:Sub\s*ITA)\b/gi, "");
  t = t.replace(/\s+ITA$/i, "");
  t = t.replace(/\s+Sub\s*ITA$/i, "");

  t = t.replace(/\s+Streaming.*$/i, "");
  t = t.trim().replace(/[-–|:\s]+$/, "").trim();
  return t;
}

function normalizeTitleKey(platform, title) {
  const clean = cleanTitle(title)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return `${platform.toLowerCase()}_${clean}`;
}

function slugToTitle(slug) {
  if (!slug) return "";
  slug = slug.replace(/^\d+-/, "");
  let words = slug.split(/[-_]+/);
  return words
    .filter(w => w.length > 0)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function isJunkTitle(title, url) {
  if (!title) return true;
  const t = title.toLowerCase().trim();
  const u = (url || "").toLowerCase();

  // Escludi giornali, notizie, blog, enciclopedie e siti non di streaming
  const blockedDomains = [
    "google.", "youtube.com", "facebook.com", "instagram.com", "tiktok.com",
    "studocu.com", "wikipedia.org", "fanpage.it", "iltquotidiano.it",
    "corriere.it", "repubblica.it", "gazzetta.it", "ansa.it", "today.it",
    "bikeitalia.it", "archive.org", "amazon.it/dp", "amazon.it/gp/browse"
  ];

  for (const b of blockedDomains) {
    if (u.includes(b)) return true;
  }

  // Escludi liste preferiti personali
  if (t.includes("preferiti di") || t.includes("manga preferiti") || t.includes("anime preferiti") || t.includes("preferiti")) return true;

  // Parole chiave tipiche di articoli di giornale, meteo, sport, cronaca, liste utenti
  const newsKeywords = [
    "articolo", "articoli", "notizia", "notizie", "cronaca", "politica",
    "meteo", "incidente", "arresto", "demolizione", "gestione", "stagione estiva",
    "stagione sciistica", "stagione calcistica", "formula 1", "motori", "calcio",
    "cerca con google", "google search", "lista anime", "filtro:", "archivio",
    "segnalibri", "bookmark", "bookmarks"
  ];

  for (const kw of newsKeywords) {
    if (t.includes(kw) || u.includes(kw)) return true;
  }

  // Rifiuta hash esadecimali, ObjectId MongoDB o stringhe casuali (es. 61bf278de452d4560a361fd5)
  if (/^[a-f0-9]{12,}$/i.test(t)) return true;
  if (/^[0-9a-f_-]{16,}$/i.test(t)) return true;
  if (!/[a-z]/i.test(t) && t.length > 5) return true; // Solo numeri o simboli senza lettere vere

  // Nomi generici dei siti da soli
  if (["animesaturn", "streamingcommunity", "streaming-community", "animeworld", "mangaworld", "mangaworldadult", "hentaisaturn", "cb01", "streaming", "film", "serie tv", "anime", "manga", "hentai"].includes(t)) {
    return true;
  }

  if (t.startsWith("anime in") || t === "anime in" || t.includes("sub ita e") || t.startsWith("anime sub")) {
    return true;
  }

  if (t.length <= 2) return true;

  return false;
}

// Parser per siti di streaming verificati
function parseWatchItem(url, pageTitle) {
  if (!url) return null;

  try {
    const u = new URL(url);
    const platformInfo = detectPlatform(url);

    // Accetta SOLO siti di streaming e anime verificati
    if (!platformInfo) return null;

    // Escludi pagine di ricerca, catalogo, home, login, profilo, ecc.
    const junkPaths = [
      /^\/search/i,          // /search?q=...
      /^\/catalog/i,         // /catalog
      /^\/titles\/?$/i,      // /titles (lista titoli SC)
      /^\/titles\?/i,        // /titles?genre=...
      /^\/browse/i,          // /browse
      /^\/category/i,        // /category/...
      /^\/genere/i,           // /genere/...
      /^\/genre/i,           // /genre/...
      /^\/tag\//i,           // /tag/...
      /^\/lista/i,           // /lista/...
      /^\/list/i,            // /list/...
      /^\/filter/i,          // /filter (AnimeWorld, AnimeUnity)
      /^\/advanced/i,        // /advanced-search
      /^\/archivio/i,        // /archivio
      /^\/archive/i,         // /archive (MangaWorld)
      /^\/genres/i,          // /genres (MangaWorld)
      /^\/latest/i,          // /latest
      /^\/popular/i,         // /popular
      /^\/top/i,             // /top-anime, /top-series
      /^\/login/i,
      /^\/register/i,
      /^\/account/i,
      /^\/profilo/i,
      /^\/profile/i,
      /^\/user/i,            // /user/..., /users/...
      /^\/bookmark/i,        // /bookmarks
      /^\/preferit/i,        // /preferiti
      /^\/favorite/i,        // /favorites
      /^\/impostazioni/i,
      /^\/settings/i,
      /^\/faq/i,
      /^\/contatti/i,
      /^\/contact/i,
      /^\/?$/,               // home page
    ];
    const path = u.pathname;
    if (junkPaths.some(rx => rx.test(path))) return null;

    // Escludi esplicitamente le pagine "Scheda" (info/trama senza player/lettore attivo)
    // 1. AnimeSaturn: la scheda è /anime/<slug> SENZA /ep- o /ep/
    if (u.hostname.includes("animesaturn")) {
      if (u.pathname.startsWith("/anime/") && !u.pathname.includes("/ep-") && !u.pathname.includes("/ep/")) {
        return null;
      }
    }
    // 2. MangaWorld: la scheda manga è /manga/<id>/<slug> SENZA /read/
    if (u.hostname.includes("mangaworld")) {
      if (!u.pathname.includes("/read/")) {
        return null;
      }
    }
    // 3. MangaDex: la scheda è /title/<id> SENZA /chapter/
    if (u.hostname.includes("mangadex")) {
      if (!u.pathname.includes("/chapter/")) {
        return null;
      }
    }
    // 4. AnimeWorld: la scheda è /anime/... o /info/... (il video è solo su /play/...)
    if (u.hostname.includes("animeworld")) {
      if (!u.pathname.includes("/play/")) {
        return null;
      }
    }

    // Escludi URL con query param di ricerca senza ID specifico
    const searchParams = u.searchParams;
    if (searchParams.has("q") || searchParams.has("query") || searchParams.has("cerca") || searchParams.has("s")) {
      return null;
    }

    const platformName = platformInfo.name;
    const platformIcon = platformInfo.icon;
    const defaultType = platformInfo.defaultType;

    let res = {
      platform: platformName,
      platformIcon: platformIcon,
      type: defaultType,
      title: "",
      season: null,
      episode: null,
      episodeLabel: "",
      url: url,
      rawTitle: pageTitle || ""
    };

    // 1. Estrazione Stagione ed Episodio da Titolo o URL
    const fullSource = `${pageTitle || ""} ${u.pathname}`;

    // Rileva Stagione
    const seasonMatch = fullSource.match(/(?:Stagione|Season|stagione|season)[-_\s]?(\d+)/i) ||
                        fullSource.match(/[-_](\d+)x(\d+)/i);
    if (seasonMatch) {
      res.season = parseInt(seasonMatch[1], 10);
      if (seasonMatch[2]) {
        res.episode = parseInt(seasonMatch[2], 10);
      }
    }

    // Rileva Capitolo (per Manga)
    if (!res.episode) {
      const chapMatch = fullSource.match(/(?:Capitolo|Cap\.?|Chapter|Ch\.?)[-_\s]?(\d+(?:\.\d+)?)/i) ||
                        u.pathname.match(/(?:capitolo|chapter|c)[-_/](\d+(?:\.\d+)?)(?=[^a-z0-9]|$)/i) ||
                        u.pathname.match(/\/read\/(\d+(?:\.\d+)?)(?:\/|$)/i);
      if (chapMatch) {
        res.episode = parseFloat(chapMatch[1]);
      }
    }

    // Rileva Episodio standard (evitando hash esadecimali)
    if (!res.episode) {
      const epMatch = fullSource.match(/(?:Episodio|Ep\.?|Episode|ep|episode)[-_\s]?(\d+)/i);
      if (epMatch) {
        res.episode = parseInt(epMatch[1], 10);
      } else {
        const urlEndMatch = u.pathname.match(/[-_/](\d+)$/);
        if (urlEndMatch) {
          res.episode = parseInt(urlEndMatch[1], 10);
        }
      }
    }

    // 2. Estrazione Titolo Pulito
    if (pageTitle) {
      res.title = cleanTitle(pageTitle);
    }

    // Fallback titolo da URL se pageTitle non presente, non sufficiente o è spazzatura
    if (!res.title || res.title.length <= 2 || isJunkTitle(res.title, url)) {
      // Prova a ricavare il titolo vero dallo slug dell'URL analizzando i path parts dall'ultimo al primo
      const pathParts = u.pathname.split("/").filter(p => p.length > 0);
      for (let i = pathParts.length - 1; i >= 0; i--) {
        const part = pathParts[i];
        // Salta numeri puri, pagine, hash esadecimali e parole tecniche
        if (/^\d+$/.test(part)) continue;
        if (/^[a-f0-9]{12,}$/i.test(part)) continue;
        if (/^(read|manga|anime|watch|titles|ep|episodio|capitolo|chapter|vol|volume)$/i.test(part)) continue;

        const candidate = slugToTitle(part);
        if (candidate && candidate.length > 2 && !isJunkTitle(candidate, url)) {
          res.title = candidate;
          break;
        }
      }
    }

    res.title = cleanTitle(res.title);
    if (isJunkTitle(res.title, url)) return null;

    // 3. Classificazione Tipo (Hentai 18+, Manga, Anime, Serie TV, Film)
    if (defaultType === "hentai" || platformName === "MangaWorldAdult" || platformName === "HentaiSaturn") {
      res.type = "hentai";
      res.platformIcon = "🔞";
    } else if (defaultType === "manga" || platformName === "MangaWorld" || platformName === "MangaDex") {
      res.type = "manga";
      res.platformIcon = "📖";
    } else if (defaultType === "anime") {
      res.type = "anime";
      res.platformIcon = "⛩️";
    } else if (defaultType === "serie") {
      res.type = "serie";
      res.platformIcon = "📺";
    } else if (res.season !== null || res.episode !== null) {
      res.type = "serie";
      res.platformIcon = "📺";
    } else {
      res.type = "film";
      res.platformIcon = "🎬";
    }

    // REGOLA RIGOROSA:
    // Anime, Serie TV e Manga NON possono essere tracciati senza un episodio o capitolo valido.
    // Se l'episodio manca, si tratta solo di una scheda di presentazione (trama / catalogo / info)
    // e NON va assolutamente tracciata o inserita nel tracker!
    if (res.type !== "film") {
      if (res.episode === null || res.episode === undefined || isNaN(res.episode)) {
        return null;
      }
    }

    // 4. Totale episodi noti e etichetta
    res.totalEpisodes = (res.type !== "film" && res.type !== "manga" && res.type !== "hentai") ? getKnownTotalEpisodes(res.title) : null;

    if (res.type === "film") {
      res.episodeLabel = "Film Completo";
    } else if (res.type === "hentai" || res.type === "manga") {
      res.episodeLabel = res.totalEpisodes ? `Capitolo ${res.episode || 0} di ${res.totalEpisodes}` : `Capitolo ${res.episode}`;
    } else if (res.type === "serie" && res.season && res.episode) {
      res.episodeLabel = res.totalEpisodes ? `Stagione ${res.season} • Ep. ${res.episode} di ${res.totalEpisodes}` : `Stagione ${res.season} • Episodio ${res.episode}`;
    } else if (res.episode) {
      res.episodeLabel = res.totalEpisodes ? `Episodio ${res.episode} di ${res.totalEpisodes}` : `Episodio ${res.episode}`;
    } else {
      return null;
    }

    return res.title ? res : null;
  } catch (e) {
    return null;
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    parseWatchItem,
    detectPlatform,
    cleanTitle,
    normalizeTitleKey,
    slugToTitle,
    isJunkTitle,
    getKnownTotalEpisodes,
    KNOWN_EPISODES
  };
}
