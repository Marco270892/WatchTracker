# 📺 WatchTracker

Estensione Chrome per tenere traccia di anime, manga, serie TV e film. I dati restano nel tuo browser.

## Installazione
1. Scarica o clona questo repository.
2. Apri `chrome://extensions` e attiva **Modalità sviluppatore**.
3. Clicca **Carica estensione non pacchettizzata** e scegli la cartella che contiene `manifest.json`.

## Funzioni
- Popup di conferma sui siti supportati (vedi `manifest.json`).
- Dashboard con ricerca, filtri, inserimento manuale, importazione ed esportazione JSON.
- Sincronizzazione dalla cronologia, avviata da te, con report di scelta prima del salvataggio.

## Script opzionale
`python scripts/scan_chrome_history.py` (Windows) crea `cronologia_trovata.json`. Contiene la tua cronologia: non pubblicarlo.

## Privacy
Vedi [PRIVACY.md](PRIVACY.md).

## Note
WatchTracker non ospita e non fornisce contenuti.

## Licenza
Distribuito con licenza [MIT](LICENSE).
