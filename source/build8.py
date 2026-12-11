"""Assemble v8 into dist/index.html (standalone, no external requests).
Run:  python3 -I build8.py"""
import os, re, json, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src')
rd = lambda p: open(os.path.join(SRC, p), encoding='utf-8').read()
part = lambda n: rd('parts/' + n + '.html')
assets = json.loads(rd('assets.json'))

def must(s, old, new, count=1):
    n = s.count(old)
    if n < 1:
        raise SystemExit('build8: marker not found: ' + old[:80])
    return s.replace(old, new) if count == 0 else s.replace(old, new, count)

def balanced(html, start, tag='div'):
    """return end index (exclusive) of the element that opens at html[start]"""
    depth, i = 0, start
    pat = re.compile(r'<(/?)' + tag + r'\b[^>]*>')
    for m in pat.finditer(html, start):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return m.end()
    raise SystemExit('build8: unbalanced ' + tag)

def rehead(html, num, label, h2, p=None):
    """swap the v7 .sec-head for the v8 header"""
    m = re.search(r'<div class="sec-head">(.*?)</div>', html, re.S)
    if not m:
        raise SystemExit('build8: sec-head missing for ' + label)
    pm = re.search(r'<p>(.*?)</p>', m.group(1), re.S)
    lede = '<p class="x-lede" data-r>' + (pm.group(1).strip() if pm else (p or '')) + '</p>' if (pm or p) else ''
    new = ('<header class="x-head"><p class="x-eyebrow" data-r><b>%s</b> %s</p><h2 data-split>%s</h2>%s</header>' % (num, label, h2, lede))
    return html[:m.start()] + new + html[m.end():]

def reveal_cards(html):
    return re.sub(r'<(div|figure|article) class="(card gl(?: [a-z-]+)?)"', r'<\1 data-r class="\2"', html)

def sep(name):
    return '<div class="x-sep" aria-hidden="true" data-sep="%s"><i></i><span></span><i></i></div>\n' % name

# ---------- sections built from v7 parts ----------
portrait = part('v7_portrait')
portrait = re.sub(r'\s*<canvas id="lattice"[^>]*></canvas>', '', portrait)
portrait = must(portrait, '<figure class="portrait">', '<figure class="portrait x-portrait" id="hero-portrait">')

hero = part('hero')
hero = must(hero, '<!--@@V7:socials@@-->', part('v7_socials'))
hero = must(hero, '<!--@@PORTRAIT@@-->', portrait)
hero = must(hero, '<!--@@V7:marq1@@-->', part('v7_marq1'))
hero = must(hero, '<!--@@V7:marq2@@-->', part('v7_marq2'))

proof = must(part('proof'), '<!--@@V7:charts@@-->', part('v7_charts'))

# work: reuse the v7 "how it works" diagram inside the flagship panel
v7work = part('v7_work')
ai = v7work.find('<div class="arch">')
if ai < 0:
    raise SystemExit('build8: .arch not found in v7_work')
arch = v7work[ai:balanced(v7work, ai)]
work = must(part('work'), '<!--@@ARCH@@-->', arch)

research = part('research')

about = part('v7_about')
about = must(about, '<section class="sec" id="about"><div class="wrap">', '<section class="x-sec x-about" id="about" data-world="4" data-dim=".45"><div class="wrap">')
cm = re.search(r'<ul class="creds".*?</ul>', about, re.S)
creds = cm.group(0)
about = about.replace(creds, '', 1)
about = rehead(about, '07', 'About', 'The person <em>behind</em> the work')
about = must(about, '</header>', '</header>\n' + creds, 1)
about = must(about, '<div class="edu-grid">', part('about_extra') + '<div class="edu-grid">')
about = reveal_cards(about)

speed = part('v7_speed')
speed = must(speed, '<section class="sec" id="speed"><div class="wrap">', '<section class="x-sec x-speed" id="speed" data-world="1" data-dim=".4"><div class="wrap">')
speed = rehead(speed, '08', 'Depth and speed', 'How <em>deep</em> I go, and how fast you get a <em>working version</em>')
speed = reveal_cards(speed)

tools = part('v7_tools')
tools = must(tools, '<section class="sec" id="tools"><div class="wrap">', '<section class="x-sec x-tools" id="tools" data-world="2" data-dim=".45"><div class="wrap">')
tools = rehead(tools, '09', 'Tools &amp; stack', 'From classical ML to GenAI agents and BI, <em>in one toolkit</em>')
tools = must(tools, '<!--@@DESK@@-->', rd('desk.html'))

faq = part('faq')

book = part('v7_book')
book = must(book, '<section class="sec" id="book"><div class="wrap">', '<section class="x-sec x-book" id="book" data-world="4" data-dim=".4"><div class="wrap"><p class="x-eyebrow" data-r style="margin-bottom:22px"><b>11</b> Book a call</p>')

connect = part('v7_connect')
connect = must(connect, '<section class="sec" id="connect"><div class="wrap">', '<section class="x-sec x-connect" id="connect" data-world="5" data-dim="1"><div class="wrap">')
connect = rehead(connect, '12', 'Connect', 'Let’s build something you can <em>rely on</em>')
connect = must(connect, '<!--@@CONNECT@@-->', rd('connect_art.html'), 1) if '<!--@@CONNECT@@-->' in connect else connect

main = '\n'.join([
    hero, proof, sep('Services'), part('services'), part('why'), sep('Process'), part('approach'), sep('Work'), work, research,
    sep('About'), about, speed, sep('Tools'), tools, sep('Questions'), faq, sep('Book a call'), book, connect, part('summit'), '</main>'])

body = '\n'.join([
    part('v7_defs'), part('v7_fall'), part('shell_top'), main, part('v7_footer'), part('v7_dialog'), part('v7_lightbox'), part('v7_floatcta')])

# ---------- css ----------
css = '\n'.join(rd(f) for f in ('fonts.css', 'legacy.css', 'x_base.css', 'x_shell.css', 'x_sections.css'))
# vh fallback for every svh length (older Android WebViews and Safari before 15.4 ignore svh)
def _vh_fallback(text):
    def dup(m):
        return '%s:%s;%s:%s;' % (m.group(1), m.group(2).replace('svh', 'vh'), m.group(1), m.group(2))
    return re.sub(r'(?<![\w-])((?:--)?[a-z][a-z-]*):([^;{}]*\dsvh[^;{}]*);', dup, text)
css = _vh_fallback(css)
# ---------- js ----------
scripts = ['legacy1', 'legacy2', 'legacy3', 'brain', 'desk', 'connect', 'x_core', 'x_world', 'x_sections']
js = ''.join('<script>' + rd('js/%s.js' % n).replace('</script', '<\\/script') + '</script>\n' for n in scripts)

icon = ("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%230B0508%27/%3E"
        "%3Ctext x=%2716%27 y=%2721%27 text-anchor=%27middle%27 font-family=%27sans-serif%27 font-size=%2714%27 font-weight=%27700%27 fill=%27%23FF3B5C%27%3EPB%3C/text%3E%3C/svg%3E")
desc = ('Priyabrata Biswal, freelance AI and data engineer working remotely worldwide: AI agents, voice agents, RAG and GraphRAG assistants, '
        'predictive models, automation and BI dashboards. Measured results, firm scopes, clean handover.')
SITE = 'https://biswal-prem-5677.github.io/freelance-portfolio/'  # GitHub Pages address; change it if you use a custom domain
ld = {
    "@context": "https://schema.org", "@type": "ProfessionalService", "name": "Biswal Intelligence Consulting",
    "description": desc, "url": SITE, "image": SITE + "og.jpg", "areaServed": "Worldwide",
    "founder": {"@type": "Person", "name": "Priyabrata Biswal", "jobTitle": "AI and data engineer"},
    "address": {"@type": "PostalAddress", "addressLocality": "Bhubaneswar", "addressRegion": "Odisha", "addressCountry": "IN"},
    "sameAs": ["https://github.com/biswal-prem-5677", "https://www.linkedin.com/in/priyabrata-biswal-a58998341"]}
boot = ("(function(){var d=document.documentElement;d.classList.add('js');var r=false;try{r=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}"
        "if(r)d.classList.add('no-anim');else d.classList.add('pre-on')})();")
head = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<title>Priyabrata Biswal | AI and data engineer, remote worldwide</title>\n'
        '<meta name="description" content="' + desc + '">\n'
        '<meta name="theme-color" content="#0B0508">\n<meta name="color-scheme" content="dark">\n'
        '<meta property="og:type" content="website">\n<meta property="og:title" content="Priyabrata Biswal | AI and data engineer">\n'
        '<meta property="og:description" content="' + desc + '">\n'
        '<meta property="og:site_name" content="Biswal Intelligence Consulting">\n'
        '<meta property="og:url" content="' + SITE + '">\n<link rel="canonical" href="' + SITE + '">\n'
        '<meta property="og:image" content="' + SITE + 'og.jpg">\n<meta property="og:image:width" content="1200">\n'
        '<meta property="og:image:height" content="630">\n'
        '<meta property="og:image:alt" content="Priyabrata Biswal, freelance AI and data engineer, remote worldwide">\n'
        '<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="' + SITE + 'og.jpg">\n'
        '<link rel="icon" href="' + icon + '">\n'
        '<script>' + boot + '</script>\n'
        '<script type="application/ld+json">' + json.dumps(ld) + '</script>\n'
        '<style>' + css + '\n</style>\n</head>\n<body>\n')
page = head + body + '\n' + js + '</body>\n</html>\n'
for ph, pl in assets.items():
    page = page.replace(ph, pl)
left = re.findall(r'@@[A-Z0-9:_]+@@', page)
if left:
    print('WARNING unresolved markers:', sorted(set(left)))
out = os.path.join(ROOT, 'dist'); os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(page)
print('dist/index.html %d KB (css %d KB, html %d KB)' % (len(page) // 1024, len(css) // 1024, len(body) // 1024))
