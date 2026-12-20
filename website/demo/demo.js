'use strict'
// Only these fictional examples can be loaded. No text from a URL is rendered.
const samples = new Map([
  ['retention', {
    before:'We retain your account data for 30 days after deletion.',
    after:'We retain your account data for 365 days after deletion.',
    email:'We updated our data retention policy. Your privacy settings are unchanged.',
    service:'spotify', label:'Check Spotify’s retention wording'
  }],
  ['billing', {
    before:'We charge a monthly fee of $10. We charge a processing fee of 3%.',
    after:'We charge a processing fee of 5%. We charge a monthly fee of $12.',
    email:'We charge a monthly fee of $12.',
    service:'netflix', label:'Check Netflix’s renewal wording'
  }],
  ['training', {
    before:'We do not use your private uploads to train AI models.',
    after:'We may use your private uploads to train AI models.',
    email:'We updated the storage options for your account.',
    service:'finn', label:'Check FINN’s content rights wording'
  }]
])
const byId=id=>document.getElementById(id)
const selected=()=>samples.has(location.hash.slice(1))?location.hash.slice(1):'retention'
function node(tag,text='') {
  const el=document.createElement(tag)
  el.textContent=text
  return el
}
function show() {
  const id=selected()
  const sample=samples.get(id)
  const extra=Policy.clauses(sample.after).filter(line=>!Policy.clauses(sample.email).includes(line))
  const email=byId('full').checked ? [sample.email,...extra].join(' ') : sample.email
  byId('feedback').hidden=true
  for(const button of document.querySelectorAll('[data-id]')) button.setAttribute('aria-pressed',String(button.dataset.id===id))
  byId('email').textContent=email
  const target=byId('changes')
  target.replaceChildren()
  for(const group of Policy.diff(sample.before,sample.after).groups) {
    const article=node('article')
    article.className='panel change'
    const quotes=node('div')
    quotes.className='quotes'
    const diff=Policy.words(group.before.join(' '),group.after.join(' '))
    for(const [side,parts] of diff.entries()) {
      const column=node('div')
      const line=node('p')
      for(const [text,changed] of parts) line.append(changed ? node(side?'ins':'del',text) : text)
      column.append(node('h3',side?'New policy':'Saved policy'),line)
      quotes.append(column)
    }
    const result=node('p')
    const exact=group.after.every(line=>Policy.clauses(email).includes(line))
    result.className='result'+(exact?' exact':'')
    result.append(node('b',exact?'Exact match':'Check the email'),' ',Policy.announcement(group,email))
    article.append(node('h2',Policy.changeSummary(group)),quotes,result)
    target.append(article)
  }
  const link=byId('example')
  link.textContent=sample.label+' →'
  link.href='../services/'+sample.service+'/'
}
function switchSample() {
  byId('full').checked=false
  show()
}
for(const button of document.querySelectorAll('[data-id]')) button.onclick=()=>{location.hash=button.dataset.id}
window.addEventListener('hashchange',switchSample)
byId('full').onchange=show
byId('share').onclick=async()=>{
  const link=location.origin+location.pathname+'#'+selected()
  const feedback=byId('feedback')
  try {
    await navigator.clipboard.writeText(link)
    feedback.textContent='Example link copied.'
  } catch { feedback.textContent=link }
  feedback.hidden=false
}
switchSample()
