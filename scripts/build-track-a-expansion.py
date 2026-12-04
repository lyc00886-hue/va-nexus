#!/usr/bin/env python3
"""Build the preview-only Track A expansion seed.

Reads the issued verified shortlist and the live 126 snapshot, re-checks
Wave 1 works against museum / Commons APIs, then harvests further Track A
rows from Cleveland Open Access, the Art Institute of Chicago, and (only
to fill an honest Hong Kong gap) Wikimedia Commons files whose licence
short-name is public domain, CC0, CC BY, or CC BY-SA.

Does not write to Supabase. Does not invent names. A row is kept only when
the Wikidata QID, dedup, autograph, and licence gates all pass.
"""

from __future__ import annotations

import csv
import html
import json
import re
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from opencc import OpenCC

ROOT = Path(__file__).resolve().parents[1]
VERIFIED_CSV = ROOT / "scripts/data/verified-new-unique.csv"
LIVE_CSV = ROOT / "scripts/data/live-126-artists-catalog.csv"
OUT_PATH = ROOT / "src/data/track-a-expansion.json"
AUDIT_PATH = ROOT / "src/data/track-a-expansion-audit.json"
CACHE_DIR = Path("/tmp/track-a-build")
UA = "va-nexus-track-a-audit/1.0 (student art library; public-copyright verification)"
T2S = OpenCC("t2s")

QUOTAS = {"craft": 84, "print": 76, "china": 117, "hk": 91}
BAD_URL_MARKERS = (
    "clevelandart.org/art/1997.95",
    "clevelandart.org/art/1966.11",
    "clevelandart.org/art/1961.38",
    "clevelandart.org/art/2013.51",
    "clevelandart.org/art/1924.989",
    "clevelandart.org/art/1961.261",
    "clevelandart.org/art/1944.90",
    "clevelandart.org/art/1970.160",
    "clevelandart.org/art/1959.190",
    "page/14609965",
    "page/63792726",
)
TRACK_B_ZH = {"文樓", "朱銘", "唐景森", "張義", "蛙王", "郭孟浩", "周綠雲", "劉國松", "劉天池", "致穎"}
TRACK_B_EN = {
    "van lau",
    "ju ming",
    "tong king sum",
    "cheung yee",
    "kwok mang ho",
    "frog king",
    "irene chou",
    "liu kuo sung",
    "liu kuo-sung",
    "kwan sheung chi",
}
# Medium anchors may keep the issued genre 界畫. This scan is for particles that
# must not appear in a medium string this script composes.
FORBIDDEN = set("的把啲來来咇嘉嗻闘在吧嗰嘜嘢闞咯")

FAMILY_RE = re.compile(
    r"水墨|書畫|书画|書法|书法|彩墨|國畫|国画|工筆|工笔|寫意|写意|絹本|绢本|"
    r"油畫|油画|西畫|西画|繪畫|绘画|油彩|塑膠彩|塑胶彩|"
    r"版畫|版画|素描|平面|拼貼|拼贴|絲網|丝网|印刷|"
    r"雕塑|木雕|立體|立体|銅像|铜像|"
    r"裝置|装置|建築|建筑|"
    r"攝影|摄影|錄像|录像|數碼|数码|電影|电影|動畫|动画|"
    r"觀念|观念|行為|行为|混合|聲音|声音|表演|"
    r"\bink\b|calligraphy|\boil\b|\bpainting\b|enamel|acrylic|silkscreen|\bprint\b|collage|\bdrawing\b|"
    r"sculpture|carving|installation|architecture|\bphoto|video|digital|\bfilm\b|"
    r"conceptual|performance|\bmixed\b|\bsound\b",
    re.I,
)
BAD_NAME_RE = re.compile(
    r"^(after|follower of|workshop of|studio of|school of|circle of|style of|manner of|"
    r"copy after|attributed to|imitator of|tradition of|unknown|unidentified|anonymous)\b",
    re.I,
)
BAD_BIT_RE = re.compile(
    r"\b(after|follower of|workshop of|studio of|school of|circle of|style of|manner of|"
    r"copy after|attributed to|imitator of|tradition of|spurious|formerly attributed)\b",
    re.I,
)
LICENCE_OK_RE = re.compile(
    r"^(Public domain|CC0|PD-Art|PD-old-100|PD-old-70-expired|"
    r"CC BY(?: 1\.0| 2\.0| 2\.5| 3\.0| 4\.0)?|"
    r"CC BY-SA(?: 1\.0| 2\.0| 2\.5| 3\.0| 4\.0)?)$"
)
CHINA_Q = {
    "Q148",  # PRC
    "Q865",  # Taiwan
    "Q13426199",  # ROC 1912–1949
    "Q8733",  # Qing
    "Q9903",  # Ming
    "Q7313",  # Yuan
    "Q7462",  # Song
    "Q9683",  # Tang
    "Q9683",
}
HK_Q = "Q8646"
HUMAN_Q = "Q5"
MAKER_ROLES = {
    "artist",
    "painter",
    "sculptor",
    "photographer",
    "designer",
    "maker",
    "ceramicist",
    "calligrapher",
    "printmaker",
    "artist/maker",
    "architect",
    "illustrator",
}

WAVE1_WORKS = {
    "倪瓚": {"kind": "met", "id": 45636, "origin": "水墨山水", "origin_en": "Ink landscape"},
    "博斯": {"kind": "met", "id": 435724, "origin": "油畫", "origin_en": "Oil painting"},
    "喬托": {"kind": "met", "id": 436504, "origin": "蛋彩／繪畫", "origin_en": "Tempera painting"},
    "提香": {"kind": "met", "id": 437827, "origin": "油畫", "origin_en": "Oil painting"},
    "維梅爾": {"kind": "met", "id": 437881, "origin": "油畫", "origin_en": "Oil painting"},
    "蘇漢臣": {
        "kind": "commons",
        "title": "File:宋蘇漢臣秋庭戲嬰圖 軸.jpg",
        "origin": "水墨設色／人物",
        "origin_en": "Ink and colour, figures",
    },
    "林布蘭": {"kind": "met", "id": 437397, "origin": "油畫", "origin_en": "Oil painting"},
    "波提切利": {"kind": "met", "id": 435728, "origin": "蛋彩／繪畫", "origin_en": "Tempera painting"},
    "魯本斯": {"kind": "met", "id": 437532, "origin": "油畫", "origin_en": "Oil painting"},
    "任熊": {"kind": "met", "id": 49447, "origin": "水墨設色／花鳥", "origin_en": "Ink and colour, flowers"},
    "弗蘭切斯卡": {
        "kind": "commons",
        "title": "File:Piero della Francesca - Baptism of Christ - WGA17595.jpg",
        "origin": "蛋彩／繪畫",
        "origin_en": "Tempera painting",
    },
}

ORIGIN_BACKFILL = [
    {"artist_id": "CN-DONGQC-01", "origin": "水墨／書法", "origin_en": "Ink / calligraphy"},
    {"artist_id": "CN-HONGREN-01", "origin": "水墨／紙本", "origin_en": "Ink"},
    {"artist_id": "CN-KUNCAN-01", "origin": "水墨設色／紙本", "origin_en": "Ink and colour"},
    {"artist_id": "CN-LIFY-01", "origin": "水墨／紙本", "origin_en": "Ink"},
    {"artist_id": "CN-QIUYING-01", "origin": "水墨設色／絹本／工筆", "origin_en": "Ink and colour on silk, fine-line"},
    {"artist_id": "CN-SHITAO-01", "origin": "水墨設色／紙本", "origin_en": "Ink and colour"},
    {"artist_id": "CN-WANGHUI-01", "origin": "水墨設色／絹本", "origin_en": "Ink and colour on silk"},
    {"artist_id": "CN-WANGJIAN-01", "origin": "水墨設色／紙本", "origin_en": "Ink and colour"},
    {"artist_id": "CN-WANGSM-01", "origin": "水墨／紙本", "origin_en": "Ink"},
    {"artist_id": "CN-WANGYQ-01", "origin": "水墨設色／紙本", "origin_en": "Ink and colour"},
    {"artist_id": "CN-LUOPIN-01", "origin": "水墨設色／人物／想像題材", "origin_en": "Ink and colour, figures, imaginative themes"},
    {
        "artist_id": "INTL-BANKSY-01",
        "origin": "街頭藝術（模板噴漆／版畫／裝置）",
        "origin_en": "Street art (stencil, print, installation)",
    },
]

MEDIUM_EXACT = {
    "山水": "水墨山水",
    "花鳥": "水墨設色／花鳥",
    "風俗／界畫": "水墨設色／風俗／界畫",
    "墨竹": "水墨（墨竹）",
    "白描／人物": "水墨白描／人物",
    "減筆人物": "水墨減筆人物",
    "墨梅": "水墨（墨梅）",
    "墨龍": "水墨（墨龍）",
    "鞍馬": "水墨設色／鞍馬",
    "絹本／人物": "水墨設色／絹本人物",
    "人物／花鳥": "水墨設色／人物／花鳥",
    "人物": "水墨人物",
    "風俗": "水墨設色／風俗",
    "風俗人物": "水墨設色／風俗人物",
    "人物／山水": "水墨山水／人物",
    "山水／人物": "水墨山水／人物",
    "人物／絹本": "水墨設色／絹本人物",
    "人物／墨馬": "水墨人物／墨馬",
    "花鳥／人物": "水墨設色／花鳥／人物",
    "花鳥／書畫": "水墨設色／花鳥／書畫",
    "山水／詩畫": "水墨山水／詩畫",
    "書畫／篆刻": "書畫／篆刻",
    "水墨設色人物": "水墨設色／人物",
}


def log(message: str) -> None:
    print(message, flush=True)


HTTP_CACHE_PATH = CACHE_DIR / "http-cache.json"
HTTP_CACHE: dict[str, object] = {}
HTTP_LOCK = threading.Lock()
COMMONS_LOCK = threading.Lock()
COMMONS_NEXT = 0.0


def load_http_cache() -> None:
    if HTTP_CACHE_PATH.exists():
        try:
            HTTP_CACHE.update(json.loads(HTTP_CACHE_PATH.read_text()))
        except json.JSONDecodeError:
            log("http cache unreadable; starting fresh")


def save_http_cache() -> None:
    HTTP_CACHE_PATH.write_text(json.dumps(HTTP_CACHE))


def commons_slot() -> None:
    global COMMONS_NEXT
    with COMMONS_LOCK:
        now = time.time()
        if now < COMMONS_NEXT:
            time.sleep(COMMONS_NEXT - now)
        COMMONS_NEXT = time.time() + 0.4


def http_json(url: str, data: bytes | None = None, headers: dict | None = None, timeout: int = 60, retries: int = 7):
    cache_key = url if data is None else None
    if cache_key:
        with HTTP_LOCK:
            if cache_key in HTTP_CACHE:
                return HTTP_CACHE[cache_key]
    if "commons.wikimedia.org" in url or "wikidata.org" in url:
        commons_slot()
    hdrs = {"User-Agent": UA}
    if headers:
        hdrs.update(headers)
    last = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, data=data, headers=hdrs)
            with urllib.request.urlopen(req, timeout=timeout) as response:
                payload = json.load(response)
            if cache_key and payload is not None:
                with HTTP_LOCK:
                    HTTP_CACHE[cache_key] = payload
                    if len(HTTP_CACHE) % 25 == 0:
                        save_http_cache()
            return payload
        except urllib.error.HTTPError as error:
            last = error
            if error.code in (404, 400):
                return None
            if error.code in (429, 500, 502, 503, 504):
                time.sleep(min(40, 2 ** attempt))
                if "commons.wikimedia.org" in url or "wikidata.org" in url:
                    commons_slot()
                continue
            raise
        except Exception as error:  # noqa: BLE001
            last = error
            time.sleep(min(20, 1.5 * (attempt + 1)))
    log(f"request failed {url[:120]} {last}")
    return None


def strip_tags(value: str) -> str:
    text = re.sub(r"<[^>]+>", " ", value or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def norm_zh(value: str) -> str:
    text = value or ""
    text = re.sub(r"（.*?）|\(.*?\)", "", text)
    text = text.replace(" ", "").replace("·", "").replace("・", "").replace("．", "").replace(".", "")
    text = text.replace("／", "").replace("/", "")
    return T2S.convert(text)


def norm_en(value: str) -> str:
    text = unicodedata.normalize("NFKD", value or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.lower().replace("’", "'")
    text = re.sub(r"\(.*?\)", " ", text)
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def split_people(value: str) -> list[str]:
    parts = re.split(r"[／/]|、", value or "")
    return [part.strip() for part in parts if part.strip()]


class NameIndex:
    def __init__(self) -> None:
        self.zh: set[str] = set()
        self.en: set[str] = set()
        self.qids: set[str] = set()

    def add(self, zh: str, en: str, qid: str | None = None) -> None:
        for part in split_people(zh):
            key = norm_zh(part)
            if key:
                self.zh.add(key)
        for part in split_people(en):
            key = norm_en(part)
            if key:
                self.en.add(key)
        if qid:
            self.qids.add(qid)

    def hits(self, zh: str, en: str, qid: str | None = None) -> bool:
        if qid and qid in self.qids:
            return True
        for part in split_people(zh):
            if norm_zh(part) in self.zh:
                return True
        for part in split_people(en):
            if norm_en(part) in self.en:
                return True
        return False


def anchor_medium(raw: str) -> str:
    text = (raw or "").strip()
    if not text:
        return ""
    if FAMILY_RE.search(text):
        return text
    if text in MEDIUM_EXACT:
        return MEDIUM_EXACT[text]
    if any(token in text for token in ("山水", "花鳥", "人物", "墨竹", "墨梅", "墨蘭", "鞍馬", "界畫", "白描", "減筆", "風俗", "詩畫")):
        if "水墨" not in text and "書畫" not in text and "書法" not in text and "絹本" not in text:
            return f"水墨{text}" if text.startswith("墨") or text.startswith("白描") or text.startswith("減筆") else f"水墨設色／{text}"
    if "浮世繪" in text and "版畫" not in text:
        return f"{text}／版畫"
    if "篆刻" in text and not FAMILY_RE.search(text):
        return f"書法／{text}"
    return text


def origin_en_for(origin: str) -> str:
    if "攝影" in origin:
        return "Photography"
    if "版畫" in origin or "素描" in origin or "平面" in origin:
        return "Print / drawing"
    if "雕塑" in origin or "立體" in origin:
        return "Sculpture"
    if "裝置" in origin or "建築" in origin:
        return "Installation / architecture"
    if "油畫" in origin or "蛋彩" in origin or "繪畫" in origin or "水彩" in origin:
        return "Painting"
    if "書法" in origin:
        return "Calligraphy"
    if "水墨" in origin or "書畫" in origin or "絹本" in origin:
        return "Ink"
    return "Artwork"


def family_ok(origin: str) -> bool:
    return bool(FAMILY_RE.search(origin or ""))


def licence_short(raw: str) -> str | None:
    text = strip_tags(raw or "").strip()
    text = text.replace("CC0 1.0", "CC0").replace("CC0 1.0 Universal", "CC0")
    if text in {"PD", "Public Domain", "public domain"}:
        text = "Public domain"
    if "NC" in text or "ND" in text or "NonCommercial" in text or "NoDeriv" in text:
        return None
    if text.startswith("CC0"):
        return "CC0"
    if LICENCE_OK_RE.match(text):
        return text
    lowered = text.lower()
    if "public domain" in lowered and "noncommercial" not in lowered:
        return "Public domain"
    if lowered.startswith("cc by-sa 4"):
        return "CC BY-SA 4.0"
    if lowered.startswith("cc by-sa 3"):
        return "CC BY-SA 3.0"
    if lowered.startswith("cc by 4"):
        return "CC BY 4.0"
    if lowered.startswith("cc by 3"):
        return "CC BY 3.0"
    return None


def safe_image(url: str) -> str | None:
    if not url or not url.startswith("https://"):
        return None
    base = url.split("?", 1)[0]
    host_ok = any(
        token in base
        for token in (
            "upload.wikimedia.org/",
            "images.metmuseum.org/",
            "openaccess-cdn.clevelandart.org/",
            "www.artic.edu/iiif/",
        )
    )
    if not host_ok:
        return None
    if base.lower().endswith((".tif", ".tiff", ".pdf", ".html")):
        return None
    return base


def slug_id(culture: str, en_name: str, qid: str, used: set[str]) -> str:
    if culture == "HK_Local":
        prefix = "HK"
    elif culture.startswith("CN"):
        prefix = "CN"
    else:
        prefix = "WEST"
    tokens = [tok for tok in norm_en(en_name).split() if tok not in {"van", "von", "de", "da", "di", "du", "la", "le", "of", "the", "del", "della"}]
    token = tokens[-1] if tokens else "ARTIST"
    if culture.startswith("CN") and len(tokens) >= 2:
        token = "".join(tokens)
    base = re.sub(r"[^A-Z0-9]", "", token.upper())[:18] or "ARTIST"
    artist_id = f"{prefix}-{base}-01"
    if artist_id in used:
        artist_id = f"{prefix}-{base}-{qid[1:]}-01" if qid.startswith("Q") else f"{prefix}-{base}-X-01"
    n = 2
    while artist_id in used:
        artist_id = f"{prefix}-{base}-{n:02d}"
        n += 1
    used.add(artist_id)
    return artist_id


def load_live() -> tuple[NameIndex, set[str]]:
    index = NameIndex()
    ids: set[str] = set()
    with LIVE_CSV.open(newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            ids.add(row["artist_id"])
            index.add(row.get("name_zh") or "", row.get("name_en") or "")
            index.add(row.get("name_zh_hans") or "", "")
            index.add(row.get("name_zh_en") or "", "")
    return index, ids


def read_verified() -> list[dict]:
    with VERIFIED_CSV.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def met_work(object_id: int) -> dict | None:
    payload = http_json(f"https://collectionapi.metmuseum.org/public/collection/v1/objects/{object_id}")
    if not payload or not payload.get("isPublicDomain"):
        return None
    name = payload.get("artistDisplayName") or ""
    prefix = (payload.get("artistPrefix") or "").strip()
    if prefix or BAD_NAME_RE.search(name) or BAD_BIT_RE.search(name):
        return None
    image = safe_image(payload.get("primaryImage") or "")
    page = payload.get("objectURL") or ""
    if not image or not page.startswith("https://"):
        return None
    year = payload.get("objectEndDate") if isinstance(payload.get("objectEndDate"), int) else None
    return {
        "title_en": payload.get("title") or "",
        "image_url": image,
        "source_url": page,
        "license": "CC0",
        "year": year if year and year > 0 else None,
        "artist_field": name,
        "medium_raw": payload.get("medium") or "",
    }


def commons_work(title: str) -> dict | None:
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query&titles="
        + urllib.parse.quote(title)
        + "&prop=imageinfo&iiprop=url|extmetadata&format=json"
    )
    payload = http_json(url)
    if not payload:
        return None
    pages = (payload.get("query") or {}).get("pages") or {}
    page = next(iter(pages.values()), None)
    if not page or page.get("missing") is not None:
        return None
    info = (page.get("imageinfo") or [None])[0]
    if not info:
        return None
    meta = info.get("extmetadata") or {}

    def value(key: str) -> str:
        return (meta.get(key) or {}).get("value") or ""

    licence = licence_short(value("LicenseShortName") or value("UsageTerms"))
    image = safe_image(info.get("url") or "")
    artist = strip_tags(value("Artist"))
    if not licence or not image:
        return None
    file_title = page.get("title") or title
    source = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(file_title.replace(" ", "_"))
    object_name = strip_tags(value("ObjectName") or value("ImageDescription") or "")
    title_en = object_name if object_name and not re.search(r"[\u4e00-\u9fff]", object_name) else file_title.removeprefix("File:")
    title_zh = object_name if re.search(r"[\u4e00-\u9fff]", object_name) else None
    if title_zh and len(title_zh) > 40:
        title_zh = None
    return {
        "title_en": title_en[:180],
        "title_zh": title_zh,
        "image_url": image,
        "source_url": source,
        "license": licence,
        "year": None,
        "artist_field": artist,
        "medium_raw": "",
    }


def cma_by_accession(accession: str) -> dict | None:
    payload = http_json(
        "https://openaccess-api.clevelandart.org/api/artworks/?limit=1&fields=id,title,creators,share_license_status,url,images,type,technique&accession_number="
        + urllib.parse.quote(accession)
    )
    rows = (payload or {}).get("data") or []
    if not rows:
        return None
    return cma_record(rows[0])


def cma_record(row: dict) -> dict | None:
    if (row.get("share_license_status") or "").upper() != "CC0":
        return None
    creator = solo_cma_creator(row.get("creators") or [])
    if not creator:
        return None
    web = ((row.get("images") or {}).get("web") or {}).get("url") or ""
    image = safe_image(web)
    page = row.get("url") or ""
    if not image or not str(page).startswith("https://"):
        return None
    return {
        "title_en": row.get("title") or "",
        "image_url": image,
        "source_url": page,
        "license": "CC0",
        "year": None,
        "artist_field": creator.get("description") or "",
        "medium_raw": " ".join(part for part in (row.get("type"), row.get("technique")) if part),
        "creator": creator,
    }


def solo_cma_creator(creators: list[dict]) -> dict | None:
    makers = []
    for creator in creators:
        role = (creator.get("role") or "").lower()
        qual = (creator.get("qualifier") or "").lower()
        desc = creator.get("description") or ""
        if qual and qual not in {"and"}:
            return None
        if BAD_NAME_RE.search(desc) or BAD_BIT_RE.search(desc):
            return None
        if role in MAKER_ROLES:
            makers.append(creator)
    if len(makers) != 1:
        return None
    return makers[0]


def parse_creator_text(description: str) -> dict:
    text = (description or "").strip()
    match = re.match(r"^(.*?)\s*\((.*)\)\s*$", text)
    name = match.group(1).strip() if match else text
    rest = match.group(2) if match else ""
    years = [int(item) for item in re.findall(r"\d{3,4}", rest)]
    birth = death = None
    approximate = re.search(r"\b(active|c\.|circa|mid|early|late|about|approximately)\b", rest, re.I)
    if years and "active" not in rest.lower() and not approximate:
        birth = years[0]
        if len(years) > 1:
            death = years[-1]
    culture = ""
    lowered = rest.lower()
    if "chinese" in lowered or "china" in lowered:
        culture = "chinese"
    if "hong kong" in lowered:
        culture = "hong kong"
    return {"name": name, "birth": birth, "death": death, "culture": culture, "rest": rest}


def commons_page(page_id: str) -> dict | None:
    payload = http_json(
        "https://commons.wikimedia.org/w/api.php?action=query&pageids="
        + page_id
        + "&prop=imageinfo&iiprop=url|extmetadata&format=json"
    )
    pages = ((payload or {}).get("query") or {}).get("pages") or {}
    page = pages.get(page_id) or next(iter(pages.values()), None)
    if not page:
        return None
    return commons_work(page.get("title") or "")


def resolve_original(url: str) -> dict | None:
    if "clevelandart.org/art/" in url:
        accession = url.rstrip("/").split("/")[-1]
        return cma_by_accession(accession)
    match = re.search(r"page/(\d+)", url)
    if match:
        return commons_page(match.group(1))
    if "/wiki/File:" in url:
        title = urllib.parse.unquote(url.split("/wiki/", 1)[-1]).split("?", 1)[0]
        title = title.replace("_", " ")
        if not title.startswith("File:"):
            title = "File:" + title
        return commons_work(title)
    return None


HARD_COPY_RE = re.compile(
    r"\b(after|follower of|workshop of|studio of|school of|circle of|manner of|style of|copy after|imitator of)\b",
    re.I,
)
SMALL_EN = {"van", "von", "de", "da", "di", "du", "la", "le", "of", "the", "del", "della"}


def loose_en(value: str) -> str:
    flat = value.replace("(", " ").replace(")", " ").replace("（", " ").replace("）", " ").replace("/", " ")
    text = unicodedata.normalize("NFKD", flat)
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.lower().replace("’", "'")
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def one_en_in_field(en_name: str, hay_en: str) -> bool:
    tokens = [tok for tok in loose_en(en_name).split() if tok not in SMALL_EN]
    compact_name = "".join(tokens)
    if compact_name and len(compact_name) >= 6 and compact_name in hay_en.replace(" ", ""):
        return True
    return bool(tokens) and tokens[-1] in set(hay_en.split())


def artist_names_work(work: dict, en_name: str, zh_name: str) -> bool:
    field = strip_tags(work.get("artist_field") or "")
    # "after 1664" is a death date, not a later copy.
    copy_field = re.sub(r"\bafter\s+\d{3,4}\b", " ", field, flags=re.I)
    if HARD_COPY_RE.search(copy_field) or re.match(r"^(unknown|unidentified|anonymous)\b", copy_field, re.I):
        return False
    hay_en = loose_en(field)
    parts = [part.strip() for part in re.split(r"\s*/\s*", en_name) if part.strip()] or [en_name]
    if any(one_en_in_field(part, hay_en) for part in parts):
        return True
    zh_key = norm_zh(zh_name)
    return bool(zh_key) and zh_key in norm_zh(field)


class Wikidata:
    def __init__(self) -> None:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        self.path = CACHE_DIR / "wd-cache.json"
        self.cache = json.loads(self.path.read_text()) if self.path.exists() else {}
        for key, value in list(self.cache.items()):
            if key.startswith("s:") and not value:
                del self.cache[key]
            if key.startswith("e:") and not value:
                del self.cache[key]
        self.dirty = 0
        self.lock = threading.Lock()

    def save(self) -> None:
        with self.lock:
            if self.dirty:
                self.path.write_text(json.dumps(self.cache))
                self.dirty = 0

    def search(self, name: str) -> list[dict]:
        key = "s:" + name
        with self.lock:
            if key in self.cache:
                return self.cache[key]
        payload = http_json(
            "https://www.wikidata.org/w/api.php?action=wbsearchentities&language=en&type=item&limit=6&format=json&search="
            + urllib.parse.quote(name)
        )
        if payload is None:
            return []
        hits = []
        for item in (payload or {}).get("search") or []:
            hits.append({"id": item.get("id"), "label": item.get("label") or "", "description": item.get("description") or ""})
        with self.lock:
            self.cache[key] = hits
            self.dirty += 1
            dirty = self.dirty
        if dirty >= 40:
            self.save()
        time.sleep(0.15)
        return hits

    def entities(self, qids: list[str]) -> dict[str, dict]:
        with self.lock:
            missing = [qid for qid in qids if f"e:{qid}" not in self.cache]
        for start in range(0, len(missing), 40):
            chunk = missing[start : start + 40]
            if not chunk:
                continue
            payload = http_json(
                "https://www.wikidata.org/w/api.php?action=wbgetentities&props=labels|aliases|claims|descriptions&languages=zh-hant|zh-cn|zh|en&format=json&ids="
                + "|".join(chunk)
            )
            if payload is None:
                continue
            entities = payload.get("entities") or {}
            with self.lock:
                for qid in chunk:
                    if entities.get(qid):
                        self.cache[f"e:{qid}"] = entities[qid]
                        self.dirty += 1
            time.sleep(0.05)
        self.save()
        with self.lock:
            return {qid: self.cache.get(f"e:{qid}") or {} for qid in qids}


def claim_ids(entity: dict, prop: str) -> list[str]:
    out = []
    for claim in (entity.get("claims") or {}).get(prop) or []:
        value = ((claim.get("mainsnak") or {}).get("datavalue") or {}).get("value")
        if isinstance(value, dict) and value.get("id"):
            out.append(value["id"])
    return out


def claim_year(entity: dict, prop: str) -> int | None:
    claims = (entity.get("claims") or {}).get(prop) or []
    if not claims:
        return None
    value = ((claims[0].get("mainsnak") or {}).get("datavalue") or {}).get("value") or {}
    time_value = value.get("time") if isinstance(value, dict) else None
    if not time_value:
        return None
    match = re.search(r"(-?\d+)", time_value)
    if not match:
        return None
    year = int(match.group(1))
    return year if year > 0 else None


def label_of(entity: dict, lang: str) -> str:
    return ((entity.get("labels") or {}).get(lang) or {}).get("value") or ""


def aliases_of(entity: dict, lang: str) -> list[str]:
    return [item.get("value") or "" for item in (entity.get("aliases") or {}).get(lang) or []]


def zh_forms(entity: dict) -> list[str]:
    forms = [label_of(entity, "zh-hant"), label_of(entity, "zh"), label_of(entity, "zh-cn")]
    forms.extend(aliases_of(entity, "zh-hant"))
    forms.extend(aliases_of(entity, "zh"))
    return [item for item in forms if item]


def en_forms(entity: dict) -> list[str]:
    forms = [label_of(entity, "en")]
    forms.extend(aliases_of(entity, "en"))
    return [item for item in forms if item]


def en_compatible(left: str, right: str) -> bool:
    a = norm_en(left)
    b = norm_en(right)
    if not a or not b:
        return False
    if a == b or a.replace(" ", "") == b.replace(" ", ""):
        return True
    compact_a = a.replace(" ", "")
    compact_b = b.replace(" ", "")
    if len(compact_a) >= 6 and len(compact_b) >= 6 and (compact_a in compact_b or compact_b in compact_a):
        return True
    ta, tb = a.split(), b.split()
    sa, sb = set(ta), set(tb)
    if not sa or not sb:
        return False
    if sa <= sb or sb <= sa:
        short = ta if len(ta) <= len(tb) else tb
        if len(short) >= 2 or (len(short) == 1 and len(short[0]) >= 6):
            return True
    return False


def pick_entity(wd: Wikidata, en_name: str, zh_hint: str, birth: int | None, death: int | None) -> dict | None:
    hits = wd.search(en_name)
    if not hits:
        return None
    entities = wd.entities([hit["id"] for hit in hits if hit.get("id")])
    best = None
    best_label = ""
    best_score = 0
    second_score = 0
    for hit in hits:
        entity = entities.get(hit["id"]) or {}
        if HUMAN_Q not in claim_ids(entity, "P31"):
            continue
        description = ((entity.get("descriptions") or {}).get("en") or {}).get("value") or hit.get("description") or ""
        if re.search(
            r"disambiguation|fictional|\bcrater\b|\basteroid\b|\bfilm\b|\btelevision\b|"
            r"encyclopedia article|Ph\.D|ORCID|football|catalogue raisonné|exhibition at|"
            r"cultivar|tanker|\bcounty\b|hill in|print by |loose-leaf|language article",
            description,
            re.I,
        ):
            continue
        score = 0
        label = label_of(entity, "en") or hit.get("label") or ""
        if norm_en(label) == norm_en(en_name):
            score += 10
        elif any(norm_en(alias) == norm_en(en_name) for alias in aliases_of(entity, "en")):
            score += 8
        elif en_compatible(label, en_name):
            score += 5
        else:
            continue
        wd_birth = claim_year(entity, "P569")
        wd_death = claim_year(entity, "P570")
        if birth and wd_birth:
            score += 4 if abs(birth - wd_birth) <= 2 else -8
        if death and wd_death:
            score += 4 if abs(death - wd_death) <= 2 else -8
        hint = norm_zh(zh_hint)
        if hint and any(hint == norm_zh(form) for form in zh_forms(entity)):
            score += 6
        if re.search(r"painter|artist|sculptor|photographer|printmaker|designer|ceramic|calligrapher|illustrator", description, re.I):
            score += 6
        if score > best_score:
            second_score = best_score
            best_score = score
            best = entity
            best_label = label
        elif score > second_score:
            second_score = score
    if not best or best_score < 7:
        return None
    if second_score >= 7 and best_score - second_score < 4:
        return None
    zh = label_of(best, "zh-hant") or label_of(best, "zh") or label_of(best, "zh-cn")
    en = label_of(best, "en") or best_label
    if not zh or not re.search(r"[\u4e00-\u9fff]", zh) or not en:
        return None
    if not en_compatible(en, en_name) and norm_en(en) != norm_en(en_name):
        # Accept when an alias matched even if the primary label is longer.
        if not any(en_compatible(alias, en_name) or en_compatible(best_label, en_name) for alias in en_forms(best) or [best_label]):
            return None
    return best


def pick_entity_with_retry(wd: Wikidata, en_name: str, zh_hint: str, birth: int | None, death: int | None) -> dict | None:
    found = pick_entity(wd, en_name, zh_hint, birth, death)
    if found or en_name.endswith(" painter") or en_name.endswith(" calligrapher"):
        return found
    return pick_entity(wd, f"{en_name} painter", zh_hint, birth, death) or pick_entity(
        wd, f"{en_name} calligrapher", zh_hint, birth, death
    )


def display_zh(entity: dict, preferred: str | None = None) -> str:
    if preferred:
        return preferred
    return label_of(entity, "zh-hant") or label_of(entity, "zh")


def hans_name(entity: dict, hant: str) -> str | None:
    hans = label_of(entity, "zh-cn")
    if hans and norm_zh(hans) != norm_zh(hant) and re.search(r"[\u4e00-\u9fff]", hans):
        return hans
    return None


def search_aliases(entity: dict, display: str, extra: list[str] | None = None) -> list[str]:
    found = []
    for form in zh_forms(entity):
        if form and form != display and form not in found:
            found.append(form)
    for form in extra or []:
        if form and form not in found and form != display:
            found.append(form)
    return found[:8]


def culture_for(entity: dict, museum_culture: str, birth: int | None, death: int | None) -> tuple[str, set[str]]:
    countries = set(claim_ids(entity, "P27") + claim_ids(entity, "P19") + claim_ids(entity, "P20") + claim_ids(entity, "P937"))
    flags: set[str] = set()
    museum = (museum_culture or "").lower()
    if HK_Q in countries or "hong kong" in museum:
        flags.add("hk")
    if countries & CHINA_Q or "chinese" in museum or "china" in museum:
        flags.add("china")
    if "hk" in flags:
        return "HK_Local", flags
    if "china" in flags:
        died = death or claim_year(entity, "P570")
        born = birth or claim_year(entity, "P569")
        if (died and died < 1912) or (born and born < 1840 and (not died or died < 1912)):
            return "CN_MingQing", flags
        return "Chinese_Contemporary", flags
    return "Western", flags


def track_flags(medium_text: str, department: str, base_flags: set[str]) -> set[str]:
    flags = set(base_flags)
    blob = f"{medium_text} {department}".lower()
    if re.search(r"photograph|daguerreotype|albumen|gelatin silver|photogravure|攝影", blob):
        flags.add("print")
    elif re.search(r"\bprint|etching|engraving|lithograph|woodcut|woodblock|silkscreen|aquatint|drypoint|drawing|版畫|素描", blob):
        flags.add("print")
    if re.search(
        r"ceramic|porcelain|stoneware|earthenware|textile|tapestry|embroidery|furniture|glass|lacquer|"
        r"metalwork|silver|jewelry|jewellery|sculpture|bronze|marble|terracotta|stained glass|ceramic|"
        r"雕塑|陶瓷|漆器|玻璃",
        blob,
    ):
        flags.add("craft")
    return flags


def origin_from_blob(blob: str, flags: set[str]) -> tuple[str, str]:
    text = blob.lower()
    if "hk" in flags and re.search(r"photograph|攝影", text):
        return "攝影", "Photography"
    if re.search(r"photograph|daguerreotype|albumen|gelatin silver", text):
        return "攝影", "Photography"
    if re.search(r"etching|engraving|lithograph|woodcut|woodblock|silkscreen|aquatint|drypoint|\bprint\b", text):
        return "版畫", "Print"
    if re.search(r"\bdrawing\b|sketch", text):
        return "素描", "Drawing"
    if re.search(r"ceramic|porcelain|stoneware|earthenware", text):
        return "雕塑／陶瓷", "Ceramic"
    if re.search(r"textile|tapestry|embroidery", text):
        return "平面／紡織", "Textile"
    if re.search(r"furniture", text):
        return "立體／家具", "Furniture"
    if re.search(r"glass|lacquer", text):
        return "立體／玻璃", "Glass"
    if re.search(r"sculpture|bronze|marble|terracotta", text):
        return "雕塑", "Sculpture"
    if re.search(r"calligraphy|書法", text):
        return "書法", "Calligraphy"
    if re.search(r"watercolor|watercolour", text):
        return "水彩／繪畫", "Watercolour"
    if re.search(r"tempera|fresco", text):
        return "蛋彩／繪畫", "Tempera painting"
    if ("china" in flags or "hk" in flags) and re.search(r"\bink\b|hanging scroll|handscroll|album leaf", text):
        if re.search(r"colour|color", text):
            return "水墨設色", "Ink and colour"
        return "水墨", "Ink"
    if re.search(r"\boil\b|painting", text):
        return "油畫", "Oil painting"
    if "craft" in flags:
        return "立體", "Three-dimensional work"
    if "print" in flags:
        return "版畫", "Print"
    return "繪畫", "Painting"


def blocked_person(zh: str, en: str) -> bool:
    if norm_zh(zh) in {norm_zh(item) for item in TRACK_B_ZH}:
        return True
    folded = norm_en(en)
    return any(item in folded for item in TRACK_B_EN)


def mismatch_pair(zh: str, en: str) -> bool:
    z = norm_zh(zh)
    e = norm_en(en)
    if "劉天池" in zh and "kuo" in e:
        return True
    if "劉國松" in zh and ("tianchi" in e or "tien chi" in e):
        return True
    if z == norm_zh("致穎") and "kwan" in e:
        return True
    return False


def build_row(entity: dict, work: dict, culture: str, origin: str, origin_en: str, track: str, wave2_track: str | None, preferred_zh: str | None, extra_aliases: list[str], used_ids: set[str]) -> dict:
    qid = entity.get("id") or ""
    zh = display_zh(entity, preferred_zh)
    en = label_of(entity, "en")
    if preferred_zh:
        # Keep the audited display name; English stays the Wikidata English label when it matches.
        en_label = label_of(entity, "en")
        en = en_label or en
    aliases = search_aliases(entity, zh, extra_aliases)
    artist_id = slug_id(culture, en, qid, used_ids)
    return {
        "artist_id": artist_id,
        "name_zh_en": f"{zh} ({en})",
        "name_zh_hans": hans_name(entity, zh),
        "culture_group": culture,
        "origin": origin,
        "origin_en": origin_en,
        "source_url": work["source_url"],
        "sba_theme_tags": [],
        "formal_traits": None,
        "dse_concept": None,
        "spld_summary": None,
        "search_aliases": aliases,
        "wikidata_qid": qid,
        "track": track,
        "wave2_track": wave2_track,
        "media": {
            "id": f"ex-{artist_id}-art",
            "artist_id": artist_id,
            "kind": "artwork",
            "status": "ok",
            "image_url": work["image_url"],
            "source_url": work["source_url"],
            "license": work["license"],
            "credit": None,
            "title_en": (work.get("title_en") or "")[:180] or None,
            "title_zh_hant": work.get("title_zh"),
            "title_zh_hans": None,
            "year": work.get("year"),
            "sort_order": 1,
        },
    }


def as_text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, list):
        return " ".join(as_text(item) for item in value)
    if isinstance(value, dict):
        return " ".join(as_text(item) for item in value.values())
    return str(value)


def search_names(en_name: str) -> list[str]:
    parts = [part.strip() for part in re.split(r"\s*/\s*", en_name) if part.strip()]
    return parts or [en_name]


def met_solo_by_name(en_name: str) -> dict | None:
    primary = search_names(en_name)[0]
    payload = http_json(
        "https://collectionapi.metmuseum.org/public/collection/v1.1/search?isPublicDomain=true&hasImages=true&limit=8&q="
        + urllib.parse.quote(primary)
    )
    for object_id in (payload or {}).get("objectIDs") or []:
        work = met_work(int(object_id))
        if work and artist_names_work(work, primary, ""):
            return work
    return None


def wave1(wd: Wikidata, live: NameIndex, used_ids: set[str]) -> tuple[list[dict], dict]:
    rows = read_verified()
    kept = []
    notes = []
    seen_zh = set()
    for row in rows:
        zh = row["name_zh"].strip()
        en = row["name_en"].strip()
        if zh == "勃魯蓋爾":
            notes.append({"name_zh": zh, "action": "merged-into-布魯格爾"})
            continue
        if zh in seen_zh:
            notes.append({"name_zh": zh, "action": "duplicate-skipped"})
            continue
        seen_zh.add(zh)
        if zh in WAVE1_WORKS:
            spec = WAVE1_WORKS[zh]
            work = met_work(spec["id"]) if spec["kind"] == "met" else commons_work(spec["title"])
            origin = spec["origin"]
            origin_en = spec["origin_en"]
            action = "replaced-work"
        else:
            work = resolve_original(row["work_url"])
            origin = anchor_medium(row["proposed_medium_zh"])
            origin_en = origin_en_for(origin)
            action = "kept-work"
            if not work:
                work = met_solo_by_name(en)
                action = "met-fallback"
        if not work:
            notes.append({"name_zh": zh, "action": "dropped-no-work"})
            log(f"wave1 drop {zh} no-work")
            continue
        if not licence_short(work["license"]):
            notes.append({"name_zh": zh, "action": "dropped-licence", "license": work.get("license")})
            log(f"wave1 drop {zh} licence")
            continue
        if not artist_names_work(work, en, zh):
            notes.append({"name_zh": zh, "action": "dropped-artist-field", "artist_field": work.get("artist_field", "")[:160]})
            log(f"wave1 drop {zh} artist-field")
            continue
        if not family_ok(origin):
            notes.append({"name_zh": zh, "action": "dropped-medium", "origin": origin})
            log(f"wave1 drop {zh} medium {origin}")
            continue
        creator = work.get("creator") or {}
        parsed = parse_creator_text(creator.get("description") or work.get("artist_field") or "")
        entity = None
        for search_en in search_names(en):
            entity = pick_entity_with_retry(wd, search_en, zh, parsed.get("birth"), parsed.get("death"))
            if entity:
                break
        if not entity:
            notes.append({"name_zh": zh, "name_en": en, "action": "dropped-qid"})
            log(f"wave1 drop {zh} qid")
            continue
        if mismatch_pair(zh, label_of(entity, "en")):
            notes.append({"name_zh": zh, "action": "dropped-mismatch"})
            log(f"wave1 drop {zh} mismatch")
            continue
        if live.hits(zh, en, entity.get("id")):
            notes.append({"name_zh": zh, "action": "dropped-live-dup", "qid": entity.get("id")})
            log(f"wave1 drop {zh} live-dup")
            continue
        extra = ["勃魯蓋爾", "布魯格爾"] if zh == "布魯格爾" else []
        culture = {"ancient": "CN_MingQing", "china": "Chinese_Contemporary", "west": "Western", "hk": "HK_Local"}.get(
            row.get("proposed_region_bucket") or "", "Western"
        )
        built = build_row(entity, work, culture, origin, origin_en, "wave1", None, zh, extra, used_ids)
        # Display name stays the audited Chinese name, English stays the audited English name.
        built["name_zh_en"] = f"{zh} ({en})"
        if zh == "布魯格爾":
            aliases = list(built["search_aliases"])
            for alias in ("勃魯蓋爾", "布魯格爾"):
                if alias not in aliases and alias != zh:
                    aliases.append(alias)
            built["search_aliases"] = aliases
        kept.append(built)
        live.add(zh, en, entity.get("id"))
        notes.append({"name_zh": zh, "action": action, "qid": entity.get("id"), "license": work["license"], "source_url": work["source_url"]})
        log(f"wave1 {len(kept)} {zh} {entity.get('id')} {action}")
    return kept, {"notes": notes, "count": len(kept)}


def download_cma() -> list[dict]:
    cache = CACHE_DIR / "cma.json"
    if cache.exists():
        log(f"cma cache {cache}")
        return json.loads(cache.read_text())
    first = http_json(
        "https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&limit=1&fields=id"
    )
    total = ((first or {}).get("info") or {}).get("total") or 0
    page_size = 500
    skips = list(range(0, total, page_size))
    log(f"cma total {total} pages {len(skips)}")

    def fetch(skip: int) -> list[dict]:
        payload = http_json(
            "https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&limit="
            + str(page_size)
            + "&skip="
            + str(skip)
            + "&fields=id,title,creators,share_license_status,url,images,type,technique,department,culture,creation_date_earliest",
            timeout=90,
        )
        return (payload or {}).get("data") or []

    rows: list[dict] = []
    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = [pool.submit(fetch, skip) for skip in skips]
        done = 0
        for future in as_completed(futures):
            rows.extend(future.result())
            done += 1
            if done % 10 == 0:
                log(f"cma pages {done}/{len(skips)}")
    cache.write_text(json.dumps(rows))
    log(f"cma rows {len(rows)}")
    return rows


def download_aic() -> list[dict]:
    cache = CACHE_DIR / "aic.json"
    if cache.exists():
        log(f"aic cache {cache}")
        return json.loads(cache.read_text())
    queries = [
        ("Arts of Asia", 700),
        ("Photography and Media", 350),
        ("Prints and Drawings", 400),
        ("Textiles", 180),
        ("Applied Arts of Europe", 220),
        ("Architecture and Design", 100),
        ("Painting and Sculpture of Europe", 320),
        ("Arts of the Americas", 160),
        ("Arts of Africa", 60),
    ]
    found = []
    for department, size in queries:
        body = json.dumps(
            {
                "limit": 0,
                "query": {
                    "bool": {
                        "filter": [
                            {"term": {"is_public_domain": True}},
                            {"match_phrase": {"department_title": department}},
                        ]
                    }
                },
                "aggs": {
                    "by_artist": {
                        "terms": {"field": "artist_id", "size": size},
                        "aggs": {
                            "one": {
                                "top_hits": {
                                    "size": 1,
                                    "_source": [
                                        "id",
                                        "title",
                                        "artist_display",
                                        "artist_title",
                                        "image_id",
                                        "medium_display",
                                        "artwork_type_title",
                                        "department_title",
                                        "date_start",
                                        "date_end",
                                    ],
                                }
                            }
                        },
                    }
                },
            }
        ).encode()
        payload = http_json(
            "https://api.artic.edu/api/v1/artworks/search",
            data=body,
            headers={"Content-Type": "application/json"},
            timeout=90,
        )
        buckets = (((payload or {}).get("aggregations") or {}).get("by_artist") or {}).get("buckets") or []
        for bucket in buckets:
            hits = (((bucket.get("one") or {}).get("hits") or {}).get("hits") or [])
            if not hits:
                continue
            source = hits[0].get("_source") or {}
            source["department_title"] = source.get("department_title") or department
            found.append(source)
        log(f"aic {department} {len(buckets)}")
    cache.write_text(json.dumps(found))
    return found


def candidate_from_cma(row: dict) -> dict | None:
    work = cma_record(row)
    if not work:
        return None
    parsed = parse_creator_text((work.get("creator") or {}).get("description") or "")
    if not parsed["name"] or BAD_NAME_RE.search(parsed["name"]):
        return None
    original = (work.get("creator") or {}).get("name_in_original_language") or ""
    blob = " ".join(
        text
        for text in (
            as_text(row.get("type")),
            as_text(row.get("technique")),
            as_text(row.get("department")),
            as_text(row.get("culture")),
            as_text(work.get("medium_raw")),
        )
        if text
    )
    return {
        "en": parsed["name"],
        "zh_hint": original if re.search(r"[\u4e00-\u9fff]", str(original)) else "",
        "birth": parsed["birth"],
        "death": parsed["death"],
        "museum_culture": parsed["culture"] or as_text(row.get("culture")),
        "blob": blob,
        "department": as_text(row.get("department")),
        "work": {key: work[key] for key in ("title_en", "image_url", "source_url", "license", "year", "artist_field")},
    }


def candidate_from_aic(row: dict) -> dict | None:
    display = row.get("artist_display") or ""
    title = row.get("artist_title") or display.split("\n", 1)[0]
    first = display.split("\n", 1)[0].strip()
    if BAD_NAME_RE.search(first) or BAD_BIT_RE.search(display) or BAD_NAME_RE.search(title):
        return None
    if re.search(r"\b(and|with)\b", first, re.I):
        return None
    parsed = parse_creator_text(first if "(" in first else title)
    name = parsed["name"] or title
    if not name or BAD_NAME_RE.search(name):
        return None
    image_id = row.get("image_id")
    if not image_id:
        return None
    image = safe_image(f"https://www.artic.edu/iiif/2/{image_id}/full/843,/0/default.jpg")
    if not image:
        return None
    artwork_id = row.get("id")
    return {
        "en": name,
        "zh_hint": "",
        "birth": parsed["birth"],
        "death": parsed["death"],
        "museum_culture": parsed["culture"],
        "blob": " ".join(
            part
            for part in (row.get("medium_display"), row.get("artwork_type_title"), row.get("department_title"))
            if part
        ),
        "department": row.get("department_title") or "",
        "work": {
            "title_en": row.get("title") or "",
            "image_url": image,
            "source_url": f"https://www.artic.edu/artworks/{artwork_id}",
            "license": "CC0",
            "year": row.get("date_start") if isinstance(row.get("date_start"), int) else None,
            "artist_field": name,
        },
    }


def prioritize(candidates: list[dict]) -> list[dict]:
    def rank(item: dict) -> tuple:
        blob = f"{item['museum_culture']} {item['department']} {item['blob']}".lower()
        hk = 0 if "hong kong" in blob else 1
        china = 0 if "chinese" in blob or "china" in blob or item["zh_hint"] else 1
        craft = 0 if re.search(r"ceramic|porcelain|textile|sculpture|furniture|glass|lacquer", blob) else 1
        photo = 0 if re.search(r"photograph|print|etching|lithograph|woodcut", blob) else 1
        return (hk, china, craft, photo, item["en"])

    unique = {}
    for item in candidates:
        key = norm_en(item["en"])
        if not key or key in unique:
            continue
        unique[key] = item
    ordered = sorted(unique.values(), key=rank)
    caps = {"hk": 0, "china": 0, "craft": 0, "print": 0, "other": 0}
    limits = {"hk": 120, "china": 800, "craft": 550, "print": 550, "other": 450}
    chosen = []
    for item in ordered:
        blob = f"{item['museum_culture']} {item['department']} {item['blob']}".lower()
        if "hong kong" in blob:
            slot = "hk"
        elif "chinese" in blob or "china" in blob or item["zh_hint"]:
            slot = "china"
        elif re.search(r"ceramic|porcelain|textile|sculpture|furniture|glass|lacquer", blob):
            slot = "craft"
        elif re.search(r"photograph|print|etching|lithograph|woodcut|drawing", blob):
            slot = "print"
        else:
            slot = "other"
        if caps[slot] >= limits[slot]:
            continue
        caps[slot] += 1
        chosen.append(item)
    log(f"lookup queue {len(chosen)} from {len(unique)} caps {caps}")
    return chosen


def verify_candidate(wd: Wikidata, item: dict, live: NameIndex) -> dict | None:
    if blocked_person(item.get("zh_hint") or "", item["en"]):
        return None
    entity = pick_entity(wd, item["en"], item.get("zh_hint") or "", item.get("birth"), item.get("death"))
    if not entity:
        return None
    zh = label_of(entity, "zh-hant") or label_of(entity, "zh")
    en = label_of(entity, "en")
    qid = entity.get("id")
    if not zh or not en or not qid:
        return None
    if blocked_person(zh, en) or mismatch_pair(zh, en):
        return None
    if live.hits(zh, en, qid):
        return None
    hint = item.get("zh_hint") or ""
    if hint and norm_zh(hint) != norm_zh(zh) and not any(norm_zh(hint) == norm_zh(form) for form in zh_forms(entity)):
        return None
    if not artist_names_work(item["work"], en, zh) and not artist_names_work(item["work"], item["en"], hint or zh):
        return None
    culture, flags = culture_for(entity, item.get("museum_culture") or "", item.get("birth"), item.get("death"))
    flags = track_flags(item.get("blob") or "", item.get("department") or "", flags)
    origin, origin_en = origin_from_blob(item.get("blob") or "", flags)
    if not family_ok(origin):
        return None
    return {
        "entity": entity,
        "work": item["work"],
        "culture": culture,
        "origin": origin,
        "origin_en": origin_en,
        "flags": flags,
        "zh": zh,
        "en": en,
        "qid": qid,
    }


def select_wave2(verified: list[dict], live: NameIndex, used_ids: set[str], target: int) -> tuple[list[dict], dict]:
    buckets = {key: [] for key in ("hk", "china", "craft", "print", "other")}
    for item in verified:
        flags = item["flags"]
        if "hk" in flags:
            buckets["hk"].append(item)
        elif "china" in flags:
            buckets["china"].append(item)
        elif "craft" in flags:
            buckets["craft"].append(item)
        elif "print" in flags:
            buckets["print"].append(item)
        else:
            buckets["other"].append(item)
    chosen_ids = set()
    selected = []
    filled = {key: 0 for key in ("hk", "china", "craft", "print", "surplus")}

    def take(slot: str, limit: int, as_track: str) -> None:
        added = 0
        key = "surplus" if as_track == "surplus" else as_track
        for item in buckets[slot]:
            if added >= limit:
                break
            if item["qid"] in chosen_ids:
                continue
            if live.hits(item["zh"], item["en"], item["qid"]):
                continue
            built = build_row(
                item["entity"],
                item["work"],
                item["culture"],
                item["origin"],
                item["origin_en"],
                "wave2",
                as_track,
                None,
                [],
                used_ids,
            )
            selected.append(built)
            chosen_ids.add(item["qid"])
            live.add(item["zh"], item["en"], item["qid"])
            filled[key] += 1
            added += 1

    take("hk", QUOTAS["hk"], "hk")
    take("china", QUOTAS["china"], "china")
    take("craft", QUOTAS["craft"], "craft")
    take("print", QUOTAS["print"], "print")
    need = target - sum(filled[key] for key in ("hk", "china", "craft", "print"))
    if need > 0:
        # Surplus stays inside the same four licence tracks, then other verified autograph works.
        for slot in ("china", "craft", "print", "hk", "other"):
            if need <= 0:
                break
            before = len(selected)
            take(slot, need, "surplus")
            need -= len(selected) - before
    return selected, {"filled": filled, "pool": {key: len(value) for key, value in buckets.items()}}


def hk_commons_gap(wd: Wikidata, live: NameIndex, need: int) -> list[dict]:
    if need <= 0:
        return []
    query = """
SELECT ?person ?en ?zh ?death WHERE {
  ?person wdt:P31 wd:Q5 .
  ?person wdt:P106 ?occ .
  VALUES ?occ { wd:Q1028181 wd:Q33231 wd:Q3391743 wd:Q1281618 wd:Q644687 }
  { ?person wdt:P27 wd:Q8646 } UNION { ?person wdt:P19 wd:Q8646 } UNION { ?person wdt:P20 wd:Q8646 } UNION { ?person wdt:P937 wd:Q8646 }
  ?person rdfs:label ?en FILTER(LANG(?en) = "en")
  ?person rdfs:label ?zh FILTER(LANG(?zh) IN ("zh-hant", "zh"))
  OPTIONAL { ?person wdt:P570 ?death }
}
LIMIT 250
"""
    url = "https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(query)
    payload = http_json(url, timeout=90)
    bindings = (((payload or {}).get("results") or {}).get("bindings") or [])
    log(f"hk sparql {len(bindings)}")
    found = []
    for binding in bindings:
        if len(found) >= need:
            break
        en = binding["en"]["value"]
        zh = binding["zh"]["value"]
        qid = binding["person"]["value"].rsplit("/", 1)[-1]
        death_raw = (binding.get("death") or {}).get("value") or ""
        death_match = re.search(r"(\d{3,4})", death_raw)
        death = int(death_match.group(1)) if death_match else None
        # Historical public-domain only. Missing or recent death stays out of Track A.
        if not death or death > 1930:
            continue
        if live.hits(zh, en, qid) or blocked_person(zh, en):
            continue
        search = http_json(
            "https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6&srlimit=5&format=json&srsearch="
            + urllib.parse.quote(en + " " + zh)
        )
        titles = [item["title"] for item in (((search or {}).get("query") or {}).get("search") or [])]
        work = None
        for title in titles:
            candidate = commons_work(title)
            if not candidate:
                continue
            if not artist_names_work(candidate, en, zh):
                continue
            if re.search(r"\b(portrait of|statue of|monument to)\b", candidate.get("title_en") or "", re.I):
                field = candidate.get("artist_field") or ""
                if norm_en(en) not in norm_en(field):
                    continue
            work = candidate
            break
        if not work:
            continue
        entity = (wd.entities([qid]).get(qid) or {})
        if not entity or HUMAN_Q not in claim_ids(entity, "P31"):
            continue
        if label_of(entity, "en") and not en_compatible(label_of(entity, "en"), en):
            continue
        origin, origin_en = ("攝影", "Photography") if re.search(r"photo|photograph", (work.get("title_en") or "") + (work.get("artist_field") or ""), re.I) else ("繪畫", "Painting")
        if not family_ok(origin):
            continue
        found.append(
            {
                "entity": entity,
                "work": work,
                "culture": "HK_Local",
                "origin": origin,
                "origin_en": origin_en,
                "zh": zh,
                "en": en,
                "qid": qid,
                "flags": {"hk"},
            }
        )
        live.add(zh, en, qid)
        log(f"hk commons {zh} {qid}")
    return found


def validate(artists: list[dict]) -> None:
    ids = [row["artist_id"] for row in artists]
    if len(ids) != len(set(ids)):
        raise SystemExit("duplicate artist ids")
    qids = [row["wikidata_qid"] for row in artists]
    if len(qids) != len(set(qids)):
        raise SystemExit("duplicate qids")
    bruegel = [row for row in artists if "Bruegel the Elder" in row["name_zh_en"]]
    if len(bruegel) != 1 or not bruegel[0]["name_zh_en"].startswith("布魯格爾"):
        raise SystemExit("bruegel display lock failed")
    aliases = bruegel[0]["search_aliases"]
    if "勃魯蓋爾" not in aliases:
        raise SystemExit("bruegel alias missing")
    blob = json.dumps(artists, ensure_ascii=False)
    for marker in BAD_URL_MARKERS:
        if marker in blob:
            raise SystemExit(f"bad url still present {marker}")
    for row in artists:
        if not family_ok(row["origin"]):
            raise SystemExit(f"unmapped medium {row['artist_id']} {row['origin']}")
        for char in row["origin"]:
            if char in FORBIDDEN:
                raise SystemExit(f"forbidden medium char {row['artist_id']} {hex(ord(char))}")
        if not row["media"]["image_url"] or not row["media"]["license"]:
            raise SystemExit(f"media incomplete {row['artist_id']}")
        if row["media"]["credit"] is not None:
            raise SystemExit("credit sentence was set")


def main() -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    load_http_cache()
    live, live_ids = load_live()
    used_ids = set(live_ids)
    wd = Wikidata()
    log("wave 1")
    wave1_rows, wave1_audit = wave1(wd, live, used_ids)
    wd.save()
    log(f"wave1 kept {len(wave1_rows)}")
    cma_rows = download_cma()
    aic_rows = download_aic()
    candidates = []
    for row in cma_rows:
        item = candidate_from_cma(row)
        if item:
            candidates.append(item)
    for row in aic_rows:
        item = candidate_from_aic(row)
        if item:
            candidates.append(item)
    log(f"raw candidates {len(candidates)}")
    queue = prioritize(candidates)
    verified = []
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(verify_candidate, wd, item, live) for item in queue]
        done = 0
        for future in as_completed(futures):
            done += 1
            item = future.result()
            if item:
                verified.append(item)
            if done % 100 == 0:
                log(f"verified progress {done}/{len(queue)} kept {len(verified)}")
                wd.save()
    wd.save()
    # verify_candidate mutates live when it calls live.hits but not add.
    # select_wave2 adds. Concurrent verify can race on live.hits reads; adds happen after.
    wave2_rows, wave2_audit = select_wave2(verified, live, used_ids, max(0, 500 - len(wave1_rows)))
    hk_have = sum(1 for row in wave2_rows if row.get("wave2_track") == "hk")
    room = max(0, 500 - len(wave1_rows) - len(wave2_rows))
    hk_need = min(QUOTAS["hk"] - hk_have, room)
    extra_hk = hk_commons_gap(wd, live, hk_need)
    if extra_hk:
        for item in extra_hk:
            built = build_row(item["entity"], item["work"], item["culture"], item["origin"], item["origin_en"], "wave2", "hk", None, [], used_ids)
            wave2_rows.append(built)
        wave2_audit["filled"]["hk"] = sum(1 for row in wave2_rows if row.get("wave2_track") == "hk")
    artists = wave1_rows + wave2_rows
    validate(artists)
    media = [row.pop("media") for row in artists]
    track_a = len(artists)
    audit = {
        "wave1_count": len(wave1_rows),
        "wave2_count": len(wave2_rows),
        "track_a_count": track_a,
        "honest_gap": max(0, 500 - track_a),
        "quotas": QUOTAS,
        "wave2": wave2_audit,
        "wave1_notes": wave1_audit["notes"],
        "cc_by_credit_sentence": "not shipped; issued locale table has no new CC BY / CC BY-SA sentence",
        "production_write": False,
    }
    payload = {
        "version": 1,
        "track_a_count": track_a,
        "wave1_count": len(wave1_rows),
        "wave2_count": len(wave2_rows),
        "honest_gap": max(0, 500 - track_a),
        "quotas": QUOTAS,
        "filled": wave2_audit.get("filled"),
        "artists": artists,
        "media": media,
        "origin_backfill": ORIGIN_BACKFILL,
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n")
    AUDIT_PATH.write_text(json.dumps(audit, ensure_ascii=False, indent=2) + "\n")
    save_http_cache()
    log(f"wrote {OUT_PATH} track_a {track_a} gap {payload['honest_gap']}")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(1)
