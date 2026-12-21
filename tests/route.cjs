'use strict'
// Run with Node 20+ from the project root. No browser or test libraries needed.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const source=['model','outlook','precinct','camera','hubs','network','settings'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
const mock={structuredClone,performance,window:{matchMedia:()=>({matches:false})},$:()=>({style:{}})}
const context=vm.createContext(mock)
const api=vm.runInContext(source+`
let lastMove=0,bufferDirty=false
function dimensions(width,height){
 viewport={width,height,dpr:1,x:width/2,y:height/2,fit:Math.min(width/1212,height/884)}
}
function flyMatch(x,y,z){
 flyTo(x,y,z)
 if(!flight)return camera
 const {start,duration}=flight
 for(let i=0;i<=20;i++) {
  animateCamera(start+duration*i/20)
  if(!Number.isFinite(camera.x+camera.y+camera.zoom)||camera.zoom<1||camera.zoom>64)throw Error('Invalid camera')
 }
 animateCamera(start+duration+2)
 return camera
}
;({Simulation,CrowdOutlook,sampleLoad,copyRun,ids,preset,admitHours,timeStatus,parseHours,xy,edges,loc,sites,hubMarks,sitePoint,dimensions,projectScreen,worldPoint,anchoredView,setCamera,boundedView,flyMatch,sanitizeSettings})
`,context)
const {Simulation,CrowdOutlook,ids,preset,admitHours,timeStatus}=api
function test(name,check){check();console.log('PASS',name)}
function near(x,y){assert(Math.abs(x-y)<1e-6,x+' differs from '+y)}
function comparePosition(actual,expected){
 near(actual[0],expected[0]);near(actual[1],expected[1])
}
function simple(k,n){
 const c=preset('empty')
 c.places[k].initial=n
 for(const f of Object.values(c.services))f.chance=0
 return c
}
test('Every route leg connects to the same point used by its labels and people',()=>{
 assert.equal(ids.length,30)
 for(const k of ids){
  const target=api.loc[k][2]
  if(!target)continue
  const path=api.edges[k]
  comparePosition(path.at(0),api.xy[k]);comparePosition(path.at(1),api.xy[target])
 }
 comparePosition(api.edges.alt.at(1),api.xy.up)
 for(const [k,entries] of Object.entries(api.hubMarks))
  for(const [key,point] of Object.entries(entries))comparePosition(api.sitePoint(k,point),api.xy[key])
})
test('All stops and every path midpoint can be centred at 64x in wide and narrow views',()=>{
 for(const size of [[1150,660],[390,420]]){
  api.dimensions(...size)
  for(const p of [...Object.values(api.xy),...Object.values(api.edges).map(e=>e.at(.5))]){
   const view=api.flyMatch(p[0],p[1],100)
   assert.equal(view.zoom,64)
   comparePosition(api.projectScreen(...p),[size[0]/2,size[1]/2])
   comparePosition(api.worldPoint(...api.projectScreen(...p)),p)
  }
  assert.equal(api.flyMatch(0,0,0).zoom,1)
  comparePosition(api.projectScreen(954,518),[size[0]/2,size[1]/2])
 }
})
test('Pinch and wheel anchors stay in place and pan is bounded',()=>{
 api.dimensions(1200,900)
 for(const p of Object.values(api.xy)){
  api.setCamera(api.boundedView(954,518,1))
  const [x,y]=api.projectScreen(...p)
  for(const z of [1.2,3,15,36,64,4,1]){
   api.setCamera(api.anchoredView(p,x,y,z))
   comparePosition(api.projectScreen(...p),[x,y])
  }
 }
 const edge=api.boundedView(1e9,-1e9,64)
 assert.equal(edge.x,1560);assert.equal(edge.y,76)
})
test('The seasonal windows include opening minutes and exclude closing minutes',()=>{
 const c=preset()
 for(const [k,start,end] of [['steps',180,780],['steps',900,1380],['darshan',900,1380],['sath',420,720],['koyi',360,1020],['azh',420,870],['mukku',420,900],['spot',0,1140],['meal',390,660],['meal',720,900],['meal',1110,1380]]){
  assert(!admitHours(k,(start+1439)%1440,c),k);assert(admitHours(k,start,c),k)
  assert(admitHours(k,end-1,c),k);assert(!admitHours(k,end,c),k)
 }
 assert.equal(timeStatus('steps',779,c).delta,1)
 assert.equal(timeStatus('spot',1435,c).delta,5)
 assert.equal(timeStatus('pamba',444,c).text,'No timed limit')
})
test('Custom windows support overnight service and reject invalid times',()=>{
 const c=preset()
 c.hours.pamba='22:00-04:00, 10:00-11:00'
 for(const m of [1320,1439,0,239,600,659])assert(admitHours('pamba',m,c))
 for(const m of [240,599,660,1319])assert(!admitHours('pamba',m,c))
 assert.equal(timeStatus('pamba',1439,c).delta,241)
 for(const v of ['25:00-12:00','07:64-13:00','10:00-10:00','25','???','23:00-24:01'])assert.equal(api.parseHours(v),null)
 c.hours.pamba='closed';assert(!admitHours('pamba',333,c))
 c.hours.pamba='all';assert(admitHours('pamba',333,c))
 c.hours.steps='08:00-18:00';assert(!admitHours('darshan',360,c))
})
test('Phased gates, a manual hold and closure preserve all waiting people',()=>{
 const c=simple('pamba',100)
 Object.assign(c.places.pamba,{limit:10,release:2,hold:3})
 const run=new Simulation(c)
 run.run(2);assert.equal(run.places.pamba.passed,20)
 run.run(3);assert.equal(run.places.pamba.passed,20)
 run.step();assert.equal(run.places.pamba.passed,30)
 run.places.pamba.holdUntil=run.t+15;run.run(15);assert.equal(run.places.pamba.here,70)
 run.step();assert.equal(run.places.pamba.here,60)
 run.cfg.hours.pamba='closed';run.run(30);assert.equal(run.places.pamba.here,60)
})
test('Evening spot bookings wait at Nilakkal until midnight and respect the rate',()=>{
 const c=simple('nil',0)
 c.start=1130;c.spot=100;c.parking=1000;c.spotRate=7;c.demand=1440;c.profile='flat';c.forest=c.sathram=0
 const run=new Simulation(c);run.run(310)
 assert.equal(run.minute,0);assert.equal(run.spot,0);assert(run.spotQ.n>200)
 assert.equal(run.places.nil.here,run.spotQ.n)
 run.step();assert.equal(run.spot,7)
})
test('A blocked queue is distinguished from a full place and from a moving queue',()=>{
 const c=simple('nil',60);c.buses=0
 const run=new Simulation(c),pred=new CrowdOutlook()
 pred.update(run);assert.equal(pred.rows.nil.stall.t,5);assert.equal(pred.rows.nil.level,0)
 run.cfg=structuredClone(run.cfg);run.cfg.buses=180;pred.update(run)
 assert.equal(pred.rows.nil.stall,null)
 run.cfg=structuredClone(run.cfg);run.cfg.places.nil.cap=50;pred.update(run)
 assert.equal(pred.rows.nil.present,3)
})
test('Forecast matches each minute of an independent run without mutating the current state',()=>{
 const c=preset('midday'),run=new Simulation(c),ref=new Simulation(c),pred=new CrowdOutlook()
 for(const advance of [0,12,19,65,30]){
  run.run(advance);ref.run(advance)
  const previous=JSON.stringify(run.row())
  pred.update(run);assert.equal(JSON.stringify(run.row()),previous)
  assert.deepEqual(run.row(),ref.row())
  const future=api.copyRun(ref)
  for(let i=0;i<=30;i++){
   for(const k of ids){
    const point=pred.rows[k].series[i]
    assert.equal(point.n,future.places[k].here,k)
    assert.equal(point.q,future.waiters(future.places[k]),k)
   }
   future.step()
  }
 }
})
test('Midday scenario predicts the gate closure, upstream backlog and reopening',()=>{
 const run=new Simulation(preset('midday')),pred=new CrowdOutlook()
 pred.update(run)
 const a=pred.rows.steps
 assert.equal(a.present,0);assert.equal(a.first.t,23);assert.equal(a.level,3);assert.equal(a.event.t,28)
 run.run(15);pred.update(run);assert.equal(pred.rows.steps.level,3)
 run.run(12);assert(run.places.steps.here<1700)
 run.step();assert.equal(run.places.steps.here,1700)
 run.run(7);assert(run.paths.hall.stopped>0);assert.equal(run.places.steps.here,1700);assert.equal(run.places.steps.sent,0)
 run.run(100);assert.equal(run.minute,900);assert(run.places.hall.here>=7900)
 run.step();assert(run.places.steps.sent>0)
})
test('Forecast invalidation covers added people, settings, horizon changes and the end of a run',()=>{
 const run=new Simulation(preset('empty')),pred=new CrowdOutlook()
 pred.update(run);assert.equal(pred.alerts.length,0)
 run.add('hall',8001,true);run.external+=8001;run.record();pred.update(run)
 assert.equal(pred.rows.hall.present,3)
 pred.minutes=60;pred.update(run);assert.equal(pred.rows.hall.series.length,61)
 pred.minutes=15;pred.update(run);assert.equal(pred.rows.hall.series.length,16)
 run.run(10080);pred.update(run);assert.equal(pred.alerts.length,0)
})
test('Old scenarios load with split forest legs and editable hours',()=>{
 const old=preset()
 delete old.hours;delete old.spotRate;delete old.paths;delete old.altMinutes
 for(const k of ids){delete old.places[k].release;delete old.places[k].hold}
 delete old.places.koyi;delete old.places.mukku
 old.places.perur.minutes=87;old.places.inchi.minutes=166
 const restored=api.sanitizeSettings(old)
 assert.equal(restored.places.koyi.minutes+restored.places.perur.minutes,87)
 assert.equal(restored.places.mukku.minutes+restored.places.inchi.minutes,166)
 assert.equal(restored.hours.ghat,'')
 assert.equal(Object.keys(restored.paths).length,26)
 assert.equal(restored.altMinutes,4)
 const invalid=structuredClone(restored)
 invalid.paths.sath.lanes=0
 assert.throws(()=>api.sanitizeSettings(invalid))
 invalid.paths.sath.lanes=3;invalid.paths.alt.metres=0
 assert.throws(()=>api.sanitizeSettings(invalid))
 restored.hours.ghat='06:00-16:00';assert.equal(api.sanitizeSettings(restored).hours.ghat,'06:00-16:00')
 restored.hours.ghat='bad';assert.throws(()=>api.sanitizeSettings(restored))
})
