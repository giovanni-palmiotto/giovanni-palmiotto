"""Generate the profile's editable SVG banner, stack, status and contact graphics."""
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parents[1]
A = ROOT / 'assets'

def svg(w, h, title, content):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img" aria-label="{escape(title)}"><title>{escape(title)}</title><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#0c1e30"/><stop offset=".6" stop-color="#111b2d"/><stop offset="1" stop-color="#18223e"/></linearGradient><linearGradient id="accent"><stop stop-color="#5eead4"/><stop offset="1" stop-color="#93c5fd"/></linearGradient><radialGradient id="halo"><stop stop-color="#377cb1" stop-opacity=".3"/><stop offset="1" stop-color="#377cb1" stop-opacity="0"/></radialGradient></defs><style>text{{font-family:Segoe UI,Helvetica,Arial,sans-serif}} .pulse{{animation:pulse 4s ease-in-out infinite}}@keyframes pulse{{50%{{opacity:.45}}}}@media(prefers-reduced-motion:reduce){{.pulse{{animation:none}}}}</style>{content}</svg>'''

def write(name, data):
    (A / name).write_text(data)

def banner():
    # A code-native city silhouette connects the established heartbeat motif to Montréal.
    buildings = ''.join(f'<rect x="{x}" y="{y}" width="{w}" height="{294-y}" rx="2"/>' for x,y,w in [(585,207,28),(619,184,35),(660,222,22),(688,147,31),(725,191,36),(767,112,37),(810,161,33),(849,202,23),(879,133,34),(919,180,24),(950,216,27)])
    windows = ''.join(f'<path d="M{x} {y}h7m8 0h7"/>' for x,y in [(627,205),(627,221),(696,170),(696,187),(776,137),(776,157),(776,177),(818,182),(818,200),(886,159),(886,181)])
    return svg(1000,320,'Giovanni Palmiotto · Senior Full Stack .NET Developer & Data Engineer · Montréal, Québec',f'''<rect x="1" y="1" width="998" height="318" rx="22" fill="url(#bg)" stroke="#31445c"/><ellipse cx="810" cy="122" rx="265" ry="205" fill="url(#halo)"/><g fill="#102a40" stroke="#507899" stroke-opacity=".25">{buildings}</g><g stroke="#93c5fd" stroke-opacity=".3" stroke-width="2">{windows}</g><path d="M580 253H665l12-13 12 13h31l15-49 18 82 17-33h145" fill="none" stroke="url(#accent)" stroke-width="2.5" class="pulse"/><circle cx="915" cy="253" r="4" fill="#93c5fd"/><path d="M42 29h64" stroke="url(#accent)" stroke-width="3"/><text x="43" y="62" fill="#8eb5ce" font-size="12" letter-spacing="3">MONTRÉAL, QUÉBEC</text><text x="40" y="129" fill="#f2f7ff" font-size="54" font-weight="700" letter-spacing="-1.5">Giovanni Palmiotto</text><text x="43" y="170" fill="#b8d2e7" font-size="20">Senior Full Stack .NET Developer &amp; Data Engineer</text><text x="43" y="214" fill="#e1edf7" font-size="17">Thoughtful software. Real-world problems.</text><rect x="43" y="248" width="338" height="31" rx="15.5" fill="#143d49" stroke="#33636a"/><text x="61" y="268" fill="#86e2d3" font-size="12" font-weight="600" letter-spacing=".8">15+ YEARS  ·  HEALTHCARE  ·  .NET  ·  AI</text>''')

def stack(start=0):
    items=[('C#','C#','#a78bfa'),('N','.NET','#a78bfa'),('B','Blazor','#c4b5fd'),('SQL','SQL Server','#93c5fd'),('EF','EF Core','#5eead4'),('TS','TypeScript','#93c5fd'),('3D','three.js','#fcd34d'),('UI','WPF / MAUI','#f9a8d4')]
    items=items[start:start+4]
    out='<rect x="1" y="1" width="488" height="166" rx="18" fill="url(#bg)" stroke="#31445c"/>'
    for i,(icon,label,color) in enumerate(items):
        x=15+(i%2)*236;y=21+(i//2)*75
        out+=f'<rect x="{x}" y="{y}" width="218" height="54" rx="12" fill="#182a3d" stroke="#30465f"/><rect x="{x+10}" y="{y+10}" width="34" height="34" rx="8" fill="{color}" fill-opacity=".13"/><text x="{x+27}" y="{y+32}" fill="{color}" font-size="{11 if len(icon)>2 else 15}" text-anchor="middle" font-weight="700">{icon}</text><text x="{x+56}" y="{y+33}" fill="#e0eaf5" font-size="17" font-weight="600">{label}</text>'
    return svg(490,168,'Tech stack: C#, .NET, Blazor, SQL Server, EF Core, TypeScript, three.js, WPF and MAUI',out)

def footer():
    return svg(1000,145,'Let’s build something useful. Connect with Giovanni on LinkedIn for opportunities, collaboration and project access.', '''<rect x="1" y="1" width="998" height="143" rx="20" fill="url(#bg)" stroke="#31445c"/><path d="M32 30h52" stroke="url(#accent)" stroke-width="3"/><text x="32" y="73" fill="#edf5ff" font-size="29" font-weight="700">Let’s build something useful.</text><text x="33" y="108" fill="#afc8dd" font-size="16">Opportunities, collaboration, or a closer look at a project.</text><rect x="754" y="48" width="210" height="49" rx="24" fill="#183f53" stroke="#4c8099"/><text x="778" y="79" fill="#bce5f5" font-size="14" font-weight="600">Connect on LinkedIn</text><path d="M935 74h12m-5-5 5 5-5 5" fill="none" stroke="#bce5f5" stroke-width="2"/>''')

if __name__=='__main__':
    write('banner-cinematic.svg',banner())
    write('tech-stack-core.svg',stack())
    write('tech-stack-client.svg',stack(4))
    write('contact-footer.svg',footer())
    write('status-development.svg',svg(156,24,'Still under development','<rect x=".5" y=".5" width="155" height="23" rx="11.5" fill="#27331f" stroke="#61723a"/><circle cx="13" cy="12" r="3" fill="#d6e392"/><text x="24" y="16" fill="#e0eab5" font-size="11">Still under development</text>'))
    write('status-demo.svg',svg(106,24,'Demo available','<rect x=".5" y=".5" width="105" height="23" rx="11.5" fill="#153c35" stroke="#327063"/><circle cx="13" cy="12" r="3" fill="#5eead4"/><text x="24" y="16" fill="#a2efdd" font-size="11">Demo available</text>'))
