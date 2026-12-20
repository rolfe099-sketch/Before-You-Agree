"""Read-only opt-in spot check. Store aggregate results, never page text."""
import argparse
import asyncio
import csv
import json
import re
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit
from zipfile import ZipFile

from playwright.async_api import async_playwright, TimeoutError as BrowserTimeout, Error

ROOT = Path(__file__).resolve().parents[2]
SERVICES = {'AliExpress','Netflix','Spotify','Dropbox','Discord','FINN','Microsoft','Telenor','Vipps'}
PROBE = """async ({url,quote})=>{
  const tab=(await chrome.tabs.query({})).find(t=>t.url===url)
  if(!tab) return {status:'tab missing'}
  const p=await scan(tab.id)
  const doc=p.document
  const highlights=doc?Policy.highlights(doc.text):[]
  const banner=p.banner && Policy.cookieSummary(p.banner)
  const contains=s=>s.replace(/\\s+/g,' ').includes(quote)
  return {status:doc?'document':banner?'banner':p.embedded?'embedded':'no document',
    kind:doc?.kind, length:doc?.text.length, top:highlights.map(h=>h.id),
    extracted:quote?!!doc&&contains(doc.text):null,
    firstThree:quote?highlights.some(h=>contains(h.quote)):null,
    choices:banner?.choices.filter(c=>c.button).length,
    purpose:banner?.purpose?.slice(0,200), modal:!!p.policyDialog, signup:!!p.signup}
}"""


async def run(tmp, names, locale):
    with (ROOT/'tests/public/pages.tsv').open(encoding='utf8') as stream:
        rows = {r['service']:r['url'] for r in csv.DictReader(stream,delimiter='\t') if r['service'] in SERVICES}
    rows.update(Condelica='https://condelica.no/', CondelicaHome='https://www.condelica.no/home',
                CondelicaShop='https://condelica.no/products/650', AliExpressHome='https://www.aliexpress.com/')
    if names:
        if set(names)-rows.keys():
            raise ValueError('Unknown service')
        rows = {name:rows[name] for name in names}
    quotes = {}
    for file in (ROOT/'community/findings').glob('*.json'):
        finding=json.loads(file.read_text(encoding='utf8'))
        quotes[finding['url']]=finding['quote']
    version=json.loads((ROOT/'extension/manifest.json').read_text())['version']
    ext=tmp/'extension'
    with ZipFile(ROOT/f'build/before-you-agree-{version}-chrome.zip') as archive:
        archive.extractall(ext)
    config=json.loads((ext/'manifest.json').read_text())
    hosts={urlsplit(url).hostname for url in rows.values()} | {'www.condelica.no'}
    config['host_permissions']=[f'https://{h}/*' for h in sorted(hosts)]
    (ext/'manifest.json').write_text(json.dumps(config))
    async with async_playwright() as pw:
        ctx=await pw.chromium.launch_persistent_context(tmp/'profile',channel='chromium',headless=True,
            accept_downloads=False,locale=locale,args=[f'--disable-extensions-except={ext}',f'--load-extension={ext}'])
        worker=(ctx.service_workers or [await ctx.wait_for_event('serviceworker')])[0]
        probe=await ctx.new_page()
        await probe.goto(worker.url.rsplit('/',1)[0]+'/reader.html')
        sem=asyncio.Semaphore(3)
        async def visit(name,url):
            async with sem:
                page=await ctx.new_page()
                try:
                    response=await page.goto(url,wait_until='domcontentloaded',timeout=60000)
                    if not response or response.status!=200:
                        return {'status':str(response.status if response else 'empty')}
                    await page.wait_for_timeout(3500)
                    expected={urlsplit(url).hostname}
                    if name.startswith('Condelica'):
                        expected.add('www.condelica.no')
                    if urlsplit(page.url).scheme!='https' or urlsplit(page.url).hostname not in expected:
                        return {'status':'redirect'}
                    quote=quotes.get(url)
                    result=await asyncio.wait_for(probe.evaluate(PROBE,dict(url=page.url,quote=quote)),12)
                    if quote:
                        visible=await page.locator('body').inner_text(timeout=5000)
                        result['visible']=quote in re.sub(r'\s+',' ',visible)
                    purpose=result.pop('purpose',None)
                    if name.startswith('Condelica'):
                        result['analytics']=bool(re.search(r'analy|traffic|trafikk',purpose or '',re.I))
                    return result
                except (BrowserTimeout,asyncio.TimeoutError):
                    return {'status':'timeout'}
                except Error:
                    return {'status':'browser error'}
                finally:
                    await page.close()
        print(version,ctx.browser.version,flush=True)
        for name,result in zip(rows,await asyncio.gather(*(visit(n,u) for n,u in rows.items()))):
            print(name,json.dumps(result,ensure_ascii=False),flush=True)
        await ctx.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true',required=True)
    parser.add_argument('--locale',choices=['en-US','nb-NO'],default='nb-NO')
    parser.add_argument('services',nargs='*')
    args=parser.parse_args()
    with TemporaryDirectory() as tmp:
        asyncio.run(run(Path(tmp),args.services,args.locale))
