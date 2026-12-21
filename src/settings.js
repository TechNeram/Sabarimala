const scheduleNames={spot:'Nilakkal spot booking',darshan:'Darshan service',meal:'Annadanam at Sannidhanam'}
const timeKeys=['spot','steps','darshan','meal','koyi','azh','mukku','sath',...ids.filter(k=>!(k in seasonalHours))]
function scheduleTable(c){
 const rows=timeKeys.map(k=>{
  const title=scheduleNames[k]||names(k)
  const actual=hoursFor(k,c)
  const standard=hoursFor(k,{...c,hours:{...c.hours,[k]:''}})
  const state=timeStatus(k,sim.minute,c)
  const label=!actual?'Unrestricted':state.open?'Open':'Closed'
  const input='<input data-key="hours.'+k+'" type="text" class="timeInput" maxlength="100" aria-label="'+title+' hours" value="'+c.hours[k]+'" placeholder="'+(standard||'No timed limit')+'">'
  const phase=loc[k]?inp('places.'+k+'.release','',1,1440)+' / '+inp('places.'+k+'.hold','',0,1440):'—'
  return ['<strong>'+title+'</strong><br><small>'+(!scheduleNames[k]?queueType(k):'Service window')+'</small>',input,'<span class="'+(state.open?'':'shut')+'">'+label+'</span><br><small>'+state.next+'</small>',phase]
 })
 return '<p>Daily hours in IST. A gate controls departures. A service window controls new service starts. People already in transit or being served finish normally.</p>'+
  note('Leave a field blank for the displayed default. Enter 07:00-12:00, 14:00-19:00 for two windows, 22:00-04:00 for overnight, “all” or “closed”. Unrestricted means there is no cutoff in this scenario.')+
  '<p>Use release / hold minutes to alternate between moving and waiting. The cycle starts at midnight. A zero hold means continuous release during open hours. The current clock is '+clockFmt(sim.minute)+' IST.</p>'+
  '<div class="scheduleWrap">'+tabular(['Place or service','Daily windows','At '+clockFmt(sim.minute),'Release / hold'],rows)+'</div>'+
  '<p class="small">Defaults use the 2026–27 Mandala season. Forest times refer to entry checkpoints. Darshan follows the temple gate unless overridden. Refer to Sources &amp; limits for timing references and assumptions.</p>'
}
function gatherHours(e){
 const value=e.value.trim().toLowerCase()
 if(!parseHours(value)){
  issue('Check '+e.getAttribute('aria-label')+'. Use HH:MM-HH:MM, all or closed.')
  e.focus();return false
 }
 draft.hours[e.dataset.key.slice(6)]=value
 return true
}
const fields={crowds:'Starting crowds',setup:'Arrivals',timing:'Timings',pathsEdit:'Walking paths',ages:'Age & pace',police:'Police',transport:'Transport',facilities:'Facilities',zone:'Place settings'}
let activeTab='crowds',modalMode='',activeZone='nil',serviceTab='wc',wasRunning=false
function modal(title,html,buttons=''){
 $('dt').dataset.title=title;$('dt').innerText=title;$('content').innerHTML=html;$('problem').innerText='';$('accept').innerHTML=buttons||but('close','Close')
 if(!dialog.open){wasRunning=running;setRun(false);dialog.showModal()}
 dialog.scrollTop=0
}
function issue(txt){$('problem').innerText=txt;return false}
function closeModal(){if(typeof stopAnalysis==='function')stopAnalysis();cancelWeather();stopQueueUpdates();dialog.close();if(wasRunning&&!sim.ended)setRun(true);wasRunning=false}
function address(c,path){const a=path.split('.'),key=a.pop();return [a.reduce((s,n)=>s[n],c),key]}
function inp(path,name,min=0,max=200000,step=1){
 const [p,k]=address(draft,path)
 let el='<input type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+p[k]+'" data-key="'+path+'" aria-label="'+(name||path)+'" required>'
 return name?'<label>'+name+el+'</label>':el
}
function choice(path,name,list){
 let [p,k]=address(draft,path)
 return '<label>'+name+'<select data-key="'+path+'">'+selectHTML(list,p[k])+'</select></label>'
}
function collect(){
 for(const e of $('content').querySelectorAll('[data-key]')){
  if(!e.reportValidity())return false
  if(e.dataset.key.startsWith('hours.')){if(!gatherHours(e))return false;continue}
  const [p,k]=address(draft,e.dataset.key);p[k]=typeof p[k]==='string'?e.value:Number(e.value)
 }
 return true
}
function validate(){
 const c=draft
 if(c.mix.reduce((a,b)=>a+b,0)!==100)return issue('Age percentages must add up to 100.')
 if(c.forest+c.sathram>100)return issue('The two forest shares cannot exceed 100% combined.')
 if(teamCount(c)>c.pool)return issue('Increase the officer pool or reduce assignments by '+(teamCount(c)-c.pool)+'.')
 if(ids.reduce((a,k)=>a+c.places[k].initial,0)>250000)return issue('Use a total of at most 250,000 starting pilgrims.')
 return true
}
function edit(t,k=current){
 draft=clone(sim.cfg);activeZone=k;modalMode='settings';editPage(t)
}
function editPage(t){
 activeTab=t
 let c=draft,body='<div class="tabs">'+Object.entries(fields).map(([k,title])=>but('tab-'+k,title,t===k?'sel':'')).join('')+'</div>'
 const p=(k,t)=>'places.'+k+'.'+t,stair='places.steps.'
 if(t==='crowds'){
  body+=note('Enter the people already at each stop. To follow just these people, leave new arrivals at zero. People seeded after darshan travel home without repeating it.')
  body+='<div class="row"><b id="seedTotal"></b>'+but('clearSeeds','Clear all places','smallbtn')+'</div>'
  body+=grid(inp('demand','New arrivals over 24 hours')+choice('seedPark','Starting group at Nilakkal',{1:'Include parked vehicles',0:'No parked vehicles'}))
  let order=ids.filter(k=>k!=='up');order.splice(5,0,'up')
  body+=tabular(['Starting location','People now','Holding limit'],order.map(k=>[names(k),inp(p(k,'initial'),'',0,150000),fmt(c.places[k].cap)]))
 }else if(t==='setup'){
  body+=note('The arrival stream lasts 24 hours. The model then continues until everyone leaves or seven days elapse. Starting counts are separate.')
  body+=grid(inp('demand','New arrivals in 24 h')+choice('profile','Hourly pattern',{waves:'Morning and evening',flat:'Evenly spaced',rush:'Morning surge'})+
   '<label>Start time · IST<input id="astart" type="time" value="'+clockFmt(c.start)+'"></label>'+inp('seed','Random seed',1,99999))
  body+='<h3>Arrival routes</h3>'+grid(inp('forest','Erumeli trail %',0,100)+inp('sathram','Sathram trail %',0,100)+inp('alt','Pamba via Swamy Rd %',0,100))
  body+='<p class="small">Remaining arrivals use the Laha approach and Nilakkal buses. Swamy Road uphill is a hypothetical alternative. The peak-season default uses it for the return.</p>'
  body+='<h3>Road admission and scheduled openings</h3>'+grid(inp('booking','Virtual slots per day')+inp('spotLimit','Spot slots per day')+inp('spot','Spot demand %',0,100)+
   choice('stepSchedule','Temple gate',{1:'03–13 and 15–23',0:'Open all day'})+choice('forestSchedule','Forest entry',{1:'Timed access',0:'Open all day'})+choice('forestClose','Sathram closes',{720:'12:00',780:'13:00'}))
  body+='<p class="small">Nilakkal spot booking and virtual admission quotas reset at midnight IST. Excess demand waits for the next day. A closed quota can leave people indefinitely. Forest arrivals are treated as prebooked.</p>'
 }else if(t==='timing'){
  body+=scheduleTable(c)
  body+=grid(inp('spotRate','Spot bookings per minute',0,1000))
 }else if(t==='pathsEdit'){
  body+=note('Edit the walking distance and number of parallel lines on each route. Every line uses 0.8 m of width and 0.75 m between walkers in dry conditions. These test values include the approaches to each gate. New dimensions require a restart.')
  body+=tabular(['From','To','Metres','Lines','Base min'],pathKeys.map(id=>{
   const k=pathStart(id)
   return [names(k),names(pathEnd(id)),inp('paths.'+id+'.metres','',5,50000),inp('paths.'+id+'.lanes','',1,20),inp(id==='alt'?'altMinutes':p(k,'minutes'),'',1,600)]
  }))
  body+='<p class="small">The line from the steps to Sannidhanam includes the upper court. The stair gate has a separate throughput setting. To test the optional uphill route, set a share in Arrivals.</p>'
 }else if(t==='ages'){
  body+=note('The speed percentages are relative to an adult reference pace. They are editable examples. Individual variation, fatigue, congestion and rest modify each journey.')
  body+=tabular(['Group','Share %','Walking speed %'],ageLabels.map((t,i)=>[t,inp('mix.'+i,'',0,100),inp('speeds.'+i,'',30,180)]))
  body+='<p id="ageTotal"></p>'+grid(inp('spread','Individual variation ± %',0,45)+inp('walking','Overall walking speed %',35,150)+inp('stairPenalty','Slowdown on steps %',0,150))
  body+='<h3>18 holy steps</h3>'+grid(inp(stair+'limit','Assisted limit / min',1,180)+inp('solo','Unassisted limit / min',1,180)+inp('team','Full assistance team',1,120))
  body+='<p class="small">At the steps slower walkers consume more of each minute’s capacity. A full team halves the extra effort in this model. Set slowdown to zero to test a fixed rate.</p>'
 }else if(t==='police'){
  body+=note('Allocate the on-duty assistance team across stops. These are hypothetical assignments. A team at the steps helps people climb. At other stops officers help organize releases. Reports do not establish an effect per officer.')
  body+=grid(inp('pool','Officers available',0,5000)+inp('coordination','Gate loss unstaffed %',0,60)+inp('team','Full team at steps',1,120)+inp('solo','Unassisted steps / min',1,180))
  body+='<div class="row"><b id="officerTotal"></b>'+but('clearOfficers','Unassign all','smallbtn')+'</div>'
  body+=tabular(['Location','Officers','Full flow / min','Staffed / min'],['steps',...ids.filter(k=>k!=='steps')].map(k=>[names(k),inp(p(k,'police'),'',0,2000),inp(p(k,'limit'),'',0,1000),'<strong id="effective-'+k+'"></strong>']))
 }else if(t==='transport'){
  body+=note('A finite bus fleet serves both directions. The 43-minute outbound journey is split at the Chalakkayam checkpoint. Inspection waits are additional.')
  c.busInterval??=1
  body+=grid(choice('busInterval','Dispatch interval',{1:'Every minute',2:'Every 2 minutes',3:'Every 3 minutes',5:'Every 5 minutes'}))
  body+=grid(inp('buses','Shuttle buses',0,1200)+inp('seats','Passengers per bus',1,100)+inp('layover','Round-trip layover · min',0,120)+inp('places.nil.minutes','To Chalakkayam · min',1,180)+inp('places.check.minutes','Then to Pamba · min',1,180)+inp('places.back.minutes','Return ride · min',1,300))
  body+='<h3>Parking at Nilakkal</h3>'+grid(inp('parking','Vehicle spaces',0,50000)+inp('parkShare','Groups driving %',0,100)+inp('carLoad','People per vehicle',1,55))
  body+='<p class="small">Spaces are reserved on release from the road. New groups wait if parking is full. A space is freed when its last passenger departs. Existing groups at Nilakkal can be seeded with cars up to the parking limit. Other initial groups arrive without vehicles.</p>'
 }else if(t==='facilities'){
  const f=serviceTab,sites=ids.filter(k=>f in c.places[k].units)
  body+='<label>Facility type<select id="servicePick">'+selectHTML(Object.fromEntries(Object.entries(service).map(([k,v])=>[k,v[0]])),f)+'</select></label>'
  body+=grid(inp('services.'+f+'.time','Minutes per service',1,240)+inp('services.'+f+'.chance','Share seeking service %',0,100,.01))
  body+=note('Capacity counts '+service[f][1]+'. '+(['scan','verify','security'].includes(f)?'Each screening lane admits five people per service interval. ':'Each unit serves one person per interval. ')+'Zero capacity holds demand in the queue. Set the demand share to zero to skip the stop.')
  body+=tabular(['Site','Capacity','In use now','Waiting now'],sites.map(k=>[names(k),inp(p(k,'units.'+f),'',0,20000),fmt(sim.places[k].stops[f].using),fmt(sim.places[k].stops[f].q.n)]))
  body+='<p class="small">Service chances are modified for short water and toilet stops, age-related pace, fatigue and meal times. Sannidhanam’s 1,125 toilets are split between the queue hall and the wider precinct near Malikappuram.</p>'
 }else{
  const k=activeZone,d=c.places[k],st=sim.places[k]
  body+='<label>Place<select id="zonePick">'+selectHTML(Object.fromEntries(ids.map(k=>[k,names(k)])),k)+'</select></label>'
  body+=grid(inp(p(k,'initial'),'Starting people',0,150000)+inp(p(k,'cap'),'Holding limit',1,200000)+inp(p(k,'area'),'Area · m²',1,500000)+inp(p(k,'limit'),'Release limit / min',0,1000)+inp(p(k,'police'),'Officers',0,2000)+(loc[k][2]?inp(p(k,'minutes'),'To '+names(loc[k][2])+' · min',1,600):''))
  body+='<h3>'+queueType(k)+'</h3>'+grid(inp(p(k,'release'),'Release · min',1,1440)+inp(p(k,'hold'),'Hold · min',0,1440))
  body+='<p class="small">Use Timings for daily hours. A zero hold keeps releases continuous while open.</p>'
  body+=note('Motor passengers reserve arrival space. Walkers wait on the approach when the destination fills, until the queue reaches the previous gate. The area and holding limit are modelling assumptions.')
  if(st.order.length)body+=tabular(['Facility','Units','Capacity','Queue now'],st.order.map(f=>[facilityTitle(f),service[f][1],inp(p(k,'units.'+f),'',0,20000),fmt(st.stops[f].q.n)]))
 }
 const live=['timing','zone','police','transport','facilities'].includes(t)&&sim.t>0
 modal('Configure scenario',body,but('saveJson','Save settings')+but('loadJson','Load')+(live?but('live','Apply now'):'')+but('apply','Apply & restart','primary'))
 totals()
 for(const e of $('content').querySelectorAll('[data-key]'))e.oninput=()=>{if(e.validity.valid&&!e.dataset.key.startsWith('hours.')){let [p,k]=address(draft,e.dataset.key);p[k]=typeof p[k]==='string'?e.value:Number(e.value);totals()}}
 for(const e of $('content').querySelectorAll('.timeInput')){
  e.onchange=()=>{
   if(!gatherHours(e))return
   const k=e.dataset.key.slice(6),state=timeStatus(k,sim.minute,draft)
   e.closest('tr').cells[2].innerHTML='<span class="'+(state.open?'':'shut')+'">'+(!draft.hours[k]&&!hoursFor(k,draft)?'Unrestricted':state.open?'Open':'Closed')+'</span><br><small>'+state.next+'</small>'
   $('problem').innerText=''
  }
 }
 if($('astart'))$('astart').onchange=e=>{let [h,m]=e.target.value.split(':').map(Number);if(Number.isFinite(m))draft.start=h*60+m}
 if($('zonePick'))$('zonePick').onchange=e=>{if(collect()){activeZone=e.target.value;editPage(t)}}
 if($('servicePick'))$('servicePick').onchange=e=>{if(collect()){serviceTab=e.target.value;editPage(t)}}
}
function totals(){
 if($('seedTotal'))$('seedTotal').textContent=fmt(ids.reduce((n,k)=>n+draft.places[k].initial,0))+' already present'
 if($('ageTotal'))$('ageTotal').textContent='Total share · '+draft.mix.reduce((a,b)=>a+b,0)+'% of 100%'
 if($('officerTotal')){
  $('officerTotal').textContent=teamCount(draft)+' assigned · '+(draft.pool-teamCount(draft))+' in reserve'
  for(let k of ids)$('effective-'+k).innerText=effectiveRate(draft,k)
 }
}
function applySettings(live){
 if(!collect()||!validate())return
 draft.mode='custom'
 if(live){
  if(JSON.stringify(draft.paths)!==JSON.stringify(sim.cfg.paths))return issue('Changes to path geometry require a restart.')
  const fixedKeys=['start','demand','profile','seed','mix','speeds','spread','seedPark']
  if(fixedKeys.some(k=>JSON.stringify(draft[k])!==JSON.stringify(sim.cfg[k]))||ids.some(k=>draft.places[k].initial!==sim.cfg.places[k].initial))return issue('Start time, population and age changes require a restart.')
  recording.push({t:sim.t,type:'config',config:clone(draft)})
  cfg=clone(draft);sim.cfg=clone(draft);captureMinute(sim);wasRunning=false;closeModal();invalidate();sideDraw();showToast('Changes apply to future service and travel. Press Start to resume.')
 }else{wasRunning=false;closeModal();restart(draft);showToast(fmt(sim.total)+' people placed · press Start to run.')}
}
function saveFile(name,body,mime='text/plain'){
 let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([body],{type:mime}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2500)
}
function sanitizeSettings(x,ref=preset()){
 const out=clone(ref)
 delete out.weather
 // Older settings grouped the new checkpoints into the preceding trail legs.
 if(!x.places||typeof x.places!=='object')throw Error('Missing places')
 x.paths??=clone(ref.paths);x.altMinutes??=ref.altMinutes
 x.hours??=clone(ref.hours);x.spotRate??=ref.spotRate
 for(const [k,prev] of [['koyi','perur'],['mukku','inchi']]){
  if(!x.places[k]&&x.places[prev]){
   x.places[k]=clone(ref.places[k])
   const minutes=x.places[prev].minutes
   const split=Math.max(1,Math.round(minutes*ref.places[k].minutes/(ref.places[k].minutes+ref.places[prev].minutes)))
   x.places[k].minutes=split;x.places[prev].minutes=Math.max(1,minutes-split)
  }
  x.hours[k]??=''
 }
 for(const k of ids)if(x.places[k]){
  x.places[k].release??=5;x.places[k].hold??=0
 }
 for(const k of timeKeys){
  if(typeof x.hours[k]!=='string'||x.hours[k].length>100||!parseHours(x.hours[k]))throw Error('Invalid hours for '+k)
  x.hours[k]=x.hours[k].trim().toLowerCase()
 }
 function restore(o,user){
  for(let k in o){
   if(user===null||typeof user!=='object'||!Object.hasOwn(user,k))throw Error('Missing field '+k)
   if(typeof o[k]==='object'){restore(o[k],user[k]);continue}
   if(typeof user[k]!==typeof o[k])throw Error('Invalid field '+k)
   if(typeof o[k]==='number'){
    const max={metres:50000,lanes:20,altMinutes:600,release:1440,hold:1440,spotRate:1000,initial:150000,minutes:600,area:500000,limit:1000,cap:200000,team:120,pool:5000,seed:99999,walking:150,coordination:60,alt:100,demand:200000,spread:45,seats:100,time:240,start:1439,carLoad:55,forestClose:1440,chance:100,spot:100,parkShare:100,stairPenalty:150}[k]??200000
    const min=k==='metres'?5:['lanes','altMinutes','release','minutes','team','cap','area','time','seats','carLoad','walking'].includes(k)&&o[k]!==0?1:0
    if(!Number.isFinite(user[k])||user[k]<min||user[k]>max||(k!=='chance'&&!Number.isInteger(user[k])))throw Error('Out of range · '+k)
   }
   o[k]=user[k]
  }
 }
 restore(out,x)
 if(x.weather!==undefined)out.weather=validateRain(x.weather)
 if(x.busInterval!==undefined){
  if(![1,2,3,5].includes(x.busInterval))throw Error('Invalid shuttle interval')
  out.busInterval=x.busInterval
 }
 if(![720,780].includes(out.forestClose)||!['flat','waves','rush'].includes(out.profile)||out.speeds.some(n=>n<30||n>180)||out.places.home.minutes!==0)throw Error('Invalid settings.')
 out.mode='custom';return out
}
function loadFile(){
 let file=document.createElement('input');file.type='file';file.accept='.json'
 file.onchange=async()=>{try{
  if(!file.files.length)return
  if(file.files[0].size>200000)throw Error('Choose a settings file under 200 KB.')
  let obj=JSON.parse(await file.files[0].text());const old=draft;draft=sanitizeSettings(obj)
  if(!validate()){draft=old;return}editPage('crowds')
 }catch(e){issue(e.message)}}
 file.click()
}
