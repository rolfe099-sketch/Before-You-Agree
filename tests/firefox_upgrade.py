"""Firefox 0.6.0 to 0.7.0 upgrade checks using disposable profiles."""
import argparse
from hashlib import sha256
from itertools import count
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
from zipfile import ZipFile

from browser import ROOT, firefox_session

AMO_SHA256 = '1d21e591db64821fdbd8386052a4af2e4525bb397b19cc7fbed84fd5f92790ad'


def instrument(path, tmp, mode):
    # Temporary test copies only. No new permissions or remote destinations.
    out = tmp / (mode + '.zip')
    with ZipFile(path) as original, ZipFile(out, 'w') as addon:
        for name in original.namelist():
            data = original.read(name)
            if name == 'manifest.json':
                manifest = json.loads(data)
                manifest['background']['scripts'].append('check-upgrade.js')
                data = json.dumps(manifest).encode()
            addon.writestr(name, data)
        addon.writestr('check-upgrade.js', """
browser.runtime.onInstalled.addListener(async event=>{
  const target = browser.runtime.getURL('check-upgrade.html')
  const state = await browser.storage.local.get(null)
  const mode = """ + json.dumps(mode) + """
  let result = mode
  if (mode !== 'seed') {
    if (event.reason !== 'update' || event.previousVersion !== '0.6.0') result = 'FAIL-event-'+event.reason
    else if (!state.welcomeShown) result = 'FAIL-welcome'
    else if ((await browser.permissions.getAll()).origins.length) result = 'FAIL-grants'
    else if (mode === 'compare' && !Object.keys(state).some(k=>k.startsWith('snapshot:'))) result = 'FAIL-storage'
    else if (mode === 'signed') result = 'PASS-signed'
  }
  await browser.tabs.create({url:target+'#'+result})
})
""")
        addon.writestr('check-upgrade.html', '<!doctype html><body><script src="exercise.js"></script>')
        addon.writestr('exercise.js', (ROOT/'tests/firefox-upgrade.js').read_bytes())
    return out


def run(tmp, signed):
    if signed:
        old = ROOT/'build/amo-0.6.0.xpi'
        if sha256(old.read_bytes()).hexdigest() != AMO_SHA256:
            raise ValueError('Expected public Mozilla file 5422841')
    else:
        archive = tmp/'old.zip'
        subprocess.run(['git','archive','--format=zip','-o',str(archive),'v0.6.0',
                        'extension','scripts/build.py','LICENSE'],cwd=ROOT,check=True)
        with ZipFile(archive) as source:
            source.extractall(tmp)
        subprocess.run([sys.executable,'scripts/build.py'],cwd=tmp,check=True,stdout=subprocess.DEVNULL)
        old = instrument(tmp/'build/before-you-agree-0.6.0-firefox.zip', tmp, 'seed')
    version = json.loads((ROOT/'extension/manifest.json').read_text())['version']
    new = instrument(ROOT/f'build/before-you-agree-{version}-firefox.zip',tmp,'signed' if signed else 'compare')
    with firefox_session(tmp) as command:
        seq = count(2)

        def send(method, **params):
            response = command(next(seq),method,params)
            return response.get('value',response) if isinstance(response,dict) else response

        def wait_for(suffix):
            for _ in range(100):
                for handle in send('WebDriver:GetWindowHandles'):
                    send('WebDriver:SwitchToWindow',handle=handle)
                    url = send('WebDriver:GetCurrentURL')
                    if '/check-upgrade.html#FAIL' in url:
                        raise AssertionError(url.split('#')[-1])
                    if url.startswith('moz-extension://') and url.endswith(suffix):
                        return
                time.sleep(.15)
            raise RuntimeError('Timed out waiting for ' + suffix)

        previous = send('Addon:Install',path=str(old),temporary=not signed)
        wait_for('/welcome.html' if signed else '#PASS-seed')
        updated = send('Addon:Install',path=str(new),temporary=True)
        assert previous == updated
        wait_for('#PASS-signed' if signed else '#PASS-compare')
        print('PASS signed baseline, update event and setup state' if signed else
              'PASS saved policy and comparison across temporary builds',flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--signed', action='store_true', help='Also test public Firefox 0.6.0 from build/amo-0.6.0.xpi')
    args = parser.parse_args()
    for signed in ([False, True] if args.signed else [False]):
        with TemporaryDirectory() as folder:
            run(Path(folder), signed)
