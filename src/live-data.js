// This module is shared by the public dashboard collector and the page.
// The simulator clock may be accelerated. All report times are absolute UTC
// instants. Indian Standard Time has a fixed UTC+05:30 offset.
const liveStops={
 nil:'Nilakkal',pamba:'Pamba',ghat:'Ganapathi Temple',neeli:'Neelimala',appa:'Appachimedu',
 mar:'Marakkoottam',sara:'Saramkuthi',hall:'Nadappanthal',temple:'Sannidhanam'
}
const reportExpiry=45,minuteMs=60000,istOffset=330*minuteMs
const routeKeys=Object.keys(liveStops)
const liveLevels=['free','busy','crowded','unknown']
const liveFlows=['slow','held','moving','unknown']
const liveSkies=['Clear','Cloudy','Partly cloudy','Fog','Mist','Overcast','Rain','Light rain','Heavy rain','Drizzle','Thunderstorm','Sunny','Haze']
function istNow(ms=Date.now()){
 const iso=new Date(ms+istOffset).toISOString()
 return {date:iso.slice(0,10),clock:iso.slice(11,19),minute:Math.floor((ms+istOffset)/minuteMs)%1440,
  fraction:(ms%minuteMs)/minuteMs,epoch:Math.floor(ms/minuteMs)}
}
function requireReading(valid){
 if(!valid)throw Error('Invalid district reading')
}
function liveStamp(value,latest){
 const ms=Date.parse(value)
 requireReading(typeof value==='string'&&Number.isFinite(ms)&&new Date(ms).toISOString()===value&&ms<=latest+120000)
 return ms
}
const measure=(n,limit)=>Number.isInteger(n)&&n>=0&&n<=limit
function cleanRouteCard(row,source){
 requireReading(liveLevels.includes(row.level)&&liveFlows.includes(row.flow))
 requireReading(['report','estimate','summary','none'].includes(row.kind))
 const {level,flow,kind,reportedAt,wait}=row
 if(reportedAt!==null)liveStamp(reportedAt,source)
 if(kind==='none')requireReading(wait===null)
 else{
  requireReading(Array.isArray(wait)&&wait.length===2&&wait.every(n=>measure(n,1440)))
  requireReading(wait[0]<=wait[1]&&(kind==='estimate'||wait[0]===wait[1]))
 }
 const card={level,flow,kind,reportedAt,wait:wait?[...wait]:null}
 if(row.weather){
  const {degrees,sky,rain}=row.weather
  requireReading(Number.isFinite(degrees)&&degrees>=-10&&degrees<=60)
  requireReading(sky===null||liveSkies.includes(sky))
  requireReading(rain===null||Number.isFinite(rain)&&rain>=0&&rain<=2000)
  card.weather={degrees,sky,rain}
 }
 return card
}
function cleanDarshan(windows){
 if(windows==null)return null
 requireReading(Array.isArray(windows)&&windows.length===2)
 const result=windows.map(pair=>{
  requireReading(Array.isArray(pair)&&pair.length===2&&pair.every(n=>measure(n,1439))&&pair[0]<pair[1])
  return [...pair]
 })
 requireReading(result[0][1]<=result[1][0])
 return result
}
function scheduleAt(windows,minute){
 if(!windows)return null
 const slot=windows.find(([start,end])=>start<=minute&&minute<end)
 if(slot)return {inWindow:true,at:slot[1],remaining:slot[1]-minute}
 const next=windows.find(([start])=>minute<start)||windows[0]
 return {inWindow:false,at:next[0],remaining:(next[0]-minute+1440)%1440}
}
function cleanBuses(b){
 if(b==null)return null
 const {arrived,left,passengers,day,totalBuses,totalPassengers}=b
 requireReading(measure(arrived,10000)&&measure(left,10000)&&measure(passengers,500000))
 if(day!==null){
  requireReading(typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day)
  requireReading(measure(totalBuses,100000)&&measure(totalPassengers,2000000))
  return {arrived,left,passengers,day,totalBuses,totalPassengers}
 }
 return {arrived,left,passengers,day:null}
}
// An old summary reports a clock with no calendar date. Resolve to the
// preceding occurrence in IST only for ageing. Never treat it as an
// individual control-room report or attach its time to spot booking.
function readDistrict(data,now=Date.now()){
 if(data.schema===undefined){
  const check=typeof module!=='undefined'&&module.exports?require('./queue-data.js').checkQueueData:checkQueueData
  const q=check(data,now)
  const checked=Date.parse(q.checkedAt)
  const [h,m]=q.queueClock.split(':').map(Number)
  const age=(istNow(checked).minute-h*60-m+1440)%1440
  const sourceAt=new Date((Math.floor(checked/minuteMs)-age)*minuteMs).toISOString()
  const points={}
  for(const [k,value] of Object.entries({pamba:q.pamba,temple:q.temple,nil:q.nil})){
   if(value!==null)points[k]={kind:'summary',level:'unknown',flow:'unknown',wait:[value,value],reportedAt:null}
  }
  return {schema:1,checkedAt:q.checkedAt,sourceAt,points,buses:null}
 }
 requireReading(data.schema===2)
 const checked=liveStamp(data.checkedAt,now),source=liveStamp(data.sourceAt,checked)
 const points={}
 for(const k of routeKeys){
  if(data.points[k])points[k]=cleanRouteCard(data.points[k],source)
 }
 requireReading(Object.keys(points).length>0)
 return {schema:2,checkedAt:data.checkedAt,sourceAt:data.sourceAt,points,buses:cleanBuses(data.buses),darshan:cleanDarshan(data.darshan)}
}
function liveAge(stamp,now){
 return Math.max(0,Math.floor((now-Date.parse(stamp))/minuteMs))
}
function reportView(snapshot,now=Date.now()){
 const checked=snapshot?liveAge(snapshot.checkedAt,now):Infinity
 const age=snapshot?Math.max(checked,liveAge(snapshot.sourceAt,now)):Infinity
 const future=snapshot&&Date.parse(snapshot.checkedAt)>now+120000
 const expired=age>=reportExpiry||!!future
 const rows={},counts={reports:0,estimates:0,old:0,unknown:0}
 for(const k of routeKeys){
  const card=snapshot?.points[k]
  if(!card){counts.unknown++;continue}
  const minutes=card.reportedAt?Math.max(age,liveAge(card.reportedAt,now)):age
  const stale=expired||minutes>=reportExpiry
  const timed=card.kind==='report'&&!!card.reportedAt
  const usable=!stale&&timed
  rows[k]={...card,minutes,stale,timed,usable}
  if(stale)counts.old++
  else if(timed)counts.reports++
  else if(card.kind==='estimate')counts.estimates++
  else counts.unknown++
 }
 return {rows,counts,checked,age,expired,darshan:expired?null:snapshot?.darshan,buses:expired?null:snapshot?.buses}
}
// Only explicit movement notices affect the illustrative simulation.
// A wait is never interpreted as a headcount or added to another wait.
function currentRegulation(view,minute,now){
 const plan={}
 for(const [k,r] of Object.entries(view.rows)){
  if(!r.usable||!['held','slow'].includes(r.flow))continue
  const until=Math.floor((Date.parse(r.reportedAt)+reportExpiry*minuteMs)/minuteMs)-Math.floor(now/minuteMs)
  if(until>0)plan[k]={flow:r.flow,end:minute+until}
 }
 return plan
}
if(typeof module!=='undefined'&&module.exports)module.exports={liveStops,routeKeys,liveSkies,istNow,readDistrict,reportView,currentRegulation,cleanDarshan,scheduleAt,cleanBuses,cleanRouteCard}

// Compact 24-hour observation history. Only an actual change to the source
// cards creates a new point. A repeated fetch does not refresh an old sample.
function districtSample(feed){
 if(feed.schema!==2)return null
 const sample={time:feed.sourceAt,stops:{}}
 for(const k of routeKeys){
  const row=feed.points[k]
  if(!row?.wait||!row.reportedAt||row.kind!=='report'||liveAge(row.reportedAt,Date.parse(feed.sourceAt))>=reportExpiry)continue
  sample.stops[k]=[row.wait[0],row.reportedAt,row.level,row.flow]
 }
 return Object.keys(sample.stops).length?sample:null
}
function readObservations(items,now=Date.now()){
 if(!Array.isArray(items))return []
 const byTime=new Map()
 for(const sample of items.slice(-750)){
  try{
   const time=liveStamp(sample.time,now)
   if(time<=now-86400000)continue
   const stops={}
   for(const k of routeKeys){
    const row=sample.stops[k]
    if(!Array.isArray(row)||row.length!==4)continue
    const [wait,stamp,level,flow]=row
    if(!measure(wait,1440)||!liveLevels.includes(level)||!liveFlows.includes(flow))continue
    if(time-liveStamp(stamp,time)>=reportExpiry*minuteMs||Date.parse(stamp)<=now-86400000)continue
    stops[k]=[wait,stamp,level,flow]
   }
   if(Object.keys(stops).length)byTime.set(sample.time,{time:sample.time,stops})
  }catch{} // Skip malformed individual samples.
 }
 return [...byTime.values()].sort((a,b)=>a.time.localeCompare(b.time))
}
function seriesFor(history,key){
 const unique=new Map()
 for(const item of history){
  const row=item.stops[key]
  if(row)unique.set(row[1],row)
 }
 return [...unique.values()].sort((a,b)=>a[1].localeCompare(b[1]))
}
if(typeof module!=='undefined'&&module.exports)Object.assign(module.exports,{readObservations,districtSample,seriesFor})
