#!/usr/bin/env python3
"""Refresh CSP JSON-LD hashes and local CSS/JS SRI after editing site files.

Run from any directory: python3 scripts/update-security.py
No third-party dependency or private credential is required.
"""
import base64
import hashlib
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
page = ROOT / 'index.html'
html = page.read_text()


def digest(algorithm, content):
    return base64.b64encode(hashlib.new(algorithm, content).digest()).decode()


scripts = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
hashes = ' '.join("'sha256-" + digest('sha256', script.encode()) + "'" for script in scripts)
html = re.sub(r"script-src 'self'(?: 'sha256-[^']+')*;", "script-src 'self' " + hashes + ';', html)
for filename, tag in [('app.js', 'script'), ('styles.css', 'link')]:
    integrity = 'sha384-' + digest('sha384', (ROOT / filename).read_bytes())
    pattern = rf'<{tag}\b[^>]*(?:src|href)="{re.escape(filename)}"[^>]*>'

    def replace(match):
        value = re.sub(r'\s+integrity="[^"]*"', '', match.group())
        value = re.sub(r'\s+crossorigin(?:="[^"]*")?', '', value)
        return value.replace(' />', '>').replace('>', f' integrity="{integrity}" crossorigin="anonymous">')

    html = re.sub(pattern, replace, html)
page.write_text(html)
print('CSP JSON-LD hashes and CSS/JS integrity updated.')
