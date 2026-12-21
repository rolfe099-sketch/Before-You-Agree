"""Run against the local static build at a nested Pages path. Never posts to GitHub."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith('/pages/'):
            return self.send_error(404)
        self.path = self.path[6:]
        super().do_GET()

    def log_message(self, *args):
        pass


def run():
    handler = partial(Handler, directory=ROOT/'build/pages')
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as engine:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = engine.chromium.launch(channel='chromium')
        for width in (1230, 375):
            page = browser.new_page(viewport={'width':width,'height':850})
            page.set_default_timeout(4000)
            errors = []
            page.on('pageerror',lambda err: errors.append(str(err)))
            page.on('request',lambda req: errors.append(req.url) if not req.url.startswith('http://127.0.0.1:') else None)
            page.goto(f'http://127.0.0.1:{server.server_port}/pages/')
            assert page.evaluate("""async () => {
                const loaded = await document.fonts.ready
                return [...loaded].some(f=>f.family.includes('Source Sans 3') && f.status==='loaded')
            }""")
            page.screenshot(path=ROOT/f'build/directory-{width}.png')
            assert page.locator('#rows a').count() >= 25
            assert page.evaluate('document.body.scrollWidth<=innerWidth')
            page.click('.filter[value="Needs review"]')
            assert page.locator('#rows a').count() == page.locator('#rows a .pill',has_text='Needs review').count()
            page.select_option('#owner','open')
            page.click('#reset')
            assert page.input_value('#owner') == ''
            page.fill('#search','no-service-matches-this-test')
            page.click('.empty button')
            assert page.locator('#rows a').count() >= 25
            page.fill('#search','netflix')
            page.click('#rows a')
            assert page.url.endswith('/pages/services/netflix/')
            page.wait_for_load_state('load')
            assert not errors, errors
            page.locator('blockquote').first.wait_for()
            assert page.evaluate('document.body.scrollWidth<=innerWidth')
            if page.evaluate("!!ReviewLinks['netflix-billing']"):
                assert page.locator('.task a[href="review/netflix-billing/"]').count()==1
            page.screenshot(path=ROOT/f'build/task-{width}.png',full_page=True)
            page.get_by_text('Suggest correction').first.click()
            page.fill('[name=evidence]','Synthetic example for a test')
            page.click('#draft button')
            assert 'Synthetic example' in page.input_value('#result')
            assert 'Synthetic' not in page.get_attribute('#issue','href')
            assert page.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth')
            page.click('#close')
            page.get_by_text('Contribute a finding',exact=True).last.click()
            page.fill('[name=url]','https://netflix.com.example.org/private?q=test')
            page.fill('[name=quote]','Example wording just for testing.')
            page.fill('[name=summary]','A synthetic example')
            page.fill('[name=action]','Read the source')
            page.click('#draft button')
            assert page.locator('#draft').is_visible()
            page.fill('[name=url]','https://help.netflix.com/legal/termsofuse')
            page.click('#draft button')
            assert '"service": "netflix"' in page.input_value('#result')
            page.click('#close')
            page.click('nav a[href="demo/"]')
            page.locator('#changes ins').first.wait_for()
            assert page.url.endswith('/pages/demo/')
            assert '365' in page.inner_text('#changes ins')
            assert '30' in page.inner_text('#changes del')
            assert '365' not in page.inner_text('#email')
            page.check('#full')
            assert '365' in page.inner_text('#email')
            assert page.locator('.exact').count() == 1
            page.click('[data-id=billing]')
            page.locator('.change').nth(1).wait_for()
            assert not page.is_checked('#full')
            assert page.locator('.exact').count() == 1
            assert '5%' in page.inner_text('#changes')
            page.check('#full')
            assert page.locator('.exact').count() == 2
            assert page.inner_text('#email').count('$12') == 1
            page.click('[data-id=training]')
            page.locator('[data-id=training][aria-pressed=true]').wait_for()
            assert 'restriction removed' in page.inner_text('#changes')
            assert page.evaluate('document.body.scrollWidth<=innerWidth')
            page.goto(page.url.split('#')[0]+'?private=test#billing')
            page.evaluate("""Object.defineProperty(navigator, 'clipboard', {
                value:{writeText:async value=>{window.copied=value}}
            })""")
            page.click('#share')
            assert page.evaluate('window.copied') == page.url.split('?')[0]+'#billing'
            page.click('#example')
            page.wait_for_url('**/services/netflix/')
            expected=page.evaluate('Object.values(ReviewLinks).map(r=>new URL(r.path,document.baseURI).href)')
            page.click('nav a[href="review/"]')
            page.wait_for_url('**/pages/review/')
            page.screenshot(path=ROOT/f'build/queue-{width}.png',full_page=True)
            choices=page.locator('.choice').evaluate_all('links=>links.map(a=>a.href)')
            assert sorted(choices)==sorted(expected)
            if not choices:
                assert 'No review tasks' in page.inner_text('main') and not errors
                page.close()
                continue
            for url in choices:
                page.goto(url)
                assert page.evaluate('document.body.scrollWidth<=innerWidth')
                assert page.locator('a.primary[href*="#:~:text="]').count()==1
                assert page.locator('a[href*="/pull/"][href$="/files"]').count()==1
                assert page.locator('a[href*="/issues/"]').count()==1
                assert page.locator('a[href^="mailto:support@"]').count()==1
                assert page.locator('a[target="_blank"]:not([rel~="noreferrer"])').count()==0
                assert page.locator('main').get_attribute('data-key')==url.rstrip('/').split('/')[-1]
            page.goto(choices[0]+'?private=test#demo')
            pr=page.locator('main').get_attribute('data-pr')
            page.screenshot(path=ROOT/f'build/review-{width}.png',full_page=True)
            page.evaluate("""Object.defineProperty(navigator, 'clipboard', {
                configurable:true, value:{writeText:async value=>{window.copied=value}}
            })""")
            page.click('#share')
            assert page.evaluate('window.copied')==choices[0]
            page.click('#draft summary')
            page.click('#copy')
            assert page.evaluate('document.activeElement.id')=='section'
            page.fill('#section','Sharing')
            page.fill('#scope','English')
            page.fill('#observation','Synthetic test only.')
            page.click('#copy')
            note=page.evaluate('window.copied')
            assert 'Synthetic test only.' in note and 'PR #'+pr+' ' in note and 'approve' not in note.lower()
            assert 'Synthetic' not in page.url and 'Synthetic' not in page.evaluate('[...document.links].map(a=>a.href).join()')
            assert page.evaluate('!localStorage.length && !sessionStorage.length && document.body.scrollWidth<=innerWidth')
            page.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined})")
            page.click('#copy')
            assert page.input_value('#manual')==note
            page.fill('#observation','Revised')
            assert not page.is_visible('#manual') and not page.input_value('#manual')
            assert not errors, errors
            print('PASS directory',width)
            page.close()
        browser.close()
        server.shutdown()


if __name__ == '__main__':
    run()
