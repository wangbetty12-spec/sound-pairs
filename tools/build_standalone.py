"""Bundle the working app into a local HTML file using only the Python stdlib."""
from pathlib import Path
import argparse
import base64
import re

ROOT = Path(__file__).resolve().parents[1]


def read(name):
    return (ROOT / name).read_text(encoding='utf-8')


def uri(name, mime):
    data = base64.b64encode((ROOT / name).read_bytes()).decode('ascii')
    return f'data:{mime};base64,{data}'


def style(match):
    filename = match.group(1)
    text = read(filename)
    if filename == 'fonts/fonts.css':
        text = re.sub(r'\./(studio-[a-z]+\.woff2)',
                      lambda m: uri('fonts/' + m.group(1), 'font/woff2'), text)
        for license_path in sorted((ROOT / 'fonts').glob('OFL-*.txt')):
            text += '\n/*\n' + read(license_path) + '\n*/\n'
    return '<style>\n' + text + '\n</style>'


def script(match):
    js = read(match.group(1))
    return '<script>\n' + js.replace('</script', '<\\/script') + '\n</script>'


def build(output):
    html = read('index.html')
    html = html.replace('mark.svg', uri('mark.svg', 'image/svg+xml'))
    html = html.replace('class="brand row" href="index.html"', 'class="brand row" href="?view=learn"')
    html = re.sub(r'<link rel="stylesheet" href="([^"?]+)(?:\?[^"]*)?">', style, html)
    html = re.sub(r'<script src="([^"?]+)(?:\?[^"]*)?"></script>', script, html)
    assert '<script src=' not in html and 'rel="stylesheet"' not in html
    assert html.count('data:font/woff2') == 6
    output.write_text(html, encoding='utf-8')
    print(output, output.stat().st_size, 'bytes')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    if args.output.resolve() == ROOT / 'index.html':
        parser.error('Use a different output path to keep the source page intact.')
    build(args.output)
