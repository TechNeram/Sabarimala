'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const source=['model','outlook','journey','planning','history','locale','trip-tools','queue-data','live-data','queue-ui']
 .map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n')
const api=new Function(source+`
 const fmt=n=>n.toLocaleString('en-US'),durationText=m=>m+' min',note=t=>t
 const tripStamp=(base,t)=>'Day '+(1+Math.floor((base+t)/1440))+' · '+clockFmt(base+t)
 const cases={surge:'Peak rush · 110,000'},sim={cfg:preset('surge')}
 return {Simulation,preset,ids,names,journeyStart,JourneyTrial,arrivalChoices,shortestTrips,
  reservePlan,teamCount,StaffingTrial,preferredTrial,dailyCounts,historicalConfig,
  translate,localizeNode,setLang:l=>{language=l},journeyMessage,queueHTML}
`)()
const {Simulation,preset,ids,names,journeyStart,JourneyTrial,arrivalChoices,shortestTrips,
 reservePlan,teamCount,StaffingTrial,preferredTrial,dailyCounts,historicalConfig,
 translate,localizeNode,setLang,journeyMessage,queueHTML}=api
const test=(label,fn)=>{fn();console.log('PASS',label)}
const finish=job=>{while(!job.finished)job.step();return job.report()}
const input={origin:'pamba',minute:360,age:46,pace:105}
test('Day rollover, early and late arrival choices, fixed intervals and comparable start times',()=>{
 const r=new Simulation(preset('empty'))
 for(const at of [0,55,750,1234,1439,1440,1520]){
  r.t=at
  for(const minute of [0,59,350,360,1199,1439])for(const gap of [30,60,120]){
   const chosen=journeyStart(r,minute)
   const list=arrivalChoices(r,{...input,minute},gap)
   if(chosen>=1440){assert.equal(list.length,0);continue}
   assert(list.some(a=>a.minute===minute))
   assert(list.length<=4)
   list.forEach((x,i)=>{
    const t=journeyStart(r,x.minute)
    assert(t>=at&&t<1440)
    if(i)assert.equal(t-journeyStart(r,list[i-1].minute),gap)
   })
  }
 }
 assert.throws(()=>arrivalChoices(r,input,0))
})
test('Personal comparisons use separate copies, rank complete journeys including delays and preserve ties',()=>{
 const r=new Simulation(preset('empty'))
 const before=structuredClone(r)
 const results=arrivalChoices(r,input,60).map(i=>finish(new JourneyTrial(r,i)))
 assert(results.every(a=>a.exit!==null&&a.visits.length))
 assert.deepEqual(structuredClone(r),before)
 const a={exit:1,start:0,queues:10,delays:1},b={...a,queues:0,delays:11}
 assert.deepEqual(shortestTrips([a,b,{...a,delays:2},{...b,exit:null,delays:0}]),[a,b])
 assert.deepEqual(shortestTrips([{...a,exit:null}]),[])
 const message=journeyMessage(results[0])
 assert(message.includes('simulated journey')&&message.includes('Darshan')&&message.includes('Nilakkal return'))
 assert(!/age|pace|105%|46 years|undefined/i.test(message))
 const c=preset('empty')
 c.buses=0
 const partial=journeyMessage(finish(new JourneyTrial(new Simulation(c),{...input,origin:'nil'})))
 assert(partial.includes('Incomplete')&&!partial.includes('Nilakkal return')&&!partial.includes('Darshan'))
 setLang('ml')
 assert(journeyMessage(results[0]).includes('ദർശനം'))
 assert(!journeyMessage(results[0]).includes('Day '))
 setLang('en')
})
test('All historical counts produce an empty start and the exact selected 24-hour demand total',()=>{
 assert.deepEqual(dailyCounts.map(d=>d.count),[23381,88531,83579,101540])
 for(const d of dailyCounts){
  const r=new Simulation(historicalConfig(d))
  assert.equal(r.initial,0)
  assert.equal(r.minute,0)
  assert.equal(r.schedule.at(-1),d.count)
  assert.equal(r.cfg.sathram,d.pulmedu?3:2)
  r.run(20)
  assert(r.active>0)
 }
})
test('Staffing uses only unassigned reserves with an actual shortage, never changing the source',()=>{
 const c=preset('empty')
 c.places.steps.initial=1500
 const pressure={steps:700,hall:150}
 assert.deepEqual(reservePlan(c,pressure,100),[])
 c.places.steps.police=2
 c.places.hall.police=6
 c.pool=teamCount(c)+3
 const r=new Simulation(c),before=structuredClone(r)
 const base=finish(new StaffingTrial(r,30))
 const additions=reservePlan(c,base.pressure,20)
 assert.deepEqual(additions.map(p=>[p.k,p.n]),[['steps',3]])
 assert.deepEqual(reservePlan(c,base.pressure,0),[])
 assert.equal(reservePlan(c,base.pressure,1)[0].n,1)
 for(const meter of [true,false]){
  const alternative=new StaffingTrial(r,30,additions,meter)
  assert.equal(alternative.run.metered,meter)
  assert.equal(teamCount(alternative.run.cfg),c.pool)
  const result=finish(alternative)
  assert(result.delay>=0&&Number.isFinite(result.density)&&Number.isFinite(result.excess))
 }
 assert.deepEqual(structuredClone(r),before)
 const better={...base,delay:base.delay-1}
 assert.equal(preferredTrial([base,better]),better)
 for(const metric of ['excess','peakStopped','density','seen','done']){
  const worse={...better,[metric]:better[metric]+(['done','seen'].includes(metric)?-1:1)}
  assert.equal(preferredTrial([base,worse]),base)
 }
})
test('Malayalam names, mutable labels, accessibility text and English restoration',()=>{
 setLang('ml')
 for(const id of ids)assert.match(translate(names(id)),/[\u0d00-\u0d7f]/)
 assert.equal(translate('Day 2 · 03:15'),'ദിവസം 2 · 03:15')
 const text={nodeType:3,data:'Full route'}
 const node={nodeType:1,firstChild:text,matches:()=>false,title:'Zoom in',getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v}}
 localizeNode(node)
 assert.equal(text.data,'മുഴുവൻ വഴി')
 assert.equal(node.title,'വലുതാക്കുക')
 text.data='Waiting'
 localizeNode(node)
 assert.equal(text.data,'കാത്തിരിപ്പ്')
 setLang('en');localizeNode(node)
 assert.equal(text.data,'Waiting')
 assert.equal(node.title,'Zoom in')
})
test('District values cannot inject markup, stale checks suppress waits, and manual data is distinct',()=>{
 const now=Date.parse('2026-12-03T11:30:00Z')
 const sample={pamba:16,temple:50,nil:0,queueClock:'16:51',checkedAt:new Date(now).toISOString()}
 const html=queueHTML(sample,false,now)
 assert(html.includes('16 min')&&html.includes('50 min')&&html.includes('0 min'))
 assert.match(queueHTML(sample,true,now),/unverified/)
 assert.throws(()=>queueHTML({...sample,temple:'<img>'},false,now))
 const stale=queueHTML(sample,false,now+46*60000)
 assert(stale.includes('hidden')&&!stale.includes('16 min')&&!stale.includes('50 min'))
})
