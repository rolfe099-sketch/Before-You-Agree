// Only approved, recent evidence is eligible for a summary.
// An on-page card reads no saved agreements or starred topics.
globalThis.communityCard = async (service,inline)=>{
  const api=globalThis.browser||chrome
  const block=document.createElement('section')
  const node=(tag,value)=>{
    const el=document.createElement(tag)
    el.textContent=value
    return el
  }
  const {communityPrefs:settings={}}=await api.storage.local.get('communityPrefs').catch(()=>({}))
  const prefs=inline && !settings.inline ? {} : settings
  const priorities=inline ? [] : (await api.storage.local.get('priorities')).priorities||[]
  const findings=Coverage.relevant(service,prefs.region,priorities)
  if(!findings.length) {
    if(!inline) block.append(node('p',byaText(Coverage.needsReviewer(service)?'communityReviewHelp':'communityMissing')))
    return block
  }
  block.append(node('small',byaText('communityReviewed')))
  for(const f of findings.sort((a,b)=>Number(!!Coverage.preference(b,prefs))-Number(!!Coverage.preference(a,prefs))).slice(0,3)) {
    const mode=Coverage.preference(f,prefs)
    if(mode) block.append(node('strong',byaText(mode==='avoid'?'communityAvoid':'communityWarn')))
    block.append(node('p',f.summary+' '+f.action))
    const source=document.createElement('details')
    source.append(node('summary',f.kind+' · '+f.region+' · '+f.captured),node('p',f.quote+'\n'+f.url))
    block.append(source)
  }
  return block
}
