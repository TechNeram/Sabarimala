'use strict'
const assert=require('node:assert/strict')
const {liveStops,scheduleAt,istNow,readDistrict,reportView,currentRegulation,seriesFor,readObservations}=require('../src/live-data.js')
const {routeStamp,parseWait,parseWaypoint,assembleRoute}=require('../tools/district-route.cjs')
const {update}=require('../tools/publish-readings.cjs')
const minute=60000
const now=Date.parse('2026-12-21T16:05:20.000Z')
const meta='LIVE · UPDATED 21 DEC 2026, 9:35 PM'
const fixture={
 meta,
 headings:['Morning Darshan\n03:00 AM – 01:00 PM','Evening Darshan\n03:00 PM – 11:00 PM'],
 summary:'Queue movement at Sannidhanam Nadappanthal · Updated 9:35 PM\nMODERATE\n45MINUTES WAITING · PAMPA\n110MINUTES WAITING · SANNIDHANAM\nQueue Segment Flow',
 busText:'KSRTC buses at Pamba · live, last hour: 5 buses reached Pamba (1,930 pilgrims), 5 left · 21 Dec 2026 total: 158 buses, 86,173 pilgrims',
 cards:Object.entries(liveStops).map(([k,name],i)=>{
  const estimated=['neeli','appa'].includes(k)
  const wait=['30 min','45 min','30 min','0–10 min','0–10 min','1 h','1 h 20 min','1 h 40 min','1 h 50 min'][i]
  const status=estimated?'Free flow':'Busy'
  const age=i===1||i===2?47:1
  return {label:name+', '+status,text:[status.toUpperCase(),name,k==='nil'?'Spot booking wait':estimated?'Est. wait':'Queue wait',
   wait,'Medical','0',k==='nil'?'Queue here · Held for crowd control':'Queue here · Moving slowly',
   'Weather 27°C · Fog · Rain 0 mm',estimated?'':'Reported by the control room '+age+' min ago',meta].join('\n')}
 })
}
const feed=assembleRoute(fixture,now)
module.exports={now,feed,fixture}
if(require.main===module){
 const midnight=Date.parse('2026-12-21T18:30:00Z')
 assert.equal(istNow(midnight-1).clock,'23:59:59')
 assert.equal(istNow(midnight-1).date,'2026-12-21')
 assert.equal(istNow(midnight).clock,'00:00:00')
 assert.equal(istNow(midnight).date,'2026-12-22')
 assert.equal(istNow(midnight).minute,0)
 assert.equal(istNow(midnight+30000).fraction,.5)
 assert.equal(routeStamp('Live · updated 22 Dec 2026, 12:00 AM'),new Date(midnight).toISOString())
 assert.throws(()=>routeStamp('Live · updated 31 Feb 2026, 12:00 PM'))
 assert.deepEqual(feed.darshan,[[180,780],[900,1380]])
 assert.deepEqual(scheduleAt(feed.darshan,180),{inWindow:true,at:780,remaining:600})
 assert.deepEqual(scheduleAt(feed.darshan,780),{inWindow:false,at:900,remaining:120})
 assert.deepEqual(scheduleAt(feed.darshan,1439),{inWindow:false,at:180,remaining:181})
 assert.throws(()=>readDistrict({...feed,darshan:[[0,302],[290,408]]},now))
 assert.equal(feed.queueClock,'21:35')
 assert.equal(feed.temple,110)
 assert.equal(feed.points.temple.wait[0],110)
 assert.deepEqual(feed.points.neeli.wait,[0,10])
 assert.deepEqual(feed.points.nil.weather,{degrees:27,sky:'Fog',rain:0})
 assert.equal(feed.buses.day,'2026-12-21')
 assert.equal(feed.buses.passengers,1930)
 assert.equal(parseWait('1 h 60 min'),null)
 assert.equal(parseWait('5-10 min',false),null)
 assert.deepEqual(parseWait('0 min'),[0,0])
 assert.equal(parseWaypoint({...fixture.cards[1],text:fixture.cards[0].text},feed.sourceAt),null)
 const v=reportView(readDistrict(feed,now),now)
 assert.deepEqual(v.counts,{reports:5,old:2,estimates:2,unknown:0})
 assert.equal(v.rows.pamba.minutes,47)
 const plan=currentRegulation(v,15,now)
 assert.deepEqual(plan.nil,{flow:'held',end:59})
 assert.equal(plan.temple.flow,'slow')
 assert(!plan.neeli&&!plan.pamba)
 const expired=reportView(feed,now+45*minute)
 assert.equal(expired.buses,null)
 assert.equal(expired.darshan,null)
 assert.equal(reportView(feed,now-500000).counts.reports,0)
 assert.equal(expired.counts.old,9)
 assert.deepEqual(currentRegulation(expired,60,now+45*minute),{})
 const old={checkedAt:new Date(midnight+minute).toISOString(),queueClock:'23:54',nil:null,pamba:32,temple:70}
 const legacy=reportView(readDistrict(old,midnight+minute),midnight+minute)
 assert.equal(legacy.age,7)
 assert.equal(legacy.rows.pamba.usable,false)
 assert.equal(legacy.rows.nil,undefined)
 assert.equal(legacy.counts.unknown,9)
 assert.throws(()=>readDistrict({...feed,points:{nil:{...feed.points.nil,level:'<svg>'}}},now))
 assert.throws(()=>readDistrict({...feed,points:{nil:{...feed.points.nil,wait:[-1,-1]}}},now))
 assert.throws(()=>readDistrict(feed,now-3*minute))
 const {current,history}=update({...feed,rawText:'remove'},null,[],now)
 assert(!current.rawText)
 assert.equal(history.length,1)
 assert.equal(seriesFor(history,'mar')[0][0],60)
 assert.equal(seriesFor(history,'pamba').length,0)
 assert.equal(seriesFor(history,'neeli').length,0)
 assert.deepEqual(update(feed,current,history,now+minute).history,history)
 assert.equal(readObservations(history,now+1440*minute).length,0)
 assert.deepEqual(update({...old,checkedAt:feed.checkedAt},current,history,now).current,current)
 assert.deepEqual(readObservations([{},null,{time:feed.sourceAt,stops:{nil:[45,'oops','busy','held']}}],now),[])
 console.log('District route, IST midnight, age, regulation, validation, fallback and history passed')
}
