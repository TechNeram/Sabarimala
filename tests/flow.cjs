'use strict'
// Full-route movement, disruptions and controlled experiments. No DOM required.
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=['model','outlook','experiments'].map(k=>fs.readFileSync('src/'+k+'.js','utf8')).join('\n')
const {Simulation,preset,pathKeys,roadKeys,pathStart,pathEnd,pitch,ids,copyRun,CrowdOutlook,policyTrial,policies,historicalFit}=new Function(source+'\nreturn {Simulation,preset,pathKeys,roadKeys,pathStart,pathEnd,pitch,ids,copyRun,CrowdOutlook,policyTrial,policies,historicalFit}')()
function test(title,fn){fn();console.log('PASS',title)}
function scenario(k,count){
 const c=preset('empty')
 c.places[k].initial=count
 c.stepSchedule=c.forestSchedule=0
 c.spread=0;c.mix=[0,100,0,0]
 for(const d of Object.values(c.services))d.chance=0
 return c
}
function ledger(r){
 const placed=new Set()
 function check(p,at){
  assert(p&&!placed.has(p.id),'duplicate or missing person '+p?.id+' at '+at)
  assert.equal(p.at,at);placed.add(p.id)
 }
 function queue(q,at){for(let i=q.i;i<q.a.length;i++)check(q.a[i],at)}
 queue(r.bookQ,'road');queue(r.spotQ,'nil')
 let transit=0,waiting=0
 const inbound=Object.fromEntries(ids.map(k=>[k,0]))
 for(const k of ids){
  const s=r.places[k]
  let people=r.waiters(s)
  queue(s.ready,k)
  for(const d of Object.values(s.stops)){
   assert.equal(d.using,d.active.size)
   queue(d.q,k);people+=d.using
   for(const p of d.active)check(p,k)
  }
  assert.equal(people,s.here)
  assert.equal(s.zones.reduce((z,a)=>z+a.n,0),s.here)
  assert.equal(s.link.reduce((z,l)=>z+l.count,0),s.onLink)
  transit+=s.onLink
  if(roadKeys.includes(k))for(const v of s.link){
   assert.equal(v.people.length,v.count)
   assert(v.progress>=0&&v.progress<v.minutes)
   inbound[v.dest]+=v.count
   for(const p of v.people){check(p,k+'>'+v.dest);assert.equal(p.ride,v)}
  }
 }
 for(const id of pathKeys){
  const l=r.paths[id]
  let n=0,stopped=0
  const bins=new Uint32Array(l.bins.length)
  for(let j=0;j<l.lanes.length;j++){
   const q=l.lanes[j]
   let previous=Infinity
   for(let i=q.i;i<q.a.length;i++){
    const p=q.a[i]
    check(p,l.from+'>'+l.dest)
    assert.equal(p.path,id);assert.equal(p.lane,j)
    assert(p.prev>=0&&p.pos>=p.prev&&p.pos<l.length)
    assert(previous-p.pos>=pitch-1e-8,id+' overlaps')
    bins[Math.floor(p.pos/l.length*bins.length)]++
    previous=p.pos;n++;if(p.stopped)stopped++
   }
  }
  inbound[l.dest]+=n
  waiting+=stopped
  assert.equal(n,l.count);assert.equal(l.entries-l.exits,n)
  assert.equal(stopped,l.stopped);assert.deepEqual(bins,l.bins)
  assert.equal(l.stops.reduce((a,b)=>a+b,0),stopped)
  assert.equal(l.density,Math.max(...bins)/l.area)
  assert(l.queueM<=l.length&&l.queueM>=0)
 }
 for(const k of ids)assert.equal(inbound[k],r.places[k].incoming,k)
 assert.equal(waiting,r.pathWait);assert.equal(transit,r.inFlight)
 assert.equal(placed.size+r.done,r.total)
}
test('Each of the 26 walking connections physically fills, blocks its gate and drains',()=>{
 assert.equal(pathKeys.length,26)
 for(const k of pathKeys){
  const start=pathStart(k),end=pathEnd(k)
  const c=scenario(start,125)
  if(k==='alt')c.alt=100
  c.paths[k]={metres:12,lanes:2}
  c.places[start].minutes=2;c.altMinutes=2
  c.places[end].cap=4;c.places[end].limit=0
  const r=new Simulation(c)
  r.run(12);ledger(r)
  const leg=r.paths[k]
  assert.equal(r.places[end].here,4,k)
  assert.equal(leg.count,leg.stopped,k)
  assert(leg.count>24&&leg.queueM>=11,k)
  assert(r.places[start].blocked.includes('Path full'),k)
  r.cfg.places[end].limit=60;r.cfg.places[end].cap=200;r.run(60);ledger(r)
  assert.equal(leg.count,0,k);assert.equal(leg.exits,125,k)
 }
})
test('One ID per queue, service, road group or walking slot, including forest merges',()=>{
 const c=preset('mandala');c.alt=40
 const r=new Simulation(c)
 r.addIncident('block','ghat',35,10);r.addIncident('rain','all',45,9)
 r.addIncident('closure','temple',15,25);r.addIncident('breakdown','nil',45,3)
 r.addIncident('medical','sara',38,8)
 for(let t=0;t<160;t++){
  if(t%9===0)ledger(r)
  r.step()
 }
 ledger(r)
 assert(r.paths.alt.entries>0&&r.paths.ghat.entries>0)
 assert(r.paths.ghat.peakStopped>0)
 const b=copyRun(r)
 b.run(200);r.run(200);ledger(b);ledger(r)
 assert.deepEqual(b.row(),r.row())
})
test('A midpoint obstruction leaves people beyond it moving and can end early',()=>{
 const r=new Simulation(scenario('mar',2400))
 r.run(11)
 const l=r.paths.mar,e=r.addIncident('block','mar',100)
 r.run(12);ledger(r)
 assert(l.stopped>0&&l.exits>0)
 for(const q of l.lanes)for(const p of q.a.slice(q.i))assert(p.pos<l.length/2)
 const passed=l.exits
 r.endIncident(e.id);r.run(13)
 assert(l.exits>passed&&l.stopped===0)
 r.run(800);ledger(r);assert.equal(r.done,2400)
})
test('Rain slows existing walkers, affects only selected paths and expires on time',()=>{
 const c=scenario('mar',1);c.places.erum.initial=1
 const r=new Simulation(c);r.addIncident('rain','mar',1,2)
 r.run(2)
 const person=r.traces.get(r.starting.mar),forest=r.traces.get(r.starting.erum)
 r.step()
 assert(Math.abs((person.pos-person.prev)/person.mpm-.6)<1e-8)
 assert(Math.abs((forest.pos-forest.prev)/forest.mpm-1)<1e-8)
 r.step();assert(Math.abs((person.pos-person.prev)/person.mpm-1)<1e-8)
})
test('Medical response halves departures and closures restore the existing schedule',()=>{
 const c=scenario('home',500);c.places.home.limit=20;c.hours.home='06:00-06:06'
 const r=new Simulation(c)
 r.addIncident('medical','home',3,1);r.addIncident('closure','home',3,4)
 r.step();assert.equal(r.done,20)
 r.run(3);assert.equal(r.done,50)
 r.run(5);assert.equal(r.done,50);assert.equal(r.places.home.blocked,'Closed by schedule')
 assert.throws(()=>r.addIncident('block','home',3))
 assert.throws(()=>r.addIncident('rain','all',-3))
})
test('A breakdown holds one group on every motor connection and preserves all passengers',()=>{
 for(const k of roadKeys){
  const c=scenario(k,110),r=new Simulation(c)
  r.step();const v=r.places[k].link[0]
  const e=r.addIncident('breakdown',k,3)
  r.run(3);ledger(r);assert.equal(e.tripId,v.id)
  assert.equal(v.progress,0);assert.equal(r.vehicleWait,v.count)
  for(const p of v.people)assert.equal(p.wait,3)
  r.step();assert.equal(v.progress,1);assert.equal(r.vehicleWait,0)
  r.run(2000);ledger(r);assert.equal(r.done,110)
 }
})
test('Changing incidents invalidates forecasts and local density matches the future run',()=>{
 const r=new Simulation(scenario('mar',2800)),a=new CrowdOutlook()
 a.update(r);assert.equal(a.rows.mar.spill,null)
 const e=r.addIncident('block','mar',50)
 a.update(r);assert(a.rows.mar.spill)
 const b=copyRun(r)
 for(const point of a.rows.mar.series){
  assert.equal(point.pathQ,b.paths.mar.stopped)
  assert.equal(point.pathDensity,b.paths.mar.density)
  assert.equal(point.zoneDensity,b.places.mar.hot.density)
  b.step()
 }
 r.endIncident(e.id);a.update(r);assert.equal(a.rows.mar.spill,null)
})
test('Strategy trials retain interventions and leave live positions, time and demand untouched',()=>{
 const r=new Simulation(preset('blockage'));r.run(15)
 r.addIncident('medical','nil',30,10)
 const before=r.row(),delay=r.delayMinutes,results=[]
 for(const key of Object.keys(policies))results.push(policyTrial(r,key,60))
 assert.equal(new Set(results.map(v=>v.entered)).size,1)
 assert.deepEqual(r.row(),before);assert.equal(r.delayMinutes,delay)
 const check=copyRun(r);check.run(60)
 assert.equal(results[0].delay,check.delayMinutes-delay)
 assert.equal(results[0].done,check.done-r.done)
 assert(results.some(v=>v.delay!==results[0].delay));ledger(r)
})
test('Throughput fitting searches measured units, retains the current ceiling and reports gaps',()=>{
 const c=preset(),b=historicalFit(c)
 assert.equal(c.places.steps.limit,70)
 assert.equal(b.initial,4008);assert.equal(b.unassisted,2626)
 assert.equal(b.best.limit,71);assert.equal(b.best.count,4065)
 assert(Math.abs(b.best.count-4050)<=Math.abs(b.initial-4050))
})
