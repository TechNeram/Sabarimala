// All strings from the portal are reduced to validated numbers, dates or
// known categories before they reach these views. Pasted data stays separate.
function reportName(k){
 return tr(liveStops[k],k==='ghat'?'ഗണപതി ക്ഷേത്രം':k==='hall'?'നടപ്പന്തൽ':translate(liveStops[k]))
}
function reportAge(minutes){
 if(minutes<1)return tr('just now','ഇപ്പോൾ')
 if(minutes>=1440)return Math.floor(minutes/1440)+tr(' d ago',' ദിവസം മുമ്പ്')
 if(minutes>=120)return Math.floor(minutes/60)+tr(' h ago',' മണിക്കൂർ മുമ്പ്')
 return minutes+tr(' min ago',' മിനിറ്റ് മുമ്പ്')
}
function reportTime(stamp,withDate=false){
 const time=istNow(Date.parse(stamp))
 return (withDate?time.date+' · ':'')+time.clock.slice(0,5)+' IST'
}
function reportWait(row){
 if(!row?.wait||row.stale||row.kind==='report'&&!row.timed)return '—'
 const [lo,hi]=row.wait
 return (row.kind==='estimate'?tr('Est. ','ഏക. '):'')+lo+(lo===hi?'':'–'+hi)+tr(' min',' മി.')
}
function reportStatus(row){
 if(!row)return tr('No reading','വിവരമില്ല')
 if(row.stale)return tr('Expired','കാലഹരണപ്പെട്ടു')
 if(row.kind==='summary')return tr('Undated summary','തീയതിയില്ല')
 if(row.kind==='none'||row.kind==='report'&&!row.timed)return tr('Unconfirmed','സ്ഥിരീകരിച്ചിട്ടില്ല')
 const density={free:tr('Free flow','സുഗമം'),busy:tr('Busy','തിരക്ക്'),crowded:tr('Crowded','കടുത്ത തിരക്ക്'),unknown:tr('Unknown','വിവരമില്ല')}
 const flow={held:tr('Held','തടഞ്ഞു'),slow:tr('Slow','സാവധാനം'),moving:tr('Moving','നീങ്ങുന്നു')}
 return row.usable&&flow[row.flow]?density[row.level]+' · '+flow[row.flow]:density[row.level]
}
function reportInfo(row){
 if(!row||row.kind==='summary'||!row.timed&&row.kind!=='estimate')return reportStatus(row)
 return reportStatus(row)+' · '+reportAge(row.minutes)
}
function reportWeather(row){
 const w=row?.weather
 if(!w||live.view.expired)return ''
 return w.degrees+'°C'+(w.sky?' · '+w.sky:'')+(w.rain!==null?' · '+tr('Rain ','മഴ ')+w.rain+' mm':'')
}
function reportHint(k){
 const r=live.view.rows[k]
 return '<b>'+reportName(k)+'</b><br>'+(k==='nil'?tr('Spot booking · ','സ്പോട്ട് ബുക്കിങ് · '):'')+
  reportWait(r)+'<br>'+reportInfo(r)+(reportWeather(r)?'<br>'+reportWeather(r):'')
}
function reportSource(snapshot,view){
 if(!snapshot)return live.request?tr('Checking district reports…','റിപ്പോർട്ടുകൾ പരിശോധിക്കുന്നു…'):tr('District reports unavailable','ജില്ലാ റിപ്പോർട്ട് ലഭ്യമല്ല')
 if(view.expired)return tr('Reports expired','കാലഹരണപ്പെട്ടു')+' · '+reportAge(view.age)
 if(snapshot.schema===1)return tr('Summary only · date unknown','സംഗ്രഹം മാത്രം · തീയതിയില്ല')
 return tr('District map','ജില്ലാ ഭൂപടം')+' · '+reportTime(snapshot.sourceAt)+' · '+reportAge(view.age)
}
function renderLiveSummary(){
 const {view,snapshot}=live
 const {reports,estimates,old}=view.counts
 let detailText=officialLink(districtPortal+'#routes',tr('Check the district portal','ജില്ലാ പോർട്ടൽ പരിശോധിക്കുക'))
 if(snapshot&&!view.expired){
  detailText=snapshot.schema===1?tr('Open Queue updates to see the undated figures.','തീയതിയില്ലാത്ത വിവരങ്ങൾക്ക് ക്യൂ വിവരങ്ങൾ തുറക്കുക.'):
   reports+tr(' reported',' റിപ്പോർട്ട്')+' · '+estimates+tr(' estimated',' അനുമാനം')+' · '+old+tr(' expired',' കാലഹരണപ്പെട്ടു')+
   (view.counts.unknown?' · '+view.counts.unknown+tr(' unavailable',' ലഭ്യമല്ല'):'')
 }
 const title=live.error&&snapshot?tr('Refresh failed · ','പുതുക്കാനായില്ല · ')+reportSource(snapshot,view):reportSource(snapshot,view)
 const active=reports>0&&!live.error
 const b=view.buses
 const held=routeKeys.filter(k=>view.rows[k]?.usable&&view.rows[k].flow==='held')
 let highlight=''
 if(held.length)highlight='<div class="holdNotice">'+ic('warning',17)+held.map(k=>reportName(k)+(k==='nil'?tr(' spot booking',' സ്പോട്ട് ബുക്കിങ്'):'')).join(', ')+tr(' · Held',' · തടഞ്ഞു')+'</div>'
 else if(b)highlight='<div class="busNotice">'+ic('bus',18)+tr('Pamba · last hour','പമ്പ · കഴിഞ്ഞ മണിക്കൂർ')+'<br>'+b.arrived+tr(' in',' എത്തി')+' · '+b.left+tr(' out',' മടങ്ങി')+'</div>'
 const el=$('routeSummary')
 const html='<div class="feedTitle"><strong><i class="feedDot '+(active?'recent':'')+'"></i>'+title+'</strong><small>'+detailText+'</small></div>'+highlight+
  '<div class="reportActions">'+but('queues',tr('All readings','വിവരങ്ങൾ'),'smallbtn')+
  iconButton('refreshQueue','refresh',tr('Refresh district data','പുതുക്കുക'))+'</div>'
 if(el.dataset.last!==html){el.innerHTML=html;el.dataset.last=html}
 const refreshButton=el.querySelector('[data-do="refreshQueue"]')
 if(refreshButton)refreshButton.disabled=!!live.request
}
function darshanSummary(view,now=Date.now()){
 const next=scheduleAt(view.darshan,istNow(now).minute)
 if(!next)return ''
 const label=next.inWindow?tr('Scheduled until','പട്ടിക പ്രകാരം അവസാനം'):tr('Next scheduled start','അടുത്ത സമയം')
 return '<div class="scheduleNote"><strong>'+officialLink(districtPortal+'#pooja',tr('Darshan schedule','ദർശന സമയം'))+
  '</strong><br>'+label+' '+clockFmt(next.at)+' IST · '+durationText(next.remaining)+'</div>'
}
function renderLiveSide(){
 const {view}=live
 const selected=detail&&Object.hasOwn(liveStops,current)
 const row=selected?view.rows[current]:null
 const weather=reportWeather(row)
 const caption=k=>reportName(k)+(k==='nil'?' · '+tr('Spot','സ്പോട്ട്'):'')
 let html=darshanSummary(view)+'<div class="routeListHead"><strong>'+tr('Queue reports','ക്യൂ വിവരങ്ങൾ')+'</strong><small>'+tr('Wait','കാത്തിരിപ്പ്')+'</small></div>'
 if(selected){
  html+='<div class="reportFocus"><div><b>'+caption(current)+'</b>'+iconButton('list','cross',tr('Close details','അടയ്ക്കുക'))+'</div>'+
   '<strong>'+reportWait(row)+'</strong> · '+reportInfo(row)+
   (row?.reportedAt?'<br>'+tr('Report ~','റിപ്പോർട്ട് ~')+reportTime(row.reportedAt,true):'')+
   (weather?'<br>'+weather:'')+'</div>'
 }
 html+='<div class="routeRows">'+routeKeys.map(k=>{
  const r=view.rows[k]
  const value=r?.kind==='summary'?'—':reportWait(r)
  return '<button class="routeStop" data-do="place-'+k+'" aria-pressed="'+(selected&&k===current)+'">'+
   '<i style="background:'+reportColor(r)+'"></i><span>'+caption(k)+'<small>'+reportInfo(r)+'</small></span><b>'+value+'</b></button>'
 }).join('')+'</div>'
 const b=view.buses
 if(b)html+='<div class="transitNote"><b>'+tr('KSRTC · Pamba · last hour','കെഎസ്ആർടിസി · പമ്പ · കഴിഞ്ഞ മണിക്കൂർ')+'</b><br>'+
  fmt(b.arrived)+tr(' arrived',' എത്തി')+' · '+fmt(b.left)+tr(' departed',' മടങ്ങി')+' · '+fmt(b.passengers)+tr(' pilgrims',' തീർഥാടകർ')+'</div>'
 html+='<div class="routeFoot">'+tr('Waits can overlap. Do not add them. Grey dots have no current wait.','കാത്തിരിപ്പ് സമയങ്ങൾ കൂട്ടരുത്. ചാരനിറമുള്ളിടത്ത് പുതിയ സമയമില്ല.')+
  '<br>'+officialLink(districtPortal+'#routes',tr('Pathanamthitta district','പത്തനംതിട്ട ജില്ല'))+
  ' · '+officialLink(districtPortal+'#advisories',tr('Advisories','അറിയിപ്പുകൾ'))+'</div>'
 const side=$('side')
 if(side.dataset.last!==html||!side.querySelector('.routeRows')){
  const focus=side.contains?.(document.activeElement)?document.activeElement?.dataset?.do:null
  side.innerHTML=html;side.dataset.last=html
  if(focus)side.querySelector('[data-do="'+focus+'"]')?.focus({preventScroll:true})
 }
}
function queuePanel(){
 const body='<p>'+officialLink(districtPortal+'#routes',tr('Pathanamthitta district route map','പത്തനംതിട്ട ജില്ലാ ഭൂപടം'))+'</p>'+
  '<section id="readings" aria-live="polite"></section>'+
  '<p class="small">'+tr('Reports expire after 45 minutes. Ages use the dashboard time and the control room’s relative timestamps. Estimated ranges come from the portal. Weather and bus figures use the dashboard time. Confirm with the district before travelling.',
   '45 മിനിറ്റിനുശേഷം വിവരങ്ങൾ മറയ്ക്കും. റിപ്പോർട്ടിന്റെ പഴക്കം ഭൂപടത്തിലെ സമയവും കൺട്രോൾ റൂം നൽകിയ വിവരവും ഉപയോഗിച്ചാണ് കണക്കാക്കുന്നത്. യാത്രയ്ക്കുമുമ്പ് ജില്ലാ ഭരണകൂടവുമായി സ്ഥിരീകരിക്കുക.')+'</p>'+
  '<details><summary>'+tr('Read a copied queue card','പകർത്തിയ ക്യൂ വിവരങ്ങൾ വായിക്കുക')+'</summary>'+
  '<label>'+tr('Paste the district Pilgrim Queue & Darshan Wait section, including its update time. This stays on your device.',
   'പോർട്ടലിലെ Pilgrim Queue & Darshan Wait ഭാഗം പുതുക്കിയ സമയം ഉൾപ്പെടെ പകർത്തി ഇവിടെ ചേർക്കുക. ഇത് ഉപകരണത്തിൽ മാത്രം സൂക്ഷിക്കും.')+
  '<textarea id="queuePaste" maxlength="50000" rows="5"></textarea></label>'+but('pasteQueue',tr('Read text','വായിക്കുക'))+'</details>'
 modal(tr('District queue updates','ജില്ലാ ക്യൂ വിവരങ്ങൾ'),body,but('close','Close')+but('refreshQueue',tr('Check for updates','പുതുക്കുക'),'primary','refresh'))
 live.panel=true;live.paste=null
 paintQueuePanel(Date.now())
 if(live.active||hostedDistrict||localDistrict)refreshQueue()
 else live.lastAttempt=null
}
function historyHTML(now){
 const history=readObservations(live.history,now)
 const data=[]
 for(const k of routeKeys){
  const rows=seriesFor(history,k)
  if(!rows.length)continue
  const latest=rows.at(-1),prior=rows.at(-2)
  const change=prior?latest[0]-prior[0]:null
  data.push([reportName(k),reportTime(latest[1],true),latest[0],change===null?'—':(change>0?'+':'')+change,rows.length])
 }
 if(!data.length)return '<p class="small">'+tr('No recent history available.','മുൻകാല വിവരങ്ങളില്ല.')+'</p>'
 return '<h3>'+tr('Last 24 hours · historical reports','കഴിഞ്ഞ 24 മണിക്കൂറിലെ റിപ്പോർട്ടുകൾ')+'</h3>'+
  '<p class="small">'+tr('Latest recorded wait and change from the preceding report, in minutes. Historical values may have expired.','മിനിറ്റിൽ അവസാനമായി രേഖപ്പെടുത്തിയ സമയവും തൊട്ടുമുമ്പുള്ളതിൽ നിന്നുള്ള മാറ്റവും. ഇവ പഴയതാകാം.')+'</p>'+
  tabular([tr('Place','സ്ഥലം'),tr('Last report','അവസാന റിപ്പോർട്ട്'),tr('Min','മി.'),'Δ',tr('Reports','റിപ്പോർട്ട്')],data)+
  but('queueCSV',tr('Download history CSV','CSV ഡൗൺലോഡ്'),'smallbtn')
}
function exportReports(){
 const rows=['checkpoint,report_time_ist,wait_minutes,level,flow']
 const history=readObservations(live.history)
 for(const k of routeKeys){
  for(const [wait,time,level,flow] of seriesFor(history,k)){
   const ist=istNow(Date.parse(time))
   rows.push([liveStops[k],ist.date+'T'+ist.clock+'+05:30',wait,level,flow].join(','))
  }
 }
 saveFile('sabarimala-reports-'+istNow().date+'.csv',rows.join('\r\n')+'\r\n','text/csv')
}
// The former queue card has no calendar date. Keep it visibly separate
// from the nine dated cards, including for manually pasted text.
function queueHTML(raw,manual=false,now=Date.now()){
 const q=checkQueueData(raw,now)
 const origin=manual?tr('Pasted text · unverified','പകർത്തിയ വിവരങ്ങൾ · സ്ഥിരീകരിച്ചിട്ടില്ല'):
  tr('Undated district summary','തീയതിയില്ലാത്ത ജില്ലാ സംഗ്രഹം')
 let html='<p><b>'+origin+'</b></p>'
 if(!manual)html+='<p class="small">'+tr('Portal checked','പോർട്ടൽ പരിശോധിച്ചത്')+' · '+reportTime(q.checkedAt,true)+'</p>'
 html+=note(tr('Queue card time ','ക്യൂ വിവരം പുതുക്കിയ സമയം ')+q.queueClock+
  tr(' IST · date unknown. Excluded from the route map.',' IST · തീയതിയില്ല. ഭൂപടത്തിൽ ഉപയോഗിക്കില്ല.'),'caution')
 if(q.stale||q.oldClock)return html+note(tr('Waits hidden after 45 minutes.','45 മിനിറ്റിനുശേഷം സമയങ്ങൾ മറച്ചു.'),'caution')
 const card=(name,value)=>'<div><small>'+name+'</small><b>'+value+' min</b></div>'
 html+='<div class="readingCards">'+card('Pamba',q.pamba)+card('Sannidhanam',q.temple)+'</div>'
 if(q.nil!==null)html+='<p class="small">'+tr('Nilakkal spot booking · time unknown','നിലയ്ക്കൽ സ്പോട്ട് ബുക്കിങ് · സമയം അറിയില്ല')+' · '+q.nil+' min</p>'
 return html
}
function paintQueuePanel(now){
 const snapshot=live.snapshot
 const manual=!!live.paste
 if(manual||snapshot?.schema===1){
  const summary=manual?live.paste:live.summary
  try{
   $('readings').innerHTML=queueHTML(summary,manual,now)+(!manual&&live.error?note(tr('Refresh failed','പുതുക്കാനായില്ല'),'caution'):'')
  }catch{
   $('readings').innerHTML=note(tr('Check the device time and try again.','ഉപകരണത്തിലെ സമയം പരിശോധിക്കുക.'),'caution')
  }
  return
 }
 const view=reportView(snapshot,now)
 let html='<p><b>'+reportSource(snapshot,view)+'</b></p>'
 if(live.error)html+=note(tr('Could not refresh. Check the original district map.','പുതുക്കാനായില്ല. ജില്ലാ ഭൂപടം പരിശോധിക്കുക.'),'caution')
 if(snapshot){
  html+='<p class="small">'+tr('Portal checked','പോർട്ടൽ പരിശോധിച്ചത്')+' · '+reportTime(snapshot.checkedAt,true)+'</p>'
  if(view.expired)html+=note(tr('Older than 45 minutes. Waits hidden.','45 മിനിറ്റ് കഴിഞ്ഞു. സമയങ്ങൾ മറച്ചു.'),'caution')
  else{
   html+=darshanSummary(view,now)
   html+=tabular([tr('Place','സ്ഥലം'),tr('Wait','കാത്തിരിപ്പ്'),tr('Status and age','സ്ഥിതി'),tr('Weather','കാലാവസ്ഥ')],
    routeKeys.map(k=>{
     const row=view.rows[k]
     return [reportName(k)+(k==='nil'?tr(' · spot booking',' · സ്പോട്ട് ബുക്കിങ്'):''),reportWait(row),reportInfo(row),reportWeather(row)||'—']
    }))
   const b=view.buses
   if(b)html+='<h3>KSRTC · '+reportName('pamba')+'</h3><p>'+tr('Last hour','കഴിഞ്ഞ മണിക്കൂർ')+' · '+fmt(b.arrived)+tr(' arrived',' എത്തി')+' · '+fmt(b.left)+tr(' left',' മടങ്ങി')+' · '+fmt(b.passengers)+tr(' pilgrims',' തീർഥാടകർ')+
    (b.day?'<br>'+b.day+' · '+fmt(b.totalBuses)+tr(' buses',' ബസുകൾ')+' · '+fmt(b.totalPassengers)+tr(' pilgrims',' തീർഥാടകർ'):'')+'</p>'
  }
 }
 html+=historyHTML(now)
 $('readings').innerHTML=html
}
function pasteQueue(){
 try{
  live.paste=parsePortalText($('queuePaste').value)
  paintQueuePanel(Date.now())
  $('problem').innerText=''
 }catch{issue(tr('Include the full queue card with the update time and both waits.','സമയം ഉൾപ്പെടെ പമ്പയിലെയും സന്നിധാനത്തെയും വിവരങ്ങൾ ചേർക്കുക.'))}
}
function stopQueueUpdates(){
 live.panel=false;live.paste=null;live.weatherPanel=false
 if(!live.active){live.request?.abort();live.request=null}
}
async function districtJSON(name,request){
 const path=localDistrict?'/'+name:queueFeed.replace('waits.json',name)
 const response=await fetch(path+'?minute='+Math.floor(Date.now()/minuteMs),{
  signal:request.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'
 })
 if(!response.ok)throw Error('No public readings')
 return response.json()
}
async function refreshQueue(manual=true){
 if(manual&&live.panel){live.paste=null;$('problem').innerText=''}
 if(live.request){updateLiveUI();return}
 const request=new AbortController()
 live.request=request
 live.lastAttempt=Date.now()
 const timeout=setTimeout(()=>request.abort(),localDistrict?45000:12000)
 updateLiveUI()
 try{
  const raw=await districtJSON('waits.json',request)
  const next=readDistrict(raw)
  if(live.request!==request)return
  const prev=live.snapshot
  const keep=prev?.schema===2&&!reportView(prev).expired&&(next.schema!==2||next.sourceAt<prev.sourceAt)
  if(!keep){live.snapshot=next;live.summary=next.schema===1?checkQueueData(raw):null}
  live.error=!!keep
  if(live.panel&&!live.paste&&next.schema===2){
   updateLiveUI()
   try{
    const history=await districtJSON('history.json',request)
    if(live.request===request)live.history=readObservations(history)
   }catch{} // The current report is useful even without the archive.
  }
 }catch{if(live.request===request)live.error=true}
 finally{
  clearTimeout(timeout)
  if(live.request===request){
   live.request=null
   updateLiveUI()
  }
 }
}
