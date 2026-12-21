// Shared by the static site, popup and isolated content script.
globalThis.Coverage = (() => {
  const day = 86400000
  function state(f, now=Date.now()) {
    if (!f.review) return 'Needs review'
    const age = now-Date.parse(f.captured)
    return age>=0 && age<90*day ? 'Reviewed' : 'Recheck due'
  }
  function service(host) {
    return DirectoryData.services.find(s=>host===s.host || host==='www.'+s.host)
  }
  function relevant(s,region,priorities=[],now=Date.now()) {
    if (!s) return []
    // A country selection is explicit. Never guess jurisdiction from a browser locale.
    return s.findings.filter(f=>state(f,now)==='Reviewed' &&
      (f.region==='Unspecified' || f.region===region))
      .sort((a,b)=>Number(priorities.includes(b.topic))-Number(priorities.includes(a.topic)))
  }
  function preference(f,prefs) {
    const value = prefs[f.effect]
    return state(f)==='Reviewed' && f.effect && ['warn','avoid'].includes(value) ? value : null
  }
  function needsReviewer(service) {
    return service.findings.some(f=>f.task && !f.review)
  }
  return {state,service,relevant,preference,needsReviewer}
})()
