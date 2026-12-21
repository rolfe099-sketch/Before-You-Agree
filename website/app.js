'use strict'
const $ = id => document.getElementById(id)
const repo = 'https://github.com/rolfe099-sketch/Before-You-Agree'
const {services,kinds,topics} = DirectoryData
const dialog = document.querySelector('dialog')
const bundled = ['chrome-extension:','moz-extension:'].includes(location.protocol)
const profile = services.find(s=>s.id === (bundled ? location.hash.slice(1) : document.body.dataset.profile))
if (bundled) window.addEventListener('hashchange',()=>location.reload())
function node(tag,text,cls) {
  const el=document.createElement(tag)
  if(text!=null) el.textContent=text
  if(cls) el.className=cls
  return el
}
function link(label,url) {
  const a=node('a',label)
  a.href=url
  a.rel='noreferrer noopener'
  a.target='_blank'
  return a
}
function button(label,fn,cls='outline') {
  const b=node('button',label,cls)
  b.type='button'
  b.onclick=fn
  return b
}
function status(s) {
  const states=s.findings.map(f=>Coverage.state(f))
  return ['Recheck due','Needs review','Reviewed'].find(v=>states.includes(v)) || 'Not covered'
}
function color(value) {
  return value==='Reviewed'?'ok':value==='Not covered'?'':'pending'
}
function badge(value) {
  return node('span',value,'pill '+color(value))
}
function renderList() {
  const q=$('search').value.toLowerCase().trim()
  const filter=$('metrics').querySelector('[aria-pressed=true]').value
  const owner=$('owner').value
  const rows=services.filter(s=>
    (!$('category').value || s.category===$('category').value) &&
    (!owner || !!s.maintainer===(owner==='assigned')) &&
    (!filter || status(s)===filter) &&
    [s.name,s.host,s.category,...s.findings.flatMap(f=>[f.kind,f.topic,f.summary])].join(' ').toLowerCase().includes(q))
  const order=['Recheck due','Needs review','Reviewed','Not covered']
  rows.sort((a,b)=>order.indexOf(status(a))-order.indexOf(status(b))||a.name.localeCompare(b.name,'en'))
  $('count').textContent=rows.length+' '+(rows.length===1?'service':'services')
  $('rows').replaceChildren()
  for (const s of rows) {
    const a=node('a',null,'row')
    a.href=bundled ? 'index.html#'+s.id : 'services/'+s.id+'/'
    const title=node('span')
    title.append(node('strong',s.name),node('small',s.host))
    const documents=[...new Set(s.findings.map(f=>f.kind==='ai'?'AI':f.kind))].join(', ')
    const date=s.findings.map(f=>f.captured).sort().at(-1)
    a.append(title,node('span',s.category),node('span',documents||'—','documents'),
      node('span',date||'—','captured'),badge(status(s)),node('span','›','arrow'))
    $('rows').append(a)
  }
  if(!rows.length) {
    const empty=node('div',null,'empty')
    empty.append(node('strong','No matching services'),node('p','Try a different status or clear the filters to see all services.'),
      button('Show all services',()=>$('reset').click(),'outline'))
    $('rows').append(empty)
  }
}
function renderService(s) {
  const panel=$('profile')
  $('home').hidden=true
  panel.hidden=false
  const back=node('a','← All services')
  back.href=bundled?'index.html':'./'
  const actions=node('div',null,'actions')
  actions.append(button('Contribute a finding',()=>openDraft('New finding',s),''),
    s.maintainer?link('Maintained by @'+s.maintainer,'https://github.com/'+s.maintainer):button('Adopt this service',()=>openDraft('Adopt service',s)),
    link('Open requests ↗',repo+'/issues?q='+encodeURIComponent('is:issue is:open in:title "'+s.name+'"')))
  panel.append(back,node('h1',s.name),node('p',s.host+' · '+s.category))
  if(!Coverage.needsReviewer(s)) panel.append(actions)
  if(!s.findings.length) panel.append(node('p','No findings yet. Help by citing one short passage from a public policy.','panel'))
  for(const item of s.findings) {
    const review=!bundled && item.task && !item.review && globalThis.ReviewLinks?.[item.key]
    const f=review ? {...item,...review.proposal} : item
    const section=node('article',null,'panel')
    const state=Coverage.state(f)
    const line=node('div',null,'actions')
    line.append(badge(state),node('b',f.kind+' · '+f.topic))
    section.append(line)
    if(state!=='Reviewed' && !f.task) section.append(node('p',state==='Recheck due'?
      'This evidence is due for another check. Read the current source before relying on it.':
      'This draft needs an independent check. Read the current source before relying on it.'))
    section.append(node('h2',f.summary),node('p',f.action),
      node('blockquote',f.quote),node('p','Captured '+f.captured+' · '+f.language.toUpperCase()+' · Region '+f.region+' · Version '+(f.version||'unknown'),'muted'))
    const links=node('div',null,'actions')
    if(review) {
      const task=node('section',null,'task')
      const start=node('a','Check this proposed wording →')
      start.href=review.path
      task.append(start,node('p','Read the source and tell us if the explanation misses anything. No coding required.'))
      section.append(task)
    } else if(f.task && !f.review) {
      const task=node('section',null,'task')
      task.append(node('h3','Help check this summary'))
      const steps=node('div',null,'actions')
      steps.append(link('1. Read the public source ↗',f.url),
        link('2. Review proposed wording #'+f.task.pr+' ↗',repo+'/pull/'+f.task.pr+'/files'))
      task.append(steps,node('p','Check nearby exceptions against the proposed wording on GitHub. It may differ from this draft. No coding required.'),
        node('p','If the full finding matches, choose Review changes → Approve and mention the section and region you checked. Unsure? Leave a comment.','muted'),
        link('Ask a question or follow progress #'+f.task.issue+' ↗',repo+'/issues/'+f.task.issue),
        node('p','GitHub shows your username. Include “Credit me” in your review for a directory credit. Share public wording only.','muted'))
      section.append(task)
    } else {
      links.append(link('Read public source ↗',f.url),button('Verify evidence',()=>openDraft('Verify evidence',s,f)))
    }
    links.append(button('Suggest correction',()=>openDraft('Correction',s,f)),button('Translate',()=>openDraft('Translation',s,f),'plain'))
    section.append(links)
    const meta=node('p',null,'muted')
    if(f.review) meta.append(link('Review on '+f.review.date+' ↗',f.review.link),' · ',
      link('Revision history ↗',repo+'/commits/main/community/findings/'+f.key+'.json'))
    if(f.review?.showCredit) meta.append(' · Reviewed by @'+f.review.reviewer)
    if(f.credit) meta.append(' Contributed by @'+f.credit)
    section.append(meta)
    panel.append(section)
  }
  if(Coverage.needsReviewer(s)) panel.append(actions)
}
function field(title,key,type='text',initial='',optional=false) {
  const label=node('label',title)
  const el=node(Array.isArray(type)?'select':type==='long'?'textarea':'input')
  if(Array.isArray(type)) for(const option of type) el.add(new Option(option,option))
  else if(type==='long') el.rows=2
  else el.type=type
  el.name=key
  el.required=!optional
  el.maxLength=320
  if(initial) el.value=initial
  if(type==='date') el.max=new Date().toISOString().slice(0,10)
  el.oninput=()=>el.setCustomValidity('')
  label.append(el)
  $('inputs').append(label)
  return el
}
let reference
function showFields() {
  const mode=$('mode').value
  const s=services.find(s=>s.id===$('service').value)
  const f=reference?.service===s?.id?reference:null
  $('heading').textContent=mode
  $('serviceLabel').hidden=mode==='Coverage request'
  $('inputs').replaceChildren()
  if(mode==='New finding') {
    field('Public policy URL on '+s.host,'url','url')
    field('Document','kind',kinds)
    field('Topic','topic',topics)
    field('Explicit effect only (optional)','effect',['','renewal','training','sale','reuse','ads'],'',true)
    field('Country code, or Unspecified','region','text','Unspecified').pattern='[A-Z]{2}|Unspecified'
    field('Source language code','language','text','en').pattern='[a-z]{2}'
    field('Date checked','captured','date',new Date().toISOString().slice(0,10))
    field('Policy version if shown (optional)','version','text','',true)
    field('Exact public excerpt (10 characters minimum, 25 words maximum)','quote','long')
    field('What does the wording mean? Include conditions.','summary','long')
    field('What can someone do or check?','action','long')
    field('Optional public credit (GitHub username without @)','credit','text','',true).pattern='[A-Za-z0-9][A-Za-z0-9\\-]{0,38}'
  } else if(mode==='Adopt service') {
    field('Which documents and languages can you maintain?','offer','long')
  } else if(mode==='Coverage request') {
    field('Public service name','name')
    field('Public domain only','domain').pattern='[a-z0-9.\\-]+\\.[a-z]{2,}'
    field('What would you like checked?','request','long')
  } else {
    field('Finding ID','finding','text',f?.key||'')
    field('Public source URL','url','url',f?.url||'')
    field('Language and region','scope','text',f?f.language+' · '+f.region:'')
    field(mode==='Translation'?'Translation and explanation in English':mode==='Correction'?'What needs correcting? Include public evidence.':'What did you check? Note conditions, dates and exceptions.','evidence','long')
  }
}
function openDraft(mode,s=services[0],f) {
  reference=f
  $('mode').value=mode
  $('service').value=s.id
  edit()
  showFields()
  dialog.showModal()
}
function edit() {
  $('preview').hidden=true
  $('draft').hidden=false
  $('result').value=''
  $('copied').textContent=''
}
$('draft').onsubmit=e=>{
  e.preventDefault()
  const form=e.target
  const data=Object.fromEntries(new FormData(form))
  const s=services.find(s=>s.id===data.service)
  const mode=data.mode
  delete data.mode
  if(mode==='Coverage request') delete data.service
  for(const key of Object.keys(data)) {
    const el=form.elements.namedItem(key)
    const t=data[key]=data[key].trim().replace(/\s+/g,' ')
    let problem=''
    if(el.required && !t || /[<>@\\]|[\u202a-\u202e\u2066-\u2069]/.test(t)) problem='Use plain public text without markup or personal details.'
    if(key==='url') {
      const u=new URL(t)
      if(u.protocol!=='https:' || u.username || u.password || u.port || /[?#%\\\s]/.test(t) ||
         (u.hostname!==s.host && !u.hostname.endsWith('.'+s.host))) problem='Use a public HTTPS path on '+s.host+' without parameters or fragments.'
    }
    if(key==='quote' && (t.length<10 || t.split(' ').length>25)) problem='Use at least ten characters and at most 25 words.'
    if(key==='effect' && t) {
      const topic={renewal:'billing',training:'ai',sale:'sharing',reuse:'rights',ads:'ads'}[t]
      if(topic!==data.topic) problem='Select the '+topic+' topic for this effect, or clear the effect.'
    }
    if(problem) {el.setCustomValidity(problem);el.reportValidity();return}
  }
  const title='[Coverage] '+mode+' · '+(data.name||s.name)
  $('result').value='## '+title+'\n\n'+'~~~json\n'+JSON.stringify(data,null,2)+'\n~~~'
  $('issue').href=repo+($('issue').dataset.path||'/issues/new?template=coverage.yml&title=')+encodeURIComponent(title)
  $('draft').hidden=true
  $('preview').hidden=false
  $('result').focus()
}
$('copy').onclick=async()=>{
  $('result').select()
  try { await navigator.clipboard.writeText($('result').value); $('copied').textContent='Copied. Paste into the body on GitHub.' }
  catch { $('copied').textContent='Text selected. Use your usual copy shortcut.' }
}
$('edit').onclick=edit
$('close').onclick=()=>dialog.close()
dialog.onclose=()=>{edit();$('inputs').replaceChildren();reference=null}
$('mode').onchange=$('service').onchange=showFields
$('inputs').addEventListener('input',()=>document.querySelector('[name=effect]')?.setCustomValidity(''))
$('submit').onclick=()=>openDraft('New finding')
$('request').onclick=()=>openDraft('Coverage request')
for(const category of new Set(services.map(s=>s.category))) $('category').add(new Option(category,category))
for(const s of services) $('service').add(new Option(s.name,s.id))
for(const id of ['search','category','owner']) $(id).oninput=renderList
$('reset').onclick=()=>{
  for(const id of ['search','category','owner']) $(id).value=''
  $('metrics').firstElementChild.click()
}
for(const value of ['', 'Needs review','Reviewed','Recheck due','Not covered']) {
  const total=services.filter(s=>!value || status(s)===value).length
  if(!total && value==='Recheck due') continue
  const tab=button(value||'All services',()=>{
    for(const b of $('metrics').children) b.setAttribute('aria-pressed',String(b===tab))
    renderList()
  },'filter')
  tab.value=value
  tab.setAttribute('aria-pressed',String(!value))
  tab.append(node('span',total))
  $('metrics').append(tab)
}
const credits=new Map()
for(const s of services) {
  if(s.maintainer) credits.set(s.maintainer,'Service maintainer')
  for(const f of s.findings) {
    if(f.credit && f.review && !credits.has(f.credit)) credits.set(f.credit,'Policy contributor')
    if(f.review?.showCredit && !credits.has(f.review.reviewer)) credits.set(f.review.reviewer,'Policy reviewer')
  }
}
for(const [name,role] of credits) {
  const p=node('p')
  p.append(link('@'+name,'https://github.com/'+name),' ',node('span',role,'pill ok'))
  $('credits').append(p)
}
if(profile) renderService(profile)
else renderList()
if(bundled) {
  document.querySelectorAll('a[href^="./"]').forEach(a=>a.href='index.html'+a.hash)
  $('people').querySelector('.actions').prepend(link('Live dashboard ↗','https://rolfe099-sketch.github.io/Before-You-Agree/'))
}
