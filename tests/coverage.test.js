const {test}=require('node:test')
const assert=require('node:assert/strict')
require('../website/directory.js')

const captured=new Date().toISOString().slice(0,10)
const f={topic:'billing',effect:'renewal',captured,review:{reviewer:'other'},region:'NO'}
const service={host:'example.org',findings:[f]}
globalThis.DirectoryData={services:[service]}

test('only pending tasks invite review and the invitation cannot enable a finding',()=>{
  const pending={...f,review:null,task:{issue:2,pr:1}}
  assert.equal(Coverage.needsReviewer({findings:[pending]}),true)
  for(const findings of [[],[f],[{...pending,task:null}],[{...pending,review:f.review}]])
    assert.equal(Coverage.needsReviewer({findings}),false)
  assert.deepEqual(Coverage.relevant({findings:[pending]},'NO'),[])
})

test('match an exact host or www and avoid suffix, lookalike and tenant matches',()=>{
  assert.equal(Coverage.service('www.example.org'),service)
  assert.equal(Coverage.service('example.org'),service)
  for(const host of ['notexample.org','example.org.test','user.example.org','example.org:9000'])
    assert.equal(Coverage.service(host),undefined)
})

test('require review, current date, matching country and explicit effect',()=>{
  assert.deepEqual(Coverage.relevant(service,'NO'),[f])
  assert.deepEqual(Coverage.relevant(service),[])
  assert.deepEqual(Coverage.relevant(service,'US'),[])
  const day=86400000
  const start=Date.parse(captured)
  assert.equal(Coverage.state(f,start+90*day-1),'Reviewed')
  for(const now of [start-1,start+90*day]) assert.deepEqual(Coverage.relevant(service,'NO',[],now),[])
  const pending={...f,review:null}
  assert.deepEqual(Coverage.relevant({findings:[pending]},'NO'),[])
  const prefs={renewal:'avoid',billing:'warn'}
  assert.equal(Coverage.preference(f,prefs),'avoid')
  assert.equal(Coverage.preference(pending,prefs),null)
  assert.equal(Coverage.preference({...f,effect:''},prefs),null)
  assert.equal(Coverage.preference(f,{}),null)
})
