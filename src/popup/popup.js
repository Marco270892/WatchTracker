// popup.js - Finestra compatta con i due comandi principali
document.addEventListener("DOMContentLoaded", () => {
  const btnOpenDashboard = document.getElementById("btnOpenDashboard");
  const btnAddManualPopup = document.getElementById("btnAddManualPopup");
  const btnSyncHistory = document.getElementById("btnSyncHistory");
  const syncStatus = document.getElementById("syncStatus");

  // Carica statistiche rapide (esclude sempre i titoli della sezione nascosta 18+)
  chrome.storage.local.get(["watchlist"], (res) => {
    const items = Object.values(res?.watchlist || {}).filter(i => i && i.type !== "hentai");
    const watching = items.filter(i => i.status !== "completato" && i.status !== "da_vedere" && i.status !== "in_pausa").length;
    const manga = items.filter(i => i.type === "manga").length;
    const anime = items.filter(i => i.type === "anime").length;
    const other = items.filter(i => i.type === "film" || i.type === "serie").length;

    const elW = document.getElementById("pStatWatching");
    const elM = document.getElementById("pStatManga");
    const elA = document.getElementById("pStatAnime");
    const elO = document.getElementById("pStatOther");
    if (elW) elW.textContent = watching;
    if (elM) elM.textContent = manga;
    if (elA) elA.textContent = anime;
    if (elO) elO.textContent = other;
  });

  // Apri Schermata Completa
  btnOpenDashboard.addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html") });
  });

  // Apri Schermata con Modal di Inserimento a Mano
  if (btnAddManualPopup) {
    btnAddManualPopup.addEventListener("click", () => {
      chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html?action=add") });
    });
  }

  // Funzione di scansione e unificazione multi-sito
  async function performDirectScan(daysBack = 365) {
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

    const store = await new Promise(resolve => chrome.storage.local.get(["watchlist"], resolve));
    let watchlist = store.watchlist || {};

    for (const visit of unique) {
      const parsed = parseWatchItem(visit.url, visit.title);
      if (parsed && parsed.title) {
        const cleanT = cleanTitle(parsed.title);
        if (isJunkTitle(cleanT, parsed.url) || /^[a-f0-9]{12,}$/i.test(cleanT) || /^[0-9a-f_-]{16,}$/i.test(cleanT)) continue;
        if (parsed.type !== "film" && (parsed.episode === null || parsed.episode === undefined || isNaN(parsed.episode))) continue;
        if (parsed.episodeLabel && parsed.episodeLabel.includes("Scheda")) continue;

        const key = normalizeTitleKey(parsed.platform, cleanT);
        const existing = watchlist[key];

        let ep = parsed.episode;
        let season = parsed.season;
        let type = parsed.type;
        let totalEp = (type !== "film") ? (parsed.totalEpisodes || getKnownTotalEpisodes(cleanT) || (existing ? existing.totalEpisodes : null)) : null;

        if (existing) {
          // NON sovrascrivere tipo, status, titolo, piattaforma — solo episodio se più alto
          if (ep !== null && ep !== undefined) {
            if (existing.episode === null || existing.episode === undefined || ep > existing.episode) {
              existing.episode = ep;
              existing.season = season || existing.season;
              existing.lastUrl = parsed.url;
            }
          }
          // Aggiorna totalEpisodes solo se mancante
          if (totalEp && !existing.totalEpisodes) existing.totalEpisodes = totalEp;
          // Aggiorna timestamp solo se più recente
          existing.lastVisit = Math.max(visit.lastVisitTime || Date.now(), existing.lastVisit || 0);

          // Completamento automatico solo se l'utente non l'ha messo manualmente
          if (existing.type !== "film" && existing.episode && existing.totalEpisodes && existing.episode >= existing.totalEpisodes) {
            existing.status = "completato";
          }
        } else {
          // Solo aggiungere se NON esiste già
          let status = "in_corso";
          if (type !== "film" && ep && totalEp && ep >= totalEp) status = "completato";

          watchlist[key] = {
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
            status,
            poster: null
          };
        }
      }
    }

    // Pulizia e merge finale (solo siti verificati)
    const cleaned = {};
    for (const item of Object.values(watchlist)) {
      if (!item || !item.title) continue;
      if (/^[a-f0-9]{12,}$/i.test(item.title.trim())) continue;
      const cleanT = cleanTitle(item.title);
      if (isJunkTitle(cleanT, item.lastUrl) || /^[a-f0-9]{12,}$/i.test(cleanT) || /^[0-9a-f_-]{16,}$/i.test(cleanT)) continue;
      if (!item.manual && item.lastUrl && item.lastUrl !== "#" && !detectPlatform(item.lastUrl)) continue;
      // Rifiuta categoricamente schede senza episodio
      if (!item.manual && item.type !== "film" && (item.episode === null || item.episode === undefined || isNaN(item.episode))) continue;
      if (!item.manual && item.episodeLabel && item.episodeLabel.includes("Scheda")) continue;
      const key = normalizeTitleKey(item.platform || "Altro", cleanT);
      cleaned[key] = item;
    }

    await new Promise(resolve => chrome.storage.local.set({ watchlist: cleaned }, resolve));
    return Object.keys(cleaned).length;
  }

  // Click su Scansiona Cronologia: apre la dashboard con il Report interattivo di scelta
  btnSyncHistory.addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html?action=sync") });
  });
});
