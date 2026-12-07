#!/usr/bin/env python3
"""Check the static portfolio without installing packages or accessing the network.

This catches content/deployment regressions. Browser behaviour, visual layout,
and remote URLs still need separate checks in a browser.
"""

from collections import Counter
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
HOST = "www.rabijayswal.com.np"
BASE_URL = f"https://{HOST}/"
VOID_TAGS = {
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
}
LEGACY_FILE = re.compile(
    r"^(?:notes(?:[._-]|$)|class[_-]?(?:9|12)(?:[._-]|$)|chapter[–_-][123]\.pdf$)",
    re.IGNORECASE,
)
CONFLICT_MARKER = re.compile(r"^(?:<{7}(?:\s|$)|={7}\s*$|>{7}(?:\s|$))", re.MULTILINE)


@dataclass
class Element:
    tag: str
    attrs: dict
    line: int
    text: list = field(default_factory=list)

    @property
    def label(self):
        return " ".join("".join(self.text).split())


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.source = path.read_text(encoding="utf-8")
        self.elements = []
        self.stack = []
        self.feed(self.source)
        self.close()

    def handle_starttag(self, tag, attrs):
        node = Element(tag, dict(attrs), self.getpos()[0])
        self.elements.append(node)
        if tag not in VOID_TAGS:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID_TAGS:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                return

    def handle_data(self, data):
        for node in self.stack:
            node.text.append(data)

    def tagged(self, tag):
        return [node for node in self.elements if node.tag == tag]

    @property
    def ids(self):
        return {node.attrs["id"] for node in self.elements if node.attrs.get("id")}


def public_files():
    """Exclude source-control/editor data and developer-only scripts."""
    for path in ROOT.rglob("*"):
        relative = path.relative_to(ROOT)
        if any(part.startswith(".") for part in relative.parts):
            continue
        if relative.parts[0] in {"scripts", "tests", "node_modules"}:
            continue
        if path.is_file():
            yield path


def local_target(page_path, value):
    """Resolve relative/root-relative URLs and absolute URLs on the site domain."""
    url = urlsplit(value)
    if url.scheme or url.netloc:
        if url.scheme not in {"http", "https"} or url.netloc != HOST:
            return None
        target = ROOT / unquote(url.path).lstrip("/")
    elif not url.path:
        target = page_path
    elif url.path.startswith("/"):
        target = ROOT / unquote(url.path).lstrip("/")
    else:
        target = page_path.parent / unquote(url.path)
    target = target.resolve()
    if target.is_dir():
        target /= "index.html"
    return target, unquote(url.fragment)


def verify():
    failures = []
    checks = 0
    reference_count = 0

    def check(condition, message):
        nonlocal checks
        checks += 1
        if not condition:
            failures.append(message)

    files = list(public_files())
    pages = {path: Page(path) for path in files if path.suffix.lower() == ".html"}
    check(bool(pages), "No HTML pages found.")
    page_titles = []
    descriptions = []

    for path, page in sorted(pages.items()):
        name = str(path.relative_to(ROOT))
        ids = [node.attrs["id"] for node in page.elements if node.attrs.get("id")]
        duplicates = [value for value, count in Counter(ids).items() if count > 1]
        check(not duplicates, f"{name}: duplicate IDs: {', '.join(duplicates)}")

        for tag in ("main", "h1", "title"):
            nodes = page.tagged(tag)
            check(len(nodes) == 1, f"{name}: expected one <{tag}>, found {len(nodes)}.")
            if tag != "main" and len(nodes) == 1:
                check(bool(nodes[0].label), f"{name}: <{tag}> is empty.")
        title_nodes = page.tagged("title")
        if title_nodes:
            page_titles.append(title_nodes[0].label)

        description_nodes = [node for node in page.tagged("meta") if node.attrs.get("name") == "description"]
        check(len(description_nodes) == 1, f"{name}: expected one meta description.")
        if description_nodes:
            description = description_nodes[0].attrs.get("content", "").strip()
            descriptions.append(description)
            check(bool(description), f"{name}: empty meta description.")

        html_nodes = page.tagged("html")
        check(bool(html_nodes and html_nodes[0].attrs.get("lang")), f"{name}: missing document language.")

        expected_canonical = BASE_URL + ("" if name == "index.html" else name)
        canonicals = [node.attrs.get("href") for node in page.tagged("link") if "canonical" in (node.attrs.get("rel") or "").split()]
        check(canonicals == [expected_canonical], f"{name}: incorrect or missing canonical URL.")

        controls = {node.attrs.get("id"): node for node in page.elements if node.attrs.get("id")}
        theme = controls.get("theme-toggle")
        check(bool(theme and theme.tag == "button" and theme.attrs.get("type") == "button"
                   and theme.attrs.get("aria-label") and theme.attrs.get("aria-pressed") in {"true", "false"}),
              f"{name}: theme control needs a labelled button with an explicit state.")
        menu = controls.get("menu-toggle")
        check(bool(menu and menu.tag == "button" and menu.attrs.get("type") == "button"
                   and (menu.label or menu.attrs.get("aria-label"))
                   and menu.attrs.get("aria-expanded") in {"true", "false"}
                   and menu.attrs.get("aria-controls") in page.ids),
              f"{name}: menu control needs an accessible name, state, and valid target.")

        theme_scripts = [node for node in page.tagged("script") if Path(urlsplit(node.attrs.get("src") or "").path).name == "theme.js"]
        stylesheets = [node for node in page.tagged("link") if "stylesheet" in (node.attrs.get("rel") or "").split()]
        check(len(theme_scripts) == 1 and bool(stylesheets), f"{name}: missing shared theme bootstrap or stylesheet.")
        if len(theme_scripts) == 1 and stylesheets:
            bootstrap = theme_scripts[0]
            check(page.elements.index(bootstrap) < min(page.elements.index(node) for node in stylesheets)
                  and "async" not in bootstrap.attrs and "defer" not in bootstrap.attrs,
                  f"{name}: theme bootstrap must execute before the stylesheet.")

        for node in page.elements:
            location = f"{name}:{node.line}"
            if node.tag == "img":
                check("alt" in node.attrs, f"{location}: image lacks an alt attribute.")
            if node.attrs.get("target") == "_blank":
                check("noopener" in (node.attrs.get("rel") or "").split(), f"{location}: new-tab link lacks rel=noopener.")
            for attribute in ("aria-labelledby", "aria-describedby", "aria-controls"):
                for identifier in (node.attrs.get(attribute) or "").split():
                    check(identifier in page.ids, f"{location}: {attribute} refers to missing #{identifier}.")
            references = [node.attrs[attr] for attr in ("href", "src") if attr in node.attrs]
            # Portfolio srcsets use local paths without commas or whitespace.
            references.extend(candidate.strip().split()[0] for candidate in
                              node.attrs.get("srcset", "").split(",") if candidate.strip())
            for value in references:
                check(not LEGACY_FILE.match(Path(unquote(urlsplit(value).path)).name),
                      f"{location}: link to removed Notes content: {value}")
                target = local_target(path, value)
                if target is None:
                    continue
                reference_count += 1
                destination, fragment = target
                check(destination.is_relative_to(ROOT), f"{location}: local URL leaves the site root: {value}")
                check(destination.is_file(), f"{location}: missing local file: {value}")
                if fragment and destination in pages:
                    check(fragment in pages[destination].ids, f"{location}: missing anchor #{fragment} in {destination.name}.")

    check(len(page_titles) == len(set(page_titles)), "Page titles are duplicated.")
    check(len(descriptions) == len(set(descriptions)), "Page descriptions are duplicated.")
    for path in files:
        name = str(path.relative_to(ROOT))
        check(not LEGACY_FILE.match(path.name), f"Removed Notes asset is still present: {name}")
        if path.suffix.lower() in {".html", ".css", ".js"}:
            check(not CONFLICT_MARKER.search(path.read_text(encoding="utf-8")), f"{name}: unresolved Git conflict marker.")

    cname = ROOT / "CNAME"
    check(cname.is_file() and cname.read_text().strip() == HOST, "CNAME must remain www.rabijayswal.com.np.")
    check((ROOT / ".nojekyll").is_file(), "Missing .nojekyll for the static GitHub Pages site.")

    sitemap = ROOT / "sitemap.xml"
    check(sitemap.is_file(), "Missing sitemap.xml.")
    if sitemap.is_file():
        try:
            tree = ET.parse(sitemap)
            locations = [node.text for node in tree.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
            expected = {BASE_URL + ("" if path.name == "index.html" else path.relative_to(ROOT).as_posix()) for path in pages if path.name != "404.html"}
            check(set(locations) == expected and len(locations) == len(expected), "Sitemap must list every public HTML page once, excluding 404.html.")
        except ET.ParseError as error:
            check(False, f"Invalid sitemap.xml: {error}")

    robots = ROOT / "robots.txt"
    check(robots.is_file() and f"Sitemap: {BASE_URL}sitemap.xml" in robots.read_text(), "robots.txt must reference the canonical sitemap.")
    error_page = pages.get(ROOT / "404.html")
    if error_page:
        check(any(node.attrs.get("name") == "robots" and "noindex" in (node.attrs.get("content") or "") for node in error_page.tagged("meta")), "404.html should be excluded from indexing.")
        for node in error_page.elements:
            for attribute in ("href", "src"):
                value = node.attrs.get(attribute) or ""
                url = urlsplit(value)
                if value and not url.scheme and not url.netloc and url.path:
                    check(url.path.startswith("/"), f"404.html:{node.line}: relative URL fails at nested missing addresses: {value}")

    if failures:
        print(f"FAIL: {len(failures)} issue(s) across {checks} checks.")
        for message in failures:
            print(f"  - {message}")
        return 1
    print(f"PASS: {checks} checks across {len(pages)} HTML pages and {reference_count} local references.")
    print("Local links, anchors, removal of Notes content, page structure, metadata, and deployment files are consistent.")
    print("Browser behaviour and remote availability are outside this static check.")
    return 0


if __name__ == "__main__":
    sys.exit(verify())
