"""
scan_chrome_history.py
Script di supporto opzionale: legge direttamente il database SQLite della cronologia di Chrome su Windows
e genera un file JSON con Anime, Serie TV e Film visti su AnimeSaturn e StreamingCommunity.
"""

import os
import shutil
import sqlite3
import re
import json
from datetime import datetime, timedelta

def get_chrome_history_path():
    local_app_data = os.environ.get("LOCALAPPDATA")
    if not local_app_data:
        return None
    return os.path.join(local_app_data, r"Google\Chrome\User Data\Default\History")

def chrome_time_to_datetime(chrome_time):
    if not chrome_time:
        return None
    try:
        return datetime(1601, 1, 1) + timedelta(microseconds=chrome_time)
    except Exception:
        return None

def clean_title(title):
    if not title:
        return ""
    t = title.strip()
    t = re.sub(r"^(AnimeSaturn|StreamingCommunity)\s*[-–|:]\s*", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\s*[-–|:]\s*(AnimeSaturn|StreamingCommunity|Streaming|Guarda Serie).*$", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\s+Streaming.*$", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\s*(?:Episodio|Ep\.?)\s*\d+.*$", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\s*[-–]\s*Stagione\s*\d+.*$", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\s*\(?(Sub\s*ITA|ITA|FHD|HD|4K|BDRip|BD)\)?", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\s+ITA$", "", t, flags=re.IGNORECASE)
    t = re.sub(r"\s+Sub\s*ITA$", "", t, flags=re.IGNORECASE)
    return t.strip().rstrip("-–|: ")

def is_junk(title, url):
    if not title:
        return True
    t = title.lower().strip()
    if t in ["animesaturn", "streamingcommunity", "streamingcommunityz"]:
        return True
    if t.startswith("anime in") or "cerca con google" in t or "google search" in t:
        return True
    if "lista anime" in t or "filtro:" in t or t in ["streaming", "film", "serie tv"]:
        return True
    if len(t) <= 2:
        return True
    return False

def parse_entry(url, title):
    url_lower = url.lower()
    platform = None
    if "animesaturn" in url_lower:
        platform = "AnimeSaturn"
    elif "streamingcommunity" in url_lower:
        platform = "StreamingCommunity"
    else:
        return None

    ct = clean_title(title)
    if is_junk(ct, url):
        return None

    ep = None
    season = None

    ep_match = re.search(r"(?:Episodio|Ep\.?|[-_]ep[-_]?)\s*(\d+)", (title or "") + " " + url, re.IGNORECASE)
    if ep_match:
        ep = int(ep_match.group(1))

    season_match = re.search(r"Stagione\s*(\d+)", (title or "") + " " + url, re.IGNORECASE)
    if season_match:
        season = int(season_match.group(1))

    if platform == "AnimeSaturn":
        item_type = "anime"
    elif season is not None or ep is not None:
        item_type = "serie"
    else:
        item_type = "film"

    return {
        "platform": platform,
        "type": item_type,
        "title": ct,
        "season": season,
        "episode": ep,
        "url": url
    }

def main():
    history_path = get_chrome_history_path()
    if not history_path or not os.path.exists(history_path):
        print(f"File cronologia non trovato nel percorso: {history_path}")
        return

    temp_db = "temp_chrome_history.db"
    try:
        shutil.copy2(history_path, temp_db)
        conn = sqlite3.connect(temp_db)
        cursor = conn.cursor()

        query = """
            SELECT url, title, visit_count, last_visit_time
            FROM urls
            WHERE url LIKE '%animesaturn%' OR url LIKE '%streamingcommunity%'
            ORDER BY last_visit_time ASC
        """
        cursor.execute(query)
        rows = cursor.fetchall()

        results = {}
        for url, title, count, last_visit_time in rows:
            parsed = parse_entry(url, title)
            if parsed and parsed["title"]:
                clean_key = re.sub(r"[^a-z0-9]", "", parsed["title"].lower())
                key = f"{parsed['platform'].lower()}_{clean_key}"
                dt = chrome_time_to_datetime(last_visit_time)
                dt_str = dt.strftime("%Y-%m-%d %H:%M:%S") if dt else "Sconosciuta"

                if key not in results:
                    results[key] = {
                        "platform": parsed["platform"],
                        "type": parsed["type"],
                        "title": parsed["title"],
                        "episode": parsed["episode"],
                        "season": parsed["season"],
                        "last_url": url,
                        "last_visit": dt_str,
                        "status": "completato" if parsed["type"] == "film" else "in_corso",
                        "visits_count": count
                    }
                else:
                    if parsed["type"] == "serie":
                        results[key]["type"] = "serie"
                    if parsed["episode"] is not None:
                        if results[key]["episode"] is None or parsed["episode"] > results[key]["episode"]:
                            results[key]["episode"] = parsed["episode"]
                            results[key]["season"] = parsed["season"] or results[key]["season"]
                    results[key]["last_visit"] = dt_str
                    results[key]["last_url"] = url
                    results[key]["visits_count"] += count

        print("=" * 65)
        print(f"Trovati {len(results)} titoli raggruppati (Anime, Serie TV, Film):")
        print("=" * 65)

        for item in sorted(results.values(), key=lambda x: x["title"]):
            tipo = "⛩️ Anime" if item["type"] == "anime" else ("📺 Serie" if item["type"] == "serie" else "🎬 Film")
            ep_info = ""
            if item["type"] == "film":
                ep_info = "Film Completo"
            elif item.get("season") and item.get("episode"):
                ep_info = f"Stagione {item['season']} • Episodio {item['episode']}"
            elif item.get("episode"):
                ep_info = f"Episodio {item['episode']}"
            else:
                ep_info = "Scheda"
            print(f"[{tipo}] {item['title']} -> {ep_info} ({item['last_visit']})")

        with open("cronologia_trovata.json", "w", encoding="utf-8") as f:
            json.dump(list(results.values()), f, ensure_ascii=False, indent=2)

        print("\nEsportato con successo in: cronologia_trovata.json (importabile nella dashboard!)")

        conn.close()
    except Exception as e:
        print("Errore durante la lettura:", e)
    finally:
        if os.path.exists(temp_db):
            os.remove(temp_db)

if __name__ == "__main__":
    main()
