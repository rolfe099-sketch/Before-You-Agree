"""Check a real 0.6.0 saved copy across an unpacked Chromium profile restart."""
from pathlib import Path
import json
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def run():
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        base = Path(tmp)
        source = base/'addon'
        # Use the same path to preserve the unpacked extension ID.
        archive = base/'old.zip'
        subprocess.run(['git','archive','--format=zip','-o',str(archive),'v0.6.0',
                        'extension','scripts/build.py','LICENSE'],cwd=ROOT,check=True)
        with ZipFile(archive) as z:
            z.extractall(base)
        subprocess.run([sys.executable,'scripts/build.py'],cwd=base,check=True)
        current = json.loads((ROOT/'extension/manifest.json').read_text())['version']
        for build,version in [(base,'0.6.0'),(ROOT,current)]:
            with ZipFile(build/f'build/before-you-agree-{version}-chrome.zip') as z:
                z.extractall(source)
            ctx=pw.chromium.launch_persistent_context(base/'profile',headless=True,channel='chromium',
                offline=True,args=[f'--disable-extensions-except={source}',f'--load-extension={source}'])
            worker=(ctx.service_workers or [ctx.wait_for_event('serviceworker',timeout=15000)])[0]
            assert worker.evaluate('chrome.runtime.getManifest().version')==version
            origin=worker.url.rsplit('/',1)[0]
            page=ctx.new_page()
            page.set_default_timeout(9000)
            page.goto(origin+'/reader.html#paste')
            def state():
                return page.evaluate('chrome.storage.local.get(null)')
            if version=='0.6.0':
                previous=origin
                page.fill('#service','example.org')
                page.fill('#body','We retain your account data for 30 days.')
                page.click('#manual button')
                page.click('#save')
                page.wait_for_selector('#decision')
                page.evaluate("chrome.storage.local.set({priorities:['retention']})")
                saved=state()
                assert saved['welcomeShown'] and any(k.startswith('snapshot:') for k in saved)
            else:
                assert previous==origin and state()==saved
                assert not page.evaluate('chrome.permissions.getAll()')['origins']
                assert not any(p.url.endswith('/welcome.html') for p in ctx.pages)
                page.fill('#service','example.org')
                page.fill('#body','We retain your account data for 365 days.')
                page.click('#manual button')
                page.click('#compare')
                page.select_option('#baseline',index=1)
                assert '365' in page.locator('ins').first.inner_text()
                print('PASS saved policy, comparison, priorities, permissions and welcome state',flush=True)
            ctx.close()


if __name__=='__main__':
    run()
