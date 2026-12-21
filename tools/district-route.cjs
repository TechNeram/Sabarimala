'use strict'
// Only collect the public, rendered route and the labels on its nine buttons.
// Never publish HTML, advisories, contact details or text supplied by visitors.
const {districtPortal,parsePortalText}=require('../src/queue-data.js')
const {liveStops,routeKeys,liveSkies,readDistrict,cleanBuses,cleanDarshan}=require('../src/live-data.js')
const monthNames='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')
const flat=s=>s.replace(/\s+/g,' ').trim()
const normalName=s=>s.toLowerCase().replace('pampa','pamba').replace(/[^a-z]/g,'')
const checkpoint=s=>routeKeys.find(k=>normalName(liveStops[k])===normalName(s))
function calendar(day,month,year){
 const m=monthNames.indexOf(month.slice(0,3).toLowerCase())
 if(m<0)return null
 const date=new Date(Date.UTC(+year,m,+day))
 if(date.getUTCDate()!==Number(day)||date.getUTCFullYear()!==Number(year))return null
 return date.toISOString().slice(0,10)
}
function routeStamp(text){
 const parts=/updated\s+(\d{1,2})\s+([a-z]+)\s+(20\d\d),?\s+(0?[1-9]|1[0-2]):([0-5]\d)\s*([AP])\.?M/i.exec(flat(text))
 if(!parts)throw Error('Missing dashboard date')
 const [,day,month,year,h,m,ap]=parts,date=calendar(day,month,year)
 if(!date)throw Error('Invalid dashboard date')
 const hour=Number(h)%12+(ap.toUpperCase()==='P'?12:0)
 return new Date(date+'T'+String(hour).padStart(2,'0')+':'+m+':00+05:30').toISOString()
}
function reportStamp(text,stamp){
 const relative=/reported by the control room\s+([^\n]+)/i.exec(text)?.[1].trim()
 if(!relative)return null
 let mins=0
 if(!/^(just now|now|a moment ago)$/i.test(relative)){
  const m=/^(?:(\d{1,3})\s*(?:hours?|hrs?|h)\s*)?(?:(\d{1,3})\s*(?:minutes?|mins?|m)\s*)?ago$/i.exec(relative)
  if(!m||(!m[1]&&!m[2]))return null
  mins=60*Number(m[1]||0)+Number(m[2]||0)
 }
 // Relative ages belong to this version of the map, not the fetch time.
 return new Date(Date.parse(stamp)-mins*60000).toISOString()
}
function duration(value){
 if(!value)return null
 const mins=/^(?:(\d{1,2})\s*(?:h|hours?|hrs?)\s*)?(?:(\d{1,4})\s*(?:min|m|minutes?|mins?))?$/i.exec(value)
 if(!mins||(!mins[1]&&!mins[2]))return null
 const n=60*Number(mins[1]||0)+Number(mins[2]||0)
 if(n>1440||mins[1]&&Number(mins[2])>=60)return null
 return n
}
function parseWait(text,estimate){
 const range=text?.split(/\s*[–—-]\s*/)
 if(!range||!text||range.length>(estimate?2:1))return null
 if(range.length===2&&/^\d+$/.test(range[0])&&/min/i.test(range[1]))range[0]+=' min'
 const lo=duration(range[0]),hi=duration(range.at(-1))
 return lo===null||hi===null||hi<lo?null:[lo,hi]
}
function parseWaypoint({label,text},sourceAt){
 const lines=text.split(/\r?\n/).map(flat).filter(Boolean)
 const [name,status]=label.split(',').map(flat)
 const k=checkpoint(name)
 if(!k||k!==checkpoint(lines[1])||status?.toLowerCase()!==lines[0].toLowerCase())return null
 const level=({'busy':'busy','free flow':'free','crowded':'crowded'})[status.toLowerCase()]||'unknown'
 if(/live\s*·\s*updated/i.test(text)&&routeStamp(text)!==sourceAt)return null
 const j=lines.findIndex(s=>/^(?:Spot booking wait|Queue wait|Est\.? wait|Estimated wait)$/i.test(s))
 const estimate=j>=0&&/^est/i.test(lines[j])
 const wait=level==='unknown'||j<0?null:parseWait(lines[j+1],estimate)
 const reportedAt=estimate||!wait?null:reportStamp(text,sourceAt)
 const kind=!wait?'none':estimate?'estimate':'report'
 const motion=lines.find(s=>/^queue here/i.test(s))||''
 const flow=/held|paused|stopped/i.test(motion)?'held':/slow/i.test(motion)?'slow':/moving|free flow/i.test(motion)?'moving':'unknown'
 const card={level,wait,kind,flow,reportedAt}
 const forecast=lines.find(s=>/^Weather\s/i.test(s))
 const deg=/^Weather\s+(-?\d{1,2}(?:\.\d+)?)\s*°C/i.exec(forecast||'')
 if(deg&&+deg[1]>=-10&&+deg[1]<=60){
  const sky=liveSkies.find(s=>forecast.split('·').some(term=>term.trim().toLowerCase()===s.toLowerCase()))||null
  const mm=/\brain\s*:?\s*(\d+(?:\.\d+)?)\s*mm\b/i.exec(forecast)
  card.weather={degrees:+deg[1],sky,rain:mm&&+mm[1]<=2000?+mm[1]:null}
 }
 return {k,card}
}
function parseBuses(text){
 const n=s=>Number(s.replaceAll(',',''))
 const line=flat(text)
 const r=/last hour:\s*([\d,]+) bus(?:es)? reached Pam[pb]a\s*\(([\d,]+) pilgrims?\),\s*([\d,]+) left/i.exec(line)
 if(!r)return null
 const bus={arrived:n(r[1]),passengers:n(r[2]),left:n(r[3]),day:null}
 const day=/(\d{1,2}) ([a-z]+) (20\d\d) total:\s*([\d,]+) bus(?:es)?,\s*([\d,]+) pilgrims?/i.exec(line)
 if(day)Object.assign(bus,{day:calendar(day[1],day[2],day[3]),totalBuses:n(day[4]),totalPassengers:n(day[5])})
 try{return cleanBuses(bus)}catch{return null}
}
function parseDarshan(headings){
 if(!Array.isArray(headings))return null
 const minutes=(h,m,period)=>(+h%12+(period.toUpperCase()==='P'?12:0))*60+Number(m)
 const windows=[]
 for(const label of ['Morning','Evening']){
  const text=headings.map(flat).find(h=>h.toLowerCase().startsWith(label.toLowerCase()+' darshan '))
  const pair=/Darshan\s+(0?[1-9]|1[0-2]):([0-5]\d)\s*([AP])M\s*[–—-]\s*(0?[1-9]|1[0-2]):([0-5]\d)\s*([AP])M$/i.exec(text||'')
  if(!pair)return null
  windows.push([minutes(...pair.slice(1,4)),minutes(...pair.slice(4))])
 }
 try{return cleanDarshan(windows)}catch{return null}
}
function assembleRoute({meta,cards,busText,summary,headings},now=Date.now()){
 const sourceAt=routeStamp(meta),points={}
 for(const item of cards){
  const row=parseWaypoint(item,sourceAt)
  if(row&&!points[row.k])points[row.k]=row.card
 }
 if(!Object.values(points).some(row=>row.wait))throw Error('No readable route waits')
 const feed=readDistrict({schema:2,checkedAt:new Date(now).toISOString(),sourceAt,points,buses:parseBuses(busText),darshan:parseDarshan(headings)},now)
 // Preserve the old three-stop format for clients on an earlier build.
 try{
  const old=parsePortalText(summary,now)
  if(points.nil?.kind==='report')old.nil=points.nil.wait[0]
  Object.assign(feed,old)
 }catch{}
 return feed
}
async function renderRoute(page){
 const response=await page.goto(districtPortal+'#routes',{waitUntil:'domcontentloaded',timeout:25000})
 if(!response?.ok()||new URL(page.url()).origin!==new URL(districtPortal).origin)throw Error('District page unavailable')
 const stops=page.locator('#routeMap [role="button"][aria-label]')
 await stops.first().waitFor({state:'visible',timeout:16000})
 const meta=await page.locator('#routeMeta').innerText({timeout:5000})
 const labels=await stops.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-label')))
 const cards=[]
 for(const label of labels.slice(0,25)){
  if(!checkpoint(label.split(',')[0]))continue
  try{
   await page.locator('#routeMap').getByRole('button',{name:label,exact:true}).click({timeout:2400})
   const detail=page.locator('#detail')
   await detail.getByRole('heading',{name:label.split(',')[0].trim(),exact:true}).waitFor({state:'visible',timeout:1600})
   cards.push({label,text:await detail.innerText({timeout:1200})})
  }catch{} // A missing card is a gap, never a zero or another stop's wait.
 }
 const busText=await page.locator('#routeBus').innerText({timeout:1200}).catch(()=>'')
 const summary=await page.locator('#live').innerText({timeout:1200}).catch(()=>'')
 const headings=await page.locator('#pooja h4').allInnerTexts().catch(()=>[])
 const end=await page.locator('#routeMeta').innerText({timeout:2000})
 if(meta!==end)throw Error('Dashboard changed during sampling')
 return assembleRoute({meta,cards,busText,summary,headings})
}
async function collectRoute(){
 const {chromium}=require('playwright-core')
 const browser=await chromium.launch({headless:true,channel:'chrome',timeout:16000})
 try{
  const page=await browser.newPage({timezoneId:'Asia/Kolkata',locale:'en-IN',viewport:{width:1050,height:900},serviceWorkers:'block'})
  await page.route('**/*',r=>{
   const req=r.request()
   if(['image','font','media'].includes(req.resourceType())||new URL(req.url()).origin!==new URL(districtPortal).origin)return r.abort()
   return r.continue()
  })
  return await renderRoute(page)
 }finally{await browser.close()}
}
module.exports={parseDarshan,routeStamp,parseWaypoint,parseBuses,parseWait,assembleRoute,renderRoute,collectRoute}
