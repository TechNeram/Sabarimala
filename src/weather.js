// Open-Meteo stamps a total at the END of its hour. Request 4 IST calendar
// days to cover tomorrow's start, 24 hours, and a possible partial last hour.
function forecastURL(){
 const sites=Object.keys(rainZones).map(k=>geo[k])
 const point=i=>sites.map(p=>p[i].toFixed(5)).join(',')
 return 'https://api.open-meteo.com/v1/forecast?latitude='+point(0)+'&longitude='+point(1)+
  '&hourly=rain,showers&forecast_days=4&timezone=Asia%2FKolkata&precipitation_unit=mm'
}
function forecastRain(data,r,now=Date.now()){
 const zones=Object.keys(rainZones)
 if(!Array.isArray(data)||data.length!==zones.length)throw Error('Missing locations')
 const ist=new Date(now+330*60000)
 const midnight=Date.UTC(ist.getUTCFullYear(),ist.getUTCMonth(),ist.getUTCDate())
 const startHour=midnight+(r.minute<ist.getUTCHours()*60+ist.getUTCMinutes()?86400000:0)+Math.floor(r.minute/60)*3600000
 const stamp=h=>new Date(startHour+h*3600000).toISOString().slice(0,16)
 const values={}
 data.forEach(({hourly,utc_offset_seconds,hourly_units,latitude,longitude},i)=>{
  const zone=zones[i],p=geo[zone]
  if(utc_offset_seconds!==19800||hourly_units?.rain!=='mm'||hourly_units?.showers!=='mm'||
    !Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.hypot(latitude-p[0],longitude-p[1])>.5)throw Error('Forecast metadata')
  const j=hourly.time.indexOf(stamp(1))
  values[zone]=Array.from({length:25},(_,h)=>{
   if(j<0||hourly.time[j+h]!==stamp(h+1))throw Error('Forecast gap')
   const a=hourly.rain[j+h],b=hourly.showers[j+h]
   if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0)throw Error('Missing rainfall')
   return Math.round((a+b)*100)/100
  })
 })
 return validateRain({type:'forecast',date:stamp(0),offset:r.minute%60,values,start:r.t,duration:1440})
}
const rainyNames=()=>({all:tr('All walking paths','എല്ലാ നടപ്പാതകളും'),pamba:tr('Pamba & lower slopes','പമ്പയും താഴത്തെ കയറ്റവും'),
 temple:tr('Upper trail & Sannidhanam','മുകൾപാതയും സന്നിധാനവും'),erum:tr('Erumeli forest trail','എരുമേലി കാനനപാത'),sath:tr('Sathram forest trail','സത്രം കാനനപാത')})
const wetLabel=n=>Number(n.toFixed(2))+' mm/h'
const weatherActive=(w,t)=>w&&t>=w.start&&t<w.start+w.duration
function rainSummary(r){
 const w=r.cfg.weather,values=Object.keys(rainZones).map(z=>rainRate(w,r.t,z))
 const max=Math.max(...values)
 const incident=r.incidents.some(e=>e.type==='rain'&&e.start<=r.t&&r.t<e.end)
 const label=max?wetLabel(max):tr('Dry','മഴയില്ല')
 return {max,incident,label:(incident?tr('Rain incident','മഴ തടസ്സം'):label),forecast:w?.type==='forecast'&&weatherActive(w,r.t)}
}
function weatherIndicator(){
 const {max,label,incident,forecast}=rainSummary(sim)
 const badge=$('weatherBtn')
 const key=[language,label,forecast,incident].join(':')
 if(badge.dataset.state===key)return
 badge.dataset.state=key
 badge.dataset.rain=String(!!max||incident)
 badge.innerHTML=ic(max||incident?'rainCloud':'sunlight',17)+'<span>'+tr('Weather','കാലാവസ്ഥ')+'</span><b>'+label+'</b>'+(forecast?ic('clock',14):'')
 badge.title=tr('Rainfall scenario · highest rate along the route','മഴയുടെ സിമുലേഷൻ · വഴിയിലെ പരമാവധി നിരക്ക്')
}
function weatherNote(w=sim.cfg.weather,t=sim.t){
 if(!w||!weatherActive(w,t))return ''
 const origin=w.type==='forecast'?tr('Forecast scenario','പ്രവചന പരീക്ഷണം')+' · '+w.date.slice(0,10):tr('Simulated rain','മഴ പരീക്ഷണം')+' · '+wetLabel(w.rate)
 return origin+' · '+(w.type==='manual'?rainyNames()[w.zone]:tr('4 zones','4 മേഖലകൾ'))
}
function zoneReport(w){
 const t=sim.t
 let html='<div class="wxMetrics">'
 for(const [z,paths] of Object.entries(rainZones)){
  const rate=rainRate(w,t,z),factor=rainFactor(rate)
  const waiting=paths.reduce((a,k)=>a+sim.paths[k].stopped,0)
  const incident=paths.some(k=>incidentAt(sim,'rain',k))
  const pace=Math.round(factor*100)
  const lower=incident?Math.min(60,pace):pace
  const range=lower===pace||paths.every(k=>incidentAt(sim,'rain',k))?lower:lower+'–'+pace
  html+='<article><small>'+rainyNames()[z]+'</small><b>'+wetLabel(rate)+'</b><span>'+range+'% '+tr('pace','വേഗം')+' · '+fmt(waiting)+' '+tr('stopped','നിൽക്കുന്നു')+'</span>'+
   (incident?'<strong>'+tr('Rain incident on path','വഴിയിൽ മഴ തടസ്സം')+'</strong>':'')+'</article>'
 }
 return html+'</div>'
}
let weatherRequest=null,rainPreview=null
function cancelWeather(){weatherRequest?.abort();weatherRequest=null}
function weatherPanel(){
 cancelWeather()
 const w=sim.cfg.weather,a=weatherActive(w,sim.t)
 const manual=a&&w.type==='manual'
 const currentRate=manual?w.rate:12
 const end=a&&w.start+w.duration<10080?tr('until','വരെ')+' '+tripStamp(sim.cfg.start,w.start+w.duration)+' IST':''
 const current=a?weatherNote()+' '+end:tr('No weather profile applied','മഴ ക്രമീകരിച്ചിട്ടില്ല')
 const controls=[0,2,12,32].map((n,i)=>'<button type="button" data-do="rainRate-'+n+'">'+[tr('Dry','മഴയില്ല'),tr('Light','ചെറിയ മഴ'),tr('Steady','തുടർച്ച'),tr('Heavy','കനത്ത മഴ')][i]+'</button>').join('')
 const body='<div class="tripIntro"><strong>'+current+'</strong><span>'+tripStamp(sim.cfg.start,sim.t)+' IST</span></div>'+
  zoneReport(w)+'<p class="small">'+tr('Pace shows the rain adjustment. Stopped counts come from the last simulated minute. Buses are unaffected.',
   'വേഗം മഴ മൂലമുള്ള മാറ്റമാണ്. നിൽക്കുന്നവരുടെ എണ്ണം കഴിഞ്ഞ മിനിറ്റിലേതാണ്. ബസുകളുടെ വേഗം മാറില്ല.')+'</p>'+
  '<div class="wxEdit"><div class="row"><h3>'+tr('Try rainfall','മഴ പരീക്ഷിക്കുക')+'</h3><div class="wxPresets">'+controls+'</div></div>'+
  '<div class="wxFields"><label>'+tr('Rain rate · mm/h','മഴ · മി.മീ./മണിക്കൂർ')+'<input type="number" id="rainInput" min="0" max="150" value="'+currentRate+'" step="0.1" required></label>'+
  '<label>'+tr('Area','മേഖല')+'<select id="rainZone">'+selectHTML(rainyNames(),manual?w.zone:'all')+'</select></label>'+
  '<label>'+tr('Duration','ദൈർഘ്യം')+'<select id="rainTime">'+selectHTML({30:'30 min',60:'1 h',180:'3 h',360:'6 h',1440:'24 h',10080:tr('Until end','അവസാനം വരെ')},manual&&w.duration===10080?10080:180)+'</select></label></div>'+
  '<div id="wxEffect" role="status"></div></div>'+
  '<div class="wxSource"><div><strong>'+tr('24-hour forecast','24 മണിക്കൂർ പ്രവചനം')+'</strong><p class="small">'+tr('Match this simulated IST time to its next occurrence today or tomorrow. Only four fixed route locations are sent to','സിമുലേഷനിലെ ഈ സമയം ഇന്നോ നാളെയോ അടുത്തതായി വരുമ്പോഴുള്ള മഴ. വഴിയിലെ നാല് സ്ഥലങ്ങളുടെ വിവരങ്ങൾ മാത്രം അയയ്ക്കുന്നു.')+' '+officialLink('https://open-meteo.com/','Open-Meteo')+'.</p></div>'+
   but('loadWeather',tr('Get forecast','പ്രവചനം നേടുക'),'','refresh')+'</div><div id="weatherData" role="status"></div>'+
   '<p class="tripNotice">'+tr('Rain changes walking speed and spacing in the model. Slower paths can hold people at upstream gates. The model uses the stronger effect if a rain incident overlaps. Applying replaces the weather profile, including on restart. These effects are experimental.',
   'മഴയിൽ നടത്തത്തിന്റെ വേഗവും ആളുകൾക്കിടയിലെ അകലവും മാറും. മുൻ കവാടങ്ങളിൽ ക്യൂ കൂടാം. മഴ തടസ്സവും ഉണ്ടെങ്കിൽ കൂടിയ പ്രഭാവം മാത്രം ഉപയോഗിക്കുന്നു. പുതിയ ക്രമീകരണം പഴയതിന് പകരം വരും. ഇവ പരീക്ഷണ കണക്കുകളാണ്.')+'</p>'
 modal(tr('Weather & walking pace','കാലാവസ്ഥയും നടത്തത്തിന്റെ വേഗവും'),body,but('close','Close')+but('testWeather',tr('Compare 1 hour','ഒരു മണിക്കൂർ താരതമ്യം'),'','chart')+but('applyWeather',tr('Apply weather','മാറ്റം പ്രയോഗിക്കുക'),'primary'))
 for(const id of ['rainInput','rainZone','rainTime'])$(id).oninput=previewManualRain
 previewManualRain()
 if(a&&w.type==='forecast')showRainSeries(w)
}
function previewManualRain(){
 cancelWeather()
 $('weatherData').innerHTML='';$('problem').innerText=''
 const input=$('rainInput'),v=Number(input.value)
 if(!input.validity.valid){rainPreview=null;$('wxEffect').textContent='';return}
 for(const b of $('content').querySelectorAll('.wxPresets button'))b.setAttribute('aria-pressed',String(Number(b.dataset.do.slice(9))===v))
 const factor=rainFactor(v)
 rainPreview={type:'manual',rate:v,start:sim.t,duration:+$('rainTime').value,zone:$('rainZone').value}
 $('wxEffect').innerHTML='<b>'+Math.round(100*factor)+'% '+tr('walking pace','നടത്ത വേഗം')+'</b> · '+
  tr('10 min of walking becomes about ','10 മിനിറ്റിലെ നടത്തം ഏകദേശം ')+num(10/factor,1)+' '+tr('min before queues','മിനിറ്റ് (ക്യൂ ഇല്ലാതെ)')+
  (v===0?' · '+tr('Clears the weather profile','മഴ ക്രമീകരണം നീക്കും'):'')
}
async function loadWeather(){
 cancelWeather()
 const req=new AbortController(),el=$('weatherData')
 weatherRequest=req
 rainPreview=null
 $('problem').innerText=''
 el.innerHTML=note(tr('Loading hourly rain…','മഴ പ്രവചനം ലഭ്യമാക്കുന്നു…'))
 const timeout=setTimeout(()=>req.abort(),12000)
 try{
  const response=await fetch(forecastURL(),{credentials:'omit',referrerPolicy:'no-referrer',signal:req.signal})
  if(!response.ok)throw Error('Unavailable')
  const w=forecastRain(await response.json(),sim)
  if(weatherRequest===req&&dialog.open&&el===$('weatherData'))showRainSeries(w)
 }catch{
  if(weatherRequest===req&&dialog.open&&el===$('weatherData')){
   el.innerHTML=note(tr('No complete forecast is available. Your run is unchanged. Choose a rain rate above to try a manual scenario.',
    'മുഴുവൻ പ്രവചനവും ലഭ്യമായില്ല. നിലവിലെ സിമുലേഷൻ മാറ്റിയിട്ടില്ല. മുകളിൽ മഴയുടെ അളവ് തിരഞ്ഞെടുക്കാം.'),'caution')
  }
 }finally{clearTimeout(timeout);if(weatherRequest===req)weatherRequest=null}
}
function showRainSeries(w){
 rainPreview=w
 for(const b of $('content').querySelectorAll('.wxPresets button'))b.setAttribute('aria-pressed','false')
 const at=w.date.slice(0,14)+pd(w.offset)
 const first=Math.floor((w.offset+sim.t-w.start)/60)
 const last=w.offset?25:24
 const max=Math.max(1,...Object.values(w.values).map(a=>Math.max(...a.slice(first,last))))
 const zones=Object.keys(rainZones)
 const hours=Array.from({length:last-first},(_,i)=>first+i)
 $('wxEffect').innerHTML=tr('Forecast selected below. Change a manual setting to switch back.','താഴെയുള്ള പ്രവചനം തിരഞ്ഞെടുത്തു. മാറ്റാൻ മുകളിലെ അളവ് ക്രമീകരിക്കുക.')
 const stamp=i=>new Date(Date.parse(w.date+'Z')+i*3600000).toISOString().slice(5,16).replace('T',' · ')
 $('weatherData').innerHTML=note('<strong>'+tr('Selected forecast','തിരഞ്ഞെടുത്ത പ്രവചനം')+' · '+at.replace('T',' ')+' IST</strong> · '+tr('Peak','പരമാവധി')+' '+wetLabel(Math.max(...zones.map(z=>Math.max(...w.values[z].slice(first,last))))))+
  zones.map(z=>'<div class="wxGraph"><small>'+rainyNames()[z]+'</small><div>'+hours.map(i=>'<i title="'+stamp(i)+' · '+wetLabel(w.values[z][i])+'" style="height:'+Math.max(4,w.values[z][i]/max*100)+'%;background:'+(w.values[z][i]?'#287eaa':'#afc3c9')+'"></i>').join('')+'</div></div>').join('')+
  '<details><summary>'+tr('Hourly rates · mm/h (IST)','മണിക്കൂർ തിരിച്ചുള്ള മഴ (IST)')+'</summary>'+tabular(['IST',...zones.map(names)],hours.map(i=>[stamp(i),...zones.map(z=>w.values[z][i])]))+'</details>'
}
function selectedWeather(){
 if(!rainPreview){issue(tr('Choose a valid rate or load a forecast.','മഴയുടെ അളവ് നൽകുക അല്ലെങ്കിൽ പ്രവചനം നേടുക.'));return}
 return validateRain(rainPreview)
}
function applyWeather(){
 const w=selectedWeather()
 if(!w)return
 const c=clone(sim.cfg)
 if(w.type==='manual'&&!w.rate)delete c.weather
 else c.weather=w
 if(c.mode==='rain')c.mode='custom'
 cfg=c;sim.cfg=clone(c);sim.revision++
 recording.push({t:sim.t,type:'weather',config:clone(c)})
 outlook.invalidate();refresh();closeModal()
 showToast(weatherNote()||tr('Weather profile cleared','മഴ ക്രമീകരണം നീക്കി'))
}
function rainTrial(live,weather){
 const job=new StaffingTrial(live,60)
 delete job.run.cfg.weather
 if(weather)job.run.cfg.weather=clone(weather)
 else job.run.incidents=job.run.incidents.filter(e=>e.type!=='rain')
 return job
}
function testWeather(){
 const w=selectedWeather()
 if(!w)return
 if(sim.ended)return issue(tr('Start an active scenario first.','ആദ്യം സിമുലേഷൻ തുടങ്ങുക.'))
 const labels=[tr('Dry reference','മഴയില്ലാതെ'),tr('Selected weather','തിരഞ്ഞെടുത്ത മഴ')]
 const options=[null,w]
 runCopies(tr('Comparing rainfall','മഴ താരതമ്യം'),spec=>rainTrial(sim,spec.data),
  i=>i<2&&{label:labels[i],data:options[i]},([base,wet])=>{
   const delta=n=>(n>0?'+':'')+fmt(n)
   const metrics=[['delay',tr('Waiting · person-min','ആകെ കാത്തിരിപ്പ് · വ്യക്തി മിനിറ്റ്')],
    ['peakStopped',tr('Peak stopped on paths','വഴിയിൽ തടഞ്ഞവർ പരമാവധി')],['seen',tr('Darshans','ദർശനം')],['done',tr('Departures','പുറപ്പെട്ടവർ')]]
   const rows=metrics.map(([key,label])=>[label,fmt(base[key]),fmt(wet[key]),delta(wet[key]-base[key])])
   const changes=ids.map(k=>[k,wet.pressure[k]-base.pressure[k]]).filter(x=>x[1]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,6)
   const scope=weatherNote(w)||tr('Dry','മഴയില്ല')
   modal(tr('Effect of rain','മഴയുടെ സ്വാധീനം'),note(scope+' · '+tripStamp(sim.cfg.start,sim.t)+' IST · '+durationText(Math.min(60,10080-sim.t)))+
    tabular([tr('Measure','അളവ്'),...labels,tr('Change','മാറ്റം')],rows)+
    '<h3>'+tr('Biggest changes in queue time','ക്യൂ സമയത്തിലെ വലിയ മാറ്റങ്ങൾ')+'</h3>'+
    (changes.length?tabular([tr('Place','സ്ഥലം'),tr('Change · person-min','മാറ്റം · വ്യക്തി മിനിറ്റ്')],changes.map(([k,d])=>[names(k),delta(d)])):
     note(tr('No difference in stop queues over this interval.','ഈ സമയത്ത് ക്യൂകളിൽ വ്യത്യാസമില്ല.')))+
    '<p class="small">'+tr('Two copies start with the same people. The dry run removes all rain. Slower arrivals can reduce waiting at a later gate while increasing time on the path. This is a model experiment.',
    'ഒരേ ആളുകളുമായി രണ്ട് പരീക്ഷണങ്ങൾ. ആദ്യത്തേതിൽ മഴയില്ല. ആളുകൾ പതുക്കെ വന്നാൽ ക്യൂ കുറയുമ്പോഴും യാത്ര നീളാം. ഇത് പരീക്ഷണം മാത്രമാണ്.')+'</p>',
    but('weather','Change details')+but('close','Close')+but('applyWeather',tr('Apply weather','മാറ്റം പ്രയോഗിക്കുക'),'primary'))
  },'weather')
}
function paintRain(rate){
 if(!rate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
 const {width:w,height:h}=viewport
 const t=performance.now()*.001
 ctx.save()
 ctx.fillStyle='rgba(43,68,84,'+Math.min(.16,.035+rate*.004)+')'
 ctx.fillRect(0,0,w,h)
 if(running){
  ctx.strokeStyle='#d3eef985';ctx.lineWidth=.9;ctx.beginPath()
  const n=Math.min(390,Math.round(w*h*(.00003+.00045*rate/(rate+17))))
  for(let i=0;i<n;i++){
   const v=1+luck(i,5),x=(luck(i,1)*w+t*70*v)%w,y=(luck(i,3)*h+t*340*v)%(h+30)-30
   ctx.moveTo(x,y);ctx.lineTo(x+1.7*v,y+8*v)
  }
  ctx.stroke()
 }
 ctx.restore()
}
// Only tint a wide view when the whole route has rain. For local scenes
// follow the nearest stop, including after panning away from a selection.
function localRain(){
 const w=sim.cfg.weather
 if(!w&&!sim.incidents.length)return 0
 if(incidentAt(sim,'rain','all'))return Math.max(16,...Object.keys(rainZones).map(z=>rainRate(w,sim.t,z)))
 if(mountain.enabled?mountain.distance>4900:camera.zoom<2){
  return Math.min(...Object.keys(rainZones).map(z=>rainRate(w,sim.t,z)))
 }
 let nearest=Infinity,zone
 for(const k of visibleIds()){
  const [x,y]=mountain.enabled?mountain.stops[k]:xy[k]
  const origin=mountain.enabled?mountain:camera
  const d=(origin.x-x)**2+(origin.y-y)**2
  if(d<nearest){nearest=d;zone=k}
 }
 return incidentAt(sim,'rain',zone)?Math.max(16,rainRate(w,sim.t,zoneFor[zone])):rainRate(w,sim.t,zoneFor[zone]||'pamba')
}
