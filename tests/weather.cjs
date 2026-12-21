'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const code=['model','outlook','journey','planning','weather','settings'].map(k=>fs.readFileSync('src/'+k+'.js','utf8')).join('\n')
const {Simulation,preset,pathKeys,zoneFor,rainRate,walkwayWeather,rainTrial,forecastRain,rainFactor,forecastURL,sanitizeSettings,geo,JourneyTrial}=new Function(code+`
const geo={pamba:[9.4,77.06],temple:[9.43,77.08],erum:[9.47,76.84],sath:[9.51,77.09]}
return {Simulation,preset,pathKeys,zoneFor,rainRate,walkwayWeather,rainTrial,forecastRain,rainFactor,forecastURL,sanitizeSettings,geo,JourneyTrial}`)()
assert.equal(new URL(forecastURL()).searchParams.get('timezone'),'Asia/Kolkata')
assert.equal(new URL(forecastURL()).searchParams.get('forecast_days'),'4')
assert.deepEqual(Object.keys(zoneFor).sort(),[...pathKeys].sort())
const manual={type:'manual',rate:12,start:2,duration:3,zone:'pamba'}
assert.equal(rainFactor(12),.73)
assert(rainFactor(0)===1&&rainFactor(50)<.73)
const c=preset('empty');c.weather={...manual};c.places.neeli.initial=1;c.places.mar.initial=1
for(const svc of Object.values(c.services))svc.chance=0
const sim=new Simulation(c)
sim.run(2)
const a=sim.traces.get(sim.starting.neeli),b=sim.traces.get(sim.starting.mar)
for(const ratio of [.73,.73,.73,1]){
 sim.step()
 assert(Math.abs((a.pos-a.prev)/a.mpm-ratio)<1e-8)
 assert(Math.abs((b.pos-b.prev)/b.mpm-1)<1e-8)
}
assert.equal(walkwayWeather(sim,'neeli').factor,1)
sim.addIncident('rain','all',5)
sim.cfg.weather={...manual,start:0,duration:60}
assert.equal(walkwayWeather(sim,'neeli').factor,.6)
console.log('PASS rain covers all 26 paths, affects current walkers only in the selected area and time, no double penalty')
const date=Date.UTC(2026,11,20),hours=Array.from({length:96},(_,h)=>new Date(date+3600000*h).toISOString().slice(0,16))
const input=Object.values(geo).map(([latitude,longitude],i)=>({latitude,longitude,utc_offset_seconds:19800,hourly_units:{rain:'mm',showers:'mm'},
 hourly:{time:hours,rain:hours.map((_,h)=>h+i),showers:hours.map(()=>.3)}}))
const fc=forecastRain(input,{t:30,minute:23*60+30},date)
assert.equal(fc.date,'2026-12-20T23:00')
assert.equal(rainRate(fc,29,'temple'),0)
assert.equal(rainRate(fc,30,'temple'),25.3)
assert.equal(rainRate(fc,59,'pamba'),24.3)
assert.equal(rainRate(fc,60,'pamba'),25.3)
assert.equal(rainRate(fc,1469,'pamba'),48.3)
assert.equal(rainRate(fc,1470,'temple'),0)
assert.equal(forecastRain(input,{t:0,minute:40},date).date,'2026-12-21T00:00')
// Late tonight, a start a few minutes in the past rolls to tomorrow.
// The last partial hour then needs the midnight stamp on the fourth day.
const late=forecastRain(input,{t:0,minute:23*60+40},date+18*3600000+20*60000)
assert.equal(late.date,'2026-12-21T23:00')
assert.equal(rainRate(late,1439,'pamba'),72.3)
const bad=structuredClone(input);bad[0].hourly.rain[30]=null
assert.throws(()=>forecastRain(bad,{t:0,minute:40},date))
assert.throws(()=>forecastRain(input.slice(1),{t:0,minute:40},date))
assert.deepEqual(sanitizeSettings({...c,weather:fc}).weather,fc)
assert.throws(()=>sanitizeSettings({...c,weather:{...manual,rate:-1}}))
assert.throws(()=>sanitizeSettings({...c,weather:{...fc,date:'<img>'}}))
assert.equal(sanitizeSettings(preset('empty'),preset('rain')).weather,undefined)
console.log('PASS forecast hour endings, day rollover, gaps, validation, settings round trip and older saves')
const s=preset('empty');s.places.neeli.initial=3000;s.places.neeli.limit=350;s.paths.neeli.lanes=2
const r=new Simulation(s),before=structuredClone(r)
function trial(w){const j=rainTrial(r,w);while(!j.finished)j.step();return j.report()}
const clear=trial(null),wet=trial({...manual,start:0,duration:60})
assert(wet.pressure.neeli>clear.pressure.neeli)
assert.deepEqual(structuredClone(r),before)
console.log('PASS same-crowd rain comparison increases upstream queue on a constrained path without modifying the run',clear.pressure.neeli,wet.pressure.neeli)
function trek(w){
 const conf=preset('empty')
 if(w)conf.weather=w
 const job=new JourneyTrial(new Simulation(conf),{origin:'pamba',minute:360,age:35,pace:100})
 while(!job.finished)job.step()
 return job.report()
}
const dryTrip=trek(null),wetTrip=trek({...manual,zone:'all',start:0,duration:1440})
assert(wetTrip.exit!==null&&wetTrip.moving>dryTrip.moving)
console.log('PASS personal trip movement reflects weather',dryTrip.moving,wetTrip.moving)
