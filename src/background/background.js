// background.js - Gestione cronologia Chrome e storage
importScripts('../shared/parser.js');

async function getStoredData() {
  const data = await chrome.storage.local.get(["watchlist", "settings"]);
  return {
    watchlist: data.watchlist || {},
    settings: data.settings || { autoSync: true }
  };
}

async function saveWatchlist(watchlist) {
  await chrome.storage.local.set({ watchlist });
}

// Aggiorna o unifica una voce — NON sovrascrive dati manuali, aggiunge solo il mancante
// Ritorna { item, action } dove action = "new" | "updated" | "unchanged" | null
async function upsertWatchItem(parsedItem, visitTime) {
  if (!parsedItem || !parsedItem.title) return null;
  const cleanT = cleanTitle(parsedItem.title);
  if (isJunkTitle(cleanT, parsedItem.url)) return null;
  if (/^[a-f0-9]{12,}$/i.test(cleanT) || /^[0-9a-f_-]{16,}$/i.test(cleanT)) return null;

  // Rifiuta categoricamente schede anime, serie o manga senza episodio/capitolo
  if (parsedItem.type !== "film" && (parsedItem.episode === null || parsedItem.episode === undefined || isNaN(parsedItem.episode))) {
    return null;
  }
  if (parsedItem.episodeLabel && parsedItem.episodeLabel.includes("Scheda")) {
    return null;
  }

  const { watchlist } = await getStoredData();
  const key = normalizeTitleKey(parsedItem.platform, cleanT);
  const now = visitTime || Date.now();

  // Cerca per chiave esatta o per corrispondenza del titolo su tutte le piattaforme
  let existingKey = key;
  let existing = watchlist[key];
  if (!existing) {
    const normSearch = normalizeTitleKey("", cleanT);
    const crossPlatform = Object.values(watchlist).find(it => it && normalizeTitleKey("", it.title) === normSearch);
    if (crossPlatform) {
      existing = crossPlatform;
      existingKey = crossPlatform.key;
    }
  }

  let action = "new";

  if (existing) {
    action = "unchanged";
    let changed = false;

    // Aggiorna episodio se il nuovo è più alto o se è richiesto forzatamente (es. rewatch)
    if (parsedItem.episode !== null && parsedItem.episode !== undefined) {
      if (existing.episode === null || existing.episode === undefined || parsedItem.episode > existing.episode || parsedItem.forceEpisode) {
        existing.episode = parsedItem.episode;
        existing.season = parsedItem.season || existing.season;
        existing.lastUrl = parsedItem.url;
        changed = true;
        action = "updated";
      }
    }

    // Se è un film, segna come visto
    if (parsedItem.type === "film" || existing.type === "film") {
      if (existing.status !== "completato") {
        existing.status = "completato";
        changed = true;
        action = "updated";
      }
      if (parsedItem.url) {
        existing.lastUrl = parsedItem.url;
        changed = true;
      }
    }

    // Aggiorna totalEpisodes solo se mancante
    const newTotal = parsedItem.totalEpisodes || getKnownTotalEpisodes(cleanT);
    if (newTotal && !existing.totalEpisodes) {
      existing.totalEpisodes = newTotal;
      changed = true;
    }

    // Aggiorna poster se mancante o se ne viene fornito uno valido
    if (parsedItem.poster && (!existing.poster || parsedItem.forcePoster)) {
      existing.poster = parsedItem.poster;
      changed = true;
    }

    // Aggiorna timestamp se più recente
    if (now > (existing.lastVisit || 0)) {
      existing.lastVisit = now;
      changed = true;
    }

    // Verifica completamento automatico
    if (existing.episode && existing.totalEpisodes && existing.episode >= existing.totalEpisodes) {
      if (existing.status !== "completato") {
        existing.status = "completato";
        changed = true;
      }
    }

    watchlist[existingKey] = existing;
    await saveWatchlist(watchlist);
    return { item: existing, action: changed ? "updated" : "unchanged" };
  } else {
    // Nuovo elemento
    let episode = parsedItem.episode;
    let season = parsedItem.season || 1;
    let totalEpisodes = parsedItem.totalEpisodes || getKnownTotalEpisodes(cleanT) || null;
    let status = "in_corso";

    if (episode && totalEpisodes && episode >= totalEpisodes) {
      status = "completato";
    }

    watchlist[key] = {
      key: key,
      title: cleanT,
      platform: parsedItem.platform,
      platformIcon: parsedItem.platformIcon || (parsedItem.platform === "AnimeSaturn" ? "⛩️" : "🎬"),
      type: parsedItem.type,
      season: season,
      episode: episode,
      totalEpisodes: totalEpisodes,
      episodeLabel: "",
      lastUrl: parsedItem.url || "#",
      lastVisit: now,
      status: status,
      poster: parsedItem.poster || null
    };
  }

  await saveWatchlist(watchlist);
  return { item: watchlist[key], action: action };
}

// Sincronizzazione automatica dalla cronologia rimossa su richiesta dell'utente.
// Ora il tracciamento avviene solo quando l'utente conferma tramite popup nella pagina
// oppure tramite inserimento a mano.

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "CHECK_STATUS") {
    (async () => {
      const parsedItem = request.item;
      if (!parsedItem || !parsedItem.title) {
        sendResponse({ inDatabase: false, isNew: true });
        return;
      }
      const { watchlist } = await getStoredData();
      const cleanT = cleanTitle(parsedItem.title);
      const key = normalizeTitleKey(parsedItem.platform, cleanT);
      
      // Cerca per chiave esatta o per corrispondenza del titolo su tutte le piattaforme
      let existing = watchlist[key];
      if (!existing) {
        const normSearch = normalizeTitleKey("", cleanT);
        existing = Object.values(watchlist).find(it => it && normalizeTitleKey("", it.title) === normSearch);
      }

      if (existing) {
        const isFilm = existing.type === "film" || parsedItem.type === "film";
        if (isFilm) {
          sendResponse({
            inDatabase: true,
            isNew: false,
            isFilm: true,
            isCompleted: existing.status === "completato",
            existing: existing,
            savedStatus: existing.status
          });
        } else {
          const curEp = parsedItem.episode;
          const hasEp = curEp !== null && curEp !== undefined && !isNaN(curEp);
          const savedEp = existing.episode;
          const isHigher = hasEp && (savedEp === null || curEp > savedEp);
          const isSame = hasEp && savedEp !== null && curEp === savedEp;
          const isLower = hasEp && savedEp !== null && curEp < savedEp;

          sendResponse({
            inDatabase: true,
            isNew: false,
            isFilm: false,
            existing: existing,
            isHigher: isHigher,
            isSame: isSame,
            isLower: isLower,
            currentEpisode: curEp,
            savedEpisode: savedEp,
            savedSeason: existing.season || 1,
            savedStatus: existing.status,
            hasNewPoster: !existing.poster && !!parsedItem.poster,
            hasNewTotal: !existing.totalEpisodes && !!parsedItem.totalEpisodes
          });
        }
      } else {
        sendResponse({
          inDatabase: false,
          isNew: true,
          existing: null,
          currentEpisode: parsedItem.episode
        });
      }
    })();
    return true;
  }

  if (request.action === "RECORD_VISIT") {
    upsertWatchItem(request.item, Date.now()).then(result => {
      sendResponse({ success: true, result: result });
    });
    return true;
  }

  if (request.action === "OPEN_DASHBOARD") {
    chrome.tabs.create({ url: chrome.runtime.getURL("src/dashboard/dashboard.html") });
    sendResponse({ success: true });
    return true;
  }
});
