// content.js - Rileva pagine aperte su siti di streaming e chiede conferma prima di salvare

(function () {
  try {
    const url = window.location.href;
    const pageTitle = document.title;
    const host = window.location.hostname.toLowerCase();

    // Escludi motori di ricerca, social o siti non di streaming
    if (host.includes("google.") || host.includes("youtube.com") || host.includes("facebook.com") || host.includes("studocu.com") || host.includes("wikipedia.org")) {
      return;
    }

    // Parser universale titolo ed episodio
    const item = parseWatchItem(url, pageTitle);
    if (!item || !item.title) return;

    // Regola: non tracciare schede senza episodio per Anime, Manga e Serie
    if (item.type !== "film" && (item.episode === null || item.episode === undefined || isNaN(item.episode))) return;
    if (item.episodeLabel && item.episodeLabel.includes("Scheda")) return;

    // Controlla impostazioni utente (popup abilitato / siti disabilitati)
    chrome.storage.local.get(["settings"], (sRes) => {
      const settings = sRes?.settings || {};
      if (settings.popupEnabled === false) return;
      const disabledHosts = Array.isArray(settings.disabledHosts) ? settings.disabledHosts : [];
      if (disabledHosts.some(h => h && host.includes(h.toLowerCase()))) return;

      // Verifica con il background se questo titolo è già registrato nel database
      chrome.runtime.sendMessage({
        action: "CHECK_STATUS",
        item: item
      }, async (statusRes) => {
        if (chrome.runtime.lastError) return;
        if (!statusRes) return;

        // Se il titolo è già salvato ed è esattamente allo stesso episodio senza nuove info, non disturbiamo
        if (statusRes.inDatabase) {
          if (statusRes.isFilm && statusRes.isCompleted) {
            return;
          }
          if (statusRes.isSame && !statusRes.hasNewPoster && !statusRes.hasNewTotal) {
            return;
          }
        }

        // Se il background ha già una locandina salvata per quest'opera, usiamola
        if (statusRes.existing?.poster) {
          item.poster = statusRes.existing.poster;
        }

        // Se ancora manca la locandina, proviamo a estrarla dalla pagina attuale o dal link
        if (!item.poster) {
          item.poster = await resolvePagePoster(item);
        }

        // Mostra il popup interattivo intelligente di conferma / aggiornamento
        showConfirmationPopup(item, statusRes);
      });
    });

  } catch (e) {
    console.error("WatchTracker content script error:", e);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Verifica se un URL di immagine è valido e non è un'icona o un logo generico
  function isValidPoster(src) {
    if (!src || typeof src !== "string") return false;
    const s = src.toLowerCase();
    if (s.includes("logo") || s.includes("icon") || s.includes("avatar") || s.includes("placeholder") || s.includes("1x1") || s.includes("spinner") || s.includes("/chapters/") || s.startsWith("data:image/svg")) {
      return false;
    }
    return true;
  }

  // Cerca la locandina nella pagina corrente o nella pagina info dello streaming
  async function resolvePagePoster(item) {
    const host = window.location.hostname.toLowerCase();

    // 1. Se siamo su MangaWorld / MangaWorldAdult su /read/..., prendiamo SEMPRE la copertina
    //    dalla scheda principale /manga/<id>/<slug> (mai dalla pagina del capitolo!)
    if (host.includes("mangaworld") && window.location.pathname.includes("/read/")) {
      const m = window.location.pathname.match(/(\/manga\/\d+\/[^\/]+)/i);
      if (m) {
        const mainUrl = `https://${window.location.hostname}${m[1]}`;
        try {
          const resp = await fetch(mainUrl);
          if (resp.ok) {
            const html = await resp.text();
            const doc = new DOMParser().parseFromString(html, "text/html");
            const mwSelectors = [
              ".thumb img", ".comic-cover img", ".single-comic .thumb img",
              ".manga-cover img", ".info-image img"
            ];
            for (const sel of mwSelectors) {
              const el = doc.querySelector(sel);
              const src = el?.getAttribute("src") || el?.getAttribute("data-src");
              if (src && isValidPoster(src)) return new URL(src, mainUrl).href;
            }
            const og = doc.querySelector('meta[property="og:image"]')?.getAttribute("content");
            if (og && isValidPoster(og)) return new URL(og, mainUrl).href;
          }
        } catch (e) { }
      }
      // Su /read/ di MangaWorld/MangaWorldAdult non usiamo immagini casuali del capitolo
      return null;
    }

    // 2. Meta tag OpenGraph e Twitter
    const metaImg = document.querySelector('meta[property="og:image"]')?.content ||
      document.querySelector('meta[name="twitter:image"]')?.content ||
      document.querySelector('meta[property="og:image:url"]')?.content ||
      document.querySelector('link[rel="image_src"]')?.href;
    if (metaImg && isValidPoster(metaImg)) return metaImg;

    // 3. Classi tipiche dei siti di anime, manga e streaming
    const selectors = [
      ".cover-anime img", "img.cover-anime", ".cover-anime",
      ".anime-cover img", "img.anime-cover",
      ".locandina img", "img.locandina",
      ".manga-cover img", "img.manga-cover",
      ".thumb img", ".thumbnail img",
      ".title-poster img", ".poster img", "img.poster",
      "[class*='poster'] img", "[class*='cover'] img",
      ".main-holder img", ".movie-poster img"
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      const src = el?.src || el?.dataset?.src || el?.getAttribute("data-src");
      if (src && isValidPoster(src)) return src;
    }

    // 4. Se siamo su AnimeSaturn e siamo nella pagina /ep/..., proviamo a ricavare la copertina dalla scheda anime
    if (host.includes("animesaturn")) {
      const animeLink = document.querySelector('a[href*="/anime/"]')?.href;
      let targetUrl = animeLink;
      if (!targetUrl) {
        const m = window.location.pathname.match(/\/ep\/(.+?)(?:-\d+)?$/i);
        if (m) targetUrl = `https://${window.location.hostname}/anime/${m[1]}`;
      }
      if (targetUrl) {
        try {
          const resp = await fetch(targetUrl);
          if (resp.ok) {
            const html = await resp.text();
            const doc = new DOMParser().parseFromString(html, "text/html");
            const found = doc.querySelector('meta[property="og:image"]')?.content ||
              doc.querySelector('.cover-anime img, img.cover-anime, .anime-cover img')?.src;
            if (found && isValidPoster(found)) return new URL(found, targetUrl).href;
          }
        } catch (e) { }
      }
    }

    return null;
  }

  // Mostra il popup di conferma / aggiornamento intelligente
  function showConfirmationPopup(item, statusRes) {
    // Evita duplicati
    const existing = document.getElementById("wt-confirm-popup");
    if (existing) existing.remove();

    const popup = document.createElement("div");
    popup.id = "wt-confirm-popup";

    const inDb = statusRes && statusRes.inDatabase;
    const isHigher = statusRes && statusRes.isHigher;
    const isLower = statusRes && statusRes.isLower;
    const isSame = statusRes && statusRes.isSame;
    const isFilm = item.type === "film" || (statusRes && statusRes.isFilm);
    const isHentai = item.type === "hentai";
    const isManga = item.type === "manga" || isHentai;
    const isSerie = item.type === "serie";
    const epPrefix = isManga ? "Cap." : "Ep.";

    let badgeText = "✨ Nuovo Titolo";
    let badgeColor = "#34d399";
    let badgeBg = "rgba(16, 185, 129, 0.2)";
    let badgeBorder = "rgba(16, 185, 129, 0.4)";

    let comparisonHtml = "";
    let questionText = "";
    let btnConfirmText = "➕ Aggiungi Titolo";
    let btnIgnoreText = "✕ Non aggiungere";

    let labelEp = "";
    if (isHentai) {
      labelEp = `🔞 Capitolo ${item.episode}`;
    } else if (isManga) {
      labelEp = `📖 Capitolo ${item.episode}`;
    } else if (isFilm) {
      labelEp = `🎬 Film Completo`;
    } else if (isSerie && item.season && item.episode) {
      labelEp = `📺 Stagione ${item.season} • Ep. ${item.episode}`;
    } else {
      labelEp = `⛩️ Episodio ${item.episode}${item.totalEpisodes ? ` / ${item.totalEpisodes}` : ""}`;
    }

    if (inDb) {
      if (isFilm) {
        badgeText = "🎬 Film nel Database";
        badgeColor = "#f472b6";
        badgeBg = "rgba(236, 72, 153, 0.2)";
        badgeBorder = "rgba(236, 72, 153, 0.4)";
        questionText = "Film già presente nella tua lista. Vuoi segnarlo come visto e salvare questo link?";
        btnConfirmText = "✅ Segna come Visto";
        btnIgnoreText = "✕ Ignora";
      } else if (isHigher) {
        badgeText = "🔄 Aggiorna Progresso";
        badgeColor = "#c084fc";
        badgeBg = "rgba(168, 85, 247, 0.2)";
        badgeBorder = "rgba(168, 85, 247, 0.4)";
        comparisonHtml = `
          <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(168, 85, 247, 0.35); border-radius: 6px; padding: 6px 10px; margin: 6px 0 8px 0; display: flex; align-items: center; justify-content: space-between; font-size: 11px;">
            <span style="color: #94a3b8;">Nel database: <strong style="color: #e2e8f0;">${epPrefix} ${statusRes.savedEpisode || 0}</strong></span>
            <span style="color: #c084fc; font-weight: 700; font-size: 13px;">➔</span>
            <span style="color: #34d399; font-weight: 700;">Nuovo: ${epPrefix} ${item.episode}</span>
          </div>
        `;
        questionText = "Opera già salvata nello storico. Vuoi aggiornare le informazioni a questo episodio?";
        btnConfirmText = `🔄 Aggiorna a ${epPrefix} ${item.episode}`;
        btnIgnoreText = `✕ Mantieni ${epPrefix} ${statusRes.savedEpisode || 0}`;
      } else if (isLower) {
        badgeText = "⏪ Rewatch Precedente";
        badgeColor = "#fbbf24";
        badgeBg = "rgba(245, 158, 11, 0.2)";
        badgeBorder = "rgba(245, 158, 11, 0.4)";
        comparisonHtml = `
          <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(245, 158, 11, 0.35); border-radius: 6px; padding: 6px 10px; margin: 6px 0 8px 0; display: flex; align-items: center; justify-content: space-between; font-size: 11px;">
            <span style="color: #94a3b8;">Nel database: <strong style="color: #fbbf24;">${epPrefix} ${statusRes.savedEpisode}</strong></span>
            <span style="color: #94a3b8;">Ora guardi: <strong>${epPrefix} ${item.episode}</strong></span>
          </div>
        `;
        questionText = "Stai guardando un episodio precedente. Vuoi reimpostare il progresso a questo episodio?";
        btnConfirmText = `⏪ Reimposta a ${epPrefix} ${item.episode}`;
        btnIgnoreText = `✕ Mantieni ${epPrefix} ${statusRes.savedEpisode}`;
      } else {
        badgeText = "ℹ️ Dati nel Database";
        badgeColor = "#38bdf8";
        badgeBg = "rgba(56, 189, 248, 0.2)";
        badgeBorder = "rgba(56, 189, 248, 0.4)";
        questionText = `Opera già salvata (${epPrefix} ${item.episode}). Vuoi aggiornare la copertina e il link recente?`;
        btnConfirmText = "✓ Aggiorna Dettagli";
        btnIgnoreText = "✕ Ignora";
      }
    } else {
      badgeText = "✨ Nuovo Titolo";
      badgeColor = "#34d399";
      badgeBg = "rgba(16, 185, 129, 0.2)";
      badgeBorder = "rgba(16, 185, 129, 0.4)";
      questionText = "Questo titolo non è ancora presente nel tuo storico. Vuoi aggiungerlo al database?";
      btnConfirmText = "➕ Aggiungi Titolo";
      btnIgnoreText = "✕ Non aggiungere";
    }

    const safeTitle = escapeHtml(item.title);
    const safePoster = item.poster ? escapeHtml(item.poster) : "";
    const safeIcon = escapeHtml(item.platformIcon || "📺");
    const safeLabelEp = escapeHtml(labelEp);

    const posterHtml = safePoster
      ? `<img src="${safePoster}" alt="Cover" style="width:48px; height:68px; object-fit:cover; border-radius:8px; border:1px solid rgba(255,255,255,0.15); box-shadow:0 4px 12px rgba(0,0,0,0.5); flex-shrink:0;" />`
      : `<div style="width:48px; height:68px; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, rgba(124,58,237,0.3), rgba(2,132,199,0.3)); border-radius:8px; font-size:24px; border:1px solid rgba(255,255,255,0.15); flex-shrink:0;">${safeIcon}</div>`;

    popup.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <div style="display:flex; align-items:center; gap:8px;">
          <span style="font-size:14px;">${safeIcon}</span>
          <span style="font-size:10px; font-weight:700; color:${badgeColor}; background:${badgeBg}; border:1px solid ${badgeBorder}; padding:2px 7px; border-radius:6px; letter-spacing:0.5px; text-transform:uppercase;">${escapeHtml(badgeText)}</span>
        </div>
        <button id="wt-btn-close" style="background:transparent; border:none; color:rgba(255,255,255,0.5); font-size:16px; cursor:pointer; line-height:1; padding:2px 4px;">✕</button>
      </div>

      <div style="display:flex; gap:12px; align-items:center; margin-bottom:12px;">
        ${posterHtml}
        <div style="flex:1; min-width:0;">
          <div style="font-size:14px; font-weight:700; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:2px;" title="${safeTitle}">${safeTitle}</div>
          <div style="font-size:12px; color:#38bdf8; font-weight:600; margin-bottom:2px;">${safeLabelEp}</div>
          ${comparisonHtml}
          <div style="font-size:11px; color:rgba(255,255,255,0.65); line-height:1.3;">${escapeHtml(questionText)}</div>
        </div>
      </div>

      <div id="wt-actions-row" style="display:flex; gap:8px;">
        <button id="wt-btn-confirm" style="flex:1; background:linear-gradient(135deg, #7c3aed, #0284c7); color:#fff; border:none; padding:8px 12px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer; box-shadow:0 4px 14px rgba(124,58,237,0.35); transition:all 0.2s ease;">
          ${escapeHtml(btnConfirmText)}
        </button>
        <button id="wt-btn-ignore" style="background:rgba(255,255,255,0.08); color:#94a3b8; border:1px solid rgba(255,255,255,0.12); padding:8px 10px; border-radius:8px; font-size:12px; font-weight:500; cursor:pointer; transition:all 0.2s ease; white-space:nowrap;">
          ${escapeHtml(btnIgnoreText)}
        </button>
      </div>
    `;

    popup.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 2147483647;
      background: linear-gradient(135deg, rgba(18, 24, 43, 0.96), rgba(13, 17, 33, 0.96));
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid rgba(139, 92, 246, 0.5);
      border-radius: 14px;
      padding: 14px 16px;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.65), 0 0 16px rgba(139, 92, 246, 0.25);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      width: 330px;
      box-sizing: border-box;
      opacity: 0;
      transform: translateX(110%);
      transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
      pointer-events: auto;
    `;

    document.body.appendChild(popup);

    // Animazione di ingresso
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        popup.style.opacity = "1";
        popup.style.transform = "translateX(0)";
      });
    });

    function closePopup() {
      popup.style.opacity = "0";
      popup.style.transform = "translateX(110%)";
      setTimeout(() => popup.remove(), 350);
    }

    // Gestione Ignora e Chiudi (NON salva nulla)
    const btnIgnore = popup.querySelector("#wt-btn-ignore");
    const btnClose = popup.querySelector("#wt-btn-close");
    btnIgnore.addEventListener("click", closePopup);
    btnClose.addEventListener("click", closePopup);

    // Gestione Conferma (Salva / Aggiorna nel database)
    const btnConfirm = popup.querySelector("#wt-btn-confirm");
    btnConfirm.addEventListener("click", () => {
      btnConfirm.disabled = true;
      btnConfirm.textContent = "⏳ Aggiornamento...";

      if (isLower) {
        item.forceEpisode = true;
      }

      chrome.runtime.sendMessage({
        action: "RECORD_VISIT",
        item: item
      }, (response) => {
        const actionsRow = popup.querySelector("#wt-actions-row");
        if (actionsRow) {
          const successMsg = inDb ? "Informazioni aggiornate nel database!" : "Aggiunto allo storico con successo!";
          actionsRow.innerHTML = `
            <div style="flex:1; display:flex; align-items:center; justify-content:center; gap:6px; color:#34d399; font-size:12px; font-weight:600; padding:6px 0;">
              <span>✅</span> ${successMsg}
            </div>
          `;
        }
        setTimeout(closePopup, 1400);
      });
    });

    // Auto-chiusura dopo 25 secondi senza interazione
    const autoCloseTimer = setTimeout(() => {
      if (popup.parentNode) closePopup();
    }, 25000);

    popup.addEventListener("mouseenter", () => clearTimeout(autoCloseTimer));

    // Se si entra in fullscreen video, nascondi per non disturbare la visione
    document.addEventListener("fullscreenchange", () => {
      if (document.fullscreenElement) {
        popup.style.display = "none";
      } else {
        popup.style.display = "block";
      }
    });
  }
})();
