import json
import tempfile
import unittest
from pathlib import Path

from scripts.community import ROOT, SOURCE, assets, catalog, fingerprint, read, site, validate


class DirectoryTest(unittest.TestCase):
    def test_site_and_offline_assets(self):
        local = assets()
        self.assertNotIn('activity.js', local)
        self.assertNotIn(b'api.github.com', b''.join(local.values()))
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            site(root)
            self.assertNotIn('demo/',local['index.html'].decode())
            self.assertEqual((root/'demo/engine.js').read_bytes(),(ROOT/'extension/engine.js').read_bytes())
            self.assertIn('demo/', (root/'sitemap.xml').read_text())
            self.assertEqual(local['catalog.js'], (root/'catalog.js').read_bytes())
            for service in catalog()['services']:
                page = (root/'services'/service['id']/'index.html').read_text(encoding='utf8')
                self.assertIn('<base href="../../">', page)
                self.assertIn('data-profile="'+service['id']+'"', page)

    def test_scope(self):
        row = read(SOURCE/'findings/netflix-billing.json')
        service = dict(host='netflix.com', id='netflix')
        for url in ('http://netflix.com/path', 'https://netflix.com.example.org/path',
                    'https://netflix.com/path?token=0', 'https://netflix.com/path#fragment',
                    'https://account@netflix.com/path', 'https://netflix.com:443/path'):
            with self.assertRaises(ValueError):
                validate(dict(row, url=url), service)
        for change in [dict(effect='sale'), dict(quote='word '*26+'end'), dict(summary='<markup>')]:
            with self.assertRaises(ValueError):
                validate(dict(row, **change), service)

    def test_changed_or_self_reviewed_findings_cannot_ship(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root/'findings').mkdir()
            (root/'services.json').write_bytes((SOURCE/'services.json').read_bytes())
            row = dict(read(SOURCE/'findings/netflix-billing.json'),credit='writer')
            (root/'findings/example.json').write_text(json.dumps(row))
            review = dict(author='writer', reviewer='reader', date=row['captured'], digest=fingerprint(row),
                          link='https://github.com/rolfe099-sketch/Before-You-Agree/pull/1#pullrequestreview-1')
            for r in [review,dict(review,reviewer='WRITER'),dict(review,digest='0'*64)]:
                (root/'reviews.json').write_text(json.dumps(dict(example=r)))
                if r == review:
                    catalog(root)
                else:
                    with self.assertRaises(ValueError):
                        catalog(root)
