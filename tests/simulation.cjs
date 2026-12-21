'use strict'
const fs = require('node:fs')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const context = vm.createContext({})
const source=fs.readFileSync('src/model.js','utf8')
const {Simulation,preset,ids,effectiveRate,teamCount} = vm.runInContext(source+'\n;({ Simulation,preset,ids,effectiveRate,teamCount })',context)
function verify(s){
 let sum=s.done+s.inFlight, totalIn=0
 for(const k of ids){
  const z=s.places[k],desks=Object.values(z.stops)
  const busy=desks.reduce((a,d)=>a+d.using,0)
  assert.equal(z.here,s.waiters(z)+busy,k+' lost a person in a queue')
  assert.equal(z.link.reduce((a,b)=>a+b.count,0),z.onLink,k+' link total')
  assert(z.here>=0&&z.onLink>=0&&z.incoming>=0)
  assert(z.sent<=s.cfg.places[k].limit)
  sum+=z.here;totalIn+=z.incoming
 }
 assert.equal(totalIn,s.inFlight)
 assert.equal(sum,s.total)
 assert.equal(s.ageStats.reduce((a,b)=>a+b.entered,0),s.total)
 assert.equal(s.ageStats.reduce((a,b)=>a+b.done,0),s.done)
 assert.equal(s.total,s.initial+s.generated+s.external)
 assert(s.parked>=0&&s.parked<=s.cfg.parking)
}
function noStops(n,k='nil'){
 let c=preset('empty');c.places[k].initial=n
 for(let s of Object.values(c.services))s.chance=0
 return c
}
function test(name,fn){fn();console.log('PASS',name)}
test('5,000 at Nilakkal, no later arrivals, balances on every tick',()=>{
 let s=new Simulation(preset('cohort'))
 assert.equal(s.total,5000);assert.equal(s.places.nil.here,5000)
 assert.equal(s.places.pamba.here,0);assert(s.parked>0)
 do{verify(s);s.step()}while(!s.ended)
 verify(s);assert.equal(s.done,5000);assert.equal(s.seen,5000);assert.equal(s.parked,0)
 console.log('Cohort drained at minute',s.t,'mean minutes',s.sumMinutes/s.done)
})
test('Every configured origin drains independently',()=>{
 for(let id of ids){
  const s=new Simulation(noStops(1,id));s.run(10080);verify(s)
  assert.equal(s.done,1,id);assert.equal(s.parked,0)
 }
})
test('Projected stair gate respects first and second service windows',()=>{
 const c=noStops(400,'steps');c.start=779;c.stairPenalty=0
 const s=new Simulation(c);s.run(1);assert.equal(s.places.steps.passed,70);s.run(120);assert.equal(s.places.steps.passed,70)
 s.run(1);assert.equal(s.places.steps.passed,140)
})
test('Officer assignments and individual walking speed change actual releases',()=>{
 let c=noStops(700,'steps');c.mix=[0,100,0,0];c.spread=0
 const withTeam=new Simulation(c);withTeam.run(10);assert.equal(withTeam.places.steps.passed,700)
 c.places.steps.police=0;let noTeam=new Simulation(c);noTeam.run(10)
 assert.equal(effectiveRate(c,'steps'),48);assert.equal(noTeam.places.steps.passed,480)
 c.mix=[0,0,0,100];let older=new Simulation(c);older.run(10);assert(older.places.steps.passed<480)
 console.log('Passed in 10 minutes',withTeam.places.steps.passed,noTeam.places.steps.passed,older.places.steps.passed)
})
test('Forest opening, alternative climb and return direction',()=>{
 let c=noStops(20,'sath'),s=new Simulation(c);s.run(60);assert.equal(s.places.sath.passed,0);s.run(1);assert(s.inFlight>0)
 c=noStops(140,'ghat');c.alt=100;s=new Simulation(c);s.run(1000)
 assert.equal(s.places.neeli.passed,0);assert.equal(s.places.up.passed,140);assert.equal(s.places.swamy.passed,140)
})
test('Full downstream areas hold the upstream release',()=>{
 const c=noStops(300,'nil');c.places.check.cap=23;c.places.check.limit=0
 let s=new Simulation(c);s.run(100);assert.equal(s.places.check.here,23);assert.equal(s.places.nil.here,277);verify(s)
})
test('Parking fills and releases only as groups depart',()=>{
 let c=noStops(18,'road');c.parking=1;c.parkShare=100;c.carLoad=6
 let s=new Simulation(c);s.run(20);assert.equal(s.parked,1);assert.equal(s.places.road.here,12)
 s.run(6000);assert.equal(s.parked,0);assert.equal(s.done,18)
})
test('Zero buses, later dispatch and preserved passengers',()=>{
 let c=noStops(123);c.buses=0;let s=new Simulation(c);s.run(65);assert.equal(s.places.nil.here,123)
 s.cfg.buses=180;s.run(1400);assert.equal(s.done,123)
})
test('Toilet occupancy and waits with only two stalls',()=>{
 const c=noStops(10,'pamba');c.services.wc.chance=100;c.places.pamba.units.wc=2
 const s=new Simulation(c);s.step()
 let wc=s.places.pamba.stops.wc;assert.equal(wc.q.n,8);assert.equal(wc.using,2);s.run(20);assert.equal(wc.served,10);verify(s)
})
test('Matching seeds reproduce the same history',()=>{
 const a=new Simulation(preset('quiet')),b=new Simulation(preset('quiet'))
 a.run(150);b.run(150);assert.deepEqual(a.history,b.history)
})
test('Bookings roll at midnight and closed quotas retain every person',()=>{
 const c=preset('empty');c.demand=600;c.forest=0;c.sathram=0;c.spot=100;c.spotLimit=0;c.profile='flat'
 const s=new Simulation(c);s.run(1440)
 // Spot applicants now travel from Laha to Nilakkal before joining the queue.
 assert(s.spotQ.n>0&&s.spotQ.n<600)
 assert.equal(s.spotQ.n+s.places.road.here+s.places.road.onLink,600)
 assert.equal(s.spotQ.n,s.places.nil.here);verify(s)
 s.run(90);assert.equal(s.spotQ.n,600);verify(s)
 s.cfg.spotLimit=25;s.run(1);assert.equal(s.spotQ.n,575);s.run(989);verify(s);assert.equal(s.minute,0);assert.equal(s.spotQ.n,575);s.run(1);assert.equal(s.spotQ.n,550)
})
test('Normal, peak and wet-weather waves end with no one left behind',()=>{
 for(const m of ['mandala','surge','rain']){
  const c=preset(m);assert(teamCount(c)<=c.pool)
  const s=new Simulation(c);s.run(1440);verify(s)
  assert.equal(s.total,s.initial+c.demand)
  console.log(m,'at 24h',s.done,'departed,',s.peakQ,'peak waiting')
  s.run(8640);verify(s);assert(s.complete);assert.equal(s.parked,0);assert.equal(s.waitTotal,s.delayMinutes)
 }
})
