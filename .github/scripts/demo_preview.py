"""Карточки ссылок Ares. Работает локально, без загрузки данных и зависимостей."""
import argparse
from hashlib import sha256
from html import escape, unescape
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import quote

ORIGIN = "https://demo.aresagency.ru"
ALIASES = {"sphinx-studio": "sphinx", "sedmoy-boks": "7box",
           "avtoservis-po-remontu-akpp-i-variatorov": "at65"}


def image_size(data):
    """Размеры JPEG из SOF, независимо от расширения и метатегов."""
    if not data.startswith(b"\xff\xd8") or not data.rstrip().endswith(b"\xff\xd9"):
        raise ValueError("Нужен корректный JPEG для og.jpg")
    i = 2
    while i + 9 < len(data) and data[i] == 255:
        if data[i + 1] == 255:
            i += 1
            continue
        size = int.from_bytes(data[i+2:i+4], "big")
        if size < 2 or i + 2 + size > len(data):
            break
        if data[i + 1] in (192, 193, 194) and size >= 8:
            return int.from_bytes(data[i+7:i+9], "big"), int.from_bytes(data[i+5:i+7], "big")
        i += 2 + size
    raise ValueError("Не удалось прочитать размер og.jpg")


class Head(HTMLParser):
    """Сохраняем остальные теги и код страницы байт в байт."""
    def __init__(self, html):
        super().__init__()
        self.values, self.spans = {}, []
        self.insert = None
        self.starts = [0] + [m.end() for m in re.finditer("\n", html)]
        end = re.search(r"</head\s*>", html, re.I)
        if not end:
            raise ValueError("Нет закрывающего </head>")
        self.feed(html[:end.end()])
        if self.insert is None:
            raise ValueError("В head нужен meta charset=utf-8")
        for start, stop in reversed(self.spans):
            if html[stop:stop+2] == "\r\n":
                stop += 2
            elif html[stop:stop+1] == "\n":
                stop += 1
            if start < self.insert:
                self.insert -= stop - start
            html = html[:start] + html[stop:]
        nl = "\r\n" if "\r\n" in html else "\n"
        if not html[self.insert:].startswith(nl):
            html = html[:self.insert] + nl + html[self.insert:]
        self.clean = html
        title = re.search(r"<title\b[^>]*>(.*?)</title\s*>", html[:end.end()], re.S | re.I)
        self.title = " ".join(unescape(title[1]).split()) if title else ""

    def handle_starttag(self, tag, attrs):
        if tag != "meta":
            return
        attrs = dict(attrs)
        line, col = self.getpos()
        start = self.starts[line - 1] + col
        stop = start + len(self.get_starttag_text())
        if (attrs.get("charset") or "").lower() == "utf-8":
            self.insert = stop
        key = (attrs.get("property") or attrs.get("name") or "").lower()
        self.values[key] = (attrs.get("content") or "").strip()
        if key.startswith(("og:image", "twitter:image")) or key in {
                "og:title", "og:description", "og:site_name", "og:locale", "og:type", "og:url",
                "twitter:card", "twitter:title", "twitter:description"}:
            self.spans.append((start, stop))

    def render(self, tags):
        nl = "\r\n" if "\r\n" in self.clean else "\n"
        block = []
        for key, value in tags.items():
            attr = "name" if key.startswith("twitter:") else "property"
            block.append(f'<meta {attr}="{key}" content="{escape(value, quote=True)}">')
        # Перед первым сгенерированным тегом оставляем ровно один перенос.
        tail = self.clean[self.insert:]
        return self.clean[:self.insert] + nl + nl.join(block) + tail


def tags_for(path, head, home, slug, version):
    rel = quote(path.as_posix())
    if path.name == "index.html":
        rel = rel.removesuffix("index.html")
    base = f"{ORIGIN}/{slug}/"
    image = f"{base}og.jpg?v={version}"
    values = head.values
    site = home.values.get("og:site_name") or re.split(r"\s+[·•|—–]\s+|:\s+", home.title, 1)[0]
    title = head.title
    description = values.get("og:description") or values.get("description")
    if not description and ("politi" in rel or "policy" in rel or "privacy" in rel):
        description = f"{site}. Политика обработки персональных данных."
    if not description:
        description = home.values.get("og:description") or home.values.get("description")
    if not all((title, description, site)):
        raise ValueError(f"{slug}/{path}: проверь title, описание и название компании")
    alt = home.values.get("og:image:alt") or home.title
    return {"og:title": title, "og:description": description, "og:type": "website",
            "og:url": base + rel, "og:site_name": site, "og:locale": "ru_RU",
            "og:image": image, "og:image:secure_url": image, "og:image:type": "image/jpeg",
            "og:image:width": "1200", "og:image:height": "630", "og:image:alt": alt,
            "twitter:card": "summary_large_image", "twitter:title": title,
            "twitter:description": description, "twitter:image": image, "twitter:image:alt": alt}


def process(folder, slug=None, *, sync=False):
    folder = Path(folder)
    slug = slug or folder.name
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,79}", slug) or folder.is_symlink():
        raise ValueError("Нужна папка демо с корректным именем")
    if not (folder / "index.html").is_file() or not (folder / "og.jpg").is_file():
        raise ValueError(f"{slug}: нужны index.html и обложка og.jpg 1200×630")
    pages = {}
    digest = sha256()
    for file in sorted(folder.rglob("*"), key=lambda f: f.relative_to(folder).as_posix()):
        if file.is_symlink():
            raise ValueError(f"Недопустимая ссылка {file}")
        rel = file.relative_to(folder)
        if not file.is_file() or any(p.startswith((".", "_")) for p in rel.parts):
            continue
        data = file.read_bytes()
        if rel == Path("og.jpg"):
            if image_size(data) != (1200, 630):
                raise ValueError(f"{slug}: og.jpg должна быть 1200×630")
        if file.suffix == ".html":
            page = pages[rel] = Head(data.decode("utf-8"))
            # Маркер публикации добавляет обработчик после проверки.
            data = re.sub(r"\s*<!-- ares-demo-run=[a-f0-9]{32} -->\s*$", "", page.clean).rstrip().encode()
        if file.suffix.lower() in (".html", ".js", ".css", ".svg", ".txt"):
            data = data.replace(b"\r\n", b"\n")
        digest.update(rel.as_posix().encode() + b"\0" + sha256(data).digest())
    home = pages[Path("index.html")]
    cards = {p: tags_for(p, h, home, slug, "VERSION") for p, h in pages.items()}
    for card in cards.values():
        digest.update("\0".join(card.values()).encode())
    version = digest.hexdigest()[:12]
    for rel, head in pages.items():
        tags = cards[rel] = tags_for(rel, head, home, slug, version)
        expected = head.render(tags).encode()
        update(folder / rel, expected, sync)
    return cards


def update(path, expected, sync):
    if path.read_bytes() != expected:
        if not sync:
            raise ValueError(f"{path}: превью устарело. Проверьте текст и og.jpg, выполните --sync")
        path.write_bytes(expected)


def check_all(root, aliases=False):
    """Старые адреса отдают ту же карточку, что и соответствующая страница назначения."""
    current = {}
    for folder in sorted(root.iterdir()):
        if folder.name not in ALIASES and (folder / "index.html").is_file():
            current[folder.name] = process(folder)
    for old, new in ALIASES.items():
        alias = root / old
        if not alias.exists():
            continue
        if alias.is_symlink() or new not in current:
            raise ValueError(f"Проверьте перенаправление {old}")
        for file in alias.rglob("*.html"):
            rel = file.relative_to(alias)
            if file.is_symlink() or rel not in current[new]:
                raise ValueError(f"Нет страницы назначения для {file}")
            expected = Head(file.read_bytes().decode()).render(current[new][rel]).encode()
            update(file, expected, aliases)
    print("Карточки проверены. Сайтов", len(current))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--slug")
    parser.add_argument("--sync", action="store_true", help="Обновить теги проверенного демо")
    parser.add_argument("--all", action="store_true", help="Сверить весь репозиторий")
    parser.add_argument("--aliases", action="store_true", help="Обновить карточки старых адресов")
    args = parser.parse_args()
    try:
        if args.all:
            check_all(args.folder, args.aliases)
        else:
            home = process(args.folder, args.slug, sync=args.sync)[Path("index.html")]
            print(home["og:url"] + "?" + home["og:image"].split("?")[1])
    except (OSError, ValueError) as error:
        raise SystemExit(str(error))
