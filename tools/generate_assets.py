"""Generates the profile artwork in assets/ (a light and a dark version of each image).

Run from the repository root:  python tools/generate_assets.py
Edit the text in PROJECT, STATS, TOOLBOX or BUTTONS, or the colours in THEMES, then run it again.
Every statement in the artwork comes from the resume. Keep it that way.

Pillow and the Segoe UI fonts are used to measure text when they are present; without them widths are estimated.
"""

from html import escape
from itertools import combinations
from pathlib import Path

try:
    from PIL import ImageFont
except ImportError:
    ImageFont = None

ASSETS = Path(__file__).resolve().parent.parent / "assets"

SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif"
MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace"

FONT_FILES = {
    "regular": "C:/Windows/Fonts/segoeui.ttf",
    "semibold": "C:/Windows/Fonts/seguisb.ttf",
    "bold": "C:/Windows/Fonts/segoeuib.ttf",
}

THEMES = {
    "dark": {
        "surface_from": "#0e1626",
        "surface_to": "#0b1220",
        "card": "#0f1727",
        "border": "#1f2b3f",
        "text": "#e9eff8",
        "muted": "#9fb0c7",
        "faint": "#6f819b",
        "grid": "#5b6f8c",
        "glow_opacity": "0.55",
        "spark": "#ffffff",
        "tint_opacity": "0.14",
        "chip_fill": "0.09",
        "chip_stroke": "0.30",
        "chip_text": "#d3ddea",
        "teal": "#2dd4bf",
        "cyan": "#22d3ee",
        "sky": "#60a5fa",
        "violet": "#a78bfa",
        "rose": "#f472b6",
        "amber": "#fbbf24",
    },
    "light": {
        "surface_from": "#f7f9fc",
        "surface_to": "#eef3f9",
        "card": "#f8fafc",
        "border": "#d5deea",
        "text": "#0f1b2d",
        "muted": "#475569",
        "faint": "#64748b",
        "grid": "#94a3b8",
        "glow_opacity": "0.22",
        "spark": "#ffffff",
        "tint_opacity": "0.12",
        "chip_fill": "0.07",
        "chip_stroke": "0.38",
        "chip_text": "#1e293b",
        "teal": "#0d9488",
        "cyan": "#0891b2",
        "sky": "#2563eb",
        "violet": "#7c3aed",
        "rose": "#db2777",
        "amber": "#b45309",
    },
}

ICONS = {
    # The heartbeat line from clinicflow-mark.svg, scaled to the 20 x 20 icon box.
    "heartbeat": "M1.15 10.3H4.45L6.25 7.9L7.45 10.3L8.65 4.3L10.15 15.7L11.65 10.3H18.85",
    "code": "M7 5.5L2.5 10L7 14.5M13 5.5L17.5 10L13 14.5M11.4 3.5L8.6 16.5",
    "database": "M3.5 5a6.5 2.5 0 1 0 13 0a6.5 2.5 0 1 0-13 0M3.5 5v10c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5V5"
                "M3.5 10c0 1.4 2.9 2.5 6.5 2.5s6.5-1.1 6.5-2.5",
    "sparkle": "M8.5 2.5l1.7 4.6 4.6 1.7-4.6 1.7-1.7 4.6-1.7-4.6-4.6-1.7 4.6-1.7z"
               "M15.3 12.2l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8z",
    "cloud": "M6 15.5h8.6a3.4 3.4 0 0 0 .5-6.76A5 5 0 0 0 5.5 9.2 3.2 3.2 0 0 0 6 15.5z",
    "cross": "M8 3h4v5h5v4h-5v5H8v-5H3V8h5z",
    "terminal": "M5 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 15 16H5a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 5 4z"
                "M6 8.2l2.4 1.9L6 12M10.6 12.3h3.4",
}

PROJECT = {
    "accent": "teal",
    "title": "ClinicFlow-AI",
    "kind": "Independent project, 2026",
    "site": "clinicflow-ai.dev",
    "lines": [
        "Bilingual practice management platform with",
        "scheduling, charting, billing, analytics and",
        "15+ AI features, including an AI scribe.",
    ],
    "chips": ["C#", ".NET 10", "Blazor", "EF Core", "SQL Server"],
}

STATS = [
    ("25+", "screens"),
    ("45+", "UI components"),
    ("250+", "API endpoints"),
    ("30+", "features shipped"),
    ("15+", "AI features"),
    ("EN/FR", "bilingual"),
]

TOOLBOX = [
    {
        "file": "tools-build",
        "accent": "sky",
        "icon": "code",
        "title": "Build",
        "kind": "Languages and frameworks",
        "chips": ["C#", ".NET", "ASP.NET Core", "Blazor", "EF Core", "LINQ", "T-SQL", "PowerShell",
                  "REST API design", "COM Interop"],
    },
    {
        "file": "tools-data",
        "accent": "violet",
        "icon": "database",
        "title": "Data",
        "kind": "Platforms, integration and BI",
        "chips": ["SQL Server", "SSIS", "Data warehousing", "ETL / ELT", "Data modeling", "Data migration",
                  "Tableau", "Crystal Reports"],
    },
    {
        "file": "tools-ai",
        "accent": "rose",
        "icon": "sparkle",
        "title": "AI",
        "kind": "Applied artificial intelligence",
        "chips": ["LLM integration", "Clinical decision support", "AI clinical documentation",
                  "Medical imaging AI", "Speech recognition", "Claude", "Gemini", "Azure ML"],
    },
    {
        "file": "tools-cloud",
        "accent": "cyan",
        "icon": "cloud",
        "title": "Cloud",
        "kind": "Cloud, identity and hosting",
        "chips": ["Azure Functions", "Azure DevOps", "Microsoft Entra ID", "OAuth 2.0", "IIS",
                  "Windows Services", "Windows Server", "PCI DSS"],
    },
    {
        "file": "tools-healthcare",
        "accent": "teal",
        "icon": "cross",
        "title": "Healthcare",
        "kind": "Domain expertise",
        "chips": ["EMR", "Practice management", "Health data integration", "RAMQ billing",
                  "Claims management", "DICOM", "Health data privacy"],
    },
    {
        "file": "tools-workbench",
        "accent": "amber",
        "icon": "terminal",
        "title": "Workbench",
        "kind": "Development tools",
        "chips": ["Visual Studio", "VS Code", "Git", "GitHub", "xUnit", "SSMS", "Redgate SQL Toolbelt",
                  "Syncfusion", "DevExpress", "Telerik"],
    },
]

BUTTONS = [
    {"file": "button-linkedin", "label": "LinkedIn", "icon": "linkedin"},
    {"file": "button-clinicflow", "label": "clinicflow-ai.dev", "icon": "heartbeat"},
]

# Nothing starts hidden: every entrance animates *from* a hidden state, so a viewer that ignores
# animation (or asks for reduced motion) still shows the finished picture.
MOTION = """
    .rise { animation: rise .6s cubic-bezier(.2, .7, .2, 1) both; }
    .breathe { animation: breathe 3.6s ease-in-out infinite; }
    .sheen { stroke-dasharray: .18 2; stroke-dashoffset: -.04; animation: sheen 5.5s cubic-bezier(.6, 0, .4, 1) infinite; }
    .beat { stroke-dasharray: .35 2; animation: beat 2.4s linear infinite; }
    .nudge { animation: nudge 2.6s ease-in-out infinite; }
    @keyframes rise { from { opacity: 0; transform: translateY(7px); } }
    @keyframes breathe { 50% { fill-opacity: .3; } }
    @keyframes sheen { from { stroke-dashoffset: .18; } to { stroke-dashoffset: -1; } }
    @keyframes beat { from { stroke-dashoffset: .35; } to { stroke-dashoffset: -1; } }
    @keyframes nudge { 50% { transform: translate(1.5px, -1.5px); } }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; }
      .beat { stroke-dasharray: none; }
    }
"""

BANNER_MOTION = """
    .line { stroke-dasharray: 1; animation: draw 1.8s cubic-bezier(.4, 0, .2, 1) .2s both; }
    .dot { animation: appear .4s ease-out 1.9s both; }
    .spark { stroke-dasharray: .05 2; stroke-dashoffset: .05; animation: travel 3.6s linear 2.2s infinite; }
    .ping { opacity: 0; transform-box: fill-box; transform-origin: center; animation: ping 2.4s ease-out 2.2s infinite; }
    @keyframes draw { from { stroke-dashoffset: 1; } }
    @keyframes appear { from { opacity: 0; } }
    @keyframes travel { from { stroke-dashoffset: .05; } to { stroke-dashoffset: -1; } }
    @keyframes ping { from { opacity: .7; transform: scale(.5); } to { opacity: 0; transform: scale(2.4); } }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
"""

_fonts = {}


def text_width(text: str, size: float, weight: str = "regular") -> float:
    """Width of the text in Segoe UI, in pixels."""
    if ImageFont is not None and Path(FONT_FILES[weight]).exists():
        key = (weight, size)

        if key not in _fonts:
            _fonts[key] = ImageFont.truetype(FONT_FILES[weight], int(size * 8))

        return _fonts[key].getlength(text) / 8

    return len(text) * size * 0.54


def head(width: float, height: float, title: str, style: str, defs: str = "") -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" '
        f'role="img" aria-labelledby="title">\n'
        f'  <title id="title">{escape(title)}</title>\n'
        f'  <defs>{defs}</defs>\n'
        f'  <style>{style}  </style>\n'
    )


def icon_tile(theme: dict, accent: str, icon: str, delay: float = 0, beat: bool = False) -> str:
    path = ICONS[icon]
    stroke = f'fill="none" stroke="{accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"'

    if beat:
        glyph = (
            f'<path d="{path}" stroke-opacity="0.35"/>'
            f'<path class="beat" pathLength="1" d="{path}"/>'
        )
    else:
        glyph = f'<path d="{path}"/>'

    return (
        f'<rect class="breathe" style="animation-delay:-{delay:.1f}s" x="24" y="22" width="36" height="36" rx="10" '
        f'fill="{accent}" fill-opacity="{theme["tint_opacity"]}"/>\n'
        f'  <g transform="translate(32 30)" {stroke}>{glyph}</g>'
    )


def chips(theme: dict, accent: str, labels: list, top: float, delay: float = 0.15) -> tuple:
    """Lays the labels out as pills that wrap inside the card. Returns the markup and the bottom edge."""
    left, right, height, gap, padding, size = 24.5, 385.5, 26, 7, 11, 12
    widths = [text_width(label, size) for label in labels]
    boxes = [width + padding * 2 for width in widths]
    y, parts, index = top, [], 0

    # Rows are balanced, then every row is stretched to the full width, so both edges line up.
    for row in balanced_rows(boxes, right - left, gap):
        spare = (right - left - sum(boxes[i] for i in row) - gap * (len(row) - 1)) / len(row)
        x = left

        for i in row:
            box = boxes[i] + spare

            parts.append(
                f'  <g class="rise" style="animation-delay:{delay + index * 0.05:.2f}s">'
                f'<rect x="{x:.2f}" y="{y}" width="{box:.2f}" height="{height}" rx="{height / 2}" fill="{accent}" '
                f'fill-opacity="{theme["chip_fill"]}" stroke="{accent}" stroke-opacity="{theme["chip_stroke"]}"/>'
                f'<text x="{x + box / 2:.2f}" y="{y + 17.3}" text-anchor="middle" font-family="{SANS}" '
                f'font-size="{size}" textLength="{widths[i]:.1f}" lengthAdjust="spacingAndGlyphs" '
                f'fill="{theme["chip_text"]}">{escape(labels[i])}</text></g>'
            )

            x += box + gap
            index += 1

        y += height + gap

    return "\n".join(parts), y - gap


def balanced_rows(boxes: list, limit: float, gap: float) -> list:
    """Splits the pills into the fewest rows that fit, choosing the split whose rows are closest in width."""
    count = len(boxes)

    def row_width(start: int, end: int) -> float:
        return sum(boxes[start:end]) + gap * (end - start - 1)

    for rows in range(1, count + 1):
        best = None

        for cuts in combinations(range(1, count), rows - 1):
            edges = (0, *cuts, count)
            sizes = [row_width(edges[i], edges[i + 1]) for i in range(rows)]

            if max(sizes) <= limit and (best is None or max(sizes) - min(sizes) < best[0]):
                best = (max(sizes) - min(sizes), edges)

        if best is not None:
            return [range(best[1][i], best[1][i + 1]) for i in range(rows)]

    return [range(i, i + 1) for i in range(count)]


def card_frame(theme: dict, accent: str, height: float, delay: float) -> str:
    return (
        f'<rect x="0.5" y="0.5" width="409" height="{height - 1}" rx="14" fill="{theme["card"]}" '
        f'stroke="{theme["border"]}"/>\n'
        f'  <path class="sheen" style="animation-delay:-{delay:.1f}s" d="M16 0.75H394" pathLength="1" fill="none" '
        f'stroke="{accent}" stroke-width="1.5" stroke-linecap="round"/>'
    )


def card_heading(theme: dict, title: str, kind: str) -> str:
    return (
        f'<text x="72" y="38" font-family="{SANS}" font-size="17" font-weight="600" fill="{theme["text"]}">'
        f'{escape(title)}</text>\n'
        f'  <text x="72" y="55" font-family="{SANS}" font-size="12" fill="{theme["faint"]}">{escape(kind)}</text>'
    )


def banner(theme: dict) -> str:
    line = (
        "M640 196H694L706 182L718 196H738L752 112L768 244L782 196H814"
        "V172H846V144H878V112H910V86H944"
    )

    defs = f"""
    <linearGradient id="surface" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{theme['surface_from']}"/>
      <stop offset="1" stop-color="{theme['surface_to']}"/>
    </linearGradient>
    <linearGradient id="accent" x1="640" y1="0" x2="944" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="{theme['teal']}"/>
      <stop offset="1" stop-color="{theme['sky']}"/>
    </linearGradient>
    <radialGradient id="halo" cx="860" cy="60" r="360" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="{theme['sky']}" stop-opacity="0.16"/>
      <stop offset="1" stop-color="{theme['sky']}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="520" y1="0" x2="1000" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.6" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="11" cy="11" r="1.1" fill="{theme['grid']}" fill-opacity="0.55"/>
    </pattern>
    <mask id="dotsMask"><rect x="520" width="480" height="320" fill="url(#fade)"/></mask>
    <clipPath id="frame"><rect x="0.5" y="0.5" width="999" height="319" rx="20"/></clipPath>
    <filter id="blur" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="2.5"/></filter>
  """

    title = "Giovanni Palmiotto. Senior Full Stack .NET Developer & Data Engineer, Clinical AI. Montréal, Québec."

    return head(1000, 320, title, BANNER_MOTION, defs) + f"""  <g clip-path="url(#frame)">
    <rect width="1000" height="320" fill="url(#surface)"/>
    <rect width="1000" height="320" fill="url(#halo)"/>
    <rect x="520" width="480" height="320" fill="url(#dots)" mask="url(#dotsMask)"/>
  </g>
  <rect x="0.5" y="0.5" width="999" height="319" rx="20" fill="none" stroke="{theme['border']}"/>

  <g transform="translate(24 0)">
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path class="line" pathLength="1" d="{line}" stroke="url(#accent)" stroke-width="8" opacity="{theme['glow_opacity']}" filter="url(#blur)"/>
    <path class="line" pathLength="1" d="{line}" stroke="url(#accent)" stroke-width="3"/>
    <path class="spark" pathLength="1" d="{line}" stroke="{theme['spark']}" stroke-width="5" opacity="0.9" filter="url(#soft)"/>
    <path class="spark" pathLength="1" d="{line}" stroke="{theme['spark']}" stroke-width="2"/>
  </g>
  <g class="dot">
    <circle class="ping" cx="944" cy="86" r="9" fill="none" stroke="{theme['sky']}" stroke-width="1.5"/>
    <circle cx="944" cy="86" r="11" fill="{theme['sky']}" fill-opacity="0.18"/>
    <circle cx="944" cy="86" r="5" fill="{theme['sky']}"/>
  </g>
  </g>

  <circle cx="60" cy="95" r="4" fill="{theme['teal']}"/>
  <text x="76" y="100" font-family="{MONO}" font-size="14" letter-spacing="2.6" fill="{theme['muted']}">MONTRÉAL, QUÉBEC</text>
  <text x="54" y="178" font-family="{SANS}" font-size="60" font-weight="700" letter-spacing="-1.6" fill="{theme['text']}">Giovanni Palmiotto</text>
  <text x="56" y="227" font-family="{SANS}" font-size="20" textLength="554" lengthAdjust="spacingAndGlyphs" xml:space="preserve" fill="{theme['muted']}">Senior Full Stack .NET Developer &amp; Data Engineer  <tspan fill="{theme['teal']}">•</tspan>  Clinical AI</text>
</svg>
"""


def project_card(theme: dict) -> str:
    accent = theme[PROJECT["accent"]]
    site_width = text_width(PROJECT["site"], 11.5)
    chip_markup, bottom = chips(theme, accent, PROJECT["chips"], 150.5, delay=0.3)
    height = bottom + 23.5

    lines = "\n".join(
        f'    <tspan x="24" y="{92 + index * 21}">{escape(text)}</tspan>'
        for index, text in enumerate(PROJECT["lines"])
    )

    title = f"{PROJECT['title']}: {PROJECT['kind']}. {' '.join(PROJECT['lines'])} {', '.join(PROJECT['chips'])}."

    return head(410, height + 6, title, MOTION) + f"""  {card_frame(theme, accent, height, 0)}
  {icon_tile(theme, accent, 'heartbeat', beat=True)}
  {card_heading(theme, PROJECT['title'], PROJECT['kind'])}
  <text x="{372 - site_width:.1f}" y="38" font-family="{SANS}" font-size="11.5" fill="{accent}">{escape(PROJECT['site'])}</text>
  <path class="nudge" d="M378.5 37.5l7-7m-5.2 0h5.2v5.2" fill="none" stroke="{accent}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
  <text font-family="{SANS}" font-size="13.5" fill="{theme['muted']}">
{lines}
  </text>
{chip_markup}
</svg>
"""


def stats_card(theme: dict, height: float) -> str:
    accent = theme["sky"]
    columns = [24, 152, 280]
    rows = [(92, 111), (154, 173)]
    cells = []

    for index, (number, label) in enumerate(STATS):
        x = columns[index % 3]
        number_y, label_y = rows[index // 3]

        cells.append(
            f'  <g class="rise" style="animation-delay:{0.2 + index * 0.09:.2f}s">'
            f'<text x="{x}" y="{number_y}" font-family="{SANS}" font-size="29" font-weight="700" letter-spacing="-0.6" '
            f'fill="url(#number)">{escape(number)}</text>'
            f'<text x="{x + 1}" y="{label_y}" font-family="{SANS}" font-size="12" fill="{theme["muted"]}">'
            f'{escape(label)}</text></g>'
        )

    defs = (
        f'<linearGradient id="number" x1="0" y1="0" x2="1" y2="1">'
        f'<stop offset="0" stop-color="{theme["teal"]}"/><stop offset="1" stop-color="{theme["sky"]}"/></linearGradient>'
    )

    title = "ClinicFlow-AI by the numbers: " + ", ".join(f"{number} {label}" for number, label in STATS) + "."

    return head(410, height + 6, title, MOTION, defs) + f"""  {card_frame(theme, accent, height, 2.7)}
  <circle cx="28" cy="35" r="3" fill="{theme['teal']}"/>
  <text x="40" y="39" font-family="{MONO}" font-size="11" letter-spacing="2.2" fill="{theme['faint']}">CLINICFLOW-AI BY THE NUMBERS</text>
  <path d="M138.5 62V{height - 22}M266.5 62V{height - 22}" stroke="{theme['border']}"/>
{chr(10).join(cells)}
</svg>
"""


def toolbox_chips(theme: dict, item: dict) -> tuple:
    return chips(theme, theme[item["accent"]], item["chips"], 76.5)


def toolbox_card(theme: dict, item: dict, index: int, height: float) -> str:
    accent = theme[item["accent"]]
    chip_markup, _ = toolbox_chips(theme, item)
    title = f"{item['title']}, {item['kind'].lower()}: {', '.join(item['chips'])}."

    return head(410, height + 6, title, MOTION) + f"""  {card_frame(theme, accent, height, index * 0.9)}
  {icon_tile(theme, accent, item['icon'], delay=index * 0.6)}
  {card_heading(theme, item['title'], item['kind'])}
  <text x="386" y="38" text-anchor="end" font-family="{MONO}" font-size="11" letter-spacing="1" fill="{theme['faint']}">{index + 1:02d}</text>
{chip_markup}
</svg>
"""


def button(theme: dict, item: dict) -> str:
    # Both buttons share one width. The pill sits 2px inside the picture so its edge is never cut off.
    label_width = max(text_width(other["label"], 14, "semibold") for other in BUTTONS)
    pill = round(50 + label_width + 40)
    width, height = pill + 4, 44
    arrow = width - 28

    if item["icon"] == "linkedin":
        icon = (
            '<rect x="17" y="12" width="20" height="20" rx="4.5" fill="#0a66c2"/>'
            f'<text x="27" y="27" text-anchor="middle" font-family="{SANS}" font-size="13" font-weight="700" '
            'fill="#fff">in</text>'
        )
    else:
        icon = (
            f'<g transform="translate(17 12)" fill="none" stroke="{theme["teal"]}" stroke-width="1.8" '
            f'stroke-linecap="round" stroke-linejoin="round"><path d="{ICONS["heartbeat"]}" stroke-opacity="0.35"/>'
            f'<path class="beat" pathLength="1" d="{ICONS["heartbeat"]}"/></g>'
        )

    return head(width, height, item["label"], MOTION) + f"""  <rect x="2.5" y="2.5" width="{pill - 1}" height="39" rx="19.5" fill="{theme['card']}" stroke="{theme['border']}"/>
  {icon}
  <text x="48" y="27" font-family="{SANS}" font-size="14" font-weight="600" fill="{theme['text']}">{escape(item['label'])}</text>
  <path d="M{arrow} 26l7-7m-5.4 0h5.4v5.4" fill="none" stroke="{theme['faint']}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
"""


def write(name: str, content: str) -> None:
    (ASSETS / name).write_text(content, encoding="utf-8", newline="\n")


def main() -> None:
    ASSETS.mkdir(exist_ok=True)
    count = 0

    for name, theme in THEMES.items():
        write(f"banner-{name}.svg", banner(theme))

        project = project_card(theme)
        project_height = float(project.split('viewBox="0 0 410 ')[1].split('"')[0]) - 6
        write(f"project-clinicflow-{name}.svg", project)
        write(f"project-clinicflow-stats-{name}.svg", stats_card(theme, project_height))

        toolbox_height = max(toolbox_chips(theme, item)[1] for item in TOOLBOX) + 23.5

        for index, item in enumerate(TOOLBOX):
            write(f"{item['file']}-{name}.svg", toolbox_card(theme, item, index, toolbox_height))

        for item in BUTTONS:
            write(f"{item['file']}-{name}.svg", button(theme, item))

        count += 3 + len(TOOLBOX) + len(BUTTONS)

    print(f"Wrote {count} files to {ASSETS}")


if __name__ == "__main__":
    main()
