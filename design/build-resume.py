"""Builds public/sanath-upadhya-resume.pdf, the one-page resume linked from the site.

Needs python-docx (pip install python-docx), LibreOffice (soffice) and the
Carlito font. Usage:

    python3 design/build-resume.py /tmp/resume && cp /tmp/resume/sanath-upadhya-resume.pdf public/
"""
import subprocess
import sys
from pathlib import Path

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

FONT = "Carlito"
BODY_PT = 9.5
INK = RGBColor(0x11, 0x11, 0x11)

NAME = "Sanath Upadhya"
CONTACT = [
    "New York, NY · +1 224-463-0409 · sanath.upadhya1@gmail.com",
    "linkedin.com/in/sanath-upadhya · github.com/sanath-upadhya · sanathupadhya.com",
]

SUMMARY = (
    "Software engineer with 5+ years of experience, building Java and MongoDB services for the "
    "order management system that books alternative investments at Goldman Sachs, and AI agent "
    "tooling with Claude and Codex for the team. Designs, builds and self-hosts full-stack "
    "applications end to end, from real-time backends to production monitoring."
)

SKILLS = [
    ("Languages:", "Java (Java 21), Python, TypeScript, JavaScript, SQL, C, C++, Shell"),
    ("Backend and data:", "Spring Boot, REST APIs, Kafka, TIBCO EMS (JMS), WebSockets, MongoDB, "
     "PostgreSQL, Valkey (Redis), HAProxy"),
    ("Front end and AI:", "React, Vite, Tailwind CSS, Phaser 3, Claude, Codex, PyTorch, ONNX Runtime"),
    ("Cloud and operations:", "Docker, Docker Compose, AWS, Google Cloud, GitHub Actions, Git, Linux, "
     "Prometheus, Grafana, Loki, PagerDuty"),
]

EXPERIENCE = [
    ("Goldman Sachs | Associate, Software Engineering | New York, NY | Jul 2024 to Present", [
        "Build and maintain the order management system (OMS) used to book alternative investments "
        "across the firm, on the Alternate Capital Management (ACM) Engineering team, in Java with "
        "MongoDB and a TypeScript front end.",
        "Built an AI code review loop for GitLab merge requests: Codex reviews merge requests written "
        "by Claude, Claude addresses or defers each comment over up to 5 rounds, and any points still "
        "in dispute are listed in the merge request for a human.",
        "Wrote AI agent skills for the team, including support triage that reads incoming requests, "
        "checks central logs and returns a root cause with unblock steps, making on-call much easier, "
        "plus skills for onboarding new joiners and analyzing pipeline failures.",
        "Built a near real-time (NRT) pipeline using MongoDB change streams and Kafka to publish all "
        "relevant details to a firm-wide central repository consumed by downstream applications.",
        "Built a live query server that uses WebSockets to push real-time order updates to all app "
        "users as orders are placed and moved.",
        "Designed how the OMS executes every event with ACID guarantees, breaking each event into "
        "smaller transactional units that each preserve atomicity, consistency, isolation and durability.",
        "Built an integration with a third-party fund provider that added new funds for clients to "
        "invest in, with concurrency-safe handling of out-of-order vendor messages and strong "
        "encryption of all outbound data.",
        "Took on integrating the application into the firm\u2019s alerting, with Prometheus metrics, "
        "Grafana dashboards and PagerDuty alerts.",
    ]),
    ("Cisco | Software Engineer II | Bengaluru, India | May 2016 to May 2017", [
        "Designed and implemented redundant grandmaster support for Precision Time Protocol (PTP, IEEE "
        "1588) on Nexus 3000/9000 switches, with seamless failover and the Best Master Clock algorithm "
        "that elects the master clock.",
        "Merged the Nexus 3000 and 9000 PTP code bases into one image that detects the switch type at "
        "runtime, supporting 13 ASICs.",
    ]),
    ("NetApp | Member of Technical Staff I | Bengaluru, India | Aug 2014 to May 2016", [
        "Built Copy-Free Transition (CFT), which made on-disk data compatible with clustered Data ONTAP, "
        "cutting transition time by 95% and doubling customer savings, and designed a scheduler for "
        "data copies driven by network latency and system load.",
    ]),
]

OTHER = [
    ("University of Massachusetts Amherst | Research Assistant | Jun 2023 to Aug 2023:",
     "built a package that turns natural-language function descriptions into Python code with the "
     "ChatGPT 3.5 API, checked against Hypothesis tests."),
    ("Krishitantra | Product Manager | Hyderabad, India | May 2021 to Jan 2022:",
     "led a B2C SaaS product for real-time soil nutrient detection from satellite data, growing "
     "active users 10X."),
    ("ONGC | Marketing Officer | New Delhi, India | Aug 2019 to Apr 2021:",
     "defined requirements and KPIs for a cloud-based B2B platform that automated natural gas sales, "
     "raising user participation 25%."),
]

PROJECTS = [
    ("Texas Hold\u2019em Poker | poker.sanathupadhya.com | Dec 2026 to Present", [
        "Built and run a real-time multiplayer poker game, directing Claude: Java 21 and Spring Boot, "
        "PostgreSQL, Valkey pub/sub and React with TypeScript, with practice bots including a neural "
        "network bot trained with PyTorch self-play.",
        "Two backend servers share tables through Postgres leases, and a crashed server\u2019s hands are "
        "replayed from a command log in about 10 seconds; runs on a self-hosted VPS with Caddy, "
        "Grafana alerts and nightly encrypted backups.",
    ]),
    ("Churn of Ages | churn.sanathupadhya.com | Dec 2026 to Present", [
        "Built a browser strategy game based on the Samudra Manthan, directing Claude over about 90 pull "
        "requests: Spring Boot, MongoDB, React and Phaser 3, with all game rules run on the server and "
        "live updates over WebSockets.",
    ]),
]

EDUCATION = [
    "University of Massachusetts Amherst | MS, Computer Science and Engineering (GPA 3.51) | May 2024",
    "Indian Institute of Management Bangalore | MBA, Information Technology (GPA 3.30) | Mar 2019",
    "RV College of Engineering, Bengaluru | BE, Computer Science and Engineering (GPA 9.26/10) | May 2014",
]


def tight(p, before=0, after=0, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    pf = p.paragraph_format
    pf.space_before = Pt(before)
    pf.space_after = Pt(after)
    pf.line_spacing = 1.0
    p.alignment = align
    return p


def run(p, text, bold=False, size=BODY_PT):
    r = p.add_run(text)
    r.bold = bold
    r.font.size = Pt(size)
    r.font.name = FONT
    r.font.color.rgb = INK
    r._element.rPr.rFonts.set(qn("w:eastAsia"), FONT)
    return r


def rule_below(p):
    pPr = p._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    for k, v in (("val", "single"), ("sz", "6"), ("space", "1"), ("color", "444444")):
        bottom.set(qn(f"w:{k}"), v)
    bdr.append(bottom)
    pPr.append(bdr)


def heading(doc, text):
    p = tight(doc.add_paragraph(), before=5, after=2, align=WD_ALIGN_PARAGRAPH.LEFT)
    run(p, text, bold=True, size=11.5)
    rule_below(p)


def entry(doc, text):
    p = tight(doc.add_paragraph(), before=2, align=WD_ALIGN_PARAGRAPH.LEFT)
    run(p, text, bold=True)


def bullet(doc, text, lead=None):
    p = tight(doc.add_paragraph(style="List Bullet"))
    p.paragraph_format.left_indent = Inches(0.18)
    p.paragraph_format.first_line_indent = Inches(-0.12)
    if lead:
        run(p, lead + " ", bold=True)
    run(p, text)


def build(out_dir: Path):
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Inches(8.5), Inches(11)
    sec.left_margin = sec.right_margin = Inches(0.5)
    sec.top_margin = sec.bottom_margin = Inches(0.4)

    normal = doc.styles["Normal"]
    normal.font.name = FONT
    normal.font.size = Pt(BODY_PT)
    normal.element.rPr.rFonts.set(qn("w:eastAsia"), FONT)

    cp = doc.core_properties
    cp.title = "Sanath Upadhya resume"
    cp.author = NAME
    cp.subject = "Resume"

    p = tight(doc.add_paragraph(), after=1, align=WD_ALIGN_PARAGRAPH.CENTER)
    run(p, NAME, bold=True, size=18)
    for line in CONTACT:
        run(tight(doc.add_paragraph(), align=WD_ALIGN_PARAGRAPH.CENTER), line)

    heading(doc, "Summary")
    run(tight(doc.add_paragraph()), SUMMARY)

    heading(doc, "Skills")
    for label, text in SKILLS:
        bullet(doc, text, lead=label)

    heading(doc, "Experience")
    for title, items in EXPERIENCE:
        entry(doc, title)
        for t in items:
            bullet(doc, t)

    heading(doc, "Other experience")
    for lead, text in OTHER:
        bullet(doc, text, lead=lead)

    heading(doc, "Projects")
    for title, items in PROJECTS:
        entry(doc, title)
        for t in items:
            bullet(doc, t)

    heading(doc, "Education")
    for line in EDUCATION:
        run(tight(doc.add_paragraph(), align=WD_ALIGN_PARAGRAPH.LEFT), line)

    out_dir.mkdir(parents=True, exist_ok=True)
    docx_path = out_dir / "sanath-upadhya-resume.docx"
    doc.save(docx_path)
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", str(out_dir),
                    str(docx_path)], check=True, capture_output=True)
    print(out_dir / "sanath-upadhya-resume.pdf")


if __name__ == "__main__":
    build(Path(sys.argv[1] if len(sys.argv) > 1 else "build"))
