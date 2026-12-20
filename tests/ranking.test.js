require('./locale.js')
require('../extension/engine.js')
const {test} = require('node:test')
const assert = require('node:assert/strict')
const topics = s => Policy.find(s).map(t=>t.id)

test('keep explicit no-storage statements and concrete limits ahead of boilerplate',()=>{
  const broad = 'We retain your data for as long as necessary.'
  const never = 'We never store device activity logs.'
  const timed = 'We retain identifiers for at most seven (7) days, unless required by law.'
  assert.equal(Policy.highlights(broad+' '+never+' '+timed)[0].quote,never)
  assert.equal(Policy.highlights(broad+' '+timed)[0].quote,timed)
  const until = 'Session tokens are deleted when you close the browser.'
  assert.equal(Policy.highlights(broad+' '+until)[0].quote,until)
  assert.deepEqual(topics('We never store goods in this building.'),[])
})

test('rights surviving deletion differ from retention and personal access rights',()=>{
  const line = 'Utgiveren beholder disse rettighetene etter at innlegget er slettet.'
  assert.deepEqual(topics(line), ['rights'])
  assert.deepEqual(Policy.diff('',line).groups.map(g=>g.id), ['rights'])
  assert.ok(!topics('Dine rettigheter – innsyn, sletting, retting.').includes('rights'))
  assert.ok(topics('Vi sletter alle personopplysninger etter tre måneder.').includes('retention'))
})

test('security promises and contact listings are not retention or dispute clauses',()=>{
  assert.deepEqual(topics('We keep your data secure.'), ['security'])
  assert.deepEqual(topics('Our representatives are listed in these jurisdictions.'), [])
  assert.ok(topics('The courts of this jurisdiction hear all disputes.').includes('disputes'))
  assert.ok(topics('We use technical and organisational measures to protect your files.').includes('security'))
})

test('selling goods and third-party listings do not imply selling personal data',()=>{
  for (const text of ['We display information about goods sold by local shops.',
                      'En avtale mellom kjøper og selger.', 'Vi viser tredjepartsannonser.']) {
    assert.ok(!topics(text).includes('sharing'))
  }
  assert.ok(topics('Vi selger ikke personopplysningene dine.').includes('sharing'))
  assert.ok(topics('Vi gir tredjeparter tilgang til data.').includes('sharing'))
})

test('prefer direct answers over headings and introductions without dropping the exception',()=>{
  const text = 'How we share your information\nOur notice describes how we share your information.\nWe never sell personal data. However, advertisers may use your data for analytics.'
  const [first] = Policy.highlights(text)
  assert.equal(first.id,'sharing')
  assert.equal(first.quote,'We never sell personal data. However, advertisers may use your data for analytics.')
  assert.deepEqual(Policy.highlights('How we share your information\nData retention and deletion'),[])
  assert.ok(Policy.find('How we share your information').length)
})

test('automatic renewal and explicit sharing conditions keep evidence and starred ordering',()=>{
  const billing = 'Each subscription will automatically renew at the current price.'
  const sharing = 'If a third party requests personal data, we refuse to share it without your permission.'
  const text = billing+' '+sharing
  assert.equal(Policy.highlights(text)[0].quote,billing)
  assert.equal(Policy.highlights(text,['sharing'])[0].quote,sharing)
  assert.deepEqual(Policy.highlights(text),Policy.highlights(text,[],12).slice(0,3))
})

test('recognize recurring plans and model improvement while excluding unrelated senses',()=>{
  assert.deepEqual(topics('Your subscription rolls over each year.'),['billing'])
  assert.deepEqual(topics('Payments recur on the first day of the month.'),['billing'])
  assert.deepEqual(topics('We use messages to improve our language models.'),['ai'])
  assert.deepEqual(topics('The office has a different location. Delete the selected cells. The battery holds a charge.'),[])
  assert.ok(topics('We charge a fee for battery replacement.').includes('billing'))
  assert.ok(topics('We collect your location near a retail store.').includes('location'))
})

test('show language-model improvement under AI without implying training or consent',()=>{
  for (const text of ['Your photos help improve our language models.',
                      'Your photos do not help improve our language models.']) {
    const shown = Policy.highlights(text)
    assert.deepEqual(shown.map(h=>h.id),['ai'])
    assert.equal(shown[0].quote,text)
    assert.equal(shown[0].summary,text)
    assert.equal(shown[0].explanation,undefined)
    for (const item of [shown[0],Policy.find(text)[0]]) {
      assert.equal(item.name,'AI')
      assert.doesNotMatch(item.help,/train|consent|permission|agree/i)
    }
  }
  const classes = 'Your feedback helps improve our language classes.'
  assert.deepEqual(Policy.find(classes),[])
  assert.deepEqual(Policy.highlights(classes),[])
})

test('keep the training label when the quoted wording mentions training',()=>{
  const improve = 'Your photos help improve our language models.'
  for (const text of ['We use your photos to train our language models.',
                      'We train on your photos to improve our language models.',
                      improve+' However, our partners may use your photos for AI training.']) {
    const [first] = Policy.highlights(text)
    assert.equal(first.name,'AI training')
    assert.equal(first.quote,text)
  }
  // A separate training clause labels the full topic, not the improvement quote.
  const mixed = improve+' The service is open daily. We use posts for AI training.'
  assert.equal(Policy.find(mixed)[0].name,'AI training')
  const [first] = Policy.highlights(mixed)
  assert.equal(first.name,first.quote===improve ? 'AI' : 'AI training')
})

test('use neutral labels in comparisons and for improvement wording in either language',()=>{
  const old='Your photos help improve our language models.'
  for (const line of ['Your train tickets help improve our language models.',
    'We develop language models with feedback from trainers.',
    'Vi bruker ikke bildene dine til å forbedre språkmodellene våre.']) {
    assert.equal(Policy.find(line).find(t=>t.id==='ai')?.name,'AI')
    const item=Policy.highlights(line).find(t=>t.id==='ai')
    assert.equal(item?.name,'AI')
    assert.equal(item.quote,line)
    assert.equal(Policy.diff(old,line).groups.find(g=>g.id==='ai')?.name,'AI')
  }
  const [group]=Policy.diff(old,'We train language models on your photos.').groups
  assert.equal(group.name,'AI training')
  assert.equal(Policy.find('Vi trener språkmodellene våre på bildene dine.')[0]?.name,'AI training')
  assert.deepEqual(Policy.find('Vi forbedrer språkkursene våre.'),[])
})
