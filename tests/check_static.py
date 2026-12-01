"""Dependency-free SEO/security regression checks: python3 tests/check_static.py."""
import base64
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
HTML = (ROOT / 'index.html').read_text()
JS = (ROOT / 'app.js').read_text()


class Parser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))


parser = Parser()
parser.feed(HTML)


class SiteTests(unittest.TestCase):
    def test_unique_ids_and_single_h1(self):
        ids = [a['id'] for _, a in parser.tags if 'id' in a]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(sum(t == 'h1' for t, _ in parser.tags), 1)

    def test_no_unsafe_html_sinks(self):
        for sink in ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval(', 'new Function']:
            self.assertNotIn(sink, JS)
        for _, attrs in parser.tags:
            self.assertNotIn('style', attrs)
            self.assertFalse(any(key.lower().startswith('on') for key in attrs))

    def test_csp_and_integrity(self):
        csp = next(a['content'] for t, a in parser.tags if a.get('http-equiv') == 'Content-Security-Policy')
        for directive in ["default-src 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'none'", "connect-src 'none'"]:
            self.assertIn(directive, csp)
        self.assertNotIn('unsafe-inline', csp)
        self.assertNotIn('unsafe-eval', csp)
        for content in re.findall(r'<script type="application/ld\+json">(.*?)</script>', HTML, re.S):
            expected = base64.b64encode(hashlib.sha256(content.encode()).digest()).decode()
            self.assertIn("'sha256-" + expected + "'", csp)
            self.assertEqual(json.loads(content)['@type'], 'WebSite')
        for _, attrs in parser.tags:
            filename = attrs.get('src', attrs.get('href'))
            if filename in ['app.js', 'styles.css']:
                expected = 'sha384-' + base64.b64encode(hashlib.sha384((ROOT / filename).read_bytes()).digest()).decode()
                self.assertEqual(attrs['integrity'], expected)

    def test_local_assets_and_image_dimensions(self):
        for tag, attrs in parser.tags:
            for key in ['src', 'href']:
                value = attrs.get(key, '')
                if value and not value.startswith(('https:', '#')):
                    self.assertTrue((ROOT / value).is_file(), value)
            if tag == 'img':
                for key in ['width', 'height', 'alt']:
                    self.assertIn(key, attrs)

    def test_seo_and_progressive_catalogue(self):
        canonical = next(a['href'] for t, a in parser.tags if a.get('rel') == 'canonical')
        self.assertEqual(canonical, 'https://bersisamdoc-dev.github.io/flowers/')
        self.assertEqual(sum('data-product' in a for _, a in parser.tags), 6)
        tree = ET.parse(ROOT / 'sitemap.xml')
        self.assertEqual(tree.find('.//{*}loc').text, canonical)
        for key in ['og:title', 'og:image', 'og:url', 'og:description']:
            self.assertTrue(any(a.get('property') == key for _, a in parser.tags))


if __name__ == '__main__':
    unittest.main(verbosity=2)
