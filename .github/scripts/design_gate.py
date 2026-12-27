"""Перед публикацией нового сайта сверяем проверенную версию и видимые источники."""
from hashlib import sha256
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit

SUPPORTED = ('www.landing.love', 'land-book.com', 'tympanus.net', 'www.curated.design', 'www.navbar.gallery', 'www.ogimage.gallery', 'styles.refero.design', 'www.footer.design', 'dribbble.com', 'www.awwwards.com', 'www.lapa.ninja', 'motionsites.ai')


def design_version(site):
    """Одинаковая версия до и после добавления служебной метки CRM и преобразования CRLF."""
    digest = sha256()
    for path in sorted(site.rglob("*"), key=lambda p: p.relative_to(site).as_posix()):
        if not path.is_file() or path.is_symlink():
            continue
        content = path.read_bytes()
        if path.suffix.lower() in (".js", ".css", ".html", ".txt", ".svg", ".json"):
            content = content.replace(b"\r\n", b"\n")
        if path.name == "index.html":
            content = re.sub(rb"\s*<!-- ares-demo-run=[a-f0-9]{32} -->\s*$", b"", content).rstrip()
        digest.update(path.relative_to(site).as_posix().encode() + b"\0" + sha256(content).digest())
    return digest.hexdigest()


def validate(root, slug, message, *, new):
    site = root / slug
    if not new and not message.startswith("Полный редизайн Ares:") and "Ares-Design: " not in message:
        return
    if not re.fullmatch("[a-z0-9][a-z0-9_-]{0,79}", slug) or site.is_symlink() or not site.is_dir():
        raise ValueError("Неверная папка демо")
    if any(p.is_symlink() for p in site.rglob("*")):
        raise ValueError("В папке демо есть ссылка")
    if f"Ares-Design: {design_version(site)}" not in message.splitlines():
        raise ValueError("Нужна актуальная проверка дизайна. См. AGENTS.md, раздел «Проверка нового демо»")
    refs = dict(re.findall(r"^Ares-Ref: (\d+) (https://\S+)$", message, re.M))
    if (len(set(refs.values())) < 3 or len({urlsplit(s).hostname for s in refs.values()}) < 2 or
            any(urlsplit(s).hostname not in SUPPORTED or not urlsplit(s).path.strip("/") for s in refs.values())):
        raise ValueError("Нужны карточки с двух площадок из текущей подборки")
    markup = (site / "index.html").read_text(encoding="utf-8")
    if set(re.findall(r'\bdata-ares-ref=["\'](\d+)["\']', markup)) != set(refs) or "data-ares-motion" not in markup:
        raise ValueError("На главной не найдены элементы, указанные в проверке движения и референсов")
    for entry in ("lenis/lenis.min.js", "gsap/gsap.min.js", "gsap/ScrollTrigger.min.js", "motion.js"):
        path = "motion/" + entry
        if not (site / path).is_file() or path not in markup:
            raise ValueError(f"Не подключена библиотека {path}")


if __name__ == "__main__":
    # Не исполняем код сайта. Доверяем только проверяющему скрипту из main.
    def git(*args):
        return subprocess.check_output(["git", *args], encoding="utf-8").strip()

    head = git("rev-parse", "--verify", "origin/" + os.environ["GITHUB_REF_NAME"] + "^{commit}")
    message = git("show", "-s", "--format=%B", head)
    changed = git("diff", "--name-only", "origin/main", "HEAD").splitlines()
    created = set(git("diff", "--no-renames", "--diff-filter=A", "--name-only", "origin/main", "HEAD").splitlines())
    for slug in {f.split("/")[0] for f in changed if "/" in f and not f.startswith(".")}:
        if (Path(slug) / "index.html").is_file():
            validate(Path.cwd(), slug, message, new=f"{slug}/index.html" in created)
