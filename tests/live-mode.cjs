// No network or browser needed. Use the real model, fetching, weather, clock
// and report code with a minimal substitute for the map and browser controls.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {feed,now,fixture}=require('./live-data.cjs')
const {liveServer}=require('../tools/live-server.cjs')
const {update}=require('../tools/publish-readings.cjs')
const src=['model','queue-data','live-data','weather','history','queue-ui','live','live-map']
 .map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n')
const test=new Function('assert','feed','now','fixture','update','window',src+`
const geo={pamba:[9.4,77.06],temple:[9.43,77.08],erum:[9.47,76.84],sath:[9.51,77.09]}
const nothing=()=>{}
const document={hidden:false,addEventListener:nothing},elements={}
const $=id=>elements[id]??={dataset:{},style:{},querySelector:()=>null}
const dialog={open:false},language='en',ic=()=>'',but=ic,iconButton=ic,note=x=>x,tr=x=>x,fmt=String,translate=String
const durationText=n=>n+' minutes',tabular=(titles,rows)=>JSON.stringify(rows)
const mountain={},outlook={invalidate:nothing},routeFrame={x:2,y:3},boundedView=(x,y,zoom)=>({x,y,zoom})
const resize=nothing,draw=nothing,activeButtons=nothing,mountainControls=nothing,invalidate=nothing
const sideDraw=()=>{if(live.active)updateLiveUI()}
let cfg=preset('empty'),sim=new Simulation(cfg),current='ghat',detail=true,frac=.32,focusTrace=1,recording=[1,2]
let running=false,flight=null,guards=true,heat=true,labelsOn=false,peopleOn=false,routeOn=true
let camera={x:6,y:11,zoom:20},baseTime=0,bufferDirty=false
function fetch(url){
 requests++
 if(offline)return Promise.reject(Error('offline'))
 const weather=url.includes('open-meteo')
 if(!weather)calls++
 return Promise.resolve({ok:true,json:async()=>weather?forecast:url.includes('history')?archive:response})
}
let response=feed,calls=0,requests=0,offline=false,time=now
const archive=update(feed,null,[],now).history
const hours=Array.from({length:96},(_,h)=>new Date(Date.UTC(2026,11,21,h)).toISOString().slice(0,16))
const forecast=Object.values(geo).map(([latitude,longitude],i)=>({
 latitude,longitude,utc_offset_seconds:19800,hourly_units:{rain:'mm',showers:'mm'},
 hourly:{time:hours,rain:hours.map((_,h)=>i+h/100),showers:hours.map(()=>0)}
}))
const settle=()=>new Promise(resolve=>setImmediate(resolve))
return async function(){
 const original=sim
 const clock=Date.now
 Date.now=()=>time
 try{
  startDistrict()
  tickDistrict(now)
  tickDistrict(now+120000)
  await settle()
  assert.equal(live.active,false)
  assert.equal(sim,original)
  assert.equal(sim.t,0)
  assert.equal(requests,0)
  assert.equal($('districtInfo').hidden,true)
  assert.equal($('routeToggle').dataset.do,'showLive')
  if(window.checkStartOnly)return
  useDistrict(true)
  await settle()
  assert.equal(live.active,true)
  assert.equal($('districtInfo').hidden,false)
  assert.equal($('routeToggle').dataset.do,'showModel')
  assert.equal(sim.minute,1295)
  assert.equal($('istTime').textContent,'21:35:20 IST')
  assert.equal(calls,1)
  assert.equal(Object.keys(live.view.rows).length,9)
  assert.equal(sim.cfg.hours.darshan,'03:00-13:00, 15:00-23:00')
  assert.equal(sim.regulation.nil.flow,'held')
  assert.equal(districtMotion(sim,'pamba'),'')
  assert.equal(rainRate(sim.cfg.weather,sim.t,'pamba'),.22)
  assert($('side').innerHTML.includes('110 min'))
  assert(!$('side').innerHTML.includes('45 min'))
  time+=40000
  tickDistrict(time)
  assert.equal(sim.minute,1296)
  assert.equal(frac,0)
  assert.equal(sim.paths.mar.factor,walkwayWeather(sim,'mar').factor*.75)
  assert.equal(calls,1)
  time+=20000
  tickDistrict(time)
  await settle()
  assert.equal(calls,2)
  dialog.open=true;live.panel=true
  await refreshQueue()
  assert($('readings').innerHTML.includes('24 hours'))
  $('queuePaste').value=fixture.summary
  pasteQueue()
  assert($('readings').innerHTML.includes('unverified'))
  assert.equal(live.snapshot.schema,2)
  live.panel=false;live.paste=null
  time+=2*60000
  tickDistrict(time)
  assert.equal(sim.minute,1296)
  dialog.open=false
  tickDistrict(time)
  await settle()
  assert.equal(sim.minute,1298)
  response={...feed,sourceAt:new Date(now-10*60000).toISOString(),points:{neeli:feed.points.neeli}}
  await refreshQueue()
  assert.equal(live.snapshot.sourceAt,feed.sourceAt)
  offline=true
  document.hidden=true
  const before=calls
  time=now+44*60000
  tickDistrict(time)
  assert.equal(live.view.rows.temple.stale,true)
  assert.equal(calls,before)
  document.hidden=false
  time=Date.parse('2026-12-21T18:29:59.999Z')
  tickDistrict(time)
  await settle()
  assert.equal(sim.minute,1439)
  assert(live.error&&live.view.expired)
  assert(!sim.cfg.weather)
  assert.deepEqual(sim.regulation,{})
  time++
  tickDistrict(time)
  assert.equal(sim.minute,0)
  assert.equal($('istTime').textContent,'00:00:00 IST')
  assert($('istDate').textContent.includes('22 Dec'))
  time-=2*60000
  tickDistrict(time)
  assert.equal(sim.minute,1438)
  useDistrict(false)
  const count=requests
  tickDistrict(time+120000)
  assert.equal(requests,count)
  assert.equal($('districtInfo').hidden,true)
  assert.equal($('routeToggle').dataset.do,'showLive')
  assert.equal(sim,original)
  assert(!sim.cfg.weather&&!sim.regulation)
  assert.equal(sim.t,0)
  assert.equal(running,false)
  assert.equal(frac,.32)
  assert.deepEqual(camera,{x:6,y:11,zoom:20})
  assert(guards&&heat&&!peopleOn&&!labelsOn&&routeOn&&detail)
  assert.deepEqual(recording,[1,2])
  console.log('PASS opt-in IST clock, polling, weather alignment, stale reports, tab suspension, midnight, restored scenario')
 }finally{Date.now=clock}
}
`)
async function serverTest(){
 let time=now,calls=0
 const server=liveServer(async()=>{calls++;return feed},()=>time)
 const get=(url,host='127.0.0.1:8765')=>new Promise(resolve=>{
  const response={writeHead(status){this.status=status},end(body){resolve({status:this.status,body})}}
  server.emit('request',{url,method:'GET',headers:{host}},response)
 })
 const [a,b]=await Promise.all([get('/waits.json?minute=1'),get('/history.json')])
 assert.equal(calls,1)
 assert.equal(JSON.parse(a.body).points.nil.wait[0],30)
 assert.equal(JSON.parse(b.body).length,1)
 assert.equal((await get('/.git')).status,404)
 assert.equal((await get('/waits.json','example.com:8765')).status,403)
 time+=119999
 await get('/waits.json')
 assert.equal(calls,1)
 time++
 await get('/waits.json')
 assert.equal(calls,2)
 console.log('PASS preview serves only its build and reports, two-minute shared collection')
}
async function run(){
 const hosted={origin:'https://techneram.github.io',pathname:'/Sabarimala/'}
 for(const location of [
  {...hosted,search:'?live'},
  {...hosted,pathname:'/Sabarimala/index.html'},
  {origin:'http://127.0.0.1:8765',pathname:'/'},
  {origin:'null',protocol:'file:'}
 ])await test(assert,feed,now,fixture,update,{location,checkStartOnly:true})()
 console.log('PASS simulator first on GitHub Pages, old live links, preview server and local files, no live requests')
 await test(assert,feed,now,fixture,update,{location:hosted})()
 await serverTest()
}
run().catch(err=>{console.error(err);process.exitCode=1})
