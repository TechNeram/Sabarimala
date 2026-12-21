let queueTimer,queueRequest
function stopQueueUpdates(){
 clearTimeout(queueTimer)
 queueRequest?.abort()
 queueRequest=null
}
function queuePanel(){
 const body='<p>'+tr('Reported waiting times from the Pathanamthitta district portal. The simulation uses its own queues and clock.',
  'പത്തനംതിട്ട ജില്ലാ പോർട്ടലിൽ പ്രസിദ്ധീകരിച്ച കാത്തിരിപ്പ് സമയങ്ങൾ. സിമുലേഷനിലെ സമയവും ക്യൂകളും വേറെയാണ്.')+'</p>'+
  '<section id="readings" role="status"></section>'+
  '<p>'+officialLink(districtPortal,tr('Open the district portal','ജില്ലാ പോർട്ടൽ തുറക്കുക'))+'</p>'+
  '<p class="small">'+tr('The portal shows an update time without a date. The check time only tells you when the page was retrieved. Confirm current conditions with the district administration.',
   'പോർട്ടലിലെ പുതുക്കിയ സമയത്തിനൊപ്പം തീയതിയില്ല. പരിശോധിച്ച സമയം പേജ് ലഭിച്ച സമയമാണ്. നിലവിലെ സ്ഥിതി ജില്ലാ ഭരണകൂടം വഴി ഉറപ്പാക്കുക.')+'</p>'+
  '<details><summary>'+tr('Read a copied queue card','പകർത്തിയ ക്യൂ വിവരങ്ങൾ വായിക്കുക')+'</summary>'+
  '<label>'+tr('Paste the text of the portal’s Pilgrim Queue & Darshan Wait section, including its update time. This stays on your device.',
   'പോർട്ടലിലെ Pilgrim Queue & Darshan Wait ഭാഗം പുതുക്കിയ സമയം ഉൾപ്പെടെ പകർത്തി ഇവിടെ ചേർക്കുക. ഇത് നിങ്ങളുടെ ഉപകരണത്തിൽ മാത്രമേ സൂക്ഷിക്കൂ.')+
  '<textarea id="queuePaste" maxlength="50000" rows="5"></textarea></label>'+but('pasteQueue',tr('Read text','വായിക്കുക'))+'</details>'
 modal(tr('District queue updates','ജില്ലാ ക്യൂ വിവരങ്ങൾ'),body,but('close','Close')+but('refreshQueue',tr('Check for updates','പുതുക്കുക'),'primary','refresh'))
 if(window.location?.origin==='https://techneram.github.io')refreshQueue()
 else $('readings').innerHTML=note(tr('Select Check for updates to request the latest public snapshot online.','ഓൺലൈനിലെ വിവരങ്ങൾ ലഭിക്കാൻ പുതുക്കുക അമർത്തുക.'))
}
function queueHTML(snapshot,manual=false,now=Date.now()){
 const q=checkQueueData(snapshot,now)
 const checked=new Date(q.checkedAt).toLocaleString(tr('en-GB','ml-IN'),{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short',hour12:false})
 const source=manual?tr('Pasted text · unverified','പകർത്തിയ വിവരങ്ങൾ · സ്ഥിരീകരിച്ചിട്ടില്ല'):tr('Portal checked','പോർട്ടൽ പരിശോധിച്ചത്')
 let html='<p class="small">'+source+' · '+checked+' IST<br>'+tr('Queue card time','ക്യൂ വിവരം പുതുക്കിയ സമയം')+' · '+q.queueClock+' IST</p>'
 if(q.stale)return html+note(tr('The last check is at least 45 minutes old. Wait times are hidden. Open the portal for updates.',
  'പരിശോധിച്ചിട്ട് 45 മിനിറ്റോ അതിലധികമോ ആയി. പഴയ കണക്കുകൾ മറച്ചിരിക്കുന്നു. പോർട്ടൽ പരിശോധിക്കുക.'),'caution')
 if(q.oldClock)html+=note(tr('The queue card time appears old. Treat these figures as a previous report.','ക്യൂ വിവരം പഴയതായിരിക്കാം. താഴെ കൊടുത്തിരിക്കുന്നത് മുൻപ് പ്രസിദ്ധീകരിച്ച കണക്കുകളാണ്.'),'caution')
 const row=(title,n)=>'<div><small>'+title+'</small><b>'+durationText(n)+'</b></div>'
 html+='<div class="readingCards">'+row('Pamba',q.pamba)+row('Sannidhanam',q.temple)+'</div>'
 if(q.nil!==null)html+='<p class="small">'+tr('Nilakkal spot booking · separate portal summary, update time unknown','നിലയ്ക്കൽ സ്പോട്ട് ബുക്കിങ് · പ്രത്യേക റിപ്പോർട്ട്, പുതുക്കിയ സമയം ലഭ്യമല്ല')+' · '+durationText(q.nil)+'</p>'
 return html
}
function pasteQueue(){
 const marker=$('readings')
 try{
  const snapshot=parsePortalText($('queuePaste').value)
  stopQueueUpdates()
  marker.innerHTML=queueHTML(snapshot,true)
  $('problem').innerText=''
  queueTimer=setTimeout(()=>{if($('readings')===marker)marker.innerHTML=queueHTML(snapshot,true)},queueLimit*60000)
 }catch{issue(tr('Include the full queue card with the update time and both waits.','സമയം ഉൾപ്പെടെ പമ്പയിലെയും സന്നിധാനത്തെയും കാത്തിരിപ്പ് വിവരങ്ങൾ മുഴുവൻ ചേർക്കുക.'))}
}
async function refreshQueue(){
 stopQueueUpdates()
 $('problem').innerText=''
 const el=$('readings'),request=new AbortController()
 queueRequest=request
 const timeout=setTimeout(()=>request.abort(),9000)
 const currentRequest=()=>queueRequest===request&&dialog.open&&$('readings')===el
 el.innerHTML=note(tr('Checking for published waits…','കാത്തിരിപ്പ് വിവരങ്ങൾ പരിശോധിക്കുന്നു…'))
 let delay=5*60000
 try{
  const response=await fetch(queueFeed,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:request.signal})
  if(!response.ok)throw Error('Unavailable')
  const snapshot=await response.json()
  if(!currentRequest())return
  const q=checkQueueData(snapshot)
  el.innerHTML=queueHTML(snapshot)
  if(!q.stale)delay=Math.min(delay,Math.max(1000,Date.parse(q.checkedAt)+queueLimit*60000-Date.now()))
 }catch{
  if(currentRequest())el.innerHTML=note(tr('Queue readings are unavailable. Check the district portal directly or paste its queue card below.',
   'ക്യൂ വിവരങ്ങൾ ഇപ്പോൾ ലഭ്യമല്ല. ജില്ലാ പോർട്ടൽ നേരിട്ട് പരിശോധിക്കാം അല്ലെങ്കിൽ അതിലെ വിവരങ്ങൾ താഴെ ചേർക്കാം.'),'caution')
 }finally{
  clearTimeout(timeout)
  if(currentRequest())queueTimer=setTimeout(()=>{if(currentRequest())refreshQueue()},delay)
 }
}
