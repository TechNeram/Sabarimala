// The district view has its own simulation. Never advance or reset the
// visitor's scenario while looking at the live map.
const live={
 active:false,saved:null,snapshot:null,view:reportView(null),epoch:null,second:null,
 history:[],panel:false,paste:null,request:null,lastAttempt:null,error:false
}
const localDistrict=window.location?.origin==='http://127.0.0.1:8765'
const hostedDistrict=window.location?.origin==='https://techneram.github.io'&&
 ['/Sabarimala/','/Sabarimala/index.html'].includes(window.location.pathname)
function routeClock(now){
 const stamp=istNow(now)
 const shortDate=new Date(now).toLocaleDateString(tr('en-GB','ml-IN'),{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
 $('istTime').textContent=stamp.clock+' IST'
 if($('istDate').textContent!==shortDate)$('istDate').textContent=shortDate
}
function modeControls(){
 $('chooseDistrict').textContent=tr('Live route','തത്സമയ വഴി')
 $('chooseModel').textContent=tr('Simulator','സിമുലേറ്റർ')
 $('clockLabel').textContent=tr('Sabarimala','ശബരിമല')
 for(const [id,pressed] of [['chooseDistrict',live.active],['chooseModel',!live.active]]){
  $(id).setAttribute?.('aria-pressed',String(pressed))
 }
 $('brandNote').textContent=live.active?tr('District reports · Simulated movement','ജില്ലാ റിപ്പോർട്ട് · മാതൃകാ ചലനം'):'Simulation · Estimates only'
 document.body?.classList.toggle('districtMode',live.active)
 $('routeSummary').hidden=!live.active
 routeClock(Date.now())
}
function seedDistrict(time){
 cfg=preset('surge')
 cfg.start=(time.minute+1440-15)%1440
 sim=new Simulation(cfg)
 sim.run(15)
 frac=time.fraction
 live.epoch=time.epoch
 invalidate()
}
function useDistrict(enabled){
 if(live.active===enabled||dialog.open)return
 live.active=enabled
 flight=null
 $('bubble').style.display='none'
 $('msg').style.display='none'
 if(enabled){
  const pose={}
  for(const key of ['enabled','mode','x','y','z','pitch','yaw','distance','focused','visited'])pose[key]=mountain[key]
  live.saved={cfg,sim,current,detail,running,frac,focusTrace,recording,heat,guards,labelsOn,peopleOn,routeOn,camera,pose}
  running=true;detail=false;current='nil';focusTrace=null;recording=[]
  heat=false;guards=false;labelsOn=true;peopleOn=true;routeOn=true
  camera=boundedView(routeFrame.x,routeFrame.y,1)
  seedDistrict(istNow())
  if(mountain.enabled)mountainFull()
 }else{
  stopQueueUpdates()
  if(liveRain.request){liveRain.request.abort();liveRain.request=null;liveRain.attempt=null}
  const previous=live.saved
  ;({cfg,sim,current,detail,running,frac,focusTrace,recording,heat,guards,labelsOn,peopleOn,routeOn,camera}=previous)
  Object.assign(mountain,previous.pose)
  live.saved=null
  baseTime=performance.now()
  outlook.invalidate()
 }
 live.second=null
 modeControls();mountainControls();activeButtons();sideDraw();invalidate();resize();draw()
 if(enabled){refreshQueue();fetchLiveRain(Date.now())}
}
function tickDistrict(now){
 const sec=Math.floor(now/1000)
 const secondChanged=sec!==live.second
 if(secondChanged){
  live.second=sec
  routeClock(now)
 }
 if(live.active&&!dialog.open){
  const epoch=Math.floor(now/minuteMs),delta=epoch-live.epoch
  if(delta!==0){
   // A suspended tab or corrected device clock must never run a catch-up
   // loop lasting hours, or leave the map ahead of Indian local time.
   if(delta<0||delta>30||sim.t+delta>=1440)seedDistrict(istNow(now))
   else{sim.run(delta);live.epoch=epoch}
   live.displayMinute=null
   bufferDirty=true
  }
  frac=now%minuteMs/minuteMs
 }
 if((!live.active&&!live.panel)||(!secondChanged&&live.displayMinute!==null))return
 // Age reports even when the browser is offline or a request is pending.
 if(live.displayMinute!==Math.floor(now/minuteMs)||live.lastCheckedSecond>sec)updateLiveUI(now)
 live.lastCheckedSecond=sec
 if(live.active)fetchLiveRain(now)
 if(!document.hidden&&(live.active||(!live.paste&&live.lastAttempt!==null))&&
    (live.lastAttempt===null||now-live.lastAttempt>=minuteMs||now<live.lastAttempt))refreshQueue(false)
}
function startDistrict(){
 modeControls()
 const query=new URLSearchParams(window.location?.search||'')
 if(!query.has('simulator')&&(hostedDistrict||localDistrict||query.has('live')))useDistrict(true)
 function resume(){
  if(document.hidden)return
  live.second=null
  tickDistrict(Date.now())
 }
 document.addEventListener('visibilitychange',resume)
 window.addEventListener?.('pageshow',resume)
 window.addEventListener?.('online',()=>{
  if(liveRain.failed)liveRain.attempt=null
  if(live.active||live.panel&&!live.paste&&live.lastAttempt!==null){live.lastAttempt=0;resume()}
 })
}
function updateLiveUI(now=Date.now()){
 live.displayMinute=Math.floor(now/minuteMs)
 live.view=reportView(live.snapshot,now)
 if(live.active){
  syncLiveRain(now)
  sim.cfg.hours.darshan=live.view.darshan?.map(pair=>pair.map(clockFmt).join('-')).join(', ')||''
  sim.regulation=currentRegulation(live.view,sim.t,now)
  renderLiveSide()
  renderLiveSummary()
  $('bubble').style.display='none'
  bufferDirty=true
 }
 if(live.panel&&dialog.open)paintQueuePanel(now)
}

// Use a forecast explicitly aligned with the district clock. The district
// card's rain total has no stated accumulation period and is display-only.
const liveRain={data:null,at:null,attempt:null,request:null,failed:false}
function syncLiveRain(now){
 const rain=liveRain
 if(!live.active)return
 const age=now-rain.at
 const w=sim.cfg.weather
 if(!rain.data||age<0||age>=60*minuteMs){
  delete sim.cfg.weather
  rain.data=null
 }else if(!w||!weatherActive(w,sim.t)||rain.applied!==rain.at){
  // Map the model minute to its absolute day, including during a dialog.
  const wall=live.epoch*minuteMs
  try{
   sim.cfg.weather=forecastRain(rain.data,{t:sim.t,minute:istNow(wall).minute},wall)
   rain.applied=rain.at
  }catch{delete sim.cfg.weather;rain.data=null;rain.failed=true}
 }
 const active=sim.cfg.weather
 const amount=active?rainSummary(sim).label:rain.request?tr('Loading…','ലോഡ്…'):tr('Unavailable','ലഭ്യമല്ല')
 const button=$('weatherBtn')
 const key=[language,'live',amount].join(':')
 if(button.dataset.state!==key){
  button.dataset.state=key
  button.dataset.rain=String(!!active&&rainSummary(sim).max>0)
  button.title=tr('Open-Meteo · highest hourly rain forecast on the route','ഓപ്പൺ മെറ്റിയോ · വഴിയിലെ ഉയർന്ന മഴ പ്രവചനം')
  button.innerHTML=ic('rainCloud',17)+'<span>'+tr('Forecast','പ്രവചനം')+'</span><b>'+amount+'</b>'
 }
 if(live.weatherPanel&&dialog.open)renderLiveRain()
}
function fetchLiveRain(now,force=false){
 const rain=liveRain
 if(!live.active||rain.request||document.hidden)return
 const wait=(rain.failed?5:30)*minuteMs
 if(!force&&rain.attempt!==null&&now>=rain.attempt&&now-rain.attempt<wait)return
 rain.attempt=now
 const request=new AbortController()
 rain.request=request
 syncLiveRain(now)
 const timeout=setTimeout(()=>request.abort(),12000)
 fetch(forecastURL(),{credentials:'omit',referrerPolicy:'no-referrer',signal:request.signal})
  .then(response=>{
   if(!response.ok)throw Error('Forecast unavailable')
   return response.json()
  }).then(data=>{
   if(rain.request!==request)return
   const time=Date.now()
   forecastRain(data,{t:sim.t,minute:istNow(time).minute},time)
   rain.data=data;rain.at=time;rain.failed=false
  }).catch(()=>{if(rain.request===request)rain.failed=true})
  .finally(()=>{
   clearTimeout(timeout)
   if(rain.request===request){rain.request=null;syncLiveRain(Date.now());bufferDirty=true}
  })
}
function liveRainPanel(){
 modal(tr('Rain along the route','വഴിയിലെ മഴ'),'<div id="districtRain"></div>'+
  '<p>'+officialLink('https://open-meteo.com/',tr('Open-Meteo hourly forecast','ഓപ്പൺ മെറ്റിയോ മഴ പ്രവചനം'))+'</p>'+
  '<p class="small">'+tr('The forecast for the current hour changes simulated walking speed and spacing. The pace percentages show the rain effect alone. District weather cards are separate.','ഇപ്പോഴത്തെ മണിക്കൂറിലെ മഴ പ്രവചനമനുസരിച്ച് മാതൃകയിലെ വേഗവും അകലവും മാറും. ശതമാനം മഴയുടെ ഫലം മാത്രം. ജില്ലാ കാലാവസ്ഥാ വിവരങ്ങൾ വേറെയാണ്.')+'</p>',
  but('close','Close')+but('refreshRain',tr('Refresh forecast','പുതുക്കുക'),'primary','refresh'))
 live.weatherPanel=true
 renderLiveRain()
}
function renderLiveRain(){
 const weather=sim.cfg.weather
 let html=liveRain.request?note(tr('Checking forecast…','പ്രവചനം പരിശോധിക്കുന്നു…')):''
 if(!weather&&!liveRain.request)html+=note(tr('Forecast unavailable. The model has no rain adjustment.','പ്രവചനം ലഭ്യമല്ല. മഴയുടെ സ്വാധീനം മാതൃകയിൽ ഉൾപ്പെടുത്തിയിട്ടില്ല.'),'caution')
 if(weather){
  const local=istNow(live.epoch*minuteMs)
  html+='<p><b>'+local.date+' · '+local.clock.slice(0,2)+':00 IST</b> · '+tr('Retrieved','ലഭിച്ചത്')+' '+reportTime(new Date(liveRain.at).toISOString())+'</p>'
  html+=tabular([tr('Area','മേഖല'),tr('Rain forecast','മഴ പ്രവചനം'),tr('Walking pace','വേഗം')],Object.keys(rainZones).map(k=>{
   const rate=rainRate(weather,sim.t,k)
   return [rainyNames()[k],wetLabel(rate),Math.round(rainFactor(rate)*100)+'%']
  }))
  if(liveRain.failed)html+=note(tr('Refresh failed. Using the previous forecast.','പുതുക്കാൻ കഴിഞ്ഞില്ല. മുൻ പ്രവചനം ഉപയോഗിക്കുന്നു.'))
 }
 $('districtRain').innerHTML=html
}
