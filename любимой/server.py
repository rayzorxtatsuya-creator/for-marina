#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Локальный сервер для нашего сайта ♥

Запуск:  start.bat  (или  python server.py  /  py -3 server.py)
Сервер доступен только на этом компьютере: http://127.0.0.1:8000/
Фото, добавленные на сайте, сохраняются в папку photos/ и переживают перезапуск.

Только стандартная библиотека Python — ничего устанавливать не нужно.
"""

from __future__ import annotations

import argparse
import base64
import binascii
import json
import os
import re
import secrets
import shutil
import sys
import threading
import time
import traceback
import webbrowser
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

# ----------------------------------------------------------------------------
# Пути и константы
# ----------------------------------------------------------------------------
ROOT = Path(__file__).resolve().parent
PHOTOS_DIR = ROOT / "photos"
PHOTOS_JS = PHOTOS_DIR / "photos.js"

HOST = "127.0.0.1"
DEFAULT_PORT = 8000
PORT_TRIES = 20

MAX_PHOTOS = 200                     # предохранитель от бесконечного роста папки photos/
MAX_CAPTION = 70
MAX_DATAURL_CHARS = 14 * 1024 * 1024  # ~10 МБ бинарных данных (GIF до 5 МБ помещается с запасом)
MAX_BODY_BYTES = MAX_DATAURL_CHARS + 64 * 1024
MAX_JSON_FIELD = 2 * 1024 * 1024      # текст письма и прочие поля настроек не отправляются на сервер

DATA_URL_RE = re.compile(r"^data:image/(jpeg|jpg|png|webp|gif|avif);base64,(.+)$", re.I | re.S)
MIME_EXT = {"jpeg": "jpg", "jpg": "jpg", "png": "png", "webp": "webp", "gif": "gif", "avif": "avif"}
SAFE_FILENAME_RE = re.compile(r"^love-[A-Za-z0-9._-]+\.(jpg|png|webp|gif|avif)$")
PHOTOS_JS_RE = re.compile(r"window\.LOVE_PHOTOS\s*=\s*(\[.*\])\s*;", re.S)

PHOTOS_JS_HEADER = (
    "/* Фотографии сайта.\n"
    "   Этот файл автоматически обновляет server.py, когда вы добавляете,\n"
    "   подписываете или удаляете фото через сайт.\n"
    "   Чтобы добавить фото вручную (например, для публикации в интернете), при\n"
    "   остановленном сервере допишите в массив объект вида\n"
    "   { \"src\": \"photos/имя-файла.jpg\", \"caption\": \"подпись\" } —\n"
    "   такие фото показываются на сайте, но не удаляются через настройки. */\n"
)


# ----------------------------------------------------------------------------
# Ошибки API
# ----------------------------------------------------------------------------
class ApiError(Exception):
    """Ошибка, которую можно показать пользователю в интерфейсе."""

    def __init__(self, status: int, message: str):
        super().__init__(message)
        self.status = status
        self.message = message


# ----------------------------------------------------------------------------
# Хранилище фотографий: photos/ + photos/photos.js
# ----------------------------------------------------------------------------
def clean_caption(value) -> str:
    if not isinstance(value, str):
        return ""
    text = re.sub(r"[\x00-\x1f\x7f]+", " ", value)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:MAX_CAPTION]


def sniff_image(data: bytes):
    """Определяет формат по «магическим» байтам, чтобы не сохранять что попало."""
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return "gif"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    if data[4:8] == b"ftyp" and data[8:12] in (b"avif", b"avis", b"mif1", b"msf1"):
        return "avif"
    return None


class PhotoStore:
    """Список фотографий и операции с ним. Все изменения — под одним замком."""

    def __init__(self, photos_dir: Path, photos_js: Path):
        self.dir = photos_dir
        self.js = photos_js
        self.lock = threading.RLock()
        self.items = []
        self.dir.mkdir(parents=True, exist_ok=True)
        self._load()

    # ---------- чтение и запись ----------
    def _load(self):
        with self.lock:
            raw_items = []
            if self.js.exists():
                try:
                    text = self.js.read_text(encoding="utf-8-sig")
                except OSError as exc:
                    log(f"Не удалось прочитать photos/photos.js: {exc}")
                    text = ""
                if text.strip():
                    match = PHOTOS_JS_RE.search(text)
                    if match is None:
                        if "LOVE_PHOTOS" in text:
                            self._backup_bad_js(text)
                        else:
                            raw_items = []
                    else:
                        try:
                            parsed = json.loads(match.group(1))
                            if isinstance(parsed, list):
                                raw_items = parsed
                            else:
                                raise ValueError("ожидался массив")
                        except (ValueError, json.JSONDecodeError) as exc:
                            log(f"photos/photos.js не похож на корректный список ({exc}).")
                            self._backup_bad_js(text)
            self.items = self._normalize(raw_items)

    def _backup_bad_js(self, text: str):
        backup = self.js.with_name(self.js.name + ".bak")
        try:
            backup.write_text(text, encoding="utf-8")
            log(f"Старый файл сохранён как photos/{backup.name}, начинаю список заново.")
        except OSError as exc:
            log(f"Не удалось сделать резервную копию photos.js: {exc}")

    def _normalize(self, raw_items):
        result = []
        seen_ids = set()
        for item in raw_items:
            if not isinstance(item, dict):
                continue
            src = item.get("src")
            if not isinstance(src, str) or not src.strip():
                continue
            src = src.strip()
            if src.startswith("./"):
                src = src[2:]

            is_uploaded = bool(item.get("uploaded")) and isinstance(item.get("id"), str) and bool(item.get("id"))
            if is_uploaded:
                pid = item["id"].strip()
                if not pid or pid in seen_ids:
                    continue
                file_path = self._file_for_src(src)
                if file_path is None or not file_path.is_file():
                    continue
                seen_ids.add(pid)
                result.append({
                    "id": pid,
                    "src": src,
                    "caption": clean_caption(item.get("caption")),
                    "addedAt": str(item.get("addedAt") or ""),
                    "uploaded": True,
                })
            else:
                # Фото, вписанные в photos.js вручную: показываем, но не даём удалить через сайт.
                result.append({
                    "src": src,
                    "caption": clean_caption(item.get("caption")),
                })
        return result

    def _write_js_locked(self):
        payload = json.dumps(self.items, ensure_ascii=False, indent=2)
        # Эти замены безопасны для JSON и защищают от неожиданностей в JS-строке.
        payload = (
            payload.replace("</", "<\\/")
            .replace("\u2028", "\\u2028")
            .replace("\u2029", "\\u2029")
        )
        content = PHOTOS_JS_HEADER + f"window.LOVE_PHOTOS = {payload};\n"
        self.dir.mkdir(parents=True, exist_ok=True)
        tmp = self.js.with_name(self.js.name + ".tmp")
        tmp.write_text(content, encoding="utf-8")
        last_error = None
        for attempt in range(6):
            try:
                os.replace(tmp, self.js)
                return
            except PermissionError as exc:  # файл в этот момент читает браузер — пробуем ещё раз
                last_error = exc
                time.sleep(0.05 * (attempt + 1))
        try:
            tmp.unlink(missing_ok=True)
        except OSError:
            pass
        raise last_error

    # ---------- вспомогательное ----------
    def _file_for_src(self, src):
        if not isinstance(src, str) or not src.startswith("photos/"):
            return None
        name = src[len("photos/"):]
        if not name or "/" in name or "\\" in name or ":" in name or name in (".", ".."):
            return None
        return self.dir / name

    # ---------- публичные операции ----------
    def snapshot(self):
        with self.lock:
            return [dict(item) for item in self.items]

    def count(self) -> int:
        with self.lock:
            return len(self.items)

    def add(self, data_url, caption) -> dict:
        if not isinstance(data_url, str) or not data_url:
            raise ApiError(400, "Не передан файл изображения")
        if len(data_url) > MAX_DATAURL_CHARS:
            raise ApiError(413, "Файл слишком большой (максимум около 10 МБ)")

        match = DATA_URL_RE.match(data_url.strip())
        if not match:
            raise ApiError(400, "Поддерживаются только изображения JPG, PNG, WebP, GIF и AVIF")
        declared_ext = MIME_EXT[match.group(1).lower()]
        b64 = re.sub(r"\s+", "", match.group(2))
        try:
            data = base64.b64decode(b64, validate=True)
        except (binascii.Error, ValueError):
            raise ApiError(400, "Повреждённые данные изображения")
        if not data:
            raise ApiError(400, "Пустой файл изображения")
        if len(data) > MAX_DATAURL_CHARS:
            raise ApiError(413, "Файл слишком большой")

        ext = sniff_image(data)
        if ext is None:
            # На всякий случай: если браузер прислал формат, который мы не распознали,
            # но заявленный тип безопасен — доверяем заявленному расширению.
            ext = declared_ext
        if ext not in ("jpg", "png", "webp", "gif", "avif"):
            raise ApiError(400, "Это не похоже на изображение")

        caption_clean = clean_caption(caption)

        with self.lock:
            if len(self.items) >= MAX_PHOTOS:
                raise ApiError(400, f"Достигнут предел фотографий на сервере ({MAX_PHOTOS})")
            now = datetime.now()
            pid = f"p-{int(time.time() * 1000)}-{secrets.token_hex(3)}"
            stamp = now.strftime("%Y%m%d-%H%M%S")
            for _ in range(5):
                filename = f"love-{stamp}-{secrets.token_hex(4)}.{ext}"
                file_path = self.dir / filename
                if not file_path.exists():
                    break
            else:
                raise ApiError(500, "Не удалось подобрать имя для файла")
            try:
                with open(file_path, "xb") as fh:
                    fh.write(data)
            except OSError as exc:
                raise ApiError(500, f"Не удалось сохранить файл в photos/: {exc}")

            record = {
                "id": pid,
                "src": f"photos/{filename}",
                "caption": caption_clean,
                "addedAt": now.astimezone().isoformat(timespec="seconds"),
                "uploaded": True,
            }
            self.items.append(record)
            try:
                self._write_js_locked()
            except Exception:
                self.items.pop()
                try:
                    file_path.unlink(missing_ok=True)
                except OSError:
                    pass
                raise
            return dict(record)

    def update_caption(self, photo_id, caption) -> dict:
        if not isinstance(photo_id, str) or not photo_id:
            raise ApiError(400, "Не указано фото")
        caption_clean = clean_caption(caption)
        with self.lock:
            for item in self.items:
                if item.get("id") == photo_id and item.get("uploaded"):
                    old = item.get("caption", "")
                    item["caption"] = caption_clean
                    try:
                        self._write_js_locked()
                    except Exception:
                        item["caption"] = old
                        raise
                    return dict(item)
        raise ApiError(404, "Фото не найдено — возможно, оно уже удалено")

    def delete(self, photo_id) -> None:
        if not isinstance(photo_id, str) or not photo_id:
            raise ApiError(400, "Не указано фото")
        with self.lock:
            index = None
            for i, item in enumerate(self.items):
                if item.get("id") == photo_id:
                    index = i
                    break
            if index is None:
                raise ApiError(404, "Фото не найдено — возможно, оно уже удалено")
            item = self.items[index]
            if not item.get("uploaded"):
                raise ApiError(400, "Это фото вписано в photos.js вручную — удалить его через сайт нельзя")
            removed = self.items.pop(index)
            try:
                self._write_js_locked()
            except Exception:
                self.items.insert(index, removed)
                raise
            file_path = self._file_for_src(removed.get("src", ""))
            if file_path is not None:
                try:
                    if SAFE_FILENAME_RE.match(file_path.name):
                        file_path.unlink(missing_ok=True)
                except OSError as exc:
                    log(f"Не удалось удалить файл {file_path.name}: {exc}")


# ----------------------------------------------------------------------------
# HTTP-обработчик
# ----------------------------------------------------------------------------
STORE: PhotoStore | None = None


def log(message: str) -> None:
    try:
        sys.stderr.write(f"  {message}\n")
        sys.stderr.flush()
    except Exception:
        pass


class LoveHandler(SimpleHTTPRequestHandler):
    server_version = "LoveSite/1.0"
    protocol_version = "HTTP/1.1"

    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        "": "application/octet-stream",
        ".html": "text/html; charset=utf-8",
        ".htm": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml; charset=utf-8",
        ".woff2": "font/woff2",
        ".woff": "font/woff",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".gif": "image/gif",
        ".webp": "image/webp",
        ".avif": "image/avif",
        ".ico": "image/x-icon",
        ".txt": "text/plain; charset=utf-8",
        ".md": "text/markdown; charset=utf-8",
    }

    # ---------- общие заголовки и логи ----------
    def end_headers(self):
        path = urlparse(self.path).path
        self.send_header("Cache-Control", "no-store" if path.startswith("/api/") else "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, fmt, *args):
        if urlparse(self.path).path == "/api/health":
            return  # не засоряем консоль проверками при открытии страницы
        try:
            sys.stderr.write(f"  {self.log_date_time_string()}  {fmt % args}\n")
        except Exception:
            pass

    def list_directory(self, path):
        self.send_error(404, "Not Found")
        return None

    # ---------- GET ----------
    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/api/health":
            self._send_json(200, {
                "ok": True,
                "app": "love-site",
                "version": 1,
                "photos": STORE.count() if STORE else 0,
            })
            return
        if path == "/api/photos":
            self._send_json(200, {"ok": True, "photos": STORE.snapshot() if STORE else []})
            return
        if path.startswith("/api/"):
            self._send_json(404, {"ok": False, "error": "Неизвестный запрос"})
            return
        return super().do_GET()

    def do_HEAD(self):
        path = urlparse(self.path).path
        if path.startswith("/api/"):
            self.send_response(405)
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        return super().do_HEAD()

    # ---------- POST ----------
    def do_POST(self):
        path = urlparse(self.path).path
        if not path.startswith("/api/"):
            self._send_json(404, {"ok": False, "error": "Неизвестный запрос"})
            return
        try:
            if STORE is None:
                raise ApiError(500, "Хранилище ещё не готово")
            if path == "/api/photos":
                data = self._read_json()
                record = STORE.add(data.get("dataUrl"), data.get("caption", ""))
                self._send_json(201, {"ok": True, "photo": record, "photos": STORE.snapshot()})
            elif path == "/api/photos/update":
                data = self._read_json()
                record = STORE.update_caption(data.get("id"), data.get("caption", ""))
                self._send_json(200, {"ok": True, "photo": record, "photos": STORE.snapshot()})
            elif path == "/api/photos/delete":
                data = self._read_json()
                STORE.delete(data.get("id"))
                self._send_json(200, {"ok": True, "photos": STORE.snapshot()})
            else:
                self._send_json(404, {"ok": False, "error": "Неизвестный запрос"})
        except ApiError as exc:
            self._send_json(exc.status, {"ok": False, "error": exc.message})
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass
        except Exception as exc:  # noqa: BLE001
            log(f"Внутренняя ошибка при {self.command} {self.path}: {exc}")
            traceback.print_exc()
            self._send_json(500, {"ok": False, "error": "Внутренняя ошибка сервера. Подробности — в окне сервера."})

    # ---------- вспомогательное ----------
    def _read_json(self) -> dict:
        raw_length = self.headers.get("Content-Length")
        try:
            length = int(raw_length) if raw_length is not None else 0
        except ValueError:
            raise ApiError(400, "Некорректная длина запроса")
        if length <= 0:
            raise ApiError(400, "Пустой запрос")
        if length > MAX_BODY_BYTES:
            raise ApiError(413, "Слишком большой запрос")
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ApiError(400, "Некорректный JSON в запросе")
        if not isinstance(data, dict):
            raise ApiError(400, "Некорректный формат запроса")
        return data

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass


# ----------------------------------------------------------------------------
# Запуск
# ----------------------------------------------------------------------------
class LoveHTTPServer(ThreadingHTTPServer):
    daemon_threads = True
    # На Windows SO_REUSEADDR позволяет двум программам занять один порт — нам это не нужно.
    allow_reuse_address = (os.name != "nt")


def create_server(start_port: int):
    last_error = None
    for port in range(start_port, start_port + PORT_TRIES):
        try:
            handler = partial(LoveHandler, directory=str(ROOT))
            httpd = LoveHTTPServer((HOST, port), handler)
            return httpd, port
        except OSError as exc:
            last_error = exc
            continue
    raise RuntimeError(
        f"Не удалось найти свободный порт в диапазоне {start_port}–{start_port + PORT_TRIES - 1}: {last_error}"
    )


def configure_console():
    """Чтобы сердечки и русский текст не роняли консоль Windows со старой кодировкой."""
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def print_banner(url: str, requested_port: int, actual_port: int):
    lines = [
        "",
        "  ♥  Наш сайт запущен!",
        f"  Откройте в браузере:  {url}",
        "  (если браузер не открылся сам — скопируйте ссылку выше)",
    ]
    if actual_port != requested_port:
        lines.append(f"  Порт {requested_port} был занят, поэтому используется {actual_port}.")
    lines += [
        "  Фото сохраняются в папку photos/ рядом с сайтом.",
        "  Чтобы остановить сервер — закройте это окно или нажмите Ctrl+C.",
        "",
    ]
    print("\n".join(lines), flush=True)


def main(argv=None) -> int:
    configure_console()
    parser = argparse.ArgumentParser(description="Локальный сервер для нашего сайта")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="стартовый порт (по умолчанию 8000)")
    parser.add_argument("--no-browser", action="store_true", help="не открывать браузер автоматически")
    args = parser.parse_args(argv)

    if not ROOT.joinpath("index.html").is_file():
        print(f"  Не найден index.html рядом с server.py (ожидался в {ROOT}).", file=sys.stderr)
        return 1

    global STORE
    STORE = PhotoStore(PHOTOS_DIR, PHOTOS_JS)

    try:
        httpd, port = create_server(args.port)
    except RuntimeError as exc:
        print(f"  {exc}", file=sys.stderr)
        return 1

    url = f"http://{HOST}:{port}/"
    print_banner(url, args.port, port)

    if not args.no_browser and not os.environ.get("LOVE_NO_BROWSER"):
        def open_browser():
            try:
                webbrowser.open(url, new=2)
            except Exception as exc:  # noqa: BLE001
                log(f"Не удалось открыть браузер автоматически: {exc}")

        threading.Timer(0.8, open_browser).start()

    try:
        httpd.serve_forever(poll_interval=0.25)
    except KeyboardInterrupt:
        print("\n  Сервер остановлен. До встречи! ♥", flush=True)
    finally:
        try:
            httpd.server_close()
        except Exception:
            pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
