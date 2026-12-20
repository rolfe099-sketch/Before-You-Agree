require('./locale.js')
require('../extension/engine.js')
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')

const buttons = ['Innstillinger','Godta alle']
const necessary = 'Vi bruker nødvendige informasjonskapsler for at nettsiden skal fungere.'
const purpose = 'Med ditt samtykke kan vi også bruke andre informasjonskapsler for å forbedre brukeropplevelsen og analysere trafikken på nettsiden.'
const pointer = 'Ved å klikke «Godta alle» godtar du at nettsiden bruker informasjonskapsler slik det er beskrevet i vår Personvernerklæring'
const text = [necessary,purpose,pointer,...buttons].join('\n')

test('necessary, selected and all remain separate regardless of order or case',()=>{
  for (const [limited,selected,all] of [
    ['Accept necessary','Accept selected','Accept all'],
    ['GODTA NØDVENDIGE','Godta valgte','Godta alle'],
    ['Accept essential cookies','Accept selected cookies','ACCEPT ALL']
  ]) {
    const buttons = [selected,limited,all]
    const {choices} = Policy.cookieSummary({text:buttons.join('\n'),buttons})
    assert.equal(choices[0].button,all)
    assert.equal(choices[1].button,limited)
    assert.match(choices[1].guide,/necessary/)
    assert.equal(choices[3].button,selected)
    assert.match(choices[3].guide,/already selected/)
    assert.ok(choices.every(c=>!c.plain && !c.evidence.length))
    assert.equal(Policy.cookies('',[selected])[0].button,undefined)
    assert.equal(Policy.cookies('',[limited])[0].button,undefined)
  }
  assert.equal(Policy.cookies('', ['Avslå'])[1].button,'Avslå')
})

test('both actions require explicit matching labels and an unqualified joint statement',()=>{
  const pair='Select Accept to consent or Reject to decline non-essential cookies for this use.'
  const buttons=['Accept','Reject']
  const statement='Fieldnotes and third parties use essential and non-essential cookies to provide, secure, analyze and improve our services, and to show you relevant ads on and off Fieldnotes.'
  const {choices,purpose}=Policy.cookieSummary({text:['Your privacy matters',statement,pair,...buttons].join('\n'),buttons})
  assert.match(purpose,/third parties.*target ads here and elsewhere/)
  assert.match(choices[0].plain,/Allows non-essential/)
  assert.match(choices[1].plain,/Declines non-essential/)
  for (const c of choices.slice(0,2)) assert.deepEqual(c.evidence,[pair])
  for (const s of [pair.replace('consent','withhold consent'),pair+' However, only in some areas.',pair+'\nReject still allows analytics.']) {
    assert.ok(Policy.cookies(s,buttons).every(c=>!c.plain))
  }
  assert.ok(Policy.cookies(pair,['Accept selected','Reject']).every(c=>!c.plain))
})

test('purpose descriptions do not turn settings, optionality or advertising into button evidence',()=>{
  const activity='Cookies are used to remember your settings, perform traffic measurements, improve our services and to follow your use of the website and show you the most relevant messages.'
  const buttons=['Accept necessary','Accept selected','Accept all']
  assert.match(Policy.cookieSummary({text:activity,buttons}).purpose,/tailor messages/)
  for (const text of [activity.replace('are used','are not used'),activity+' However, this excludes visitors.']) {
    assert.doesNotMatch(Policy.cookieSummary({text,buttons}).purpose,/tailor messages/)
  }
  const first='We use cookies and similar technologies to improve your experience and for ads personalisation.'
  const second='This allows us and third parties to offer you content, marketing, and advertisements that you may like, both on and off our sites.'
  const adButtons=['Personalize cookies','Accept cookies']
  const result=Policy.cookieSummary({text:first+' '+second,buttons:adButtons})
  assert.match(result.purpose,/third parties.*elsewhere/)
  assert.equal(result.choices[2].button,adButtons[0])
  assert.doesNotMatch(Policy.cookieSummary({text:first,buttons:adButtons}).purpose,/elsewhere/)
})

test('a list after a button explanation stops before the next action',()=>{
  const accept='If you choose “Accept All” we’ll also use cookies to:'
  const reject='If you choose “Reject Optional Cookies” we won’t use cookies for these additional uses.'
  const buttons=['Accept All','Reject Optional Cookies']
  const [yes,no]=Policy.cookies([accept,'Personalize the feed','Measure readership',reject,...buttons].join('\n'),buttons)
  assert.match(yes.evidence[0],/Personalize the feed.*Measure readership/)
  assert.doesNotMatch(yes.evidence[0],/Reject/)
  assert.deepEqual(no.evidence,[reject])
  assert.deepEqual(Policy.cookies([accept,reject].join('\n'),buttons)[0].evidence,[])
})

test('Norwegian descriptions keep advertising separate until it is stated',()=>{
  const source='Blåbærs nettsteder bruker egne og tredjeparts informasjonskapsler for å forbedre brukeropplevelsen og samle inn informasjon om bruksmønstre og interesser.'
  const ads='Vi og tredjeparter bruker også denne informasjonen til å vise annonser som er relevante for deg, samt for analyseformål.'
  const buttons=['Avslå','Godta','Tilpass dine innstillinger her']
  const choices=Policy.cookieSummary({text:source+'\n'+ads,buttons})
  assert.match(choices.purpose,/third parties.*ads and analytics/)
  assert.equal(choices.choices[1].button,'Avslå')
  assert.doesNotMatch(Policy.cookieSummary({text:source,buttons}).purpose,/ads and analytics/)
  assert.doesNotMatch(Policy.cookieSummary({text:source+'\n'+ads.replace('bruker','bruker ikke'),buttons}).purpose,/ads and analytics/)
})

test('English source with a Bokmål interface preserves the partner count and settings action',()=>{
  const nb = require('../extension/_locales/nb/messages.json')
  const context = vm.createContext({byaText:(key,...args)=>nb[key].message.replace(/\$(\d)/g,(_,n)=>args[n-1])})
  for (const name of ['plain','engine']) vm.runInContext(fs.readFileSync('extension/'+name+'.js','utf8'),context)
  const text='We and our 14 partners store and/or access information on a device, such as unique IDs in cookies to process personal data.\nPersonalised advertising.\nYou can manage choices, including your right to object where legitimate interest is used.'
  const result=context.Policy.cookieSummary({text,buttons:['Accept Cookies','Reject All','Cookie Settings']})
  assert.match(result.purpose,/14 partnere.*annonser/)
  assert.equal(result.choices[2].button,'Cookie Settings')
  const limited=context.Policy.cookieSummary({text:text.split('\n')[0],buttons:['Accept Cookies']})
  assert.doesNotMatch(limited.purpose,/annonser/)
})

test('explain the choice from the consent sentence and keep the referral as evidence',()=>{
  const summary=Policy.cookieSummary({text,buttons})
  const [yes,no,settings]=summary.choices
  assert.equal(summary.purpose,undefined)
  assert.match(yes.plain,/optional cookies to measure site traffic and improve/)
  assert.deepEqual(yes.evidence,[purpose,pointer])
  assert.equal(no.button,undefined)
  assert.deepEqual(settings.evidence,[])
  assert.equal(settings.button,'Innstillinger')
  const nb = require('../extension/_locales/nb/messages.json')
  const context = vm.createContext({byaText:key=>nb[key].message})
  for (const name of ['plain','engine']) vm.runInContext(fs.readFileSync('extension/'+name+'.js','utf8'),context)
  assert.match(context.Policy.cookies(text,buttons)[0].plain,/valgfrie informasjonskapsler.*måle trafikk/)
})

test('a reference alone gives a next step and no invented cookie purposes',()=>{
  const {choices,purpose:lead}=Policy.cookieSummary({text:pointer,buttons})
  assert.equal(lead,undefined)
  assert.match(choices[0].plain,/Check it for the full scope of consent/)
  assert.doesNotMatch(choices[0].plain,/analytics|advertising|traffic|necessary/)
  assert.deepEqual(choices[0].evidence,[pointer])
})

test('avoid inferring the effect of unclear, qualified or contradictory wording',()=>{
  const line='With your consent we may use optional cookies to analyze site traffic.'
  const all=['Settings','Accept all']
  assert.match(Policy.cookies(line,all)[0].plain,/measure site traffic/)
  assert.equal(Policy.cookies(line,['Accept selected'])[0].plain,undefined)
  for (const s of [line+' However, only in some regions.',line.replace('may','may not'),
    'Only if you sign up.\n'+line, text.replace(purpose,purpose+' Men bare av og til.'),
    text.replace(purpose,''),text.replace('analysere','ikke analysere')]) {
    assert.equal(Policy.cookies(s,s.includes('Godta')?buttons:all)[0].plain,undefined)
  }
  const original='With your consent we may use optional cookies for regional statistics.'
  assert.equal(Policy.cookieSummary({text:necessary+'\n'+original,buttons:all}).purpose,original)
})

test('visitor examples and tracking names are scoped to the source list',()=>{
  const source=['Client Data:','Business address','Website Visitor Data:',
    'Technical Information: IP address, browser type, device info.',
    'Usage Data: How visitors interact (clicks, scrolls, form submissions).',
    'Data Collected by Tracking: Cookies, web beacons, etc., including data from:',
    'Example Analytics','Sample Pixel','3. More information','We do not sell it to advertisers.',
    'We do not use it to train AI models.'].join('\n')
  const items=Policy.dialogHighlights(source)
  assert.match(items[0].summary,/IP address.*clicks/)
  assert.match(items[0].quote,/Website Visitor Data/)
  assert.match(items[1].summary,/Example Analytics, Sample Pixel/)
  assert.doesNotMatch(JSON.stringify(items),/Business address|More information|sell it|use it/)
  for (const alt of [source.replace('Visitor','Customer'),source.replace('IP address','not IP address')]) {
    assert.ok(!Policy.dialogHighlights(alt).some(item=>item.summary.includes('Examples of visitor data')))
  }
})
