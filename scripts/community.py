"""Validate public records and compile a static site and an offline directory."""
from datetime import date
from pathlib import Path
from urllib.parse import quote, urlsplit
from string import Template
from hashlib import sha256
import argparse
import html
import json
import re

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'community'
TOPICS = 'ai sharing retention location security ads metrics basis choices billing rights access disputes updates collection'.split()
KINDS = ['terms', 'privacy', 'cookies', 'cancellation', 'ai']
HOST = r'(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}'
HANDLE = r'[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?'


def require(ok, message):
    if not ok:
        raise ValueError(message)


def unique(pairs):
    result = dict(pairs)
    require(len(result) == len(pairs), 'Duplicate JSON field')
    return result


def read(path):
    return json.loads(path.read_text(encoding='utf8'), object_pairs_hook=unique)


def validate(row, service):
    fields = 'service kind topic effect url language region captured version quote summary action credit'
    require(set(row) == set(fields.split()), 'Wrong fields on finding')
    for key, value in row.items():
        require(isinstance(value, str) and value == value.strip() and len(value) <= 320
                and (value or key in ('version', 'credit','effect')) and value.isprintable()
                and not re.search(r'[<>@\\]', value), 'Check field ' + key)
    require(row['service'] == service['id'] and row['topic'] in TOPICS and row['kind'] in KINDS, 'Unknown scope')
    effects = dict(renewal='billing', training='ai', sale='sharing', reuse='rights', ads='ads')
    require(not row['effect'] or effects.get(row['effect'])==row['topic'], 'Effect and topic mismatch')
    require(re.fullmatch('[a-z]{2}', row['language']) and re.fullmatch('[A-Z]{2}|Unspecified', row['region']), 'Invalid locale')
    require(re.fullmatch(r'\d{4}-\d\d-\d\d', row['captured']) and date.fromisoformat(row['captured']) <= date.today(), 'Check capture date')
    require(not row['credit'] or re.fullmatch(HANDLE, row['credit']), 'Invalid credit')
    u = urlsplit(row['url'])
    require(u.scheme == 'https' and u.netloc == u.hostname and
            (u.hostname == service['host'] or u.hostname.endswith('.' + service['host']))
            and not u.query and not u.fragment and u.path.startswith('/') and '%' not in u.path
            and ' ' not in row['url'], 'Expected a public HTTPS policy path on the service domain')
    require(len(row['quote'].split()) <= 25 and len(row['quote']) >= 10, 'Use a short public excerpt')


def fingerprint(row):
    return sha256(json.dumps(row, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()


def catalog(source=SOURCE):
    services = read(source/'services.json')
    reviews = read(source/'reviews.json')
    tasks = read(source/'tasks.json') if (source/'tasks.json').exists() else {}
    require(isinstance(tasks,dict), 'Expected tasks keyed by finding')
    numbers = set()
    lookup, hosts = {}, set()
    for s in services:
        require(set(s) == {'id','name','host','category','maintainer'}, 'Check service fields')
        require(re.fullmatch('[a-z0-9-]{1,48}', s['id']) and s['id'] not in lookup, 'Duplicate or invalid ID')
        require(re.fullmatch(HOST, s['host']) and s['host'].removeprefix('www.') not in hosts, 'Check service domain')
        require(all(re.fullmatch(r'[\w .&-]{1,52}', s[k]) for k in ['name','category']), 'Invalid display text')
        require(s['maintainer'] is None or re.fullmatch(HANDLE,s['maintainer']), 'Check maintainer')
        hosts.add(s['host'].removeprefix('www.'))
        lookup[s['id']] = s
        s['findings'] = []
    for path in sorted((source/'findings').glob('*.json')):
        row = read(path)
        s = lookup[row['service']]
        validate(row,s)
        require(re.fullmatch(r'[a-z0-9-]+',path.stem), 'Check file name')
        review = reviews.pop(path.stem,None)
        task = None
        if path.stem in tasks:
            task = tasks.pop(path.stem)
            require(review is None and isinstance(task,dict) and set(task)=={'issue','pr'}, 'Invalid review task')
            for number in task.values():
                require(type(number) is int and 0 < number < 2**53 and number not in numbers, 'Invalid GitHub number')
                numbers.add(number)
        if review is not None:
            require(set(review)-{'showCredit'}=={'digest','reviewer','date','link','author'} and
                    type(review.get('showCredit',False)) is bool, 'Invalid approval fields')
            require(fingerprint(row)==review['digest'], 'Re-review changed evidence')
            require(all(re.fullmatch(HANDLE,review[k]) for k in ('author','reviewer')) and
                    review['reviewer'].lower() not in (review['author'].lower(),row['credit'].lower()), 'Independent reviewer required')
            require(re.fullmatch(r'https://github\.com/rolfe099-sketch/Before-You-Agree/pull/\d+#pullrequestreview-\d+', review['link']), 'Public review required')
            require(date.fromisoformat(row['captured']) <= date.fromisoformat(review['date']) <= date.today(), 'Check review date')
        s['findings'].append(dict(row,key=path.stem,review=review,task=task))
    require(not tasks, 'Unknown finding in task list')
    require(not reviews, 'Unknown finding in review register')
    return dict(services=services,topics=TOPICS,kinds=KINDS)


def assets():
    data = catalog()
    script = 'globalThis.DirectoryData = ' + json.dumps(data,ensure_ascii=True,sort_keys=True) + '\n'
    files = {name:(ROOT/'website'/name).read_bytes()
             for name in ('index.html','app.js','directory.js','directory.css','source-sans-3.woff2','OFL.txt')}
    files['catalog.js'] = script.encode()
    files['mark.svg'] = (ROOT/'extension/icons/mark.svg').read_bytes()
    return files


PAGES = 'https://rolfe099-sketch.github.io/Before-You-Agree/'
REPO = 'https://github.com/rolfe099-sketch/Before-You-Agree'


def review_pages(out, services, snapshots):
    """Render proposed revisions only on Pages. Never merge them into the catalog."""
    folder = out/'review'
    folder.mkdir(exist_ok=True)
    for name in ['review.js', 'review.css']:
        (folder/name).write_bytes((ROOT/'website'/name).read_bytes())
    template = Template((ROOT/'website/review.html').read_text(encoding='utf8'))
    links, entries = {}, []
    for s in services:
        for f in s['findings']:
            key, task = f['key'], f['task']
            if key not in snapshots or not task or f['review']:
                continue
            snap = snapshots[key]
            head, proposal = snap['head'], snap['proposal']
            require(re.fullmatch('[0-9a-f]{40}',head) and snap['pr']==task['pr'], 'Check review revision')
            validate(proposal,s)
            require(all(proposal[k]==f[k] for k in ('url','kind','language','region','topic')),
                    'Review scope differs from directory')
            path = 'review/'+key+'/'
            links[key] = dict(path=path,proposal=proposal)
            pull = REPO+'/pull/'+str(task['pr'])
            values = dict(proposal, **task, name=s['name'], question=snap['question'], check=snap['check'],
                          key=key, head=head[:8], pull=pull, feedback=REPO+'/issues/'+str(task['issue']),
                          record=REPO+'/blob/'+head+'/community/findings/'+key+'.json',
                          source=proposal['url']+'#:~:text='+quote(proposal['quote'],safe='').replace('-','%2D'),
                          versionLabel=proposal['version'] or 'Unknown', languageLabel=proposal['language'].upper())
            page = template.substitute({k:html.escape(str(v)) for k,v in values.items()})
            (out/path).mkdir(exist_ok=True)
            (out/path/'index.html').write_text(page,encoding='utf8',newline='\n')
            entries.append('<a class="choice" href="../'+path+'"><b>'+html.escape(s['name'])+
                           '</b><span>'+html.escape(snap['question'])+'</span><span aria-hidden="true">→</span></a>')
    content = (ROOT/'website/reviews.html').read_text(encoding='utf8')
    listing = ''.join(entries) or '<p>No review tasks available right now.</p>'
    (folder/'index.html').write_text(content.replace('<!-- tasks -->',listing),encoding='utf8',newline='\n')
    (out/'review-links.js').write_text('globalThis.ReviewLinks = '+json.dumps(links,sort_keys=True)+'\n',
                                      encoding='utf8',newline='\n')
    return ['review/']+[item['path'] for item in links.values()]


def demo(out):
    """Publish the real comparison code on Pages only. No extension APIs are needed."""
    out.mkdir(parents=True, exist_ok=True)
    for name in ('index.html', 'demo.css', 'demo.js', 'preview.png'):
        (out/name).write_bytes((ROOT/'website/demo'/name).read_bytes())
    for name in ('engine.js', 'plain.js'):
        (out/name).write_bytes((ROOT/'extension'/name).read_bytes())
    (out/'LICENSE.txt').write_bytes((ROOT/'LICENSE').read_bytes())
    catalog_en = read(ROOT/'extension/_locales/en/messages.json')
    messages = {key: item['message'] for key, item in catalog_en.items()}
    shim = ('globalThis.byaText = (key,...values) => messages[key].replace(/\\$(\\d)/g, (_,n)=>values[n-1])')
    (out/'messages.js').write_text('const messages = ' + json.dumps(messages, sort_keys=True) +
                                   '\n' + shim + '\n', encoding='utf8', newline='\n')


def site(out, preview=False):
    out.mkdir(parents=True,exist_ok=True)
    demo(out/'demo')
    files = assets()
    files['activity.js'] = (ROOT/'website/activity.js').read_bytes()
    page = files['index.html'].decode().replace('</head>', '<script defer src="activity.js"></script></head>')
    page = page.replace('<nav>', '<nav><a href="demo/">Try it</a><a href="review/">Review a clause</a>')
    page = page.replace('<script defer src="app.js">','<script defer src="review-links.js"></script><script defer src="app.js">')
    page = page.replace('Choose “Needs review” to check one public clause.', '<a href="review/">Help check one public clause →</a>')
    if preview:
        # Issue forms only exist once merged into the default branch.
        page = page.replace('id="issue"', 'id="issue" data-path="/discussions/new?category=ideas&amp;title="')
        page = page.replace('a new issue','a new public discussion').replace('Open GitHub issue','Open GitHub discussion')
    page = page.replace('</title>', '</title>\n<meta name="description" content="Check public terms and privacy excerpts, review sources or help maintain a service in the Before You Agree directory.">')
    files['index.html'] = page.encode()
    for name,data in files.items():
        (out/name).write_bytes(data)
    (out/'.nojekyll').touch()
    paths = ['', 'demo/']
    services = catalog()['services']
    paths.extend(review_pages(out, services, read(ROOT/'website/reviews.json')))
    for s in services:
        paths.append('services/'+s['id']+'/')
        dest = out/'services'/s['id']
        dest.mkdir(parents=True,exist_ok=True)
        page = files['index.html'].decode().replace('<head>', '<head><base href="../../">')
        page = page.replace('<title>', '<title>'+html.escape(s['name'])+' · ')
        page = page.replace('<body>', '<body data-profile="'+s['id']+'">')
        (dest/'index.html').write_text(page,encoding='utf8',newline='\n')
    entries = ''.join('<url><loc>'+PAGES+path+'</loc></url>\n' for path in paths)
    (out/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
                                   entries+'</urlset>\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--preview', action='store_true', help='Use Discussions before the issue form lands on main')
    site(ROOT/'build/pages',parser.parse_args().preview)
