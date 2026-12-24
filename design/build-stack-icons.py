"""Build the small icons for the Tech stack section of public/index.html.

Brand icons come from Simple Icons (https://simpleicons.org), whose SVGs are CC0 (public domain).
Icons that Simple Icons marks with a licence of their own (OpenJDK, Apache Kafka, JavaScript), or
doesn't have (Valkey, WebSockets, Phaser, AWS, Loki, Codex), get a plain letter badge instead, so
every file here is free to use with no notice. Each icon is recoloured to the site's sky blue.

    npm pack simple-icons && mkdir si && tar xzf simple-icons-*.tgz -C si
    python3 design/build-stack-icons.py si/package/icons public/stack/icons
"""
import pathlib
import re
import sys

SKY = "#8fd3ff"

# file name in public/stack/icons -> Simple Icons slug
BRANDS = {
    "spring-boot": "springboot", "python": "python", "mongodb": "mongodb", "postgresql": "postgresql",
    "typescript": "typescript", "react": "react", "vite": "vite", "tailwind-css": "tailwindcss",
    "docker": "docker", "linux": "linux", "caddy": "caddy", "nginx": "nginx",
    "github-actions": "githubactions", "google-cloud": "googlecloud", "prometheus": "prometheus",
    "grafana": "grafana", "pagerduty": "pagerduty", "claude": "claude", "ollama": "ollama",
    "pytorch": "pytorch", "onnx": "onnx", "numpy": "numpy",
}

# file name -> letters on the badge
BADGES = {
    "java": "J", "kafka": "K", "javascript": "JS", "valkey": "V", "websockets": "WS",
    "phaser": "P", "aws": "AWS", "loki": "L", "codex": "C",
}


def brand(src: pathlib.Path) -> str:
    svg = src.read_text()
    view = re.search(r'viewBox="([^"]+)"', svg).group(1)
    paths = re.findall(r'<path d="([^"]+)"', svg)
    if not paths:
        raise SystemExit(f"no path in {src}")
    body = "".join(f'<path d="{d}"/>' for d in paths)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" fill="{SKY}">{body}</svg>\n'


def badge(letters: str) -> str:
    size = {1: 13, 2: 10, 3: 8}[len(letters)]
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
        f'<rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="none" stroke="{SKY}" stroke-width="1.6"/>'
        f'<text x="12" y="12" dy=".36em" text-anchor="middle" fill="{SKY}" font-size="{size}" font-weight="700" '
        f'font-family="Arial,Helvetica,sans-serif">{letters}</text></svg>\n'
    )


def main(icons: str, out: str) -> None:
    src, dst = pathlib.Path(icons), pathlib.Path(out)
    dst.mkdir(parents=True, exist_ok=True)
    for name, slug in BRANDS.items():
        (dst / f"{name}.svg").write_text(brand(src / f"{slug}.svg"))
    for name, letters in BADGES.items():
        (dst / f"{name}.svg").write_text(badge(letters))
    print(f"wrote {len(BRANDS) + len(BADGES)} icons to {dst}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
