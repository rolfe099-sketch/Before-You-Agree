if(location.protocol==='https:') {
  $('stats').hidden=false
  $('stats').onclick=async()=>{
    $('stats').disabled=true
    $('activity').textContent='Checking GitHub…'
    try {
      const request=async path=>{
        const response=await fetch('https://api.github.com/repos/rolfe099-sketch/Before-You-Agree'+path,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
        if(!response.ok) throw Error()
        return response.json()
      }
      const [r,issues]=await Promise.all([request(''),request('/issues?state=open&per_page=100')])
      $('activity').replaceChildren(node('p',r.stargazers_count+' stars · '+r.forks_count+' forks'))
      const queue=issues.filter(i=>!i.pull_request && i.title.startsWith('[Coverage] Coverage request')).sort((a,b)=>b.reactions['+1']-a.reactions['+1'])
      $('activity').append(node('h3','Top coverage requests among the latest 100 open items'))
      if(!queue.length) $('activity').append(node('p','No open coverage requests in this sample.'))
      for(const i of queue.slice(0,5)) {
        const p=node('p')
        p.append(link(i.title+' · '+i.reactions['+1']+' votes',repo+'/issues/'+i.number))
        $('activity').append(p)
      }
    } catch { $('activity').textContent='GitHub activity is unavailable. The directory still works.' }
    $('stats').disabled=false
  }
}
