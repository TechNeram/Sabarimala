// The bulletins count arrivals for darshan. They do not describe how many
// were at a particular gate in any given minute.
const dailyCounts=[
 {date:'2026-11-16',count:23381},
 {date:'2026-11-30',count:88531,pulmedu:2910},
 {date:'2026-12-01',count:83579},
 {date:'2026-12-11',count:101540}
]
const bulletinA='https://sabarimala.kerala.gov.in/uploads/press/pdf_6b0ff742759419.33861893.pdf#page=3'
const bulletinB='https://www.sabarimala.kerala.gov.in/uploads/press/pdf_6b1f895c7bd609.33015362.pdf#page=1'
function dayLabel(d){
 return new Date(d.date+'T12:00:00Z').toLocaleDateString(tr('en-GB','ml-IN'),{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})
}
function historicalConfig(d){
 const c=preset('mandala')
 c.mode='historic'
 c.start=0
 c.demand=d.count
 if(d.pulmedu)c.sathram=Math.round(100*d.pulmedu/d.count)
 for(const k of ids)c.places[k].initial=0
 return c
}
function scenarioName(c){
 const day=c.mode==='historic'&&dailyCounts.find(d=>d.count===c.demand)
 return day?dayLabel(day)+' · '+fmt(c.demand):cases[c.mode]
}
function comparisonBars(rows){
 const max=Math.max(1,...rows.map(r=>r[1]))
 return rows.map(([title,n])=>'<div class="profileBar"><span>'+title+'</span><i aria-hidden="true"><i style="width:'+100*n/max+'%"></i></i><b>'+fmt(n)+'</b></div>').join('')
}
function officialLink(url,label){
 return '<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>'
}
function historyPanel(){
 const selected=sim.cfg.mode==='historic'?dailyCounts.find(d=>d.count===sim.cfg.demand):null
 let body='<h3 style="margin-top:0">'+tr('Reported daily pilgrim counts','ദിവസേനയെത്തിയ തീർഥാടകരുടെ ഔദ്യോഗിക കണക്ക്')+'</h3>'+
  comparisonBars(dailyCounts.map(d=>[dayLabel(d),d.count]))+
  '<p class="small">'+tr('Kerala government bulletins','കേരള സർക്കാർ അറിയിപ്പുകൾ')+' · '+officialLink(bulletinA,tr('16 & 30 Nov, 1 Dec','നവം 16, 30, ഡിസം 1'))+' · '+officialLink(bulletinB,tr('11 Dec','ഡിസം 11'))+'</p>'+
  '<label>'+tr('Use a daily count as simulated demand','ഒരു ദിവസത്തെ കണക്ക് സിമുലേഷനിൽ ഉപയോഗിക്കുക')+'<select id="dayCount">'+
  selectHTML(Object.fromEntries(dailyCounts.map((d,i)=>[i,dayLabel(d)+' · '+fmt(d.count)])),selected?dailyCounts.indexOf(selected):3)+'</select></label>'+
  '<p class="small" id="dayMix" style="margin-top:10px"></p>'+
  note(tr('Starting this scenario replaces the current run. It starts at midnight with empty routes and spreads the daily total over 24 hours using the model’s morning and evening pattern. Hourly arrivals, route queues and delays are estimates.',
   'ഈ സിമുലേഷൻ തിരഞ്ഞെടുത്താൽ നിലവിലെ പരീക്ഷണം അവസാനിക്കും. അർധരാത്രിയിൽ ഒഴിഞ്ഞ വഴികളിൽ തുടങ്ങി രാവിലെ, വൈകുന്നേരം തിരക്ക് കൂടുന്ന രീതിയിൽ ആളുകളെ 24 മണിക്കൂറിലായി എത്തിക്കും. ഓരോ മണിക്കൂറിലെയും വരവും ക്യൂവും കാലതാമസവും ഏകദേശ കണക്കുകളാണ്.'),'caution')
 if(selected){
  const reached=sim.places.temple.passed+sim.places.temple.here
  body+=note(tr('Current simulation','നിലവിലെ സിമുലേഷൻ')+' · '+dayLabel(selected)+'<br>'+tripStamp(0,sim.t)+' IST · '+
   fmt(sim.generated)+' '+tr('arrivals generated','യാത്ര തുടങ്ങിയവർ')+' · '+fmt(reached)+' '+tr('reached Sannidhanam','സന്നിധാനത്ത് എത്തി'))
 }
 modal(tr('Historical crowd data','മുൻ ദിവസങ്ങളിലെ തിരക്ക്'),body,but('benchmark',tr('Calibration checks','മാതൃക പരിശോധിക്കുക'))+but('close','Cancel')+but('useDay',tr('Start day','ദിവസം തുടങ്ങുക'),'primary','play'))
 const selector=$('dayCount')
 selector.onchange=()=>{
  const d=dailyCounts[+selector.value]
  $('dayMix').textContent=d.pulmedu?tr('Of 88,531 reported, 2,910 came via Pulmedu. The simulation uses a rounded 3% for that route.',
   '88,531 പേരിൽ 2,910 പേർ പുല്ലുമേട് വഴിയെത്തി. സിമുലേഷനിൽ ഈ വഴിക്ക് ഏകദേശം 3% നൽകിയിട്ടുണ്ട്.'):
   tr('This day uses the model’s default route shares. The reported total sets the scale of demand only.','വഴികളിലെ അനുപാതം മാതൃകയിലെ സാധാരണ ക്രമത്തിലാണ്. ആകെ ആളുകളുടെ എണ്ണം മാത്രമാണ് റിപ്പോർട്ടിൽ നിന്നെടുത്തത്.')
 }
 selector.onchange()
}
function useDay(){
 const c=historicalConfig(dailyCounts[+$('dayCount').value])
 wasRunning=false;closeModal();restart(c);selectView('all');setRun(true)
 showToast(scenarioName(c)+' · '+tr('Simulated day','സിമുലേഷൻ'))
}
