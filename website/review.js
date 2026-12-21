'use strict'
// Explicit copy only. No network, analytics, storage or automatic approval.
const get=id=>document.getElementById(id)
const {key,pr,head}=document.querySelector('main').dataset
const fields=['section','scope','observation'].map(get)
get('share').hidden=false
get('draft').hidden=false
get('share').onclick=async()=>{
  const url=location.origin+location.pathname
  try {
    await navigator.clipboard.writeText(url)
    get('shared').textContent='Link copied'
  } catch {
    get('shared').textContent=url
  }
}
function resetCopy() {
  get('manual').value=''
  get('manual').hidden=true
  get('copied').textContent=''
}
for(const field of fields) field.oninput=resetCopy
get('copy').onclick=async()=>{
  resetCopy()
  const missing=fields.find(field=>!field.value.trim())
  if(missing) {
    get('copied').textContent='Fill in the section, scope and your observation first.'
    missing.focus()
    return
  }
  const [section,scope,observation]=fields.map(field=>field.value.trim())
  const note=['Policy check · '+key+' · PR #'+pr+' · '+head, section+' · '+scope,'',observation].join('\n')
  try {
    await navigator.clipboard.writeText(note)
    get('copied').textContent='Copied. Paste into a comment, email or GitHub review below.'
  } catch {
    get('manual').hidden=false
    get('manual').value=note
    get('manual').select()
    get('copied').textContent='Select and copy the note below.'
  }
}
