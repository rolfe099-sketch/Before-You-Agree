// Included only in disposable test packages. All data is fictional.
async function exercise(mode) {
  const frame = document.createElement('iframe')
  frame.src = 'reader.html#paste'
  document.body.append(frame)
  const find = selector=>frame.contentDocument?.querySelector(selector)
  async function waitFor(selector) {
    for(let i=0;i<60;i++) {
      if(find(selector)) return find(selector)
      await new Promise(resolve=>setTimeout(resolve,100))
    }
    throw new Error(selector)
  }
  await waitFor('#paste:not([hidden]) #manual')
  find('#service').value='example.org'
  const days=mode==='seed'?30:365
  find('#body').value='We retain your account data for '+days+' days.'
  find('#manual button').click()
  await waitFor('#save')
  if(mode==='seed') {
    find('#save').click()
    await waitFor('#decision:not([hidden])')
  } else {
    find('#compare').click()
    await waitFor('#baseline option:nth-child(2)')
    const baseline=find('#baseline')
    baseline.selectedIndex=1
    baseline.dispatchEvent(new frame.contentWindow.Event('change'))
    await waitFor('#comparison ins')
    if(find('#comparison del').textContent!=='30' || find('#comparison ins').textContent!=='365')
      throw new Error('figures')
  }
  location.hash='PASS-'+mode
}
const mode=location.hash.slice(1)
if(['seed','compare'].includes(mode)) exercise(mode).catch(()=>{location.hash='FAIL-'+mode})
