// Run comparisons one copy at a time. A replacement dialog invalidates
// the previous progress element so an old timer cannot overwrite results.
function runCopies(title,build,next,finish,cancel){
 modal(title,'<div class="tripBusy">'+ic('chart',32)+'<h3 id="batchLabel" role="status"></h3>'+
  '<progress id="batchBar" aria-label="'+title+'"></progress><p id="batchClock"></p></div>',but(cancel,'Cancel calculation'))
 const marker=$('batchLabel')
 let job=null,index=0
 const reports=[]
 function batch(){
  if(!dialog.open||$('batchLabel')!==marker)return
  try{
   if(!job){
    const spec=next(index,reports)
    if(!spec){finish(reports);return}
    marker.textContent=spec.label
    job=build(spec)
   }
   const deadline=performance.now()+22
   while(!job.finished&&performance.now()<deadline)job.step()
   $('batchClock').textContent=tripStamp(job.run.cfg.start,job.run.t)+' IST'
   if(job.finished){
    reports.push(job.report())
    index++
    job=null
   }
   setTimeout(batch,0)
  }catch(error){handle(cancel);issue(error.message)}
 }
 setTimeout(batch,0)
}

let comparedTrips=[],lastJourney=null
function compareArrivals(input,gap){
 const choices=arrivalChoices(sim,input,gap)
 if(choices.length<2)return issue(tr('Two arrivals must fit before the first 24 hours end. Choose a time at or after the current clock, shorten the interval or restart the scenario.',
  'ആദ്യ 24 മണിക്കൂറിൽ കുറഞ്ഞത് രണ്ട് സമയങ്ങൾ വേണം. ഇപ്പോഴത്തെ സമയമോ അതിനു ശേഷമുള്ള സമയമോ കുറഞ്ഞ ഇടവേളയോ തിരഞ്ഞെടുക്കുക. ആവശ്യമെങ്കിൽ സിമുലേഷൻ വീണ്ടും തുടങ്ങുക.'))
 journeyInput=input
 comparedTrips=[]
 runCopies(tr('Comparing arrivals','എത്തുന്ന സമയങ്ങളുടെ താരതമ്യം'),s=>new JourneyTrial(sim,s.input),
  i=>i<choices.length&&{input:choices[i],label:(i+1)+' / '+choices.length+' · '+clockFmt(choices[i].minute)+' IST'},
  results=>{comparedTrips=results;arrivalResults()},'reviseJourney')
}
function arrivalResults(){
 const all=comparedTrips,winners=shortestTrips(all)
 const stamp=(a,t)=>t==null?'—':tripStamp(a.base,t)
 let body='<div class="tripIntro"><strong>'+names(all[0].input.origin)+'</strong><span>'+scenarioName(sim.cfg)+' · IST</span></div>'
 if(winners.length)body+=note('<strong>'+tr('Shortest simulated wait','ഏറ്റവും കുറഞ്ഞ കാത്തിരിപ്പ്')+' · '+durationText(tripWait(winners[0]))+
  '</strong><br>'+winners.map(a=>stamp(a,a.start)).join(' / '))
 else body+=note(tr('No journey finished. Open a result to check the reason.','യാത്രകളൊന്നും പൂർത്തിയായില്ല. കാരണം കാണാൻ ഫലം തുറക്കുക.'),'caution')
 body+='<div class="compareCards">'+all.map((a,i)=>{
  const complete=a.exit!==null,back=a.visits.find(v=>v.k==='home')?.at
  const pair=(key,value)=>'<div><small>'+key+'</small><b>'+value+'</b></div>'
  return '<article class="trialCard '+(winners.includes(a)?'preferred':'')+'"><h3>'+stamp(a,a.start)+
   (a.input.minute===journeyInput.minute?' · '+tr('Selected','തിരഞ്ഞെടുത്തത്'):'')+'</h3>'+
   pair(tr('Wait incl. stops','ആകെ കാത്തിരിപ്പ്'),complete?durationText(tripWait(a)):tr('Incomplete','അപൂർണം'))+
   pair(tr('Darshan','ദർശനം'),stamp(a,a.darshan?.start))+pair(tr('Nilakkal return','നിലയ്ക്കൽ മടക്കം'),stamp(a,back))+
   pair(tr('Total journey','യാത്രാസമയം'),complete?durationText(a.end-a.start):'—')+
   but('tripResult-'+i,tr('View journey','യാത്ര കാണുക'),'smallbtn','arrow')+'</article>'
 }).join('')+'</div>'
 body+='<p class="small">'+tr('Same start point, pace and crowd scenario. Only completed trips are ranked by queue time plus stops in transit. New arrivals stop after 24 hours, which can shorten late trips.',
  'ഒരേ ആരംഭസ്ഥലം, വേഗം, തിരക്ക്. പൂർത്തിയായ യാത്രകളിലെ ക്യൂ സമയവും വഴിയിലെ തടസ്സങ്ങളും കൂട്ടിയാണ് താരതമ്യം. 24 മണിക്കൂർ കഴിഞ്ഞാൽ പുതിയ ആളുകൾ വരാത്തതിനാൽ പിന്നീടുള്ള യാത്രകൾ വേഗത്തിലാകാം.')+'</p>'+tripDisclaimer()
 modal(tr('Compare arrival times','എത്തുന്ന സമയം താരതമ്യം ചെയ്യുക'),body,but('reviseJourney','Change details')+but('close','Done','primary'))
}
function journeyMessage(a){
 const stamp=t=>translate(tripStamp(a.base,t))+' IST'
 const lines=[tr('Sabarimala · simulated journey','ശബരിമല · യാത്രാ സിമുലേഷൻ'),
  translate(scenarioName(sim.cfg)),translate(names(a.input.origin))+' · '+stamp(a.start)]
 if(a.exit===null)lines.push(tr('Incomplete journey · partial times only','അപൂർണ യാത്ര · ഇതുവരെ ലഭിച്ച സമയങ്ങൾ മാത്രം'))
 const add=(en,ml,t)=>{if(t!=null&&t<=a.end)lines.push(tr(en,ml)+' · '+stamp(t))}
 add('Sannidhanam','സന്നിധാനം',a.visits.find(v=>v.k==='temple')?.at)
 add('Darshan','ദർശനം',a.darshan?.start)
 add('Pamba return','പമ്പ മടക്കം',a.visits.find(v=>v.k==='back')?.at)
 add('Nilakkal return','നിലയ്ക്കൽ മടക്കം',a.visits.find(v=>v.k==='home')?.at)
 lines.push(tr('Waiting','കാത്തിരിപ്പ്')+' · '+translate(durationText(tripWait(a))),
  tr('Time simulated','യാത്രാസമയം')+' · '+translate(durationText(a.end-a.start)),
  tr('Estimates only. Check official updates before travelling.','ഇവ ഏകദേശ കണക്കുകളാണ്. യാത്രയ്ക്ക് മുമ്പ് ഔദ്യോഗിക വിവരങ്ങൾ പരിശോധിക്കുക.'),
  'https://techneram.github.io/Sabarimala/')
 return lines.join('\n')
}
function shareTrip(){
 const message=journeyMessage(lastJourney)
 modal(tr('Share journey','യാത്ര പങ്കിടുക'),
  '<p>'+tr('Review the message before opening WhatsApp. Your age and walking speed are omitted. You choose who receives it.',
  'വാട്‌സ്ആപ്പ് തുറക്കുന്നതിനു മുമ്പ് സന്ദേശം പരിശോധിക്കുക. പ്രായവും നടത്തത്തിന്റെ വേഗവും ഉൾപ്പെടില്ല. ആർക്കാണ് അയയ്ക്കേണ്ടതെന്ന് നിങ്ങൾ തിരഞ്ഞെടുക്കുക.')+
  '</p><textarea id="shareText" readonly rows="12" aria-label="'+tr('Journey summary','യാത്രയുടെ സംഗ്രഹം')+'"></textarea><small role="status" id="copyNote"></small>',
  but('backToTrip',tr('Back','തിരികെ'))+but('copyTrip',tr('Copy text','പകർത്തുക'))+
  '<a class="sourceLink primary" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text='+encodeURIComponent(message)+'">'+tr('Open WhatsApp','വാട്‌സ്ആപ്പ് തുറക്കുക')+'</a>')
 $('shareText').value=message
}
async function copyTrip(){
 const area=$('shareText')
 try{await navigator.clipboard.writeText(area.value);if(dialog.open&&$('shareText')===area)$('copyNote').textContent=tr('Copied','പകർത്തി')}
 catch{if(!dialog.open||$('shareText')!==area)return;area.focus();area.select();issue(tr('Use Copy on the selected text.','തിരഞ്ഞെടുത്ത സന്ദേശം പകർത്തുക.'))}
}
