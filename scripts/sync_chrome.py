#!/usr/bin/env python3
"""Synchronize static navigation and footer. No build step is needed to serve the site."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
NAV = [("index.html", "Home"), ("projects.html", "Work"), ("lab.html", "Lab"),
       ("about.html", "About"), ("cv.html", "CV"), ("contact.html", "Contact")]
PARENTS = {"project1-details.html": "projects.html", "project2-details.html": "projects.html",
           "edgesense.html": "projects.html", "smart-energy.html": "projects.html",
           "creative.html": "projects.html", "research.html": "about.html"}


def sync():
    for path in sorted(ROOT.glob("*.html")):
        source = path.read_text(encoding="utf-8")
        prefix = "/" if path.name == "404.html" else ""
        current = PARENTS.get(path.name, path.name)
        links = []
        for target, label in NAV:
            state = (' aria-current="page"' if target == path.name else
                     ' aria-current="true"' if target == current else '')
            links.append(f'<a class="nav-link" href="{prefix}{target}"{state}>{label}</a>')
        navigation = '<nav class="site-nav" id="site-nav" aria-label="Main navigation">' + ''.join(links) + '</nav>'
        source, count = re.subn(r'<nav class="site-nav".*?</nav>', navigation, source, flags=re.S)
        if count != 1:
            raise ValueError(f"Expected one shared navigation in {path.name}, got {count}")
        footer = f'''<footer class="site-footer">
    <div class="container footer-inner">
      <div class="footer-brand"><a href="{prefix}index.html">Rabi Jayswal<span class="accent">.</span></a><p>Electrical engineering, sensing, and visual communication.</p></div>
      <nav class="footer-links" aria-label="Explore more"><a href="{prefix}research.html">Research interests</a><a href="{prefix}creative.html">Creative work</a><a href="{prefix}cv.html">CV</a><a href="https://github.com/RabiJayswal" target="_blank" rel="noopener noreferrer">GitHub<span class="sr-only"> (opens in a new tab)</span></a><a href="https://www.linkedin.com/in/rabi-jayswal-1230611ba/" target="_blank" rel="noopener noreferrer">LinkedIn<span class="sr-only"> (opens in a new tab)</span></a><a href="mailto:rbjayswal52@gmail.com">Email</a></nav>
      <p class="footer-note">&copy; <span data-year>2026</span> Rabi Jayswal <span aria-hidden="true">/</span> Kathmandu, Nepal</p>
    </div>
  </footer>'''
        source, count = re.subn(r'<footer class="site-footer">.*?</footer>', footer, source, flags=re.S)
        if count != 1:
            raise ValueError(f"Expected one shared footer in {path.name}, got {count}")
        source = source.replace('assets/v2/', 'assets/v3/')
        path.write_text(source, encoding="utf-8")
    print("Shared navigation, footer, and v3 asset references synchronized.")


if __name__ == "__main__":
    sync()
