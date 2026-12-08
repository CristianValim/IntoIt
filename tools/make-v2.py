"""Build v2/index.html (the v2 look) from index.html.

Run after any change to index.html:  python3 tools/make-v2.py
The v2 page loads the same scripts and styles.css, plus styles-v2.css, and sets <html data-v="2">.
"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / "index.html").read_text()

def sub(a, b, count=1):
    global s
    n = s.count(a)
    assert n >= 1, f"not found: {a[:70]}"
    s = s.replace(a, b) if count == 0 else s.replace(a, b, count)

sub('<html lang="en">', '<html lang="en" data-v="2" data-theme="dark">')
sub('<meta name="theme-color" content="#f4efe6">', '<meta name="theme-color" content="#0e0b0c">')
sub('<meta name="color-scheme" content="light dark">', '<meta name="color-scheme" content="dark">\n<meta name="robots" content="noindex">')
# theme: dark only, no saved choice
s = re.sub(r'/\* theme: saved choice wins.*?dataset\.theme=t\}\)\(\);', '/* v2: dark only */\ndocument.documentElement.dataset.theme="dark";', s, count=1, flags=re.S)
# paths: one level up
s = s.replace('href="styles.css">', 'href="../styles.css">\n<link rel="stylesheet" href="../styles-v2.css">')
s = s.replace('src="js/', 'src="../js/')
s = s.replace('href="assets/icons/', 'href="../assets/icons-v2/')
s = s.replace('href="assets/', 'href="../assets/').replace('src="assets/', 'src="../assets/')
s = s.replace('/IntoIt/assets/og-image.png', '/IntoIt/assets/og-image-v2.png')
s = re.sub(r'<meta property="og:image:alt" content="[^"]*">', '<meta property="og:image:alt" content="Into it? in a cream serif with a crimson question mark, next to a crimson heart on black.">', s)
s = s.replace('<meta property="og:url" content="https://cristianvalim.github.io/IntoIt/">', '<meta property="og:url" content="https://cristianvalim.github.io/IntoIt/v2/">')
# the name: serif, crimson "?"
sub('<span class="ov" data-t="Into" aria-hidden="true">Into</span><span class="ov b" data-t="it?" aria-hidden="true">it?</span>',
    '<span class="ov" data-t="Into" aria-hidden="true">Into</span> <span class="ov b" data-t="it?" aria-hidden="true">it<span class="q">?</span></span>')
s = s.replace('<span class="word"><span class="ov" data-t="INTO IT?">INTO IT?</span></span>', '<span class="word">Into it<span class="q">?</span></span>')

out = root / "v2" / "index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(s)
print("wrote", out.relative_to(root))
