#!/usr/bin/env python3
"""Build the public HTML CV and two-page PDF from data/cv.json.

Requires ReportLab for PDF generation. The source upload is never read or changed
by this script. Existing HTML outside the CV_CONTENT markers is preserved so
shared site navigation can be maintained independently.
"""

from __future__ import annotations

import argparse
import html
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_PATH = ROOT / "data" / "cv.json"
HTML_PATH = ROOT / "cv.html"
PDF_PATH = ROOT / "downloads" / "rabi-jayswal-cv.pdf"
START = "<!-- CV_CONTENT_START -->"
END = "<!-- CV_CONTENT_END -->"


def esc(value: str) -> str:
    return html.escape(value, quote=True)


def build_html(data: dict) -> None:
    education = []
    for item in data["education"]:
        result = f'<p class="cv-result">{esc(item["result"])}</p>' if item.get("result") else ""
        education.append(
            '<article class="cv-entry"><div class="cv-entry-header"><div>'
            f'<h3>{esc(item["qualification"])}</h3><p class="cv-organization">{esc(item["institution"])}</p>'
            f'</div><p class="cv-dates">{esc(item["dates"])}</p></div>{result}</article>'
        )
    experience = []
    for item in data["experience"]:
        bullets = "".join(f"<li>{esc(text)}</li>" for text in item["highlights"])
        experience.append(
            '<article class="cv-entry"><div class="cv-entry-header"><div>'
            f'<h3>{esc(item["role"])}</h3><p class="cv-organization">{esc(item["organization"])}, {esc(item["location"])}</p>'
            f'</div><p class="cv-dates">{esc(item["dates"])}</p></div><ul>{bullets}</ul></article>'
        )
    projects = []
    for item in data["projects"]:
        status_class = "status-tag concept" if item["status"] == "Concept" else "status-tag"
        projects.append(
            '<article class="cv-entry"><div class="cv-project-head">'
            f'<h3><a href="{esc(item["href"])}">{esc(item["name"])}</a></h3>'
            f'<span class="{status_class}">{esc(item["status"])}</span></div>'
            f'<p class="cv-entry-description">{esc(item["description"])}</p></article>'
        )
    leadership = "".join(
        '<article class="cv-entry">'
        f'<span class="cv-role">{esc(item["role"])}</span><h3>{esc(item["organization"])}</h3>'
        f'<p class="cv-entry-description">{esc(item["description"])}</p></article>'
        for item in data["leadership"]
    )
    skills = "".join(
        f'<div><dt>{esc(group["category"])}</dt><dd>{esc("; ".join(group["items"]))}.</dd></div>'
        for group in data["skills"]
    )
    participation = "".join(f"<li>{esc(item)}</li>" for item in data["participation"])
    interests = "".join(f"<li>{esc(item)}</li>" for item in data["interests"])
    pdf_size = max(1, round(PDF_PATH.stat().st_size / 1024)) if PDF_PATH.exists() else None
    download_note = f"PDF · 2 pages · {pdf_size} KB" if pdf_size else "PDF · 2 pages"
    content = f'''{START}
    <section class="container page-intro cv-intro" aria-labelledby="cv-title">
      <div><p class="eyebrow">Curriculum vitae</p><h1 class="page-title" id="cv-title">{esc(data['name'])}<span class="accent">.</span></h1><p class="page-description">{esc(data['role'])}<br>Pulchowk Campus · {esc(data['location'])}</p></div>
      <div class="cv-actions"><div class="button-row"><a class="button" href="downloads/rabi-jayswal-cv.pdf" download="Rabi-Jayswal-CV.pdf">Download CV</a><button class="button button-secondary cv-print" type="button" data-print-cv>Print this page</button></div><p class="cv-download-note">{download_note} · Updated <time datetime="{esc(data['updated'])}">{esc(data['updated_label'])}</time></p></div>
      <p class="cv-print-contact">{esc(data['email'])} · {esc(data['website'])}</p>
    </section>
    <div class="container cv-layout">
      <aside class="cv-aside"><p class="eyebrow">On this page</p><nav class="cv-nav" aria-label="CV sections"><a href="#profile">Profile</a><a href="#education">Education</a><a href="#experience">Experience</a><a href="#projects">Projects</a><a href="#leadership">Leadership</a><a href="#skills">Skills</a><a href="#interests">Interests</a></nav><p class="cv-aside-meta">Updated {esc(data['updated_label'])}<br><a href="research.html">Research interests</a></p></aside>
      <div class="cv-document">
        <div class="cv-contact"><a href="mailto:{esc(data['email'])}">{esc(data['email'])}</a><a href="{esc(data['github'])}" target="_blank" rel="noopener noreferrer">GitHub<span class="sr-only"> (opens in a new tab)</span></a><a href="{esc(data['linkedin'])}" target="_blank" rel="noopener noreferrer">LinkedIn<span class="sr-only"> (opens in a new tab)</span></a></div>
        <section class="cv-section" id="profile" aria-labelledby="profile-title"><h2 id="profile-title">Profile</h2><p class="cv-summary">{esc(data['summary'])}</p></section>
        <section class="cv-section" id="education" aria-labelledby="education-title" data-reveal><h2 id="education-title">Education</h2>{''.join(education)}</section>
        <section class="cv-section" id="experience" aria-labelledby="experience-title" data-reveal><h2 id="experience-title">Work experience</h2>{''.join(experience)}</section>
        <section class="cv-section" id="projects" aria-labelledby="projects-title" data-reveal><h2 id="projects-title">Academic projects</h2>{''.join(projects)}</section>
        <section class="cv-section" id="leadership" aria-labelledby="leadership-title" data-reveal><h2 id="leadership-title">Leadership &amp; activities</h2><div class="cv-roles">{leadership}</div></section>
        <section class="cv-section" id="skills" aria-labelledby="skills-title" data-reveal><h2 id="skills-title">Skills</h2><dl class="cv-skill-list">{skills}</dl></section>
        <section class="cv-section" id="participation" aria-labelledby="participation-title" data-reveal><h2 id="participation-title">Participation &amp; learning</h2><ul class="cv-compact-list">{participation}</ul></section>
        <section class="cv-section" id="interests" aria-labelledby="interests-title" data-reveal><h2 id="interests-title">Research &amp; interests</h2><ul class="cv-interests">{interests}</ul></section>
        <section class="cv-section" id="languages" aria-labelledby="languages-title" data-reveal><h2 id="languages-title">Languages</h2><p>{esc(' · '.join(data['languages']))}</p><p class="cv-reference">{esc(data['references'])}</p></section>
      </div>
    </div>
    {END}'''
    if HTML_PATH.exists():
        page = HTML_PATH.read_text(encoding="utf-8")
        if START not in page or END not in page:
            raise ValueError("Existing cv.html has no CV_CONTENT markers; refusing to overwrite it.")
        page = page[:page.index(START)] + content + page[page.index(END) + len(END):]
    else:
        page = (ROOT / "about.html").read_text(encoding="utf-8")
        page = re.sub(r"<main id=\"main-content\" tabindex=\"-1\">.*?</main>",
                      '<main id="main-content" tabindex="-1">\n    ' + content + '\n  </main>', page, flags=re.S)
        page = page.replace("About — Rabi Jayswal", "CV — Rabi Jayswal")
        page = page.replace("about.html\"", "cv.html\"", 1)
        page = page.replace('content="https://www.rabijayswal.com.np/about.html"', 'content="https://www.rabijayswal.com.np/cv.html"')
        description = "Rabi Jayswal's CV: electrical engineering education, academic projects, work experience, leadership, and skills. Read online or download the PDF."
        page = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + esc(description), page)
        page = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + esc(description), page)
        page = page.replace("assets/v2/", "assets/v3/")
        page = page.replace('<link rel="stylesheet" href="assets/v3/styles.css">', '<link rel="stylesheet" href="assets/v3/styles.css">\n  <link rel="stylesheet" href="assets/v3/cv.css">')
        page = page.replace('href="about.html" aria-current="page"', 'href="about.html"')
        page = page.replace('<a class="nav-link" href="contact.html">Contact</a>', '<a class="nav-link" href="cv.html" aria-current="page">CV</a><a class="nav-link" href="contact.html">Contact</a>')
    HTML_PATH.write_text(page, encoding="utf-8")


def build_pdf(data: dict) -> None:
    try:
        import reportlab
        from reportlab.lib import colors
        from reportlab.lib.enums import TA_LEFT
        from reportlab.lib.pagesizes import A4
        from reportlab.lib.styles import ParagraphStyle
        from reportlab.platypus import BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, PageBreak, KeepTogether
        from reportlab.pdfbase import pdfmetrics
        from reportlab.pdfbase.ttfonts import TTFont
    except ImportError as exc:
        raise SystemExit("PDF generation needs ReportLab. Install it with: python -m pip install reportlab") from exc

    # ReportLab ships these freely licensed TrueType faces. Embedding the font
    # keeps rendering and text metrics consistent without a system-font install.
    fonts = Path(reportlab.__file__).resolve().parent / "fonts"
    pdfmetrics.registerFont(TTFont("CVSans", str(fonts / "Vera.ttf")))
    pdfmetrics.registerFont(TTFont("CVSans-Bold", str(fonts / "VeraBd.ttf")))
    pdfmetrics.registerFontFamily("CVSans", normal="CVSans", bold="CVSans-Bold",
                                  italic="CVSans", boldItalic="CVSans-Bold")
    green = colors.HexColor("#205b45")
    ink = colors.HexColor("#182b27")
    muted = colors.HexColor("#526258")
    rule = colors.HexColor("#d3d9cf")
    styles = {
        "name": ParagraphStyle("Name", fontName="CVSans-Bold", fontSize=27, leading=31, textColor=ink, spaceAfter=5),
        "role": ParagraphStyle("Role", fontName="CVSans", fontSize=12, leading=16, textColor=green, spaceAfter=9),
        "contact": ParagraphStyle("Contact", fontName="CVSans", fontSize=9.2, leading=13.2, textColor=muted, spaceAfter=3),
        "section": ParagraphStyle("Section", fontName="CVSans-Bold", fontSize=11.3, leading=15, textColor=green, spaceBefore=14, spaceAfter=9, keepWithNext=True),
        "entry": ParagraphStyle("Entry", fontName="CVSans-Bold", fontSize=10.6, leading=14.3, textColor=ink, spaceAfter=2, keepWithNext=True),
        "body": ParagraphStyle("Body", fontName="CVSans", fontSize=10.3, leading=14.4, textColor=ink, spaceAfter=5),
        "meta": ParagraphStyle("Meta", fontName="CVSans", fontSize=9.5, leading=13, textColor=muted, spaceAfter=4, keepWithNext=True),
        "bullet": ParagraphStyle("Bullet", fontName="CVSans", fontSize=10.3, leading=14.4, textColor=ink, leftIndent=10, firstLineIndent=-8, spaceAfter=5),
        "small": ParagraphStyle("Small", fontName="CVSans", fontSize=9.3, leading=13, textColor=muted, spaceAfter=5)
    }
    for style in styles.values():
        style.alignment = TA_LEFT
        style.allowWidows = 0
        style.allowOrphans = 0

    def p(text: str, style: str = "body", markup: bool = False):
        return Paragraph(text if markup else esc(text), styles[style])

    class CVDocument(BaseDocTemplate):
        def afterFlowable(self, flowable):
            if isinstance(flowable, Paragraph) and flowable.style.name == "Section":
                title = flowable.getPlainText()
                key = "section-" + re.sub(r"[^a-z]+", "-", title.lower()).strip("-")
                self.canv.bookmarkPage(key)
                self.canv.addOutlineEntry(title, key, 0)

    def decorate(canvas, doc):
        canvas.saveState()
        if doc.page > 1:
            canvas.setFillColor(ink)
            canvas.setFont("CVSans-Bold", 10)
            canvas.drawString(44, A4[1] - 35, data["name"])
            canvas.setFillColor(muted)
            canvas.setFont("CVSans", 9)
            canvas.drawRightString(A4[0] - 44, A4[1] - 35, data["role"])
            canvas.setStrokeColor(rule)
            canvas.line(44, A4[1] - 44, A4[0] - 44, A4[1] - 44)
        canvas.setStrokeColor(rule)
        canvas.line(44, 38, A4[0] - 44, 38)
        canvas.setFillColor(muted)
        canvas.setFont("CVSans", 8)
        canvas.drawString(44, 25, "Updated " + data["updated_label"] + "  |  www.rabijayswal.com.np")
        canvas.drawRightString(A4[0] - 44, 25, f"{doc.page} / 2")
        canvas.restoreState()

    PDF_PATH.parent.mkdir(parents=True, exist_ok=True)
    doc = CVDocument(str(PDF_PATH), pagesize=A4, leftMargin=44, rightMargin=44,
                     topMargin=50, bottomMargin=50, title=f"{data['name']} - Curriculum Vitae",
                     author=data["name"], subject="Electrical engineering education, projects, experience, and skills",
                     pageCompression=1)
    doc.addPageTemplates([PageTemplate(id="CV", frames=[Frame(44, 50, A4[0] - 88, A4[1] - 100,
                                                              leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)],
                                       onPage=decorate)])
    story = [p(data["name"].upper(), "name"), p(data["role"], "role")]
    story.append(p(f'{esc(data["location"])}  |  <link href="mailto:{esc(data["email"])}" color="#205b45">{esc(data["email"])}</link>  |  <link href="{esc(data["website"])}" color="#205b45">www.rabijayswal.com.np</link>', "contact", True))
    story.append(p(f'<link href="{esc(data["github"])}" color="#205b45">github.com/RabiJayswal</link>  |  <link href="{esc(data["linkedin"])}" color="#205b45">linkedin.com/in/rabi-jayswal-1230611ba</link>', "contact", True))
    story += [p("PROFILE", "section"), p(data["summary"])]
    story.append(p("EDUCATION", "section"))
    for item in data["education"]:
        meta = item["institution"] + "  |  " + item["dates"]
        if item.get("result"):
            meta += "  |  " + item["result"]
        story.append(KeepTogether([p(item["qualification"], "entry"), p(meta, "meta"), Spacer(1, 3)]))
    story.append(p("WORK EXPERIENCE", "section"))
    for item in data["experience"]:
        story += [p(item["role"], "entry"), p(item["organization"] + ", " + item["location"], "meta"), p(item["dates"], "meta")]
        for bullet in item["highlights"]:
            story.append(p("- " + bullet, "bullet"))
    story.append(p("ACADEMIC PROJECTS", "section"))
    for item in data["projects"]:
        label = item["name"] + (" (Concept)" if item["status"] == "Concept" else "")
        story.append(KeepTogether([p(label, "entry"), p(item["description"]), Spacer(1, 3)]))
    story.append(PageBreak())
    story.append(p("LEADERSHIP & ACTIVITIES", "section"))
    for item in data["leadership"]:
        story.append(KeepTogether([p(item["organization"], "entry"), p(item["role"], "meta"), p(item["description"]), Spacer(1, 3)]))
    story.append(p("SKILLS", "section"))
    for group in data["skills"]:
        text = f'<b>{esc(group["category"])}</b>: {esc("; ".join(group["items"]))}.'
        story.append(p(text, markup=True))
    story.append(p("PARTICIPATION & LEARNING", "section"))
    for item in data["participation"]:
        story.append(p("- " + item, "bullet"))
    story.append(p("RESEARCH & INTERESTS", "section"))
    story.append(p("; ".join(data["interests"]) + "."))
    story.append(p("LANGUAGES", "section"))
    story.append(p(" | ".join(data["languages"])))
    story.append(Spacer(1, 8))
    story.append(p(data["references"], "small"))
    doc.build(story)

    # This is deliberately a two-page CV. A third page signals content growth
    # that requires an editorial/layout pass rather than silently tiny type.
    try:
        from pypdf import PdfReader
    except ImportError:
        pass
    else:
        pages = len(PdfReader(str(PDF_PATH)).pages)
        if pages != 2:
            raise ValueError(f"Expected 2 CV pages, generated {pages}; review layout before publishing.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html-only", action="store_true", help="Refresh HTML without regenerating the PDF.")
    args = parser.parse_args()
    data = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    if not args.html_only:
        build_pdf(data)
    build_html(data)
    print("Updated cv.html" + (" and downloads/rabi-jayswal-cv.pdf" if not args.html_only else ""))


if __name__ == "__main__":
    main()
