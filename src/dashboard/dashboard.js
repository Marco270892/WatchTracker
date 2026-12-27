// dashboard.js - Logica principale con supporto differenziato per Anime, Manga, Serie TV e Film
let allItems = [];
let activeFilter = "in_corso";
let searchQuery = "";
let currentSort = "recent";
let currentPlatformFilter = "all";
let currentView = localStorage.getItem("wt_view") || "grid"; // "grid" | "list"
let isSecretUnlocked = false;
let secretPin = "";
let secretPinMode = "unlock"; // "unlock" | "set"
let secretInactivityTimer = null;
const SECRET_AUTOLOCK_MS = 5 * 60 * 1000; // 5 minuti di inattività

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 14 Manga iniziali dell'utente con capitoli e locandine
const INITIAL_USER_MANGAS = [
  {
    key: "mangaworld_onepiece",
    title: "One Piece",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 116,
    episode: 1198,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=One%20Piece",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/38/poster_image/small-856c6f25c6a57d4f1d4570bb578af520.jpeg",
    manual: true
  },
  {
    key: "mangaworld_mankitsushitaijourensan",
    title: "Mankitsu Shitai Jouren-san",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 6,
    episode: 59.2,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Mankitsu%20Shitai%20Jouren-san",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/70233/poster_image/small-7639000f639b7cc5b42bc992c8d99fbb.jpeg",
    manual: true
  },
  {
    key: "mangaworld_idolxidolstory",
    title: "Idol x Idol Story!",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 11,
    episode: 98.5,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Idol%20x%20Idol%20Story!",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/65928/poster_image/small-1662447ede105f8ce322ce05ebcc9b6c.jpeg",
    manual: true
  },
  {
    key: "mangaworld_rairairai",
    title: "Rai Rai Rai",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 6,
    episode: 41.5,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Rai%20Rai%20Rai",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/poster_images/7403/small.jpg",
    manual: true
  },
  {
    key: "mangaworld_blackknight",
    title: "Black Knight",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: null,
    episode: 89,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Black%20Knight",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/poster_images/4130/small.jpg",
    manual: true
  },
  {
    key: "mangaworld_pleaseputthemontakaminesan",
    title: "Please Put Them On, Takamine-san",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 6,
    episode: 42,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Please%20Put%20Them%20On%2C%20Takamine-san",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/49520/poster_image/small-4a27546416a9a3b68fc332462e737c02.jpeg",
    manual: true
  },
  {
    key: "mangaworld_leviathan",
    title: "Leviathan",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: null,
    episode: 100,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Leviathan",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/poster_images/1707/small.jpg",
    manual: true
  },
  {
    key: "mangaworld_kaijuno8",
    title: "Kaiju No. 8",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 16,
    episode: 129,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Kaiju%20No.%208",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/56885/poster_image/small-91893c5d7990ff524fb668a6ea237a67.jpeg",
    manual: true
  },
  {
    key: "mangaworld_limitbreaker",
    title: "Limit Breaker",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: null,
    episode: 52,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Limit%20Breaker",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/58957/poster_image/small-48fc223743c7b27cff093b516ebf04fc.jpeg",
    manual: true
  },
  {
    key: "mangaworld_kaijuno8bside",
    title: "Kaiju No. 8: B-Side",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 2,
    episode: 12,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Kaiju%20No.%208%3A%20B-Side",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/72382/poster_image/small-567406a4574971a814c8d50ce8529f52.jpeg",
    manual: true
  },
  {
    key: "mangaworld_ultimatemuscle",
    title: "Ultimate Muscle",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 36,
    episode: 387.5,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Ultimate%20Muscle",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/poster_images/1691/small.jpg",
    manual: true
  },
  {
    key: "mangaworld_kanatanoastra",
    title: "Kanata no Astra",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 5,
    episode: 49.5,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Kanata%20no%20Astra",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/36319/poster_image/small-eb38e21c83fa8130882f05a1097fa665.jpeg",
    manual: true
  },
  {
    key: "mangaworld_neongenesisevangelion",
    title: "Neon Genesis Evangelion",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 14,
    episode: 96.5,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Neon%20Genesis%20Evangelion",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/137/poster_image/small-45b0a334ea45bcf178a9c2401c448bb5.jpeg",
    manual: true
  },
  {
    key: "mangaworld_rosehipzero",
    title: "Rose Hip Zero",
    platform: "MangaWorld",
    platformIcon: "📖",
    type: "manga",
    season: 5,
    episode: 35,
    totalEpisodes: null,
    lastUrl: "https://www.mangaworld.mx/search?q=Rose%20Hip%20Zero",
    lastVisit: Date.now(),
    status: "in_corso",
    poster: "https://media.kitsu.app/manga/poster_images/875/small.jpg",
    manual: true
  }
];

// Verifica se un URL di immagine è valido e non è un'icona o placeholder
function isValidPosterUrl(url) {
  if (!url || typeof url !== "string") return false;
  const l = url.toLowerCase();
  if (l.includes("logo") || l.includes("icon") || l.includes("avatar") || l.includes("placeholder") || l.includes("1x1") || l.includes("spinner") || l.includes("banner_ads") || l.includes("default") || l.includes("no-cover") || l.startsWith("data:image/svg")) {
    return false;
  }
  return true;
}

// Estrae la locandina reale direttamente dalla pagina dello streaming o del manga
async function extractPosterFromStreamingUrl(streamUrl) {
  if (!streamUrl || streamUrl === "#" || streamUrl.startsWith("chrome-extension://")) return null;

  try {
    const u = new URL(streamUrl);
    const host = u.hostname.toLowerCase();
    const isMangaWorld = host.includes("mangaworld");
    
    // Lista di URL da provare: per MangaWorld/MangaWorldAdult usiamo SOLO la scheda /manga/<id>/<slug>
    let urlsToTry = [streamUrl];

    // AnimeSaturn: se siamo in /ep/<slug>-<ep>, aggiungiamo la pagina principale /anime/<slug>
    if (host.includes("animesaturn")) {
      const epMatch = u.pathname.match(/\/ep\/(.+?)(?:-\d+)?$/i);
      if (epMatch) {
        const slug = epMatch[1].replace(/-(?:ita|sub-ita)?$/i, "");
        urlsToTry.unshift(`https://${u.hostname}/anime/${slug}-ita`);
        urlsToTry.unshift(`https://${u.hostname}/anime/${slug}`);
      }
      const animeMatch = u.pathname.match(/\/anime\/(.+?)(?:\/ep-.*)?$/i);
      if (animeMatch) {
        urlsToTry.unshift(`https://${u.hostname}/anime/${animeMatch[1]}`);
      }
    }

    // MangaWorld / MangaWorldAdult: se siamo in /read/..., ricaviamo la scheda del manga /manga/<id>/<slug>
    if (isMangaWorld) {
      const mwMatch = u.pathname.match(/(\/manga\/\d+\/[^\/]+)/i);
      if (mwMatch) {
        urlsToTry = [`https://${u.hostname}${mwMatch[1]}`];
      }
    }

    // AnimeWorld: se siamo in /play/..., proviamo la scheda
    if (host.includes("animeworld")) {
      const awMatch = u.pathname.match(/(\/play\/[^\/]+)/i);
      if (awMatch) {
        urlsToTry.unshift(`https://${u.hostname}${awMatch[1]}`);
      }
    }

    // StreamingCommunity: ricaviamo /titles/<id>
    if (host.includes("streamingcommunity")) {
      const scMatch = u.pathname.match(/\/watch\/(\d+)/i);
      if (scMatch) {
        urlsToTry.unshift(`https://${u.hostname}/titles/${scMatch[1]}`);
      }
    }

    for (const testUrl of urlsToTry) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        const resp = await fetch(testUrl, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (!resp.ok) continue;
        const html = await resp.text();
        const doc = new DOMParser().parseFromString(html, "text/html");

        // Su MangaWorld / MangaWorldAdult preferiamo il selettore esatto della copertina nella scheda
        if (isMangaWorld) {
          const mwSelectors = [
            ".thumb img", ".comic-cover img", ".single-comic .thumb img",
            ".manga-cover img", "img.rounded[alt]", ".info-image img"
          ];
          for (const sel of mwSelectors) {
            const el = doc.querySelector(sel);
            const src = el?.getAttribute("src") || el?.getAttribute("data-src");
            if (src && isValidPosterUrl(src) && !src.includes("/chapters/")) {
              return new URL(src, testUrl).href;
            }
          }
        }

        // 1. Meta tag OpenGraph e Twitter
        const metaImg = doc.querySelector('meta[property="og:image"]')?.getAttribute("content") ||
                        doc.querySelector('meta[name="twitter:image"]')?.getAttribute("content") ||
                        doc.querySelector('meta[property="og:image:url"]')?.getAttribute("content") ||
                        doc.querySelector('link[rel="image_src"]')?.getAttribute("href");
        if (metaImg && isValidPosterUrl(metaImg) && !metaImg.includes("/chapters/")) {
          return new URL(metaImg, testUrl).href;
        }

        // 2. Classi tipiche dei siti di streaming e manga
        const selectors = [
          ".cover-anime img", "img.cover-anime", ".cover-anime",
          ".anime-cover img", "img.anime-cover",
          ".locandina img", "img.locandina",
          ".thumb img", ".thumbnail img",
          ".manga-cover img", "img.manga-cover",
          ".title-poster img", ".poster img", "img.poster",
          "[class*='poster'] img", "[class*='cover'] img",
          ".main-holder img", ".movie-poster img"
        ];
        for (const sel of selectors) {
          const el = doc.querySelector(sel);
          const src = el?.getAttribute("src") || el?.getAttribute("data-src") || (el?.tagName === "IMG" ? el.src : null);
          if (src && isValidPosterUrl(src) && !src.includes("/chapters/")) {
            return new URL(src, testUrl).href;
          }
        }

        // 3. Immagini con percorsi tipici di locandine
        const imgs = Array.from(doc.querySelectorAll("img"));
        for (const im of imgs) {
          const src = im.getAttribute("src") || im.getAttribute("data-src") || "";
          if (src && !src.includes("/chapters/") && (src.includes("cover") || src.includes("poster") || src.includes("locandina") || src.includes("/uploads/"))) {
            if (isValidPosterUrl(src)) {
              return new URL(src, testUrl).href;
            }
          }
        }
      } catch (errInner) {}
    }
  } catch (e) {}

  return null;
}

// Funzione per recuperare automaticamente la locandina reale di Anime, Manga, Serie e Film
async function fetchPosterForTitle(title, type, streamUrl = null) {
  // 1. PRIORITÀ ASSOLUTA: Se c'è il link dello streaming, cerca la locandina direttamente lì!
  if (streamUrl && streamUrl !== "#") {
    try {
      const streamPoster = await extractPosterFromStreamingUrl(streamUrl);
      if (streamPoster) return streamPoster;
    } catch (e) {}
  }

  // Per i contenuti 18+ NON usiamo mai fallback generici (iTunes/Kitsu/TVMaze/Jikan)
  // perché restituiscono immagini completamente sbagliate!
  if (type === "hentai") {
    return null;
  }

  if (!title) return null;
  const clean = cleanTitle(title);

  // 2. Cerca su Kitsu (Anime / Manga)
  if (type === "anime" || type === "manga") {
    const endpoint = type === "anime" ? "anime" : "manga";
    try {
      const res = await fetch(`https://kitsu.io/api/edge/${endpoint}?filter[text]=${encodeURIComponent(clean)}&page[limit]=1`);
      if (res.ok) {
        const d = await res.json();
        const poster = d?.data?.[0]?.attributes?.posterImage?.small || d?.data?.[0]?.attributes?.posterImage?.medium || d?.data?.[0]?.attributes?.posterImage?.original;
        if (poster) return poster;
      }
    } catch (e) {}
  }

  // 3. Fallback Jikan (MyAnimeList) per Anime e Manga
  if (type === "anime" || type === "manga") {
    const jikanEndpoint = type === "anime" ? "anime" : "manga";
    try {
      const res = await fetch(`https://api.jikan.moe/v4/${jikanEndpoint}?q=${encodeURIComponent(clean)}&limit=1`);
      if (res.ok) {
        const d = await res.json();
        const poster = d?.data?.[0]?.images?.jpg?.large_image_url || d?.data?.[0]?.images?.jpg?.image_url;
        if (poster) return poster;
      }
    } catch (e) {}
  }

  // 4. Cerca su TVMaze per le Serie TV
  if (type === "serie") {
    try {
      const res = await fetch(`https://api.tvmaze.com/singlesearch/shows?q=${encodeURIComponent(clean)}`);
      if (res.ok) {
        const d = await res.json();
        if (d?.image?.medium || d?.image?.original) return d.image.medium || d.image.original;
      }
    } catch (e) {}
  }

  // 5. Cerca su iTunes API per Film e fallback generale
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(clean)}&limit=1`);
    if (res.ok) {
      const d = await res.json();
      if (d?.results?.[0]?.artworkUrl100) {
        return d.results[0].artworkUrl100.replace("100x100bb", "600x600bb");
      }
    }
  } catch (e) {}

  return null;
}

// Funzione di pulizia, unificazione e distinzione Film vs Serie TV
function cleanupAndMergeWatchlist(watchlist) {
  const merged = {};

  for (const item of Object.values(watchlist || {})) {
    if (!item || !item.title) continue;
    const rawT = item.title.trim();
    // Elimina categoricamente voci spazzatura o hash esadecimali (es. 61bf278de452d4560a361fd5)
    if (/^[a-f0-9]{12,}$/i.test(rawT) || /^[0-9a-f_-]{16,}$/i.test(rawT)) continue;
    const cleanT = cleanTitle(item.title);
    if (!item.manual && isJunkTitle(cleanT, item.lastUrl || item.url)) continue;
    if (/^[a-f0-9]{12,}$/i.test(cleanT) || /^[0-9a-f_-]{16,}$/i.test(cleanT)) continue;

    // Rifiuta articoli di giornale o siti che non sono piattaforme di streaming verificate (salvo quelli inseriti a mano dall'utente)
    if (!item.manual && item.lastUrl && item.lastUrl !== "#" && !detectPlatform(item.lastUrl)) continue;

    let platform = item.platform || "Altro";
    const itemUrlLower = (item.lastUrl || item.url || "").toLowerCase();
    // Se l'URL proviene da MangaWorldAdult o HentaiSaturn, forza la classificazione nella sezione nascosta
    if (itemUrlLower.includes("mangaworldadult")) {
      platform = "MangaWorldAdult";
    } else if (itemUrlLower.includes("hentaisaturn")) {
      platform = "HentaiSaturn";
    }
    // Ricalcola sempre la chiave sul titolo pulito per fondere doppioni come "Fairy Tail Scan" e "Fairy Tail"
    const key = normalizeTitleKey(platform, cleanT);

    // Determina tipo: hentai, manga, anime, serie, film
    let type = item.type;
    if (platform === "MangaWorldAdult" || platform === "HentaiSaturn") {
      type = "hentai";
    } else if (!type) {
      if (platform === "MangaWorld" || platform === "MangaDex") {
        type = "manga";
      } else if (platform === "AnimeSaturn" || platform === "AnimeWorld" || platform === "AnimeUnity" || platform === "Crunchyroll") {
        type = "anime";
      } else if (item.season !== null || item.episode !== null) {
        type = "serie";
      } else {
        type = "film";
      }
    }

    // Pulisce eventuali copertine sbagliate salvate da iTunes (mzstatic) su titoli 18+
    let cleanedPoster = item.poster || null;
    if (type === "hentai" && cleanedPoster) {
      const pL = cleanedPoster.toLowerCase();
      if (pL.includes("mzstatic.com") || pL.includes("itunes.apple.com") || pL.includes("/chapters/")) {
        cleanedPoster = null;
      }
    }

    let ep = item.episode;
    if (typeof ep !== "number" || isNaN(ep)) ep = null;
    let season = item.season || (type === "serie" ? 1 : null);

    // REGOLA RIGOROSA:
    // Elimina categoricamente schede anime, manga o serie senza episodio (a meno che non siano film o inserite a mano)
    if (!item.manual && type !== "film" && (ep === null || ep === undefined || isNaN(ep))) {
      continue;
    }
    // Elimina se l'etichetta è rimasta "Scheda Anime", "Scheda Manga", "Scheda Serie"
    if (!item.manual && (item.episodeLabel === "Scheda Anime" || item.episodeLabel === "Scheda Manga" || item.episodeLabel === "Scheda Serie")) {
      continue;
    }
    // Elimina se l'URL registrato era la scheda info (es. /anime/ su AnimeSaturn senza /ep-)
    if (!item.manual && item.lastUrl) {
      const uL = item.lastUrl.toLowerCase();
      if (uL.includes("animesaturn") && uL.includes("/anime/") && !uL.includes("/ep-") && !uL.includes("/ep/")) continue;
      if (uL.includes("mangaworld") && !uL.includes("/read/")) continue;
      if (uL.includes("animeworld") && !uL.includes("/play/")) continue;
    }

    const totalEp = (type !== "film" && type !== "hentai") ? (item.totalEpisodes || getKnownTotalEpisodes(cleanT) || null) : null;

    let platformIcon = item.platformIcon;
    if (!platformIcon) {
      if (type === "hentai") platformIcon = "🔞";
      else if (type === "manga") platformIcon = "📖";
      else if (type === "anime") platformIcon = "⛩️";
      else if (type === "serie") platformIcon = "📺";
      else platformIcon = "🎬";
    }

    if (!merged[key]) {
      let status = item.status || "in_corso";
      if (type !== "film" && ep && totalEp && ep >= totalEp) {
        status = "completato";
      }

      let label = "";
      if (type === "film") {
        label = status === "completato" ? "Film Visto" : "Film da vedere";
      } else if (type === "manga" || type === "hentai") {
        const volPart = season ? `Vol. ${season} • ` : "";
        label = ep ? `${volPart}Capitolo ${ep}` : (totalEp ? `Da iniziare • Tot. ${totalEp} cap.` : "Da iniziare");
      } else if (type === "serie" && season && ep) {
        label = totalEp ? `Stagione ${season} • Ep. ${ep} di ${totalEp}` : `Stagione ${season} • Episodio ${ep}`;
      } else if (ep) {
        label = totalEp ? `Episodio ${ep} di ${totalEp}` : `Episodio ${ep}`;
      } else {
        label = totalEp ? `Da iniziare • Tot. ${totalEp} ep.` : "Da iniziare";
      }

      merged[key] = {
        key,
        title: cleanT,
        platform,
        platformIcon,
        type,
        season,
        episode: ep,
        totalEpisodes: totalEp,
        episodeLabel: label,
        lastUrl: item.lastUrl || item.url || "#",
        lastVisit: item.lastVisit || Date.now(),
        addedAt: item.addedAt || item.lastVisit || Date.now(),
        completedAt: item.completedAt || (status === "completato" ? (item.lastVisit || Date.now()) : null),
        status,
        poster: cleanedPoster,
        manual: !!item.manual,
        rating: (typeof item.rating === "number" && !isNaN(item.rating)) ? item.rating : null,
        notes: typeof item.notes === "string" ? item.notes : "",
        favorite: !!item.favorite,
        releaseDay: typeof item.releaseDay === "string" ? item.releaseDay : "",
        tags: Array.isArray(item.tags) ? item.tags.map(t => String(t).trim()).filter(Boolean) : []
      };
    } else {
      const existing = merged[key];

      // Se uno dei due era inserito a mano, preserva il flag manual
      if (item.manual) existing.manual = true;
      if (item.favorite) existing.favorite = true;
      if (typeof item.rating === "number" && !isNaN(item.rating) && existing.rating === null) {
        existing.rating = item.rating;
      }
      if (item.notes && !existing.notes) existing.notes = item.notes;
      if (item.releaseDay && !existing.releaseDay) existing.releaseDay = item.releaseDay;
      if (Array.isArray(item.tags) && item.tags.length) {
        existing.tags = Array.from(new Set([...(existing.tags || []), ...item.tags.map(t => String(t).trim()).filter(Boolean)]));
      }
      if (item.addedAt && (!existing.addedAt || item.addedAt < existing.addedAt)) {
        existing.addedAt = item.addedAt;
      }
      if (item.completedAt && !existing.completedAt) {
        existing.completedAt = item.completedAt;
      }

      // Mantieni sempre il titolo più pulito
      if (cleanT && cleanT.length < existing.title.length) {
        existing.title = cleanT;
      }

      // Se una visita ha rilevato episodi o stagioni, aggiorna tipologia se mancante
      if (existing.type === "anime" && type === "manga") {
        existing.type = "manga";
        existing.platformIcon = "📖";
      } else if (existing.type === "film" && (type === "serie" || item.season || item.episode)) {
        existing.type = "serie";
        existing.platformIcon = "📺";
      }

      if (ep !== null && ep !== undefined) {
        if (existing.episode === null || existing.episode === undefined || ep > existing.episode) {
          existing.episode = ep;
          existing.season = season || existing.season;
          if (item.lastUrl && item.lastUrl !== "#") existing.lastUrl = item.lastUrl;
        }
      }

      if (totalEp && !existing.totalEpisodes) {
        existing.totalEpisodes = totalEp;
      }

      if (existing.type !== "film" && existing.episode && existing.totalEpisodes && existing.episode >= existing.totalEpisodes) {
        existing.status = "completato";
      } else if (item.status === "completato") {
        existing.status = "completato";
      }

      existing.lastVisit = Math.max(existing.lastVisit || 0, item.lastVisit || 0);

      if (!existing.poster && cleanedPoster) {
        existing.poster = cleanedPoster;
      }

      if (existing.type === "film") {
        existing.episodeLabel = existing.status === "completato" ? "Film Visto" : "Film da vedere";
      } else if (existing.type === "manga" || existing.type === "hentai") {
        const volPart = existing.season ? `Vol. ${existing.season} • ` : "";
        existing.episodeLabel = existing.episode ? `${volPart}Capitolo ${existing.episode}` : "Da iniziare";
      } else if (existing.season && existing.episode && existing.type === "serie") {
        existing.episodeLabel = existing.totalEpisodes ? `Stagione ${existing.season} • Ep. ${existing.episode} di ${existing.totalEpisodes}` : `Stagione ${existing.season} • Episodio ${existing.episode}`;
      } else if (existing.episode) {
        existing.episodeLabel = existing.totalEpisodes ? `Episodio ${existing.episode} di ${existing.totalEpisodes}` : `Episodio ${existing.episode}`;
      }
    }
  }

  return merged;
}

document.addEventListener("DOMContentLoaded", () => {
  const btnSyncHistory = document.getElementById("btnSyncHistory");
  const btnAddManual = document.getElementById("btnAddManual");
  const btnExport = document.getElementById("btnExport");
  const btnImport = document.getElementById("btnImport");
  const fileImportInput = document.getElementById("fileImportInput");
  const searchInput = document.getElementById("searchInput");
  const filterTabs = document.getElementById("filterTabs");
  const sortSelect = document.getElementById("sortSelect");
  const cardsGrid = document.getElementById("cardsGrid");
  const emptyState = document.getElementById("emptyState");
  const toastNotification = document.getElementById("toastNotification");

  // Modal
  const editModal = document.getElementById("editModal");
  const modalClose = document.getElementById("modalClose");
  const btnCancelEdit = document.getElementById("btnCancelEdit");
  const editForm = document.getElementById("editForm");
  const formType = document.getElementById("formType");
  const seasonEpisodeRow = document.getElementById("seasonEpisodeRow");
  const formTitle = document.getElementById("formTitle");
  const formPoster = document.getElementById("formPoster");
  const btnAutoFetchPoster = document.getElementById("btnAutoFetchPoster");
  const posterPreviewImg = document.getElementById("posterPreviewImg");
  const posterPreviewPlaceholder = document.getElementById("posterPreviewPlaceholder");

  // Elementi Sezione Nascosta (18+)
  const btnSecretToggle = document.getElementById("btnSecretToggle");
  const secretLockIcon = document.getElementById("secretLockIcon");
  const secretSectionBanner = document.getElementById("secretSectionBanner");
  const secretCountBadge = document.getElementById("secretCountBadge");
  const btnLockSecret = document.getElementById("btnLockSecret");
  const btnSetSecretPin = document.getElementById("btnSetSecretPin");
  const secretPinBtnLabel = document.getElementById("secretPinBtnLabel");
  const secretPinModal = document.getElementById("secretPinModal");
  const secretPinModalTitle = document.getElementById("secretPinModalTitle");
  const secretPinModalDesc = document.getElementById("secretPinModalDesc");
  const secretPinForm = document.getElementById("secretPinForm");
  const secretPinInput = document.getElementById("secretPinInput");
  const secretPinClose = document.getElementById("secretPinClose");
  const btnCancelSecretPin = document.getElementById("btnCancelSecretPin");
  const btnSubmitSecretPin = document.getElementById("btnSubmitSecretPin");
  const btnRemoveSecretPin = document.getElementById("btnRemoveSecretPin");

  // Carica eventuale PIN salvato
  chrome.storage.local.get(["secretPin"], (res) => {
    secretPin = res && res.secretPin ? String(res.secretPin) : "";
    updateSecretUI();
  });

  function updateSecretUI() {
    document.body.classList.toggle("secret-mode", isSecretUnlocked);
    if (secretLockIcon) secretLockIcon.textContent = isSecretUnlocked ? "🔓" : "🔒";
    if (btnSecretToggle) btnSecretToggle.classList.toggle("is-unlocked", isSecretUnlocked);
    if (secretSectionBanner) secretSectionBanner.classList.toggle("hidden", !isSecretUnlocked);
    if (secretPinBtnLabel) secretPinBtnLabel.textContent = secretPin ? "Cambia PIN" : "Imposta PIN";

    // Mostra le opzioni 18+ nel modal solo quando la sezione nascosta è sbloccata
    document.querySelectorAll(".secret-only-opt").forEach(opt => {
      opt.hidden = !isSecretUnlocked;
    });

    const hiddenCount = allItems.filter(i => i.type === "hentai").length;
    if (secretCountBadge) {
      secretCountBadge.textContent = `${hiddenCount} ${hiddenCount === 1 ? "titolo" : "titoli"}`;
    }
  }

  function enterSecretSection() {
    isSecretUnlocked = true;
    activeFilter = "hentai";
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    updateSecretUI();
    updateStats();
    renderCards();
    showToast("🔓 Sezione nascosta sbloccata.");
  }

  function lockSecretSection() {
    isSecretUnlocked = false;
    if (activeFilter === "hentai") {
      activeFilter = "in_corso";
      document.querySelectorAll(".tab-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.filter === "in_corso");
      });
    }
    updateSecretUI();
    updateStats();
    renderCards();
    showToast("🔒 Sezione nascosta bloccata.");
  }

  function openPinModal(mode) {
    secretPinMode = mode;
    secretPinInput.value = "";
    if (mode === "unlock") {
      secretPinModalTitle.textContent = "🔒 Area Riservata";
      secretPinModalDesc.textContent = "Inserisci il PIN per aprire la sezione nascosta.";
      btnSubmitSecretPin.textContent = "Sblocca";
      btnRemoveSecretPin.classList.add("hidden");
    } else {
      secretPinModalTitle.textContent = secretPin ? "🔑 Cambia PIN" : "🔑 Imposta PIN";
      secretPinModalDesc.textContent = "Scegli un PIN per proteggere la sezione nascosta (opzionale).";
      btnSubmitSecretPin.textContent = "Salva PIN";
      btnRemoveSecretPin.classList.toggle("hidden", !secretPin);
    }
    secretPinModal.classList.remove("hidden");
    setTimeout(() => secretPinInput.focus(), 50);
  }

  function closePinModal() {
    secretPinModal.classList.add("hidden");
    secretPinInput.value = "";
  }

  function handleSecretToggle() {
    if (isSecretUnlocked) {
      lockSecretSection();
    } else if (secretPin) {
      openPinModal("unlock");
    } else {
      enterSecretSection();
    }
  }

  if (btnSecretToggle) btnSecretToggle.addEventListener("click", handleSecretToggle);
  if (btnLockSecret) btnLockSecret.addEventListener("click", lockSecretSection);
  if (btnSetSecretPin) btnSetSecretPin.addEventListener("click", () => openPinModal("set"));
  if (secretPinClose) secretPinClose.addEventListener("click", closePinModal);
  if (btnCancelSecretPin) btnCancelSecretPin.addEventListener("click", closePinModal);

  if (btnRemoveSecretPin) {
    btnRemoveSecretPin.addEventListener("click", async () => {
      secretPin = "";
      await new Promise(r => chrome.storage.local.remove(["secretPin"], r));
      closePinModal();
      updateSecretUI();
      showToast("PIN rimosso dalla sezione nascosta.");
    });
  }

  if (secretPinForm) {
    secretPinForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = secretPinInput.value.trim();
      if (secretPinMode === "unlock") {
        if (val === secretPin) {
          closePinModal();
          enterSecretSection();
        } else {
          showToast("⚠️ PIN errato!");
          secretPinInput.select();
        }
      } else {
        if (!val) {
          showToast("⚠️ Inserisci un PIN valido.");
          return;
        }
        secretPin = val;
        await new Promise(r => chrome.storage.local.set({ secretPin }, r));
        closePinModal();
        updateSecretUI();
        showToast("🔑 PIN salvato con successo!");
      }
    });
  }

  // Scorciatoia da tastiera: Ctrl + Shift + H
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "h") {
      e.preventDefault();
      handleSecretToggle();
    }
    if (e.key === "Escape") {
      const sModal = document.getElementById("statsModal");
      const bModal = document.getElementById("backupModal");
      if (sModal && !sModal.classList.contains("hidden")) sModal.classList.add("hidden");
      if (bModal && !bModal.classList.contains("hidden")) bModal.classList.add("hidden");
    }
  });

  // Auto-blocco della sezione 18+ quando cambi scheda o dopo 5 minuti di inattività
  function resetSecretInactivityTimer() {
    if (secretInactivityTimer) {
      clearTimeout(secretInactivityTimer);
      secretInactivityTimer = null;
    }
    if (isSecretUnlocked) {
      secretInactivityTimer = setTimeout(() => {
        if (isSecretUnlocked) {
          lockSecretSection();
          showToast("🔒 Sezione nascosta bloccata per inattività.");
        }
      }, SECRET_AUTOLOCK_MS);
    }
  }

  ["click", "keydown", "mousemove", "scroll"].forEach(evtName => {
    document.addEventListener(evtName, resetSecretInactivityTimer, { passive: true });
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && isSecretUnlocked) {
      lockSecretSection();
    }
  });

  // Aggiorna l'anteprima visiva della locandina nel modal
  function updatePosterPreview(url) {
    if (url && (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:image/"))) {
      posterPreviewImg.src = url;
      posterPreviewImg.style.display = "block";
      posterPreviewPlaceholder.style.display = "none";
    } else {
      posterPreviewImg.src = "";
      posterPreviewImg.style.display = "none";
      posterPreviewPlaceholder.style.display = "block";
    }
  }

  // Listener input poster per aggiornare anteprima in tempo reale
  formPoster.addEventListener("input", (e) => {
    updatePosterPreview(e.target.value.trim());
  });

  // Tasto "Cerca Locandina" automatica
  btnAutoFetchPoster.addEventListener("click", async () => {
    const rawT = formTitle.value.trim();
    const streamUrl = document.getElementById("formUrl").value.trim();
    if (!rawT && !streamUrl) {
      showToast("⚠️ Inserisci il titolo o il link dello streaming!");
      formTitle.focus();
      return;
    }
    const curType = formType.value;
    btnAutoFetchPoster.disabled = true;
    btnAutoFetchPoster.textContent = "⏳ Cerco...";

    try {
      // Auto-compila totale episodi se noto
      if (rawT) {
        const knownEp = getKnownTotalEpisodes(rawT);
        const inputTotalEp = document.getElementById("formTotalEpisodes");
        if (knownEp && (!inputTotalEp.value || inputTotalEp.value === "0")) {
          inputTotalEp.value = knownEp;
        }
      }

      const foundPoster = await fetchPosterForTitle(rawT, curType, streamUrl);
      if (foundPoster) {
        formPoster.value = foundPoster;
        updatePosterPreview(foundPoster);
        showToast("✅ Locandina trovata con successo!");
      } else {
        showToast("Nessuna locandina trovata in automatico. Incolla l'URL a mano se vuoi.");
      }
    } catch (err) {
      showToast("Errore durante la ricerca.");
    } finally {
      btnAutoFetchPoster.disabled = false;
      btnAutoFetchPoster.textContent = "🔍 Cerca Locandina";
    }
  });

  // Se l'utente inserisce o incolla un link di streaming, cerca subito la copertina lì!
  const formUrlInput = document.getElementById("formUrl");
  formUrlInput.addEventListener("blur", async () => {
    const streamUrl = formUrlInput.value.trim();
    if (streamUrl && streamUrl !== "#") {
      if (!formTitle.value.trim()) {
        const parsed = parseWatchItem(streamUrl, "");
        if (parsed && parsed.title) {
          formTitle.value = parsed.title;
          if (parsed.type) {
            formType.value = parsed.type;
            adjustFormForType(parsed.type);
          }
          if (parsed.episode) {
            document.getElementById("formEpisode").value = parsed.episode;
          }
        }
      }
      if (!formPoster.value.trim()) {
        try {
          const posterFromStream = await extractPosterFromStreamingUrl(streamUrl);
          if (posterFromStream) {
            formPoster.value = posterFromStream;
            updatePosterPreview(posterFromStream);
            showToast("🖼️ Copertina rilevata dal link dello streaming!");
          }
        } catch (e) {}
      }
    }
  });

  // Quando l'utente finisce di digitare il titolo, se totale episodi è noto lo autocompila
  formTitle.addEventListener("blur", () => {
    const rawT = formTitle.value.trim();
    if (rawT) {
      const knownEp = getKnownTotalEpisodes(rawT);
      const inputTotalEp = document.getElementById("formTotalEpisodes");
      if (knownEp && (!inputTotalEp.value || inputTotalEp.value === "0")) {
        inputTotalEp.value = knownEp;
      }
    }
  });

  const formPlatform = document.getElementById("formPlatform");
  const formSeasonGroup = document.getElementById("formSeason") ? document.getElementById("formSeason").closest(".form-group") : null;
  const labelEpisode = document.querySelector("label[for='formEpisode']");
  const labelTotalEpisodes = document.querySelector("label[for='formTotalEpisodes']");

  function adjustFormForType(curType) {
    if (curType === "film") {
      seasonEpisodeRow.style.display = "none";
    } else if (curType === "manga" || curType === "hentai") {
      seasonEpisodeRow.style.display = "flex";
      if (formSeasonGroup) formSeasonGroup.style.display = "none";
      if (labelEpisode) labelEpisode.textContent = "Capitolo Letto";
      if (labelTotalEpisodes) labelTotalEpisodes.textContent = "Totale Capitoli (se noto)";
      document.getElementById("formEpisode").placeholder = "Es. 15";
    } else {
      seasonEpisodeRow.style.display = "flex";
      if (formSeasonGroup) formSeasonGroup.style.display = "block";
      if (labelEpisode) labelEpisode.textContent = "Episodio Visto";
      if (labelTotalEpisodes) labelTotalEpisodes.textContent = "Totale Episodi";
      document.getElementById("formEpisode").placeholder = "Es. 7";
    }
  }

  // Cambio tipo
  formType.addEventListener("change", () => {
    adjustFormForType(formType.value);
  });

  // Se seleziona MangaWorld o MangaDex, imposta tipologia Manga in automatico
  formPlatform.addEventListener("change", () => {
    if (formPlatform.value === "MangaWorld" || formPlatform.value === "MangaDex") {
      formType.value = "manga";
      adjustFormForType("manga");
    }
  });

  loadAllData();

  // ===== REPORT SINCRONIZZAZIONE CRONOLOGIA CON SCELTA INTERATTIVA =====
  const syncReportModal = document.getElementById("syncReportModal");
  const syncReportClose = document.getElementById("syncReportClose");
  const btnCancelSyncReport = document.getElementById("btnCancelSyncReport");
  const btnConfirmSyncReport = document.getElementById("btnConfirmSyncReport");
  const syncReportList = document.getElementById("syncReportList");
  const syncReportCountBadge = document.getElementById("syncReportCountBadge");
  const btnSelectAllSync = document.getElementById("btnSelectAllSync");
  const btnDeselectAllSync = document.getElementById("btnDeselectAllSync");

  let scanCandidates = [];
  let userIgnoredKeys = {};

  syncReportClose.addEventListener("click", () => syncReportModal.classList.add("hidden"));
  btnCancelSyncReport.addEventListener("click", () => syncReportModal.classList.add("hidden"));

  // Scansione cronologia Chrome su tutti i siti e raggruppamento candidati
  async function performHistoryScan(daysBack = 365) {
    const startTime = Date.now() - (daysBack * 24 * 60 * 60 * 1000);
    const queries = [
      "animesaturn", "streamingcommunity", "streaming-community", 
      "animeworld", "animeunity", "mangaworld", "mangadex",
      "cb01", "cineblog", "altadefinizione", "tantifilm", 
      "eurostreaming", "guardaserie", "geniodellostreaming", "filmsenzalimiti",
      "crunchyroll", "netflix", "primevideo", "disneyplus", "raiplay"
    ];
    let allHistory = [];

    for (const q of queries) {
      const res = await new Promise(resolve => {
        chrome.history.search({ text: q, startTime: startTime, maxResults: 5000 }, resolve);
      });
      if (res && res.length) {
        allHistory = allHistory.concat(res);
      }
    }

    const seen = new Set();
    const unique = [];
    for (const item of allHistory) {
      if (!seen.has(item.url)) {
        seen.add(item.url);
        unique.push(item);
      }
    }

    unique.sort((a, b) => (a.lastVisitTime || 0) - (b.lastVisitTime || 0));

    const store = await new Promise(resolve => chrome.storage.local.get(["watchlist", "ignoredItems"], resolve));
    const watchlist = store.watchlist || {};
    userIgnoredKeys = store.ignoredItems || {};

    const aggregated = {};

    for (const visit of unique) {
      const parsed = parseWatchItem(visit.url, visit.title);
      if (parsed && parsed.title) {
        const cleanT = cleanTitle(parsed.title);
        if (isJunkTitle(cleanT, parsed.url)) continue;
        if (/^[a-f0-9]{12,}$/i.test(cleanT) || /^[0-9a-f_-]{16,}$/i.test(cleanT)) continue;
        if (parsed.type !== "film" && (parsed.episode === null || parsed.episode === undefined || isNaN(parsed.episode))) continue;
        if (parsed.episodeLabel && parsed.episodeLabel.includes("Scheda")) continue;

        const key = normalizeTitleKey(parsed.platform, cleanT);
        const existing = watchlist[key];

        let ep = parsed.episode;
        let season = parsed.season;
        let type = parsed.type;
        let totalEp = (type !== "film" && type !== "manga") ? (parsed.totalEpisodes || getKnownTotalEpisodes(cleanT) || (existing ? existing.totalEpisodes : null)) : null;

        if (aggregated[key]) {
          const item = aggregated[key];
          if (ep !== null && (item.episode === null || ep >= item.episode)) {
            item.episode = ep;
            item.season = season || item.season;
            item.lastUrl = parsed.url;
          }
          item.lastVisit = Math.max(visit.lastVisitTime || 0, item.lastVisit || 0);
        } else {
          aggregated[key] = {
            key,
            title: cleanT,
            platform: parsed.platform,
            platformIcon: parsed.platformIcon,
            type,
            season,
            episode: ep,
            totalEpisodes: totalEp,
            lastUrl: parsed.url,
            lastVisit: visit.lastVisitTime || Date.now(),
            status: "in_corso",
            poster: null,
            isExisting: !!existing
          };
        }
      }
    }

    return Object.values(aggregated);
  }

  // Mostra il Report interattivo prima del salvataggio
  function openSyncReportModal(candidates) {
    scanCandidates = candidates;
    syncReportList.innerHTML = "";

    if (candidates.length === 0) {
      showToast("Nessun nuovo titolo rilevato nella cronologia.");
      return;
    }

    syncReportCountBadge.textContent = `${candidates.length} titoli trovati`;

    candidates.forEach((cand, idx) => {
      const itemEl = document.createElement("div");
      itemEl.className = "sync-report-item";
      itemEl.id = `cand-item-${idx}`;

      const isIgnored = !!userIgnoredKeys[cand.key];
      if (isIgnored) itemEl.classList.add("is-ignored");

      // Checkbox
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.className = "sync-report-checkbox";
      chk.checked = !isIgnored;
      chk.dataset.idx = idx;
      chk.addEventListener("change", updateReportSelectedCount);

      // Icona
      const icon = document.createElement("span");
      icon.className = "sync-report-icon";
      icon.textContent = cand.platformIcon || (cand.type === "manga" ? "📖" : (cand.type === "anime" ? "⛩️" : "🎬"));

      // Info
      const info = document.createElement("div");
      info.className = "sync-report-info";

      const name = document.createElement("div");
      name.className = "sync-report-name";
      name.textContent = cand.title;

      const meta = document.createElement("div");
      meta.className = "sync-report-meta";

      let progText = "In corso";
      if (cand.type === "film") {
        progText = "🎬 Film";
      } else if (cand.type === "manga" && cand.episode) {
        progText = `📖 Capitolo ${cand.episode}`;
      } else if (cand.season && cand.episode) {
        progText = `Stagione ${cand.season} • Ep. ${cand.episode}`;
      } else if (cand.episode) {
        progText = `Episodio ${cand.episode}`;
      }

      meta.innerHTML = `
        <span class="sync-report-progress">${escapeHtml(progText)}</span>
        <span>•</span>
        <span>${escapeHtml(cand.platform)}</span>
        <span>•</span>
        <span>${escapeHtml(formatDate(cand.lastVisit))}</span>
        ${cand.isExisting ? '<span style="color:#a78bfa;">(Già in lista)</span>' : '<span style="color:#34d399;">(Nuovo)</span>'}
      `;

      info.appendChild(name);
      info.appendChild(meta);

      // Tasto Ignora per sempre
      const btnIgnore = document.createElement("button");
      btnIgnore.type = "button";
      btnIgnore.className = `btn-ignore-forever ${isIgnored ? "is-active" : ""}`;
      btnIgnore.textContent = isIgnored ? "Ripristina" : "🚫 Ignora";
      btnIgnore.title = isIgnored ? "Ricomincia a tracciare questo titolo" : "Ignora questo titolo anche nelle prossime scansioni";

      btnIgnore.addEventListener("click", () => {
        const currentlyIgnored = !userIgnoredKeys[cand.key];
        userIgnoredKeys[cand.key] = currentlyIgnored;
        
        if (currentlyIgnored) {
          btnIgnore.textContent = "Ripristina";
          btnIgnore.classList.add("is-active");
          chk.checked = false;
          itemEl.classList.add("is-ignored");
        } else {
          delete userIgnoredKeys[cand.key];
          btnIgnore.textContent = "🚫 Ignora";
          btnIgnore.classList.remove("is-active");
          chk.checked = true;
          itemEl.classList.remove("is-ignored");
        }
        updateReportSelectedCount();
      });

      itemEl.appendChild(chk);
      itemEl.appendChild(icon);
      itemEl.appendChild(info);
      itemEl.appendChild(btnIgnore);
      syncReportList.appendChild(itemEl);
    });

    updateReportSelectedCount();
    syncReportModal.classList.remove("hidden");
  }

  function updateReportSelectedCount() {
    const checkedBoxes = syncReportList.querySelectorAll(".sync-report-checkbox:checked");
    btnConfirmSyncReport.textContent = `💾 Recupera Selezionati (${checkedBoxes.length})`;
    btnConfirmSyncReport.disabled = checkedBoxes.length === 0;
  }

  btnSelectAllSync.addEventListener("click", () => {
    syncReportList.querySelectorAll(".sync-report-checkbox").forEach(c => {
      c.checked = true;
      const idx = c.dataset.idx;
      if (scanCandidates[idx]) delete userIgnoredKeys[scanCandidates[idx].key];
      const itemEl = document.getElementById(`cand-item-${idx}`);
      if (itemEl) {
        itemEl.classList.remove("is-ignored");
        const ignBtn = itemEl.querySelector(".btn-ignore-forever");
        if (ignBtn) { ignBtn.textContent = "🚫 Ignora"; ignBtn.classList.remove("is-active"); }
      }
    });
    updateReportSelectedCount();
  });

  btnDeselectAllSync.addEventListener("click", () => {
    syncReportList.querySelectorAll(".sync-report-checkbox").forEach(c => {
      c.checked = false;
    });
    updateReportSelectedCount();
  });

  // Conferma e salva gli elementi scelti
  btnConfirmSyncReport.addEventListener("click", async () => {
    const checkedBoxes = Array.from(syncReportList.querySelectorAll(".sync-report-checkbox:checked"));
    const selectedIndices = new Set(checkedBoxes.map(c => parseInt(c.dataset.idx, 10)));

    btnConfirmSyncReport.disabled = true;
    btnConfirmSyncReport.textContent = "⏳ Salvataggio...";

    const store = await new Promise(resolve => chrome.storage.local.get(["watchlist"], resolve));
    let watchlist = store.watchlist || {};

    let savedCount = 0;
    scanCandidates.forEach((cand, idx) => {
      if (selectedIndices.has(idx)) {
        savedCount++;
        const existing = watchlist[cand.key];
        if (existing) {
          if (cand.episode !== null && (existing.episode === null || cand.episode > existing.episode)) {
            existing.episode = cand.episode;
            existing.season = cand.season || existing.season;
            existing.lastUrl = cand.lastUrl;
          }
          if (cand.totalEpisodes && !existing.totalEpisodes) existing.totalEpisodes = cand.totalEpisodes;
          existing.lastVisit = Math.max(cand.lastVisit || 0, existing.lastVisit || 0);
          watchlist[cand.key] = existing;
        } else {
          watchlist[cand.key] = cand;
        }
      } else {
        // Se deselezionato, memorizza la scelta di ignorarlo per le prossime volte
        userIgnoredKeys[cand.key] = true;
      }
    });

    const cleaned = cleanupAndMergeWatchlist(watchlist);
    await new Promise(resolve => chrome.storage.local.set({ 
      watchlist: cleaned,
      ignoredItems: userIgnoredKeys
    }, resolve));

    syncReportModal.classList.add("hidden");
    btnConfirmSyncReport.disabled = false;
    showToast(`✨ ${savedCount} titoli recuperati! Scelte memorizzate per il futuro.`);
    loadAllData();
  });

  // Click su Scansiona Cronologia (da Impostazioni — richiede permesso opzionale "history")
  btnSyncHistory.addEventListener("click", async () => {
    const sM = document.getElementById("settingsModal");
    if (sM) sM.classList.add("hidden");
    try {
      const hasHistory = await new Promise(r => chrome.permissions.contains({ permissions: ["history"] }, r));
      if (!hasHistory) {
        const granted = await new Promise(r => chrome.permissions.request({ permissions: ["history"] }, r));
        if (!granted) {
          showToast("Permesso cronologia non concesso.");
          return;
        }
      }
    } catch (e) {}

    btnSyncHistory.disabled = true;
    btnSyncHistory.innerHTML = `<span class="btn-icon">⏳</span> Scansione in corso...`;
    showToast("Scansione della cronologia per Anime, Manga, Serie e Film...");

    try {
      const candidates = await performHistoryScan(365);
      btnSyncHistory.disabled = false;
      btnSyncHistory.innerHTML = `<span class="btn-icon">🔄</span> Sincronizza Cronologia Chrome`;
      openSyncReportModal(candidates);
    } catch (err) {
      console.error(err);
      btnSyncHistory.disabled = false;
      btnSyncHistory.innerHTML = `<span class="btn-icon">🔄</span> Sincronizza Cronologia Chrome`;
      showToast("Scansione completata.");
    }
  });

  const btnClearSearch = document.getElementById("btnClearSearch");

  searchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.toLowerCase().trim();
    if (btnClearSearch) {
      btnClearSearch.classList.toggle("hidden", !searchQuery);
    }
    renderCards();
  });

  if (btnClearSearch) {
    btnClearSearch.addEventListener("click", () => {
      searchInput.value = "";
      searchQuery = "";
      btnClearSearch.classList.add("hidden");
      renderCards();
      searchInput.focus();
    });
  }

  // Clic sulle Statistiche per filtrare velocemente
  document.querySelectorAll(".clickable-stat").forEach(statCard => {
    statCard.addEventListener("click", () => {
      const f = statCard.dataset.statFilter;
      if (f) {
        activeFilter = f;
        document.querySelectorAll(".tab-btn").forEach(b => {
          b.classList.toggle("active", b.dataset.filter === f);
        });
        updateStats();
        renderCards();
      }
    });
  });

  // Filtri Tab
  filterTabs.addEventListener("click", (e) => {
    if (e.target.classList.contains("tab-btn")) {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      e.target.classList.add("active");
      activeFilter = e.target.dataset.filter;
      updateStats();
      renderCards();
    }
  });

  sortSelect.addEventListener("change", (e) => {
    currentSort = e.target.value;
    renderCards();
  });

  // Toggle Vista Griglia / Lista
  const btnViewGrid = document.getElementById("btnViewGrid");
  const btnViewList = document.getElementById("btnViewList");

  // Applica vista salvata all'avvio
  if (currentView === "list") {
    btnViewList.classList.add("active");
    btnViewGrid.classList.remove("active");
    cardsGrid.classList.add("list-view");
  }

  btnViewGrid.addEventListener("click", () => {
    currentView = "grid";
    localStorage.setItem("wt_view", "grid");
    btnViewGrid.classList.add("active");
    btnViewList.classList.remove("active");
    cardsGrid.classList.remove("list-view");
    renderCards();
  });

  btnViewList.addEventListener("click", () => {
    currentView = "list";
    localStorage.setItem("wt_view", "list");
    btnViewList.classList.add("active");
    btnViewGrid.classList.remove("active");
    cardsGrid.classList.add("list-view");
    renderCards();
  });

  // Filtro per piattaforma
  const platformFilterEl = document.getElementById("platformFilter");
  if (platformFilterEl) {
    platformFilterEl.addEventListener("change", (e) => {
      currentPlatformFilter = e.target.value;
      renderCards();
    });
  }

  // ===== RIPARA COPERTINE MANCANTI =====
  const btnRepairCovers = document.getElementById("btnRepairCovers");
  if (btnRepairCovers) {
    btnRepairCovers.addEventListener("click", async () => {
      const pool = activeFilter === "hentai" && isSecretUnlocked
        ? allItems.filter(i => i.type === "hentai")
        : allItems.filter(i => i.type !== "hentai");
      const missing = pool.filter(i => !i.poster);
      if (missing.length === 0) {
        showToast("✅ Tutte le copertine sono già presenti!");
        return;
      }

      btnRepairCovers.disabled = true;
      const origHtml = btnRepairCovers.innerHTML;
      btnRepairCovers.innerHTML = `<span>⏳ 0/${missing.length}</span>`;

      const store = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
      const watchlist = store.watchlist || {};
      let fixed = 0;

      for (let i = 0; i < missing.length; i++) {
        const it = missing[i];
        btnRepairCovers.innerHTML = `<span>⏳ ${i + 1}/${missing.length}</span>`;
        try {
          const found = await fetchPosterForTitle(it.title, it.type, it.lastUrl);
          if (found && watchlist[it.key]) {
            watchlist[it.key].poster = found;
            fixed++;
          }
        } catch (err) {}
      }

      if (fixed > 0) {
        await new Promise(res => chrome.storage.local.set({ watchlist }, res));
        loadAllData();
      }
      btnRepairCovers.disabled = false;
      btnRepairCovers.innerHTML = origHtml;
      showToast(fixed > 0 ? `🖼️ Riparate ${fixed} copertine su ${missing.length}!` : "Nessuna nuova copertina trovata.");
    });
  }

  // ===== MODAL STATISTICHE (ESCLUDE SEMPRE 18+) =====
  const btnStats = document.getElementById("btnStats");
  const statsModal = document.getElementById("statsModal");
  const statsModalClose = document.getElementById("statsModalClose");
  const statsModalBody = document.getElementById("statsModalBody");

  function openStatsModal() {
    if (!statsModal || !statsModalBody) return;
    const pub = allItems.filter(i => i.type !== "hentai");

    const totalEpisodes = pub
      .filter(i => i.type === "anime" || i.type === "serie")
      .reduce((sum, i) => sum + (Number(i.episode) || 0), 0);
    const totalChapters = pub
      .filter(i => i.type === "manga")
      .reduce((sum, i) => sum + (Number(i.episode) || 0), 0);
    const filmsWatched = pub.filter(i => i.type === "film" && i.status === "completato").length;
    const completedCount = pub.filter(i => i.status === "completato").length;
    const favCount = pub.filter(i => i.favorite).length;

    const rated = pub.filter(i => typeof i.rating === "number" && !isNaN(i.rating));
    const avgRating = rated.length ? (rated.reduce((s, i) => s + i.rating, 0) / rated.length).toFixed(1) : "-";

    // Distribuzione per piattaforma
    const platCounts = {};
    pub.forEach(i => {
      const p = i.platform || "Altro";
      platCounts[p] = (platCounts[p] || 0) + 1;
    });
    const platEntries = Object.entries(platCounts).sort((a, b) => b[1] - a[1]);
    const maxPlat = platEntries.length ? platEntries[0][1] : 1;

    // Completati per mese (ultimi 6 mesi con dati)
    const monthCounts = {};
    pub.filter(i => i.status === "completato").forEach(i => {
      const d = new Date(i.completedAt || i.lastVisit || Date.now());
      const label = d.toLocaleDateString("it-IT", { month: "short", year: "numeric" });
      monthCounts[label] = (monthCounts[label] || 0) + 1;
    });
    const monthEntries = Object.entries(monthCounts).slice(-6);
    const maxMonth = monthEntries.length ? Math.max(...monthEntries.map(m => m[1])) : 1;

    const platBarsHtml = platEntries.length
      ? platEntries.map(([name, count]) => `
          <div class="stats-bar-row">
            <span>${escapeHtml(name)}</span>
            <div class="stats-bar-track"><div class="stats-bar-fill" style="width:${Math.round((count / maxPlat) * 100)}%"></div></div>
            <span class="stats-bar-count">${count}</span>
          </div>
        `).join("")
      : `<p style="font-size:12px; color:var(--text-secondary);">Nessun dato disponibile.</p>`;

    const monthBarsHtml = monthEntries.length
      ? monthEntries.map(([label, count]) => `
          <div class="stats-bar-row">
            <span>${escapeHtml(label)}</span>
            <div class="stats-bar-track"><div class="stats-bar-fill" style="width:${Math.round((count / maxMonth) * 100)}%"></div></div>
            <span class="stats-bar-count">${count}</span>
          </div>
        `).join("")
      : `<p style="font-size:12px; color:var(--text-secondary);">Nessun titolo completato ancora.</p>`;

    statsModalBody.innerHTML = `
      <div class="stats-summary-grid">
        <div class="stats-summary-card"><span>Episodi visti</span><strong>${totalEpisodes}</strong></div>
        <div class="stats-summary-card"><span>Capitoli letti</span><strong>${totalChapters}</strong></div>
        <div class="stats-summary-card"><span>Film visti</span><strong>${filmsWatched}</strong></div>
        <div class="stats-summary-card"><span>Completati</span><strong>${completedCount}</strong></div>
        <div class="stats-summary-card"><span>Preferiti</span><strong>${favCount}</strong></div>
        <div class="stats-summary-card"><span>Voto medio</span><strong>${avgRating}${avgRating !== "-" ? "/10" : ""}</strong></div>
      </div>
      <div class="stats-section">
        <h4>Distribuzione per piattaforma</h4>
        <div class="stats-bar-list">${platBarsHtml}</div>
      </div>
      <div class="stats-section">
        <h4>Completati per mese</h4>
        <div class="stats-bar-list">${monthBarsHtml}</div>
      </div>
    `;

    statsModal.classList.remove("hidden");
  }

  if (btnStats) btnStats.addEventListener("click", openStatsModal);
  if (statsModalClose) statsModalClose.addEventListener("click", () => statsModal.classList.add("hidden"));
  if (statsModal) statsModal.addEventListener("click", (e) => { if (e.target === statsModal) statsModal.classList.add("hidden"); });

  // ===== MODAL BACKUP & ESPORTAZIONE (JSON / CSV / TXT + OPZIONE 18+) =====
  const backupModal = document.getElementById("backupModal");
  const backupModalClose = document.getElementById("backupModalClose");
  const chkBackupIncludeSecret = document.getElementById("chkBackupIncludeSecret");
  const backupReminderText = document.getElementById("backupReminderText");
  const btnExportJson = document.getElementById("btnExportJson");
  const btnExportCsv = document.getElementById("btnExportCsv");
  const btnExportTxt = document.getElementById("btnExportTxt");

  function triggerDownload(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function getExportItems() {
    const includeSecret = chkBackupIncludeSecret && chkBackupIncludeSecret.checked;
    return includeSecret ? allItems : allItems.filter(i => i.type !== "hentai");
  }

  btnExport.addEventListener("click", async () => {
    const sM = document.getElementById("settingsModal");
    if (sM) sM.classList.add("hidden");
    if (!backupModal) {
      triggerDownload(JSON.stringify(allItems.filter(i => i.type !== "hentai"), null, 2), `watchtracker_backup_${new Date().toISOString().slice(0, 10)}.json`, "application/json");
      return;
    }
    if (chkBackupIncludeSecret) {
      chkBackupIncludeSecret.checked = isSecretUnlocked;
    }
    const res = await new Promise(r => chrome.storage.local.get(["lastBackupAt"], r));
    if (backupReminderText) {
      if (res && res.lastBackupAt) {
        const daysAgo = Math.floor((Date.now() - res.lastBackupAt) / (1000 * 60 * 60 * 24));
        backupReminderText.textContent = daysAgo === 0
          ? "Ultimo backup effettuato oggi."
          : `Ultimo backup effettuato ${daysAgo} ${daysAgo === 1 ? "giorno" : "giorni"} fa.`;
      } else {
        backupReminderText.textContent = "Non hai ancora effettuato un backup da questa dashboard.";
      }
    }
    backupModal.classList.remove("hidden");
  });

  if (backupModalClose) backupModalClose.addEventListener("click", () => backupModal.classList.add("hidden"));
  if (backupModal) backupModal.addEventListener("click", (e) => { if (e.target === backupModal) backupModal.classList.add("hidden"); });

  if (btnExportJson) {
    btnExportJson.addEventListener("click", async () => {
      const items = getExportItems();
      const dateTag = new Date().toISOString().slice(0, 10);
      triggerDownload(JSON.stringify(items, null, 2), `watchtracker_backup_${dateTag}.json`, "application/json;charset=utf-8");
      await new Promise(r => chrome.storage.local.set({ lastBackupAt: Date.now() }, r));
      backupModal.classList.add("hidden");
      showToast(`💾 Backup JSON scaricato (${items.length} titoli)!`);
    });
  }

  if (btnExportCsv) {
    btnExportCsv.addEventListener("click", () => {
      const items = getExportItems();
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const header = ["Titolo", "Tipo", "Piattaforma", "Stato", "Stagione/Vol", "Episodio/Cap", "Totale", "Voto", "Preferito", "Giorno Uscita", "Note", "URL"].join(",");
      const rows = items.map(i => [
        esc(i.title), esc(i.type), esc(i.platform), esc(i.status),
        esc(i.season || ""), esc(i.episode || ""), esc(i.totalEpisodes || ""),
        esc(i.rating || ""), esc(i.favorite ? "Sì" : "No"),
        esc(i.releaseDay || ""), esc(i.notes || ""), esc(i.lastUrl || "")
      ].join(","));
      triggerDownload("\uFEFF" + [header, ...rows].join("\n"), `watchtracker_lista_${new Date().toISOString().slice(0, 10)}.csv`, "text/csv;charset=utf-8");
      backupModal.classList.add("hidden");
      showToast(`📄 Lista CSV esportata (${items.length} titoli)!`);
    });
  }

  if (btnExportTxt) {
    btnExportTxt.addEventListener("click", () => {
      const items = getExportItems();
      const lines = items.map(i => {
        const prog = i.type === "film" ? (i.status === "completato" ? "Visto" : "Da vedere") : `${i.type === "manga" || i.type === "hentai" ? "Cap." : "Ep."} ${i.episode || 0}${i.totalEpisodes ? "/" + i.totalEpisodes : ""}`;
        const rate = i.rating ? ` [${i.rating}/10]` : "";
        const fav = i.favorite ? " ❤️" : "";
        return `- ${i.title}${fav} (${i.platform} • ${i.type}) — ${prog}${rate}`;
      });
      triggerDownload(lines.join("\n"), `watchtracker_lista_${new Date().toISOString().slice(0, 10)}.txt`, "text/plain;charset=utf-8");
      backupModal.classList.add("hidden");
      showToast(`📝 Lista testo esportata (${items.length} titoli)!`);
    });
  }

  btnImport.addEventListener("click", () => {
    fileImportInput.click();
  });

  fileImportInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        const store = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
        let watchlist = store.watchlist || {};

        const itemsToProcess = Array.isArray(parsed) ? parsed : Object.values(parsed);

        for (const item of itemsToProcess) {
          if (!item.title) continue;
          const cleanT = cleanTitle(item.title);
          if (!item.manual && isJunkTitle(cleanT, item.lastUrl || item.url)) continue;

          const platform = item.platform || "StreamingCommunity";
          const key = normalizeTitleKey(platform, cleanT);
          const type = item.type || (platform === "AnimeSaturn" ? "anime" : (item.season || item.episode ? "serie" : "film"));
          const totalEp = (type !== "film") ? (item.totalEpisodes || getKnownTotalEpisodes(cleanT) || null) : null;
          const ep = item.episode || item.last_episode || null;

          watchlist[key] = {
            key,
            title: cleanT,
            platform,
            platformIcon: type === "anime" ? "⛩️" : (type === "serie" ? "📺" : "🎬"),
            type,
            season: item.season || (type === "serie" ? 1 : null),
            episode: ep,
            totalEpisodes: totalEp,
            lastUrl: item.lastUrl || item.last_url || (item.url || "#"),
            lastVisit: item.lastVisit ? (typeof item.lastVisit === "number" ? item.lastVisit : new Date(item.lastVisit).getTime()) : Date.now(),
            status: item.status || "in_corso",
            poster: item.poster || null
          };
        }

        const cleaned = cleanupAndMergeWatchlist(watchlist);
        await new Promise(res => chrome.storage.local.set({ watchlist: cleaned }, res));
        showToast(`📥 Importati ${Object.keys(cleaned).length} titoli con successo!`);
        loadAllData();
      } catch (err) {
        showToast("⚠️ File JSON non valido.");
      }
    };
    reader.readAsText(file);
    fileImportInput.value = "";
  });

  // Mappa icone piattaforma
  const PLATFORM_ICONS = {
    "AnimeSaturn": "⛩️",
    "MangaWorld": "📖",
    "MangaWorldAdult": "🔞",
    "HentaiSaturn": "🔞",
    "StreamingCommunity": "🎬",
    "AnimeWorld": "🌍",
    "AnimeUnity": "🌸",
    "MangaDex": "📖",
    "Crunchyroll": "🟠",
    "Netflix": "🔴",
    "Prime Video": "🔵",
    "Disney+": "✨",
    "CB01": "🍿",
    "Altadefinizione": "🎥",
    "RaiPlay": "📺",
    "Altro": "⭐"
  };

  // Modal Nuovo Titolo
  btnAddManual.addEventListener("click", () => {
    document.getElementById("modalTitle").textContent = "Aggiungi Titolo a Mano";
    document.getElementById("editKey").value = "";
    document.getElementById("formTitle").value = "";
    
    // Tipo predefinito in base al filtro attivo
    let defType = "anime";
    let defPlatform = "AnimeSaturn";
    if (activeFilter === "hentai" && isSecretUnlocked) {
      defType = "hentai";
      defPlatform = "MangaWorldAdult";
    } else if (activeFilter === "manga") {
      defType = "manga";
      defPlatform = "MangaWorld";
    } else if (activeFilter === "film") {
      defType = "film";
      defPlatform = "StreamingCommunity";
    } else if (activeFilter === "serie") {
      defType = "serie";
      defPlatform = "StreamingCommunity";
    }

    document.getElementById("formPlatform").value = defPlatform;
    document.getElementById("formType").value = defType;
    adjustFormForType(defType);
    document.getElementById("formStatus").value = "in_corso";
    document.getElementById("formSeason").value = "1";
    document.getElementById("formEpisode").value = "1";
    document.getElementById("formTotalEpisodes").value = "";
    document.getElementById("formUrl").value = "";
    document.getElementById("formPoster").value = "";
    const formRating = document.getElementById("formRating");
    const formReleaseDay = document.getElementById("formReleaseDay");
    const formFavorite = document.getElementById("formFavorite");
    const formNotes = document.getElementById("formNotes");
    if (formRating) formRating.value = "";
    if (formReleaseDay) formReleaseDay.value = "";
    if (formFavorite) formFavorite.checked = false;
    if (formNotes) formNotes.value = "";
    const formTags = document.getElementById("formTags");
    if (formTags) formTags.value = "";
    updatePosterPreview("");
    editModal.classList.remove("hidden");
    setTimeout(() => document.getElementById("formTitle").focus(), 50);
  });

  modalClose.addEventListener("click", () => editModal.classList.add("hidden"));
  btnCancelEdit.addEventListener("click", () => editModal.classList.add("hidden"));

  // Salva Form Modal
  editForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const key = document.getElementById("editKey").value;
    const title = cleanTitle(document.getElementById("formTitle").value.trim());
    if (!title) {
      showToast("⚠️ Il titolo è obbligatorio!");
      return;
    }

    const platform = document.getElementById("formPlatform").value;
    const type = document.getElementById("formType").value;
    let status = document.getElementById("formStatus").value;

    let season = null;
    let episode = null;
    let totalEpisodes = null;

    if (type !== "film") {
      season = parseInt(document.getElementById("formSeason").value, 10) || 1;
      episode = parseInt(document.getElementById("formEpisode").value, 10) || 1;
      totalEpisodes = parseInt(document.getElementById("formTotalEpisodes").value, 10) || getKnownTotalEpisodes(title) || null;
      if (totalEpisodes && episode >= totalEpisodes) {
        status = "completato";
      }
    }

    const url = document.getElementById("formUrl").value.trim();
    let customPoster = document.getElementById("formPoster").value.trim();
    const rawRating = document.getElementById("formRating") ? parseFloat(document.getElementById("formRating").value) : NaN;
    const rating = (!isNaN(rawRating) && rawRating >= 1 && rawRating <= 10) ? Math.round(rawRating * 2) / 2 : null;
    const releaseDay = document.getElementById("formReleaseDay") ? document.getElementById("formReleaseDay").value.trim() : "";
    const favorite = document.getElementById("formFavorite") ? document.getElementById("formFavorite").checked : false;
    const notes = document.getElementById("formNotes") ? document.getElementById("formNotes").value.trim() : "";
    const rawTags = document.getElementById("formTags") ? document.getElementById("formTags").value : "";
    const tags = rawTags.split(",").map(t => t.trim()).filter(Boolean);

    // Se l'utente non ha specificato una locandina, proviamo a cercarla al volo (usando anche il link streaming)
    if (!customPoster) {
      try {
        const found = await fetchPosterForTitle(title, type, url);
        if (found) customPoster = found;
      } catch (err) {}
    }

    const store = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
    const watchlist = store.watchlist || {};

    const finalKey = key || normalizeTitleKey(platform, title);
    const existing = watchlist[finalKey] || {};

    let platIcon = PLATFORM_ICONS[platform] || (type === "hentai" ? "🔞" : (type === "manga" ? "📖" : (type === "anime" ? "⛩️" : (type === "serie" ? "📺" : "🎬"))));
    const wasCompleted = existing.status === "completato";

    watchlist[finalKey] = {
      ...existing,
      key: finalKey,
      title,
      platform,
      platformIcon: platIcon,
      type,
      status,
      season,
      episode,
      totalEpisodes,
      lastUrl: url || existing.lastUrl || "#",
      poster: customPoster || existing.poster || null,
      lastVisit: existing.lastVisit || Date.now(),
      addedAt: existing.addedAt || Date.now(),
      completedAt: status === "completato" ? (wasCompleted && existing.completedAt ? existing.completedAt : Date.now()) : null,
      rating,
      releaseDay,
      favorite,
      notes,
      tags,
      manual: true // Protegge questo elemento da eventuali eliminazioni automatiche
    };

    const cleaned = cleanupAndMergeWatchlist(watchlist);
    await new Promise(res => chrome.storage.local.set({ watchlist: cleaned }, res));
    editModal.classList.add("hidden");
    showToast(key ? "Elemento aggiornato!" : "✨ Nuovo titolo aggiunto con successo!");
    loadAllData();
  });

  // Carica tutti i dati
  function loadAllData() {
    chrome.storage.local.get(["watchlist", "has_seeded_mangas"], async (res) => {
      let watchlist = res ? (res.watchlist || {}) : {};
      
      // Auto-inserimento una tantum dei 14 manga dell'utente (se non presenti)
      let needsSave = false;
      for (const m of INITIAL_USER_MANGAS) {
        if (!watchlist[m.key]) {
          watchlist[m.key] = m;
          needsSave = true;
        }
      }

      if (needsSave || !res.has_seeded_mangas) {
        await new Promise(r => chrome.storage.local.set({ 
          watchlist, 
          has_seeded_mangas: true 
        }, r));
      }

      const cleaned = cleanupAndMergeWatchlist(watchlist);
      if (JSON.stringify(cleaned) !== JSON.stringify(watchlist)) {
        await new Promise(r => chrome.storage.local.set({ watchlist: cleaned }, r));
      }
      watchlist = cleaned;

      allItems = Object.values(watchlist);
      updateSecretUI();
      updateStats();
      renderCards();
    });
  }

  // Aggiorna contatori statistiche (esclude sempre i titoli della sezione nascosta)
  function updateStats() {
    const publicItems = allItems.filter(i => i.type !== "hentai");
    const animeCount = publicItems.filter(i => i.type === "anime").length;
    const mangaCount = publicItems.filter(i => i.type === "manga").length;
    const seriesCount = publicItems.filter(i => i.type === "serie").length;
    const filmsCount = publicItems.filter(i => i.type === "film").length;
    const watchingCount = publicItems.filter(i => i.status !== "completato").length;

    document.getElementById("statAnime").textContent = animeCount;
    const statManga = document.getElementById("statManga");
    if (statManga) statManga.textContent = mangaCount;
    document.getElementById("statSeries").textContent = seriesCount;
    document.getElementById("statFilms").textContent = filmsCount;
    document.getElementById("statWatching").textContent = watchingCount;

    // Evidenzia la stat-card corrispondente al filtro attivo
    document.querySelectorAll(".clickable-stat").forEach(card => {
      card.classList.toggle("is-active", card.dataset.statFilter === activeFilter);
    });

    updatePlatformFilterOptions();
  }

  // Aggiorna dinamicamente le opzioni del filtro per piattaforma
  function updatePlatformFilterOptions() {
    const sel = document.getElementById("platformFilter");
    if (!sel) return;
    const pool = activeFilter === "hentai" && isSecretUnlocked
      ? allItems.filter(i => i.type === "hentai")
      : allItems.filter(i => i.type !== "hentai");
    const platforms = Array.from(new Set(pool.map(i => i.platform || "Altro"))).sort((a, b) => a.localeCompare(b));
    const prev = currentPlatformFilter;
    sel.innerHTML = `<option value="all">Tutti</option>`;
    platforms.forEach(p => {
      const opt = document.createElement("option");
      opt.value = p;
      opt.textContent = p;
      sel.appendChild(opt);
    });
    if (prev !== "all" && platforms.includes(prev)) {
      sel.value = prev;
    } else {
      currentPlatformFilter = "all";
      sel.value = "all";
    }
  }

  // Renderizza card differenziate per Film, Manga, Serie TV, Anime e Sezione Nascosta
  function renderCards() {
    cardsGrid.innerHTML = "";

    let filtered = allItems.filter(item => {
      const isHentai = item.type === "hentai";

      // I titoli 18+ sono visibili ESCLUSIVAMENTE nella sezione nascosta quando sbloccata
      if (activeFilter === "hentai") {
        if (!isSecretUnlocked || !isHentai) return false;
      } else if (isHentai) {
        return false;
      }

      const matchesSearch = !searchQuery ||
        item.title.toLowerCase().includes(searchQuery) ||
        (item.notes && item.notes.toLowerCase().includes(searchQuery)) ||
        (Array.isArray(item.tags) && item.tags.some(t => t.toLowerCase().includes(searchQuery)));
      const matchesPlatform = currentPlatformFilter === "all" || (item.platform || "Altro") === currentPlatformFilter;

      let matchesCategory = true;
      if (activeFilter === "hentai") {
        matchesCategory = isHentai;
      } else if (activeFilter === "preferiti") {
        matchesCategory = !!item.favorite;
      } else if (activeFilter === "da_vedere") {
        matchesCategory = item.status === "da_vedere";
      } else if (activeFilter === "in_pausa") {
        matchesCategory = item.status === "in_pausa";
      } else if (activeFilter === "anime") {
        matchesCategory = item.type === "anime";
      } else if (activeFilter === "manga") {
        matchesCategory = item.type === "manga";
      } else if (activeFilter === "serie") {
        matchesCategory = item.type === "serie";
      } else if (activeFilter === "film") {
        matchesCategory = item.type === "film";
      } else if (activeFilter === "in_corso") {
        matchesCategory = item.status !== "completato" && item.status !== "da_vedere" && item.status !== "in_pausa";
      } else if (activeFilter === "completato") {
        matchesCategory = item.status === "completato";
      }

      return matchesSearch && matchesPlatform && matchesCategory;
    });

    filtered.sort((a, b) => {
      if (currentSort === "recent") {
        return (b.lastVisit || 0) - (a.lastVisit || 0);
      } else if (currentSort === "added_desc") {
        return (b.addedAt || b.lastVisit || 0) - (a.addedAt || a.lastVisit || 0);
      } else if (currentSort === "rating_desc") {
        return (b.rating || 0) - (a.rating || 0);
      } else if (currentSort === "progress_desc") {
        const pA = a.totalEpisodes && a.episode ? a.episode / a.totalEpisodes : (a.status === "completato" ? 1 : 0);
        const pB = b.totalEpisodes && b.episode ? b.episode / b.totalEpisodes : (b.status === "completato" ? 1 : 0);
        return pB - pA;
      } else if (currentSort === "title_asc") {
        return a.title.localeCompare(b.title);
      } else if (currentSort === "title_desc") {
        return b.title.localeCompare(a.title);
      } else if (currentSort === "episode_desc") {
        return (b.episode || 0) - (a.episode || 0);
      }
      return 0;
    });

    if (filtered.length === 0) {
      emptyState.classList.remove("hidden");
      return;
    } else {
      emptyState.classList.add("hidden");
    }

    filtered.forEach(item => {
      const card = document.createElement("div");
      card.className = "card";

      const isFilm = item.type === "film";
      const isCompleted = item.status === "completato" || (!isFilm && item.episode && item.totalEpisodes && item.episode >= item.totalEpisodes);

      const header = document.createElement("div");
      header.className = "card-header";

      if (item.poster) {
        const img = document.createElement("img");
        img.className = "card-poster";
        img.src = item.poster;
        img.alt = item.title;
        img.onerror = () => {
          img.remove();
          const art = document.createElement("div");
          art.className = "card-placeholder-art";
          art.textContent = item.type === "hentai" ? "🔞" : (item.type === "manga" ? "📖" : (isFilm ? "🎬" : (item.type === "serie" ? "📺" : "⛩️")));
          header.prepend(art);
          // Prova a rigenerare la copertina se il link precedente è scaduto/rotto
          fetchPosterForTitle(item.title, item.type, item.lastUrl).then(newUrl => {
            if (newUrl && newUrl !== item.poster) {
              item.poster = newUrl;
              art.remove();
              const retryImg = document.createElement("img");
              retryImg.className = "card-poster";
              retryImg.src = newUrl;
              retryImg.alt = item.title;
              retryImg.onerror = () => { retryImg.remove(); header.prepend(art); };
              header.prepend(retryImg);
              chrome.storage.local.get(["watchlist"], (s) => {
                const w = s.watchlist || {};
                if (w[item.key]) {
                  w[item.key].poster = newUrl;
                  chrome.storage.local.set({ watchlist: w });
                }
              });
            }
          });
        };
        header.appendChild(img);
      } else {
        const art = document.createElement("div");
        art.className = "card-placeholder-art";
        art.textContent = item.type === "hentai" ? "🔞" : (item.type === "manga" ? "📖" : (isFilm ? "🎬" : (item.type === "serie" ? "📺" : "⛩️")));
        header.appendChild(art);

        // Ricerca automatica della locandina ufficiale in background (cercando prima dal link streaming)
        fetchPosterForTitle(item.title, item.type, item.lastUrl).then(posterUrl => {
          if (posterUrl) {
            item.poster = posterUrl;
            art.remove();
            const img = document.createElement("img");
            img.className = "card-poster";
            img.src = posterUrl;
            img.alt = item.title;
            header.prepend(img);

            chrome.storage.local.get(["watchlist"], (s) => {
              const w = s.watchlist || {};
              if (w[item.key]) {
                w[item.key].poster = posterUrl;
                chrome.storage.local.set({ watchlist: w });
              }
            });
          }
        });
      }

      const badges = document.createElement("div");
      badges.className = "card-badges";

      const platformBadge = document.createElement("span");
      platformBadge.className = "badge-platform";
      let typeLabel = "Anime";
      if (item.type === "hentai") typeLabel = "18+";
      else if (item.type === "manga") typeLabel = "Manga";
      else if (item.type === "serie") typeLabel = "Serie TV";
      else if (item.type === "film") typeLabel = "Film";
      platformBadge.textContent = `${item.platformIcon || "▶️"} ${typeLabel}`;

      const statusBadge = document.createElement("span");
      const statusKey = isCompleted ? "completato" : (item.status === "da_vedere" ? "da_vedere" : (item.status === "in_pausa" ? "in_pausa" : "in_corso"));
      statusBadge.className = `badge-status ${statusKey}`;
      if (isCompleted) statusBadge.textContent = "Completato ✅";
      else if (statusKey === "da_vedere") statusBadge.textContent = "Da vedere 📌";
      else if (statusKey === "in_pausa") statusBadge.textContent = "In pausa ⏸️";
      else statusBadge.textContent = isFilm ? "Da guardare 🍿" : "In corso ⏳";

      if (item.favorite) {
        const favIcon = document.createElement("span");
        favIcon.className = "card-fav-indicator";
        favIcon.textContent = "❤️";
        favIcon.title = "Preferito";
        header.appendChild(favIcon);
      }

      badges.appendChild(platformBadge);
      badges.appendChild(statusBadge);
      header.appendChild(badges);

      // Body card
      const body = document.createElement("div");
      body.className = "card-body";

      const title = document.createElement("h4");
      title.className = "card-title";
      title.textContent = item.title;
      title.title = item.title;

      body.appendChild(title);

      // CASO 1: SE È UN FILM (Interfaccia specifica per Film)
      if (isFilm) {
        const filmBox = document.createElement("div");
        filmBox.className = "card-film-box";

        const filmInfo = document.createElement("div");
        filmInfo.className = "progress-info";
        filmInfo.innerHTML = `
          <span class="progress-label">Formato</span>
          <span class="progress-value">🎬 Film Completo</span>
        `;

        const btnToggleSeen = document.createElement("button");
        btnToggleSeen.className = `btn-toggle-seen ${isCompleted ? "is-seen" : ""}`;
        btnToggleSeen.textContent = isCompleted ? "✅ Visto" : "🍿 Da vedere";
        btnToggleSeen.addEventListener("click", () => toggleFilmWatched(item));

        filmBox.appendChild(filmInfo);
        filmBox.appendChild(btnToggleSeen);
        body.appendChild(filmBox);
      } 
      // CASO 2: SE È UNA SERIE TV O UN ANIME (Interfaccia con episodi e avanzamento)
      else {
        const progBox = document.createElement("div");
        progBox.className = "card-progress-box";
        if (currentView === "list") progBox.style.display = "none";

        const progRow = document.createElement("div");
        progRow.className = "card-progress-row";

        const progInfo = document.createElement("div");
        progInfo.className = "progress-info";

        const progLabel = document.createElement("span");
        progLabel.className = "progress-label";
        // Nasconde "A che punto sei:" in lista
        if (currentView !== "list") progLabel.textContent = "A che punto sei:";

        const progVal = document.createElement("span");
        progVal.className = "progress-value";

        let progressText = "";
        let percent = 0;

        const isManga = item.type === "manga" || item.type === "hentai";

        if (item.episode && item.totalEpisodes) {
          percent = Math.min(100, Math.round((item.episode / item.totalEpisodes) * 100));
          if (isManga) {
            const volPart = item.season ? `Vol. ${item.season} • ` : "";
            progressText = `${volPart}Cap. ${item.episode} / ${item.totalEpisodes} (${percent}%)`;
          } else if (item.type === "serie" && item.season) {
            progressText = `S.${item.season} • Ep. ${item.episode} / ${item.totalEpisodes} (${percent}%)`;
          } else {
            progressText = `Episodio ${item.episode} / ${item.totalEpisodes} (${percent}%)`;
          }
        } else if (item.episode) {
          if (isManga) {
            const volPart = item.season ? `Vol. ${item.season} • ` : "";
            progressText = `${volPart}Capitolo ${item.episode}`;
          } else {
            progressText = item.type === "serie" && item.season ? `Stagione ${item.season} • Ep. ${item.episode}` : `Episodio ${item.episode}`;
          }
        } else {
          progressText = item.totalEpisodes ? `Da iniziare (0 / ${item.totalEpisodes})` : "Da iniziare";
        }

        progVal.textContent = progressText;
        progInfo.appendChild(progLabel);
        progInfo.appendChild(progVal);

        const stepper = document.createElement("div");
        stepper.className = "progress-stepper";

        const btnMinus = document.createElement("button");
        btnMinus.className = "btn-step";
        btnMinus.textContent = "-";
        btnMinus.title = isManga ? "Diminuisci capitolo" : "Diminuisci episodio";
        btnMinus.addEventListener("click", (e) => {
          e.stopPropagation();
          if (item.episode && item.episode > 1) {
            updateEpisodeStep(item, -1);
          }
        });

        const btnPlus = document.createElement("button");
        btnPlus.className = "btn-step";
        btnPlus.textContent = "+";
        btnPlus.title = isManga ? "Avanza di 1 capitolo" : "Avanza di 1 episodio";
        btnPlus.addEventListener("click", (e) => {
          e.stopPropagation();
          updateEpisodeStep(item, 1);
        });

        stepper.appendChild(btnMinus);
        stepper.appendChild(btnPlus);

        progRow.appendChild(progInfo);
        progRow.appendChild(stepper);
        progBox.appendChild(progRow);

        if (item.totalEpisodes && item.episode) {
          const barContainer = document.createElement("div");
          barContainer.className = "progress-bar-container card-progress-wrap";

          const barFill = document.createElement("div");
          barFill.className = `progress-bar-fill ${isCompleted ? "completed" : ""}`;
          barFill.style.width = `${percent}%`;

          barContainer.appendChild(barFill);
          progBox.appendChild(barContainer);
        }

        body.appendChild(progBox);
      }

      // Data ultima visione
      const meta = document.createElement("div");
      meta.className = "card-meta";
      
      // Testo visibile in griglia
      const gridDate = document.createElement("span");
      gridDate.className = "grid-last-visit";
      gridDate.textContent = `Ultima visione: ${formatDate(item.lastVisit)}`;

      // Badge tipo per vista lista (inline)
      const listTypeBadge = document.createElement("span");
      listTypeBadge.className = "list-type-badge";
      let listTypeLabel = item.type === "hentai" ? "🔞 18+" : (item.type === "manga" ? "📖 Manga" : (item.type === "anime" ? "⛩️ Anime" : (item.type === "serie" ? "📺 Serie TV" : "🎬 Film")));
      listTypeBadge.textContent = listTypeLabel;

      // Episodio o Capitolo compatto per lista
      const listEpSpan = document.createElement("span");
      listEpSpan.className = "episode-info list-episode-info";
      listEpSpan.style.fontSize = "11px";
      listEpSpan.style.color = "var(--text-secondary)";
      if (!isFilm && item.episode) {
        const ep = item.episode;
        const tot = item.totalEpisodes;
        const prefix = (item.type === "manga" || item.type === "hentai") ? "Cap." : "Ep.";
        listEpSpan.textContent = tot ? `${prefix} ${ep}/${tot}` : `${prefix} ${ep}`;
      } else if (isFilm) {
        listEpSpan.textContent = isCompleted ? "✅ Visto" : "🍿 Da vedere";
      }

      // Data ultima visione compatta (lista)
      const listDate = document.createElement("span");
      listDate.className = "list-last-visit";
      listDate.textContent = formatDate(item.lastVisit);

      meta.appendChild(gridDate);
      meta.appendChild(listTypeBadge);
      if (listEpSpan.textContent) meta.appendChild(listEpSpan);
      meta.appendChild(listDate);

      meta.style.cssText = "display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:11px; color:var(--text-secondary);";
      body.appendChild(meta);

      // Footer con bottoni
      const footer = document.createElement("div");
      footer.className = "card-footer";

      const btnPlay = document.createElement("a");
      btnPlay.className = "btn-play-action";
      btnPlay.href = item.lastUrl || "#";
      btnPlay.target = "_blank";
      const playText = (item.type === "manga" || item.type === "hentai") ? "Leggi Capitolo" : (isFilm ? "Guarda Film" : "Continua");
      btnPlay.innerHTML = `<span>▶</span> ${playText}`;

      const btnEdit = document.createElement("button");
      btnEdit.className = "btn-icon-action";
      btnEdit.title = "Modifica";
      btnEdit.innerHTML = "✏️";
      btnEdit.addEventListener("click", () => openEditModal(item));

      const btnDelete = document.createElement("button");
      btnDelete.className = "btn-icon-action";
      btnDelete.title = "Elimina da cronologia";
      btnDelete.innerHTML = "🗑️";
      btnDelete.addEventListener("click", () => deleteItem(item.key));

      footer.appendChild(btnPlay);
      footer.appendChild(btnEdit);
      footer.appendChild(btnDelete);
      body.appendChild(footer);

      card.appendChild(header);
      card.appendChild(body);

      // In lista: poster come sfondo dell'intera card + azioni compatte a destra
      if (currentView === "list") {
        if (item.poster) {
          const bgImg = document.createElement("img");
          bgImg.className = "list-bg-poster";
          bgImg.src = item.poster;
          bgImg.alt = "";
          card.prepend(bgImg);
        }

        const listActs = document.createElement("div");
        listActs.className = "list-actions";

        const listPlay = document.createElement("a");
        listPlay.className = "btn-list-play";
        listPlay.href = item.lastUrl || "#";
        listPlay.target = "_blank";
        listPlay.textContent = "▶";
        listPlay.title = isFilm ? "Guarda Film" : "Continua";

        const listEdit = document.createElement("button");
        listEdit.className = "btn-icon-action";
        listEdit.innerHTML = "✏️";
        listEdit.title = "Modifica";
        listEdit.addEventListener("click", () => openEditModal(item));

        const listDel = document.createElement("button");
        listDel.className = "btn-icon-action";
        listDel.innerHTML = "🗑️";
        listDel.title = "Elimina";
        listDel.addEventListener("click", () => deleteItem(item.key));

        listActs.appendChild(listPlay);
        listActs.appendChild(listEdit);
        listActs.appendChild(listDel);
        card.appendChild(listActs);
      }

      cardsGrid.appendChild(card);

      // In griglia: cliccando sulla card si apre la scheda dettagli in sovraimpressione
      if (currentView !== "list") {
        card.addEventListener("click", (e) => {
          if (e.target.closest("a, button")) return;
          openDetailModal(item);
        });
      }
    });
  }

  // ===== MODAL DETTAGLI OPERA IN SOVRAIMPRESSIONE =====
  const detailModal = document.getElementById("detailModal");
  const detailModalBg = document.getElementById("detailModalBg");
  const detailModalClose = document.getElementById("detailModalClose");
  const detailPosterImg = document.getElementById("detailPosterImg");
  const detailPosterPlaceholder = document.getElementById("detailPosterPlaceholder");
  const detailTypeBadge = document.getElementById("detailTypeBadge");
  const detailStatusBadge = document.getElementById("detailStatusBadge");
  const detailReleaseBadge = document.getElementById("detailReleaseBadge");
  const detailTitle = document.getElementById("detailTitle");
  const detailBtnFavorite = document.getElementById("detailBtnFavorite");
  const detailPlatformText = document.getElementById("detailPlatformText");
  const detailStars = document.getElementById("detailStars");
  const detailRatingValue = document.getElementById("detailRatingValue");
  const detailProgressSection = document.getElementById("detailProgressSection");
  const detailNotesBox = document.getElementById("detailNotesBox");
  const detailNotesText = document.getElementById("detailNotesText");
  const detailLastVisit = document.getElementById("detailLastVisit");
  const detailBtnPlay = document.getElementById("detailBtnPlay");
  const detailPlayText = document.getElementById("detailPlayText");
  const detailBtnComplete = document.getElementById("detailBtnComplete");
  const detailBtnEdit = document.getElementById("detailBtnEdit");
  const detailBtnDelete = document.getElementById("detailBtnDelete");
  let currentDetailKey = null;

  async function updateItemFields(key, updater, toastMsg) {
    const store = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
    const watchlist = store.watchlist || {};
    if (!watchlist[key]) return;
    updater(watchlist[key]);
    const cleaned = cleanupAndMergeWatchlist(watchlist);
    await new Promise(res => chrome.storage.local.set({ watchlist: cleaned }, res));
    if (currentDetailKey === key && cleaned[key]) {
      renderDetailModal(cleaned[key]);
    }
    loadAllData();
    if (toastMsg) showToast(toastMsg);
  }

  function renderDetailModal(item) {
    if (!detailModal || !item) return;
    currentDetailKey = item.key;

    const isFilm = item.type === "film";
    const isManga = item.type === "manga" || item.type === "hentai";
    const isCompleted = item.status === "completato" || (!isFilm && item.episode && item.totalEpisodes && item.episode >= item.totalEpisodes);

    // Copertina e sfondo sfocato
    if (item.poster) {
      detailPosterImg.src = item.poster;
      detailPosterImg.alt = item.title;
      detailPosterImg.style.display = "block";
      detailPosterPlaceholder.style.display = "none";
      detailPosterImg.onerror = () => {
        detailPosterImg.style.display = "none";
        detailPosterPlaceholder.style.display = "flex";
        detailPosterPlaceholder.textContent = item.type === "hentai" ? "🔞" : (item.type === "manga" ? "📖" : (isFilm ? "🎬" : (item.type === "serie" ? "📺" : "⛩️")));
      };
      if (detailModalBg) {
        detailModalBg.style.backgroundImage = `url("${item.poster}")`;
      }
    } else {
      detailPosterImg.src = "";
      detailPosterImg.style.display = "none";
      detailPosterPlaceholder.style.display = "flex";
      detailPosterPlaceholder.textContent = item.type === "hentai" ? "🔞" : (item.type === "manga" ? "📖" : (isFilm ? "🎬" : (item.type === "serie" ? "📺" : "⛩️")));
      if (detailModalBg) {
        detailModalBg.style.backgroundImage = "none";
      }
    }

    // Badge tipo, stato e giorno di uscita
    let typeLabel = "Anime";
    if (item.type === "hentai") typeLabel = "18+";
    else if (item.type === "manga") typeLabel = "Manga";
    else if (item.type === "serie") typeLabel = "Serie TV";
    else if (item.type === "film") typeLabel = "Film";

    detailTypeBadge.textContent = `${item.platformIcon || "▶️"} ${typeLabel}`;
    const statusKey = isCompleted ? "completato" : (item.status === "da_vedere" ? "da_vedere" : (item.status === "in_pausa" ? "in_pausa" : "in_corso"));
    detailStatusBadge.className = `badge-status ${statusKey}`;
    if (isCompleted) detailStatusBadge.textContent = "Completato ✅";
    else if (statusKey === "da_vedere") detailStatusBadge.textContent = "Da vedere 📌";
    else if (statusKey === "in_pausa") detailStatusBadge.textContent = "In pausa ⏸️";
    else detailStatusBadge.textContent = isFilm ? "Da guardare 🍿" : "In corso ⏳";

    if (detailReleaseBadge) {
      if (item.releaseDay) {
        detailReleaseBadge.textContent = `📅 ${item.releaseDay}`;
        detailReleaseBadge.classList.remove("hidden");
      } else {
        detailReleaseBadge.classList.add("hidden");
      }
    }

    // Titolo, preferiti, piattaforma e data
    detailTitle.textContent = item.title;
    if (detailBtnFavorite) {
      detailBtnFavorite.textContent = item.favorite ? "❤️" : "🤍";
      detailBtnFavorite.classList.toggle("is-fav", !!item.favorite);
      detailBtnFavorite.onclick = () => {
        updateItemFields(item.key, (it) => { it.favorite = !it.favorite; }, item.favorite ? "Rimosso dai preferiti" : "❤️ Aggiunto ai preferiti!");
      };
    }
    detailPlatformText.textContent = `Piattaforma: ${item.platform || "Altro"}`;
    detailLastVisit.textContent = `Ultima visione: ${formatDate(item.lastVisit)}`;

    // Voto interattivo 1–10
    if (detailStars && detailRatingValue) {
      detailStars.innerHTML = "";
      const curRating = item.rating || 0;
      detailRatingValue.textContent = curRating ? `${curRating}/10` : "Non votato";
      for (let i = 1; i <= 10; i++) {
        const star = document.createElement("button");
        star.type = "button";
        star.className = `detail-star-btn ${i <= Math.round(curRating) ? "is-active" : ""}`;
        star.textContent = "★";
        star.style.color = i <= Math.round(curRating) ? "#facc15" : "#64748b";
        star.title = `Vota ${i}/10`;
        star.addEventListener("click", () => {
          const nextRating = item.rating === i ? null : i;
          updateItemFields(item.key, (it) => { it.rating = nextRating; }, nextRating ? `⭐ Voto salvato: ${nextRating}/10` : "Voto rimosso");
        });
        detailStars.appendChild(star);
      }
    }

    // Note personali
    if (detailNotesBox && detailNotesText) {
      if (item.notes && item.notes.trim()) {
        detailNotesText.textContent = item.notes;
        detailNotesBox.classList.remove("hidden");
      } else {
        detailNotesBox.classList.add("hidden");
      }
    }

    // Tag / Generi
    const detailTagsRow = document.getElementById("detailTagsRow");
    if (detailTagsRow) {
      detailTagsRow.innerHTML = "";
      if (Array.isArray(item.tags) && item.tags.length > 0) {
        item.tags.forEach(t => {
          const chip = document.createElement("span");
          chip.className = "detail-tag-chip";
          chip.textContent = `#${t}`;
          detailTagsRow.appendChild(chip);
        });
        detailTagsRow.classList.remove("hidden");
      } else {
        detailTagsRow.classList.add("hidden");
      }
    }

    // Tasto rapido Segna Completato / In corso
    if (detailBtnComplete) {
      detailBtnComplete.title = isCompleted ? "Segna come in corso" : "Segna come completato";
      detailBtnComplete.textContent = isCompleted ? "↩️" : "✅";
      detailBtnComplete.onclick = () => {
        updateItemFields(item.key, (it) => {
          if (it.status === "completato") {
            it.status = "in_corso";
            it.completedAt = null;
          } else {
            it.status = "completato";
            it.completedAt = Date.now();
            if (it.type !== "film" && it.totalEpisodes) {
              it.episode = it.totalEpisodes;
            }
          }
        }, isCompleted ? "Riportato in corso" : "✅ Segnato come completato!");
      };
    }

    // Sezione progresso / stato film
    detailProgressSection.innerHTML = "";
    if (isFilm) {
      const row = document.createElement("div");
      row.className = "card-progress-row";

      const info = document.createElement("div");
      info.className = "progress-info";
      info.innerHTML = `
        <span class="progress-label">Formato</span>
        <span class="progress-value">🎬 Film Completo</span>
      `;

      const btnToggle = document.createElement("button");
      btnToggle.type = "button";
      btnToggle.className = `btn-toggle-seen ${isCompleted ? "is-seen" : ""}`;
      btnToggle.textContent = isCompleted ? "✅ Visto" : "🍿 Da vedere";
      btnToggle.addEventListener("click", () => toggleFilmWatched(item));

      row.appendChild(info);
      row.appendChild(btnToggle);
      detailProgressSection.appendChild(row);
    } else {
      const row = document.createElement("div");
      row.className = "card-progress-row";

      const info = document.createElement("div");
      info.className = "progress-info";

      const lbl = document.createElement("span");
      lbl.className = "progress-label";
      lbl.textContent = "A che punto sei:";

      const val = document.createElement("span");
      val.className = "progress-value";

      let progressText = "";
      let percent = 0;
      if (item.episode && item.totalEpisodes) {
        percent = Math.min(100, Math.round((item.episode / item.totalEpisodes) * 100));
        if (isManga) {
          const volPart = item.season ? `Vol. ${item.season} • ` : "";
          progressText = `${volPart}Cap. ${item.episode} / ${item.totalEpisodes} (${percent}%)`;
        } else if (item.type === "serie" && item.season) {
          progressText = `S.${item.season} • Ep. ${item.episode} / ${item.totalEpisodes} (${percent}%)`;
        } else {
          progressText = `Episodio ${item.episode} / ${item.totalEpisodes} (${percent}%)`;
        }
      } else if (item.episode) {
        if (isManga) {
          const volPart = item.season ? `Vol. ${item.season} • ` : "";
          progressText = `${volPart}Capitolo ${item.episode}`;
        } else {
          progressText = item.type === "serie" && item.season ? `Stagione ${item.season} • Ep. ${item.episode}` : `Episodio ${item.episode}`;
        }
      } else {
        progressText = item.totalEpisodes ? `Da iniziare (0 / ${item.totalEpisodes})` : "Da iniziare";
      }

      val.textContent = progressText;
      info.appendChild(lbl);
      info.appendChild(val);

      const stepper = document.createElement("div");
      stepper.className = "progress-stepper";

      const btnMinus = document.createElement("button");
      btnMinus.type = "button";
      btnMinus.className = "btn-step";
      btnMinus.textContent = "-";
      btnMinus.title = isManga ? "Diminuisci capitolo" : "Diminuisci episodio";
      btnMinus.addEventListener("click", () => {
        if (item.episode && item.episode > 1) {
          updateEpisodeStep(item, -1);
        }
      });

      const btnPlus = document.createElement("button");
      btnPlus.type = "button";
      btnPlus.className = "btn-step";
      btnPlus.textContent = "+";
      btnPlus.title = isManga ? "Avanza di 1 capitolo" : "Avanza di 1 episodio";
      btnPlus.addEventListener("click", () => updateEpisodeStep(item, 1));

      stepper.appendChild(btnMinus);
      stepper.appendChild(btnPlus);

      row.appendChild(info);
      row.appendChild(stepper);
      detailProgressSection.appendChild(row);

      if (item.totalEpisodes && item.episode) {
        const barContainer = document.createElement("div");
        barContainer.className = "progress-bar-container card-progress-wrap";

        const barFill = document.createElement("div");
        barFill.className = `progress-bar-fill ${isCompleted ? "completed" : ""}`;
        barFill.style.width = `${percent}%`;

        barContainer.appendChild(barFill);
        detailProgressSection.appendChild(barContainer);
      }
    }

    // Azioni
    detailBtnPlay.href = item.lastUrl || "#";
    detailPlayText.textContent = isManga ? "Leggi Capitolo" : (isFilm ? "Guarda Film" : "Continua");
    detailBtnEdit.onclick = () => {
      closeDetailModal();
      openEditModal(item);
    };
    detailBtnDelete.onclick = async () => {
      await deleteItem(item.key);
      if (!allItems.some(i => i.key === item.key)) {
        closeDetailModal();
      }
    };
  }

  function openDetailModal(item) {
    if (!detailModal || !item) return;
    renderDetailModal(item);
    detailModal.classList.remove("hidden");
  }

  function closeDetailModal() {
    if (!detailModal) return;
    detailModal.classList.add("hidden");
    currentDetailKey = null;
  }

  if (detailModalClose) {
    detailModalClose.addEventListener("click", closeDetailModal);
  }
  if (detailModal) {
    detailModal.addEventListener("click", (e) => {
      if (e.target === detailModal) closeDetailModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && detailModal && !detailModal.classList.contains("hidden")) {
      closeDetailModal();
    }
  });

  // Toggle Visto / Da guardare per i film
  async function toggleFilmWatched(item) {
    const store = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
    const watchlist = store.watchlist || {};

    if (watchlist[item.key]) {
      const isCurrentlyCompleted = watchlist[item.key].status === "completato";
      watchlist[item.key].status = isCurrentlyCompleted ? "in_corso" : "completato";
      watchlist[item.key].episodeLabel = isCurrentlyCompleted ? "Film da vedere" : "Film Visto";
      
      const cleaned = cleanupAndMergeWatchlist(watchlist);
      await new Promise(res => chrome.storage.local.set({ watchlist: cleaned }, res));
      if (currentDetailKey === item.key && cleaned[item.key]) {
        renderDetailModal(cleaned[item.key]);
      }
      loadAllData();
      showToast(isCurrentlyCompleted ? "Segnato come da vedere" : "Film segnato come visto! 🎉");
    }
  }

  // Avanzamento rapido per serie tv e anime
  async function updateEpisodeStep(item, delta) {
    const newEp = Math.max(1, (item.episode || 1) + delta);
    const store = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
    const watchlist = store.watchlist || {};

    if (watchlist[item.key]) {
      watchlist[item.key].episode = newEp;
      
      if (item.totalEpisodes && newEp >= item.totalEpisodes) {
        watchlist[item.key].status = "completato";
      } else if (watchlist[item.key].status === "completato" && delta < 0) {
        watchlist[item.key].status = "in_corso";
      }

      const cleaned = cleanupAndMergeWatchlist(watchlist);
      await new Promise(res => chrome.storage.local.set({ watchlist: cleaned }, res));
      if (currentDetailKey === item.key && cleaned[item.key]) {
        renderDetailModal(cleaned[item.key]);
      }
      loadAllData();
    }
  }

  // Apri Modal Modifica
  function openEditModal(item) {
    document.getElementById("modalTitle").textContent = "Modifica Titolo";
    document.getElementById("editKey").value = item.key;
    document.getElementById("formTitle").value = item.title;
    document.getElementById("formPlatform").value = item.platform;
    
    const type = item.type || (item.platform === "MangaWorldAdult" || item.platform === "HentaiSaturn" ? "hentai" : (item.platform === "AnimeSaturn" ? "anime" : (item.platform === "MangaWorld" ? "manga" : (item.season || item.episode ? "serie" : "film"))));
    document.getElementById("formType").value = type;
    adjustFormForType(type);

    document.getElementById("formStatus").value = item.status || "in_corso";
    document.getElementById("formSeason").value = item.season || 1;
    document.getElementById("formEpisode").value = item.episode || 1;
    document.getElementById("formTotalEpisodes").value = item.totalEpisodes || "";
    document.getElementById("formUrl").value = item.lastUrl || "";
    document.getElementById("formPoster").value = item.poster || "";
    if (document.getElementById("formRating")) document.getElementById("formRating").value = item.rating !== null && item.rating !== undefined ? item.rating : "";
    if (document.getElementById("formReleaseDay")) document.getElementById("formReleaseDay").value = item.releaseDay || "";
    if (document.getElementById("formFavorite")) document.getElementById("formFavorite").checked = !!item.favorite;
    if (document.getElementById("formNotes")) document.getElementById("formNotes").value = item.notes || "";
    if (document.getElementById("formTags")) document.getElementById("formTags").value = Array.isArray(item.tags) ? item.tags.join(", ") : "";
    updatePosterPreview(item.poster || "");

    // Se manca la locandina ma abbiamo il link dello streaming, proviamo a recuperarla subito
    if (!item.poster && item.lastUrl && item.lastUrl !== "#") {
      extractPosterFromStreamingUrl(item.lastUrl).then(found => {
        if (found && !document.getElementById("formPoster").value) {
          document.getElementById("formPoster").value = found;
          updatePosterPreview(found);
        }
      });
    }

    editModal.classList.remove("hidden");
  }

  // Elimina Voce con Undo immediato (niente confirm invasivo)
  let toastTimer = null;

  async function deleteItem(key) {
    const store = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
    const watchlist = store.watchlist || {};
    const deletedCopy = watchlist[key] ? { ...watchlist[key] } : null;
    if (!deletedCopy) return;

    delete watchlist[key];
    await new Promise(res => chrome.storage.local.set({ watchlist }, res));
    loadAllData();
    showUndoToast(`"${deletedCopy.title}" rimosso.`, async () => {
      const s2 = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
      const w2 = s2.watchlist || {};
      w2[key] = deletedCopy;
      await new Promise(res => chrome.storage.local.set({ watchlist: w2 }, res));
      loadAllData();
      showToast(`↩️ "${deletedCopy.title}" ripristinato!`);
    });
  }

  function showUndoToast(msg, onUndo) {
    if (toastTimer) clearTimeout(toastTimer);
    toastNotification.innerHTML = "";
    const span = document.createElement("span");
    span.textContent = msg;
    toastNotification.appendChild(span);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-undo-btn";
    btn.textContent = "Annulla";
    btn.addEventListener("click", () => {
      toastNotification.classList.add("hidden");
      if (toastTimer) clearTimeout(toastTimer);
      onUndo();
    });
    toastNotification.appendChild(btn);

    toastNotification.classList.remove("hidden");
    toastTimer = setTimeout(() => {
      toastNotification.classList.add("hidden");
    }, 6500);
  }

  function formatDate(timestamp) {
    if (!timestamp) return "Data non disponibile";
    const date = new Date(timestamp);
    const now = new Date();
    const diffHours = (now - date) / (1000 * 60 * 60);

    if (diffHours < 24 && date.getDate() === now.getDate()) {
      return `Oggi alle ${date.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}`;
    }
    if (diffHours < 48) {
      return "Ieri";
    }
    return date.toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" });
  }

  function showToast(msg) {
    if (toastTimer) clearTimeout(toastTimer);
    toastNotification.textContent = msg;
    toastNotification.classList.remove("hidden");
    toastTimer = setTimeout(() => {
      toastNotification.classList.add("hidden");
    }, 4500);
  }

  // ===== CARICA O INCOLLA (CTRL+V) COPERTINA LOCALE RIDIMENSIONATA =====
  function compressImageToDataUrl(file, maxWidth = 420) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = reject;
        img.src = ev.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  const btnUploadPoster = document.getElementById("btnUploadPoster");
  const formPosterFile = document.getElementById("formPosterFile");
  if (btnUploadPoster && formPosterFile) {
    btnUploadPoster.addEventListener("click", () => formPosterFile.click());
    formPosterFile.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageToDataUrl(file);
        formPoster.value = dataUrl;
        updatePosterPreview(dataUrl);
        showToast("🖼️ Immagine caricata dal PC!");
      } catch (err) {
        showToast("⚠️ Impossibile leggere l'immagine.");
      }
      formPosterFile.value = "";
    });
  }

  if (editModal) {
    editModal.addEventListener("paste", async (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            try {
              const dataUrl = await compressImageToDataUrl(file);
              formPoster.value = dataUrl;
              updatePosterPreview(dataUrl);
              showToast("📋 Copertina incollata!");
            } catch (err) {}
            break;
          }
        }
      }
    });
  }

  // ===== 🎲 SCEGLI PER ME (RANDOM PICKER) =====
  const btnRandomPick = document.getElementById("btnRandomPick");
  if (btnRandomPick) {
    btnRandomPick.addEventListener("click", () => {
      const pool = activeFilter === "hentai" && isSecretUnlocked
        ? allItems.filter(i => i.type === "hentai")
        : allItems.filter(i => i.type !== "hentai");
      const preferred = pool.filter(i => i.status === "da_vedere" || i.status === "in_corso");
      const source = preferred.length > 0 ? preferred : pool;
      if (source.length === 0) {
        showToast("Nessun titolo disponibile da pescare.");
        return;
      }
      const chosen = source[Math.floor(Math.random() * source.length)];
      openDetailModal(chosen);
      showToast(`🎲 Scelto per te: ${chosen.title}`);
    });
  }

  // ===== 📅 CALENDARIO SETTIMANALE USCITE =====
  const btnCalendar = document.getElementById("btnCalendar");
  const calendarModal = document.getElementById("calendarModal");
  const calendarModalClose = document.getElementById("calendarModalClose");
  const calendarModalBody = document.getElementById("calendarModalBody");

  function openCalendarModal() {
    if (!calendarModal || !calendarModalBody) return;
    const days = ["Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato", "Domenica"];
    const pool = allItems.filter(i => i.type !== "hentai" && i.status !== "completato" && i.releaseDay && i.releaseDay.trim());
    const grouped = {};
    days.forEach(d => { grouped[d] = []; });
    const other = [];

    pool.forEach(item => {
      const rLow = item.releaseDay.toLowerCase();
      const matched = days.find(d => rLow.includes(d.toLowerCase().slice(0, 3)));
      if (matched) grouped[matched].push(item);
      else other.push(item);
    });

    calendarModalBody.innerHTML = "";
    const allCols = [...days.map(d => ({ name: d, items: grouped[d] }))];
    if (other.length > 0) allCols.push({ name: "Altra cadenza", items: other });

    let anyItem = false;
    allCols.forEach(col => {
      if (col.items.length === 0) return;
      anyItem = true;
      const div = document.createElement("div");
      div.className = "calendar-day-col";
      const h4 = document.createElement("h4");
      h4.textContent = `${col.name} (${col.items.length})`;
      div.appendChild(h4);

      col.items.forEach(it => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "calendar-item-btn";
        b.innerHTML = `<strong>${escapeHtml(it.title)}</strong><span class="calendar-item-sub">${escapeHtml(it.platformIcon || "")} ${escapeHtml(it.platform)} • ${escapeHtml(it.releaseDay)}</span>`;
        b.addEventListener("click", () => {
          calendarModal.classList.add("hidden");
          openDetailModal(it);
        });
        div.appendChild(b);
      });
      calendarModalBody.appendChild(div);
    });

    if (!anyItem) {
      calendarModalBody.innerHTML = `<p style="font-size:13px; color:var(--text-secondary); grid-column:1/-1; text-align:center; padding:24px;">Nessun titolo ha ancora un <strong>Giorno di uscita</strong> impostato.<br>Aprine uno, premi ✏️ e inserisci es. <em>Sabato</em> o <em>Domenica</em>!</p>`;
    }

    calendarModal.classList.remove("hidden");
  }

  if (btnCalendar) btnCalendar.addEventListener("click", openCalendarModal);
  if (calendarModalClose) calendarModalClose.addEventListener("click", () => calendarModal.classList.add("hidden"));
  if (calendarModal) calendarModal.addEventListener("click", (e) => { if (e.target === calendarModal) calendarModal.classList.add("hidden"); });

  // ===== 🔗 CAMBIO DOMINIO LINK IN BLOCCO =====
  const btnDomainSwap = document.getElementById("btnDomainSwap");
  const domainModal = document.getElementById("domainModal");
  const domainModalClose = document.getElementById("domainModalClose");
  const btnCancelDomain = document.getElementById("btnCancelDomain");
  const domainSwapForm = document.getElementById("domainSwapForm");

  function closeDomainModal() {
    if (domainModal) domainModal.classList.add("hidden");
  }

  if (btnDomainSwap) btnDomainSwap.addEventListener("click", () => {
    const sM = document.getElementById("settingsModal");
    if (sM) sM.classList.add("hidden");
    domainModal.classList.remove("hidden");
  });
  if (domainModalClose) domainModalClose.addEventListener("click", closeDomainModal);
  if (btnCancelDomain) btnCancelDomain.addEventListener("click", closeDomainModal);
  if (domainModal) domainModal.addEventListener("click", (e) => { if (e.target === domainModal) closeDomainModal(); });

  if (domainSwapForm) {
    domainSwapForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const oldD = document.getElementById("oldDomainInput").value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      const newD = document.getElementById("newDomainInput").value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      if (!oldD || !newD) return;

      const store = await new Promise(res => chrome.storage.local.get(["watchlist"], res));
      const watchlist = store.watchlist || {};
      let updated = 0;

      for (const item of Object.values(watchlist)) {
        if (item.lastUrl && item.lastUrl.toLowerCase().includes(oldD)) {
          item.lastUrl = item.lastUrl.replace(new RegExp(oldD.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), newD);
          updated++;
        }
      }

      if (updated > 0) {
        await new Promise(res => chrome.storage.local.set({ watchlist }, res));
        loadAllData();
      }
      closeDomainModal();
      showToast(updated > 0 ? `🔗 Aggiornati ${updated} link da ${oldD} a ${newD}!` : `Nessun link trovato con "${oldD}".`);
    });
  }

  // ===== 🎨 TEMA E DENSITÀ CARD =====
  const btnTheme = document.getElementById("btnTheme");
  const themeModal = document.getElementById("themeModal");
  const themeModalClose = document.getElementById("themeModalClose");

  function applyThemePrefs() {
    const accent = localStorage.getItem("wt_accent") || "violet";
    const density = localStorage.getItem("wt_density") || "normal";
    document.body.dataset.accent = accent;
    document.body.dataset.density = density;
    document.querySelectorAll(".theme-swatch").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.accent === accent);
    });
    document.querySelectorAll(".density-btn").forEach(btn => {
      btn.classList.toggle("is-active", btn.dataset.density === density);
    });
  }
  applyThemePrefs();

  if (btnTheme) btnTheme.addEventListener("click", () => {
    const sM = document.getElementById("settingsModal");
    if (sM) sM.classList.add("hidden");
    themeModal.classList.remove("hidden");
  });
  if (themeModalClose) themeModalClose.addEventListener("click", () => themeModal.classList.add("hidden"));
  if (themeModal) themeModal.addEventListener("click", (e) => { if (e.target === themeModal) themeModal.classList.add("hidden"); });

  document.querySelectorAll(".theme-swatch").forEach(btn => {
    btn.addEventListener("click", () => {
      localStorage.setItem("wt_accent", btn.dataset.accent);
      applyThemePrefs();
    });
  });

  document.querySelectorAll(".density-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      localStorage.setItem("wt_density", btn.dataset.density);
      applyThemePrefs();
    });
  });

  // ===== 🔎 CONTROLLO LINK SCADUTI =====
  const btnCheckLinks = document.getElementById("btnCheckLinks");
  const linkCheckResult = document.getElementById("linkCheckResult");

  if (btnCheckLinks && linkCheckResult) {
    btnCheckLinks.addEventListener("click", async () => {
      const pool = allItems.filter(i => i.lastUrl && i.lastUrl !== "#" && /^https?:\/\//i.test(i.lastUrl));
      if (pool.length === 0) {
        linkCheckResult.textContent = "Nessun link valido da controllare.";
        linkCheckResult.classList.remove("hidden");
        return;
      }

      btnCheckLinks.disabled = true;
      linkCheckResult.classList.remove("hidden");
      linkCheckResult.textContent = `Controllo di ${pool.length} link in corso...`;

      const broken = [];
      let checked = 0;
      for (const item of pool) {
        checked++;
        linkCheckResult.textContent = `Controllo ${checked}/${pool.length}: ${item.title}...`;
        try {
          const controller = new AbortController();
          const tid = setTimeout(() => controller.abort(), 3500);
          const resp = await fetch(item.lastUrl, { method: "HEAD", signal: controller.signal });
          clearTimeout(tid);
          if (!resp.ok && resp.status >= 400 && resp.status !== 403 && resp.status !== 405) {
            broken.push({ title: item.title, url: item.lastUrl, status: resp.status });
          }
        } catch (err) {
          broken.push({ title: item.title, url: item.lastUrl, status: "Offline/CORS" });
        }
      }

      btnCheckLinks.disabled = false;
      if (broken.length === 0) {
        linkCheckResult.textContent = `✅ Tutti i ${pool.length} link controllati sembrano raggiungibili.`;
      } else {
        linkCheckResult.innerHTML = `<div style="margin-bottom:6px; font-weight:700; color:#fbbf24;">⚠️ ${broken.length} link su ${pool.length} da verificare:</div>` +
          broken.map(b => `<div>• <strong>${escapeHtml(b.title)}</strong> (${escapeHtml(String(b.status))})</div>`).join("");
      }
    });
  }

  // ===== ⚙️ MODAL IMPOSTAZIONI + STORAGE + RESET =====
  const btnSettings = document.getElementById("btnSettings");
  const settingsModal = document.getElementById("settingsModal");
  const settingsModalClose = document.getElementById("settingsModalClose");
  const btnCancelSettings = document.getElementById("btnCancelSettings");
  const btnSaveSettings = document.getElementById("btnSaveSettings");
  const chkPopupEnabled = document.getElementById("chkPopupEnabled");
  const disabledHostsInput = document.getElementById("disabledHostsInput");
  const chkReleaseNotify = document.getElementById("chkReleaseNotify");
  const storageUsageText = document.getElementById("storageUsageText");
  const btnResetAllData = document.getElementById("btnResetAllData");

  function formatBytes(bytes) {
    if (!bytes) return "0 KB";
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  async function openSettingsModal() {
    if (!settingsModal) return;
    const res = await new Promise(r => chrome.storage.local.get(["settings"], r));
    const settings = res?.settings || {};
    if (chkPopupEnabled) chkPopupEnabled.checked = settings.popupEnabled !== false;
    if (chkReleaseNotify) chkReleaseNotify.checked = !!settings.releaseNotify;
    if (disabledHostsInput) {
      disabledHostsInput.value = Array.isArray(settings.disabledHosts) ? settings.disabledHosts.join("\n") : "";
    }
    if (storageUsageText) {
      try {
        chrome.storage.local.getBytesInUse(null, (bytes) => {
          storageUsageText.textContent = formatBytes(bytes);
        });
      } catch (e) {
        storageUsageText.textContent = "Non disponibile";
      }
    }
    settingsModal.classList.remove("hidden");
  }

  function closeSettingsModal() {
    if (settingsModal) settingsModal.classList.add("hidden");
  }

  if (btnSettings) btnSettings.addEventListener("click", openSettingsModal);
  if (settingsModalClose) settingsModalClose.addEventListener("click", closeSettingsModal);
  if (btnCancelSettings) btnCancelSettings.addEventListener("click", closeSettingsModal);
  if (settingsModal) settingsModal.addEventListener("click", (e) => { if (e.target === settingsModal) closeSettingsModal(); });

  if (btnSaveSettings) {
    btnSaveSettings.addEventListener("click", async () => {
      const popupEnabled = chkPopupEnabled ? chkPopupEnabled.checked : true;
      const releaseNotify = chkReleaseNotify ? chkReleaseNotify.checked : false;
      const disabledHosts = disabledHostsInput
        ? disabledHostsInput.value.split("\n").map(s => s.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")).filter(Boolean)
        : [];

      if (releaseNotify && chrome.permissions) {
        try {
          const hasNotif = await new Promise(r => chrome.permissions.contains({ permissions: ["notifications"] }, r));
          if (!hasNotif) {
            await new Promise(r => chrome.permissions.request({ permissions: ["notifications"] }, r));
          }
        } catch (e) {}
      }

      await new Promise(r => chrome.storage.local.set({ settings: { popupEnabled, releaseNotify, disabledHosts } }, r));
      closeSettingsModal();
      showToast("⚙️ Impostazioni salvate!");
    });
  }

  if (btnResetAllData) {
    btnResetAllData.addEventListener("click", async () => {
      if (!confirm("Sei sicuro? Questa azione cancellerà TUTTI i titoli, voti, note e impostazioni locali.")) return;
      await new Promise(r => chrome.storage.local.clear(r));
      await new Promise(r => chrome.storage.local.set({ has_seeded_mangas: true }, r));
      closeSettingsModal();
      showToast("🗑️ Tutti i dati locali sono stati azzerati.");
      loadAllData();
    });
  }

  // ===== 📥 IMPORTA DA MYANIMELIST (XML) E ANILIST (JSON) =====
  const btnImportMal = document.getElementById("btnImportMal");
  const malImportInput = document.getElementById("malImportInput");
  const btnImportAnilist = document.getElementById("btnImportAnilist");
  const anilistImportInput = document.getElementById("anilistImportInput");

  function mapExternalStatus(raw) {
    const s = String(raw || "").toLowerCase();
    if (s.includes("completed") || s === "complete") return "completato";
    if (s.includes("plan") || s.includes("planning")) return "da_vedere";
    if (s.includes("hold") || s.includes("paused") || s.includes("dropped")) return "in_pausa";
    return "in_corso";
  }

  if (btnImportMal && malImportInput) {
    btnImportMal.addEventListener("click", () => malImportInput.click());
    malImportInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const doc = new DOMParser().parseFromString(ev.target.result, "text/xml");
          const nodes = Array.from(doc.querySelectorAll("anime, manga"));
          if (nodes.length === 0) {
            showToast("⚠️ File XML MyAnimeList non valido o vuoto.");
            return;
          }
          const store = await new Promise(r => chrome.storage.local.get(["watchlist"], r));
          const watchlist = store.watchlist || {};
          let count = 0;

          for (const node of nodes) {
            const isManga = node.tagName.toLowerCase() === "manga";
            const rawTitle = node.querySelector("series_title, manga_title")?.textContent?.trim();
            if (!rawTitle) continue;
            const title = cleanTitle(rawTitle);
            if (!title) continue;
            const ep = parseInt(node.querySelector("my_watched_episodes, my_read_chapters")?.textContent || "0", 10) || 1;
            const tot = parseInt(node.querySelector("series_episodes, manga_chapters")?.textContent || "0", 10) || null;
            const status = mapExternalStatus(node.querySelector("my_status")?.textContent);
            const score = parseFloat(node.querySelector("my_score")?.textContent || "0") || null;
            const platform = isManga ? "MangaWorld" : "AnimeSaturn";
            const key = normalizeTitleKey(platform, title);

            if (!watchlist[key]) {
              watchlist[key] = {
                key,
                title,
                platform,
                platformIcon: isManga ? "📖" : "⛩️",
                type: isManga ? "manga" : "anime",
                season: 1,
                episode: ep,
                totalEpisodes: tot,
                status,
                rating: score && score > 0 ? score : null,
                lastUrl: "#",
                lastVisit: Date.now(),
                addedAt: Date.now(),
                poster: null,
                manual: true
              };
              count++;
            }
          }

          await new Promise(r => chrome.storage.local.set({ watchlist }, r));
          closeSettingsModal();
          loadAllData();
          showToast(`📥 Importati ${count} nuovi titoli da MyAnimeList!`);
        } catch (err) {
          showToast("⚠️ Errore durante la lettura del file XML.");
        }
      };
      reader.readAsText(file);
      malImportInput.value = "";
    });
  }

  if (btnImportAnilist && anilistImportInput) {
    btnImportAnilist.addEventListener("click", () => anilistImportInput.click());
    anilistImportInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          const entries = [];
          const lists = data?.data?.MediaListCollection?.lists || data?.lists || [];
          if (Array.isArray(lists) && lists.length) {
            lists.forEach(l => {
              if (Array.isArray(l.entries)) entries.push(...l.entries);
            });
          } else if (Array.isArray(data)) {
            entries.push(...data);
          }
          if (entries.length === 0) {
            showToast("⚠️ File JSON AniList non riconosciuto.");
            return;
          }
          const store = await new Promise(r => chrome.storage.local.get(["watchlist"], r));
          const watchlist = store.watchlist || {};
          let count = 0;

          for (const entry of entries) {
            const media = entry.media || entry;
            const rawTitle = media?.title?.english || media?.title?.romaji || media?.title?.userPreferred || (typeof media?.title === "string" ? media.title : "");
            if (!rawTitle) continue;
            const title = cleanTitle(rawTitle);
            const isManga = String(media?.type || "").toUpperCase() === "MANGA";
            const platform = isManga ? "MangaWorld" : "AnimeSaturn";
            const key = normalizeTitleKey(platform, title);
            if (!watchlist[key]) {
              const score = entry.score ? (entry.score > 10 ? entry.score / 10 : entry.score) : null;
              watchlist[key] = {
                key,
                title,
                platform,
                platformIcon: isManga ? "📖" : "⛩️",
                type: isManga ? "manga" : "anime",
                season: 1,
                episode: entry.progress || 1,
                totalEpisodes: media?.episodes || media?.chapters || null,
                status: mapExternalStatus(entry.status),
                rating: score && score > 0 ? Math.round(score * 2) / 2 : null,
                lastUrl: "#",
                lastVisit: Date.now(),
                addedAt: Date.now(),
                poster: media?.coverImage?.large || media?.coverImage?.medium || null,
                manual: true
              };
              count++;
            }
          }

          await new Promise(r => chrome.storage.local.set({ watchlist }, r));
          closeSettingsModal();
          loadAllData();
          showToast(`📥 Importati ${count} nuovi titoli da AniList!`);
        } catch (err) {
          showToast("⚠️ Errore durante la lettura del file JSON AniList.");
        }
      };
      reader.readAsText(file);
      anilistImportInput.value = "";
    });
  }

  // ===== 🔔 AVVISO USCITE DEL GIORNO =====
  (async function checkTodayReleases() {
    try {
      const res = await new Promise(r => chrome.storage.local.get(["settings", "lastReleaseNotifyDate", "watchlist"], r));
      if (!res?.settings?.releaseNotify) return;
      const todayKey = new Date().toISOString().slice(0, 10);
      if (res.lastReleaseNotifyDate === todayKey) return;
      const todayName = new Date().toLocaleDateString("it-IT", { weekday: "long" }).toLowerCase();
      const due = Object.values(res.watchlist || {}).filter(i =>
        i && i.type !== "hentai" && i.status !== "completato" &&
        i.releaseDay && i.releaseDay.toLowerCase().includes(todayName.slice(0, 3))
      );
      if (due.length > 0 && chrome.notifications) {
        chrome.notifications.create({
          type: "basic",
          iconUrl: chrome.runtime.getURL("icons/icon128.png"),
          title: `WatchTracker — ${due.length} uscite oggi!`,
          message: due.slice(0, 3).map(d => d.title).join(", ") + (due.length > 3 ? ` e altri ${due.length - 3}` : "")
        });
        await new Promise(r => chrome.storage.local.set({ lastReleaseNotifyDate: todayKey }, r));
      }
    } catch (e) {}
  })();

  // Chiudi i nuovi modal con Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (calendarModal && !calendarModal.classList.contains("hidden")) calendarModal.classList.add("hidden");
      if (domainModal && !domainModal.classList.contains("hidden")) domainModal.classList.add("hidden");
      if (themeModal && !themeModal.classList.contains("hidden")) themeModal.classList.add("hidden");
      if (settingsModal && !settingsModal.classList.contains("hidden")) settingsModal.classList.add("hidden");
    }
  });

  // Controlla se la pagina è stata aperta richiedendo aggiunta manuale o sincronizzazione dal popup
  const queryParams = new URLSearchParams(window.location.search);
  if (queryParams.get("action") === "add") {
    setTimeout(() => {
      btnAddManual.click();
    }, 150);
  } else if (queryParams.get("action") === "sync") {
    setTimeout(() => {
      btnSyncHistory.click();
    }, 200);
  }
});
