const staffCaution=()=>note(tr('Experimental simulation only. These results cannot establish safe staffing, route controls or real deployment decisions.',
 'പരീക്ഷണ സിമുലേഷൻ മാത്രം. യഥാർഥ പോലീസ് വിന്യാസത്തിനോ തിരക്ക് നിയന്ത്രിക്കാനോ സുരക്ഷ തീരുമാനിക്കാനോ ഈ ഫലങ്ങൾ ഉപയോഗിക്കരുത്.'),'caution')
function staffPanel(){
 const c=sim.cfg,free=c.pool-teamCount(c)
 const body=staffCaution()+
  '<div class="tripIntro"><strong>'+scenarioName(c)+'</strong><span>'+tripStamp(c.start,sim.t)+' IST</span></div>'+
  note(fmt(teamCount(c))+' / '+fmt(c.pool)+' '+tr('officers assigned','പോലീസുകാരെ നിയോഗിച്ചു')+' · '+fmt(free)+' '+tr('available in reserve','കരുതൽ സേനയിൽ ലഭ്യം'))+
  grid('<label>'+tr('Trial length','പരീക്ഷണ ദൈർഘ്യം')+'<select id="staffMinutes">'+selectHTML({30:'30 min',60:'60 min',120:'120 min',180:'180 min'},60)+'</select></label>'+
  '<label>'+tr('Maximum extra officers','അധികമായി ലഭ്യമായ പോലീസുകാർ')+'<input type="number" required min="0" max="'+free+'" value="'+free+'" id="staffBudget"></label>')+
  '<p>'+tr('The model ranks stops by time spent in queues and tests adding reserves up to each stop’s staffing limit. It also tests slower releases when downstream stops reach 85% occupancy or a path queue persists for five minutes.',
  'ക്യൂവിൽ ചെലവിട്ട ആകെ സമയമനുസരിച്ച് സ്ഥലങ്ങളെ ക്രമീകരിച്ച് ഒഴിവുള്ള തസ്തികകളിൽ മാത്രം അധിക പോലീസുകാരെ ചേർത്ത് പരീക്ഷിക്കുന്നു. അടുത്ത സ്ഥലത്ത് 85% നിറയുമ്പോഴോ വഴിയിൽ അഞ്ച് മിനിറ്റ് തുടർച്ചയായി ക്യൂ ഉണ്ടാകുമ്പോഴോ ആളുകളെ കടത്തിവിടുന്നതിന്റെ നിരക്ക് കുറച്ചും പരീക്ഷിക്കുന്നു.')+'</p>'+
  '<p class="small">'+tr('All options use the same simulated arrivals and incidents. Existing posts stay in place. The main run is unchanged.',
  'എല്ലാ പരീക്ഷണങ്ങളിലും ഒരേ ആളുകളും സംഭവങ്ങളുമാണ്. നിലവിലെ വിന്യാസവും പ്രധാന സിമുലേഷനും മാറില്ല.')+'</p>'
 modal(tr('Police staffing & crowd regulation','പോലീസ് വിന്യാസവും തിരക്ക് നിയന്ത്രണവും'),body,but('police',tr('Edit staffing','വിന്യാസം മാറ്റുക'))+but('close','Close')+but('runStaff',tr('Test options','പരീക്ഷിക്കുക'),'primary','play'))
}
function runStaff(){
 if(sim.ended)return issue(tr('Start a scenario with active pilgrims or future arrivals.','ആളുകളുള്ള ഒരു സിമുലേഷൻ തുടങ്ങുക.'))
 if(!$('staffBudget').reportValidity())return
 const minutes=Math.min(+$('staffMinutes').value,10080-sim.t),budget=+$('staffBudget').value
 const plans=[{label:tr('Current rules','നിലവിലെ രീതി'),add:[],meter:false}]
 function next(i,results){
  if(i===1){
   const add=reservePlan(sim.cfg,results[0].pressure,budget)
   if(add.length)plans.push({label:tr('Extra officers','അധിക പോലീസ്'),add,meter:false})
   if(!sim.metered){
    plans.push({label:tr('Slower releases','നിയന്ത്രിത പ്രവേശനം'),add:[],meter:true})
    if(add.length)plans.push({label:tr('Both changes','രണ്ടും ഒരുമിച്ച്'),add,meter:true})
   }
  }
  return plans[i]
 }
 runCopies(tr('Testing staffing and flow','വിന്യാസവും ഒഴുക്കും പരിശോധിക്കുന്നു'),p=>new StaffingTrial(sim,minutes,p.add,p.meter),next,
  results=>staffResults(plans,results,minutes,budget),'staff')
}
function staffResults(plans,reports,minutes,budget){
 const baseline=reports[0],best=preferredTrial(reports),index=reports.indexOf(best)
 const delta=n=>(n>0?'+':'')+fmt(n)
 const plan=plans.find(a=>a.add.length)?.add||[]
 const saved=baseline.delay-best.delay
 let body=staffCaution()+note('<strong>'+tr('Model recommendation','മാതൃകയുടെ നിർദേശം')+' · '+plans[index].label+'</strong><br>'+
  (index===0?tr('No tested alternative reduced crowding or delay while maintaining all comparison measures.','മറ്റ് അളവുകൾ മോശമാകാതെ തിരക്കോ കാത്തിരിപ്പോ കുറയ്ക്കുന്ന മറ്റൊരു രീതി കണ്ടെത്തിയില്ല.'):
   tr('Wait saved in person-minutes','ലാഭിച്ച ആകെ കാത്തിരിപ്പ് (വ്യക്തി-മിനിറ്റ്)')+' · '+fmt(saved)+'<br>'+
   tr('Reduction above 85% occupancy in person-minutes','85% പരിധിക്കു മുകളിലെ തിരക്കിൽ വന്ന കുറവ് (വ്യക്തി-മിനിറ്റ്)')+' · '+fmt(baseline.excess-best.excess)))+
  '<h3>'+durationText(minutes)+' · '+tr('All stops and paths','എല്ലാ സ്ഥലങ്ങളും വഴികളും')+'</h3>'+
  tabular([tr('Trial','പരീക്ഷണം'),tr('Wait','കാത്തിരിപ്പ്'),tr('Change','മാറ്റം'),tr('Above 85%','85% കവിഞ്ഞത്'),tr('Peak stopped','പരമാവധി തടഞ്ഞവർ'),tr('Peak / m²','പരമാവധി / മീ²'),tr('Darshan','ദർശനം'),tr('Departed','മടങ്ങിയവർ')],
   reports.map((a,i)=>[(i===index?'✓ ':'')+plans[i].label,fmt(a.delay),delta(a.delay-baseline.delay),fmt(a.excess),fmt(a.peakStopped),num(a.density,2)+'<br><small>'+(a.at?names(a.at):'—')+'</small>',fmt(a.seen),fmt(a.done)]))+
  '<p class="small">'+tr('Wait and occupancy above 85% are summed in person-minutes. The model prefers the lowest excess occupancy, then the shortest total wait. It rejects increases in either measure, peak stopped walkers or peak local density, and drops in darshans or departures.',
  'കാത്തിരിപ്പും 85% പരിധിക്ക് മുകളിലെ തിരക്കും വ്യക്തി-മിനിറ്റിലാണ്. ആദ്യം അധിക തിരക്കും തുടർന്ന് ആകെ കാത്തിരിപ്പും കുറവുള്ള രീതി തിരഞ്ഞെടുക്കും. ഇവയോ വഴിയിൽ നിൽക്കുന്നവരുടെ പരമാവധി എണ്ണമോ പ്രാദേശിക സാന്ദ്രതയോ വർധിച്ചാൽ ഒഴിവാക്കും. ദർശനങ്ങളോ മടക്കയാത്രകളോ കുറയാനും പാടില്ല.')+'</p>'+
  '<h3>'+tr('Reserve allocation tested','പരീക്ഷിച്ച അധിക വിന്യാസം')+' · '+plan.reduce((s,a)=>s+a.n,0)+' / '+budget+'</h3>'
 if(plan.length)body+=tabular([tr('Place','സ്ഥലം'),tr('Assigned','നിലവിൽ'),tr('Added','അധികം'),tr('Trial total','ആകെ')],plan.map(p=>[names(p.k),p.from,'+'+p.n,p.from+p.n]))
 else body+=note(tr('No extra officers were tested. There were no reserves within the selected budget or no queued stops with spare staffing capacity.',
 'പരീക്ഷണത്തിൽ അധിക പോലീസുകാരെ ചേർത്തില്ല. തിരഞ്ഞെടുത്ത പരിധിയിൽ ആളുകൾ ലഭ്യമല്ല അല്ലെങ്കിൽ ക്യൂ ഉള്ള സ്ഥലങ്ങളിൽ അധിക നിയമനത്തിന് ഒഴിവില്ല.'))
 const top=ids.filter(k=>baseline.pressure[k]).sort((a,b)=>baseline.pressure[b]-baseline.pressure[a]).slice(0,5)
 if(top.length)body+='<h3>'+tr('Longest total queues under current rules','നിലവിലെ രീതിയിൽ ഏറ്റവും കൂടുതൽ കാത്തിരിപ്പുള്ള സ്ഥലങ്ങൾ')+'</h3>'+
  comparisonBars(top.map(k=>[names(k),baseline.pressure[k]]))+'<small>'+tr('Person-minutes at stops','സ്ഥലങ്ങളിലെ കാത്തിരിപ്പ് (വ്യക്തി-മിനിറ്റ്)')+'</small>'
 modal(tr('Staffing trial results','വിന്യാസ പരീക്ഷണ ഫലങ്ങൾ'),body,but('staff',tr('Try again','വീണ്ടും പരീക്ഷിക്കുക'))+but('strategies',tr('Other strategies','മറ്റ് രീതികൾ'))+but('close','Done','primary'))
}
