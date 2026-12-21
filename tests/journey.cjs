'use strict'
// Exercise individual journeys against the same queue engine the page uses.
const fs=require('node:fs'),assert=require('node:assert/strict')
const source=['model','outlook','journey'].map(k=>fs.readFileSync('src/'+k+'.js','utf8')).join('\n')
const {Simulation,preset,JourneyTrial,journeyOrigins,journeyGroup}=new Function(source+
 '\nreturn {Simulation,preset,JourneyTrial,journeyOrigins,journeyGroup}')()

function test(name,fn){fn();console.log('PASS',name)}
function empty(){
 const c=preset('empty')
 for(const d of Object.values(c.services))d.chance=0
 c.stepSchedule=0;c.forestSchedule=0
 return c
}
function build(live,changes={}){
 return new JourneyTrial(live,{origin:'nil',minute:live.minute,age:35,pace:100,...changes})
}
function simulate(live,changes={}){
 const trial=build(live,changes)
 while(!trial.finished)trial.step()
 const a=trial.report()
 assert.equal(a.moving+a.queues+a.delays+a.services,a.end-a.start)
 assert(a.moving>=0)
 for(const v of a.visits){
  assert(v.peak>=1)
  let t=v.at
  for(const q of v.queues){
   assert.equal(q.at,t)
   t+=q.wait
   if(q.began!==null){assert.equal(q.began,t);t+=q.service}
  }
  if(v.leave!==null)assert.equal(v.leave,t)
  if(v.leg){
   assert(v.leg.delay>=0&&v.leg.delay<=(v.leg.end??a.end)-v.leave)
   if(v.leg.path)assert(v.leg.peak>0)
  }
 }
 if(a.exit!==null){
  const p=trial.person
  assert.equal(p.at,'exit')
  assert.equal(p.age,a.group)
  assert.equal(a.queues+a.delays,a.entryWait+p.wait)
  assert.equal(a.exit,a.visits.at(-1).leave)
  assert(a.darshan&&a.darshan.end<=a.exit)
  assert.equal(a.visits.at(-2).k,'back')
  assert.equal(a.visits.at(-1).k,'home')
  assert.equal(a.reason,'')
 }else assert(a.reason)
 return a
}

test('Every inbound starting place reaches darshan, Pamba and Nilakkal',()=>{
 const live=new Simulation(empty())
 assert.equal(journeyOrigins.length,24)
 for(const origin of journeyOrigins){
  const a=simulate(live,{origin})
  assert.equal(a.visits[0].k,origin)
  assert(a.exit!==null)
  assert.equal(a.darshan.start,a.visits.find(v=>v.k==='temple').at)
  assert.equal(a.darshan.end-a.darshan.start,3)
  assert.equal(a.queues+a.delays,0)
 }
 assert(live.complete&&live.total===0)
})
test('Age bands and the personal speed setting both affect the walk',()=>{
 assert.deepEqual([0,12,13,44,45,59,60,100].map(journeyGroup),[0,0,1,1,2,2,3,3])
 const live=new Simulation(empty())
 const time=(age,pace)=>simulate(live,{origin:'pamba',age,pace}).darshan.start
 assert(time(65,100)>time(35,100))
 assert(time(35,80)>time(35,100))
 assert(time(35,120)<time(35,100))
 for(const input of [{age:-1},{age:35.3},{age:121},{pace:0},{pace:151},{origin:'home'},{origin:'xxx'},{minute:NaN},{minute:1440}]){
  assert.throws(()=>build(live,input))
 }
})
test('Arrival uses the next IST clock occurrence and works on a quiet, finished run',()=>{
 const c=empty();c.start=23*60+55;c.places.home.initial=2
 const live=new Simulation(c)
 const a=simulate(live,{minute:10})
 assert.equal(a.start,15)
 assert.equal(a.visits[0].at,15)
 assert.equal(a.base+a.start,1450)
 assert.equal(live.t,0)
 assert.equal(live.done,0)
})
test('Admission, service and departure queues have distinct wait times',()=>{
 const c=empty()
 c.places.temple.initial=2;c.places.temple.units.darshan=1
 c.services.darshan.chance=100
 c.hours.darshan='06:10-20:00';c.hours.temple='06:25-20:00'
 const a=simulate(new Simulation(c),{origin:'temple'})
 assert.equal(a.visits[0].peak,3)
 assert.deepEqual(a.darshan,{start:16,end:19})
 assert.deepEqual(a.visits[0].queues.map(q=>[q.key,q.wait,q.service]),[['darshan',16,3],['gate',6,0]])
 assert.equal(a.queues,22);assert.equal(a.services,3)
 c.places.temple.cap=2
 const b=simulate(new Simulation(c),{origin:'temple'})
 assert.equal(b.entryWait,26);assert.equal(b.visits[0].peak,1)
})
test('The steps and darshan can have different opening windows',()=>{
 const c=empty();c.stepSchedule=1;c.start=780;c.hours.darshan='15:35-22:00'
 const a=simulate(new Simulation(c),{origin:'steps'})
 assert.equal(a.visits[0].queues[0].wait,120)
 assert.equal(a.visits[0].queues[0].closed,120)
 assert.equal(a.visits[1].at,122)
 assert.equal(a.visits[1].queues[0].wait,33)
 assert.equal(a.visits[1].queues[0].closed,33)
 assert.equal(a.darshan.start,155)
})
test('Scheduled path and return shuttle delays count once and leave the original untouched',()=>{
 const live=new Simulation(empty())
 live.addIncident('block','mar',40)
 live.addIncident('breakdown','back',650)
 live.places.hall.holdUntil=100
 const before=structuredClone(live)
 const a=simulate(live,{origin:'mar'})
 assert(a.visits[0].leg.delay>0)
 assert(a.visits.at(-2).leg.delay>0)
 assert(a.visits.find(v=>v.k==='hall').leave===100)
 assert.equal(a.delays,a.visits[0].leg.delay+a.visits.at(-2).leg.delay)
 assert.deepEqual(structuredClone(live),before)
})
test('Disabled services, closed gates, missing buses and the horizon never invent ETAs',()=>{
 const c=empty();c.places.temple.units.darshan=0
 const a=simulate(new Simulation(c),{origin:'temple'})
 assert.equal(a.exit,null);assert.equal(a.darshan,null);assert.match(a.reason,/unavailable/)
 c.buses=0;c.places.temple.units.darshan=100
 const b=simulate(new Simulation(c))
 assert.equal(b.visits.length,1);assert.match(b.reason,/shuttle/)
 const d=simulate(new Simulation(c),{origin:'pamba'})
 assert(d.darshan);assert.equal(d.exit,null);assert.equal(d.visits.at(-1).k,'back')
 c.hours.steps='closed'
 assert.match(simulate(new Simulation(c),{origin:'steps'}).reason,/closed/)
 const late=new Simulation(empty())
 late.t=10079
 const end=simulate(late,{origin:'pamba'})
 assert.equal(end.end,10080);assert.equal(end.darshan,null);assert.equal(end.exit,null)
 assert.throws(()=>build(late,{minute:late.minute+1}),/beyond/)
})
test('A mid-run peak journey uses the current crowd, replays deterministically and preserves every live queue',()=>{
 const live=new Simulation(preset('surge'))
 live.run(30)
 live.addIncident('rain','all',40,50)
 const before=structuredClone(live)
 const a=simulate(live,{minute:415})
 assert.equal(a.start,55)
 assert(a.queues>0&&a.exit!==null&&a.visits[0].peak>1)
 assert.deepEqual(simulate(live,{minute:415}),a)
 assert.deepEqual(structuredClone(live),before)
})
