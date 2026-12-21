// Coordinates describe the schematic drawing only. Walking time, length,
// width, route choice and throughput are explicit model inputs.
function hasDesign(d=trialSettings.layout){
 return [d.stops,d.paths,d.gates].some(x=>Object.keys(x).length)
}
function plannedPoints(layout,id){
 if(!id.startsWith('new_'))return edges[id].p
 const k=id.slice(4),path=layout.paths[k]
 return [xy[k],...path.bends,xy[path.dest]]
}
function designPoint(points,fraction){
 const distances=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]))
 let rest=fraction*distances.reduce((a,b)=>a+b,0)
 for(let i=0;i<distances.length;i++){
  if(rest<=distances[i])return points[i].map((a,n)=>a+(points[i+1][n]-a)*rest/(distances[i]||1))
  rest-=distances[i]
 }
 return points.at(-1)
}
function designStroke(ctx,u,v,points,color,width){
 ctx.beginPath()
 for(const [x,y] of points)ctx.lineTo(u(x),v(y))
 ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
}
function paintDesign(g,u,v,d,counts){
 g.save();g.lineCap='round';g.lineJoin='round'
 for(const k of Object.keys(d.paths)){
  const points=plannedPoints(d,'new_'+k)
  designStroke(g,u,v,points,'#ffffff',7)
  designStroke(g,u,v,points,'#7751b6',4)
 }
 for(const k of Object.keys(d.stops)){
  const [x,y]=xy[k]
  g.beginPath();g.arc(u(x),v(y),13,0,Math.PI*2)
  g.fillStyle='#3181b92c';g.fill();g.strokeStyle='#27669f';g.lineWidth=2;g.stroke()
 }
 for(const [id,gate] of Object.entries(d.gates)){
  const [x,y]=designPoint(plannedPoints(d,id),gate.position/100)
  const busy=counts?.find(row=>row.id===id)?.stopped
  g.fillStyle=busy?'#a62d45':'#c06313';g.strokeStyle='#fff';g.lineWidth=2
  g.fillRect(u(x)-6,v(y)-6,12,12);g.strokeRect(u(x)-6,v(y)-6,12,12)
 }
 g.restore()
}
function designEdges(){
 const d=trialSettings.layout
 const all=Object.fromEntries(pathKeys.map(id=>[id,names(pathStart(id))+' → '+names(pathEnd(id))]))
 for(const [k,p] of Object.entries(d.paths))all['new_'+k]=tr('New · ','പുതിയത് · ')+names(k)+' → '+names(p.dest)
 return all
}
function editorFields(){
 const e=study.editor,d=trialSettings.layout
 let fields='',hint=''
 if(e.mode==='path'){
  const k=e.start,p=d.paths[k],def=labConfigAt(study.cut),leg=def.paths[k]
  e.bends=clone(p?.bends||[])
  const choices=walkDestinations(k)
  fields=labPick('expFrom',tr('From','തുടക്കം'),labPlaces(layoutStarts),k)+
   labPick('expTo',tr('To','അവസാനം'),labPlaces(choices),p?.dest||choices[0])+
   labNumber('expShare',tr('Divert %','വഴിമാറ്റം %'),p?.share??30,1,100)+
   labNumber('expLanes',tr('Lanes','നിരകൾ'),p?.lanes??2,1,20)+
   labNumber('expLength',tr('Length · m','ദൂരം · മീ'),p?.metres??leg.metres,5,50000)+
   labNumber('expTime',tr('Walk · min','നടക്കാൻ · മിനിറ്റ്'),p?.minutes??def.places[k].minutes,1,600)
  hint=tr('Choose endpoints and tap the map to draw bends. Enter distance and time separately. One new path per origin.','സ്ഥലങ്ങൾ തിരഞ്ഞെടുത്ത് വളവുകൾ ചേർക്കാൻ ഭൂപടത്തിൽ തൊടുക. ദൂരവും സമയവും നൽകുക.')
 }else if(e.mode==='gate'){
  if(!designEdges()[e.link])e.link='mar'
  const gate=d.gates[e.link]
  fields=labPick('expLink',tr('Walking path','നടപ്പാത'),designEdges(),e.link)+
   labNumber('expPosition',tr('Distance along path %','ദൂരം %'),gate?.position??50,1,99)+
   labNumber('expRate',tr('Passes / minute','മിനിറ്റിൽ'),gate?.rate??40,0,1000)
  hint=tr('Tap the highlighted path to position its gate. Enter zero to close it. People already past it continue.','ഗേറ്റിന്റെ സ്ഥാനം തിരഞ്ഞെടുക്കാൻ വഴിയിൽ തൊടുക. പൂജ്യം നൽകിയാൽ അടയ്ക്കും.')
 }else{
  const k=e.stop,place=d.stops[k]||labConfigAt(study.cut).places[k]
  fields=expStop(k)+labNumber('expCap',tr('Holding limit','കാത്തിരിപ്പ് പരിധി'),place.cap,1,200000)+
   labNumber('expArea',tr('Area · m²','വിസ്തീർണ്ണം · m²'),place.area,1,500000)+
   labNumber('expLimit',tr('Release / min','വിടുന്നത് / മിനിറ്റ്'),place.limit,0,1000)
  hint=tr('Tap a stop. Capacity controls new admissions. Area changes density. Existing people stay in place.','ഭൂപടത്തിൽ സ്ഥലം തിരഞ്ഞെടുക്കുക. വിസ്തീർണ്ണം സാന്ദ്രതയെ ബാധിക്കുന്നു.')
 }
 $('expProperties').innerHTML='<div id="expSpecs" class="labFields">'+fields+'</div><small>'+hint+'</small>'+
  '<div class="labActions">'+(e.mode==='path'?expSmall('map-bend',tr('Undo bend','വളവ് മാറ്റുക')):'')+
  but('lab-exp-map-apply',tr('Add / update','ചേർക്കുക'),'primary')+expSmall('map-delete',tr('Remove','നീക്കുക'))+'</div>'
 if(e.mode==='path'){
  expField('From').onchange=()=>{e.start=expValue('From');editorFields()}
  expField('To').onchange=drawEditor
 }else if(e.mode==='gate'){
  expField('Link').onchange=()=>{e.link=expValue('Link');editorFields()}
  expField('Position').oninput=drawEditor
 }else expField('Stop').onchange=()=>{e.stop=expValue('Stop');editorFields()}
 drawEditor()
}
function editorForm(){
 const s=study,d=trialSettings.layout
 const k=layoutStarts.includes(s.focus)?s.focus:'mar'
 s.editor??={mode:'path',start:k,stop:s.focus,link:k,bends:[],view:'fit'}
 const e=s.editor
 const counts=[Object.keys(d.paths).length+' '+tr('paths','പാതകൾ'),Object.keys(d.gates).length+' '+tr('gates','ഗേറ്റുകൾ'),Object.keys(d.stops).length+' '+tr('stops','സ്ഥലങ്ങൾ')]
 const items=[...Object.entries(d.paths).map(([id,p])=>names(id)+' → '+names(p.dest)+' · '+p.share+'%'),
  ...Object.entries(d.gates).map(([id,g])=>designEdges()[id]+' · '+g.rate+'/min'),
  ...Object.entries(d.stops).map(([id,m])=>names(id)+' · '+fmt(m.cap)+' / '+fmt(m.area)+' m²')]
 $('labWorkspace').innerHTML='<div class="expEditor"><div class="expBoard"><canvas id="expCanvas" aria-label="Edit schematic walking routes"></canvas>'+
  '<div class="expLegend"><span>● '+tr('Stop','സ്ഥലം')+'</span><span>━ '+tr('Proposed path','പുതിയ പാത')+'</span><span>■ '+tr('Gate','ഗേറ്റ്')+'</span><span>◎ '+tr('Holding area','കാത്തിരിപ്പ്')+'</span></div></div>'+
  '<div class="expTools"><div class="labFields">'+labPick('expMode',tr('Edit','മാറ്റുക'),{path:'New path',gate:'Path gate',area:'Holding area'},e.mode)+
  labPick('expView',tr('View','കാഴ്ച'),{fit:'Selected area',all:'Full route'},e.view)+'</div><div id="expProperties"></div></div></div>'+
  '<div class="expPlan"><details><summary>'+tr('Proposal','നിർദ്ദേശം')+' · '+counts.join(' · ')+'</summary>'+items.map(x=>'<div>'+x+'</div>').join('')+'</details>'+
  '<div class="labActions">'+expSmall('map-undo',tr('Undo','പിന്നോട്ട്'))+expSmall('map-reset',tr('Clear','ഒഴിവാക്കുക'))+expSmall('map-save',tr('Save JSON','സേവ് ചെയ്യുക'))+
  '<label class="expLoad">'+tr('Load JSON','തുറക്കുക')+'<input type="file" id="expLoad" accept=".json,application/json"></label></div></div>'+
  '<form id="labForm" class="expTry">'+labHorizon(s.minutes)+'<small>'+tr('Press Add / update to include an edit. Only the proposal is tested.','മാറ്റങ്ങൾ ചേർത്ത ശേഷം പരീക്ഷിക്കുക.')+'</small>'+
  '<button type="submit" class="primary">'+ic('play',16)+tr('Test proposal','പരീക്ഷിക്കുക')+'</button></form>'
 expField('Mode').onchange=()=>{e.mode=expValue('Mode');editorFields()}
 expField('View').onchange=()=>{e.view=expValue('View');drawEditor()}
 expField('Load').onchange=async event=>{
  const file=event.target.files[0],token=event.target
  if(!file)return
  try{
   if(file.size>150000)throw Error()
   const d=checkedLayout(JSON.parse(await file.text()))
   if(study===s&&token===expField('Load')&&!s.abort)commitDesign(d)
  }catch{if(study===s)issue('Choose a valid exported route layout under 150 KB.')}
 }
 $('labForm').onsubmit=event=>{event.preventDefault();startExperiment()}
 $('labMinutes').onchange=()=>{if(s.result)clearStudyOutput()}
 s.editorResize?.disconnect()
 editorFields()
 s.editorResize=new ResizeObserver(()=>{if(study===s&&s.tab==='editor')drawEditor()})
 s.editorResize.observe(expField('Canvas'))
}
function drawEditor(){
 const e=study.editor,d=trialSettings.layout,node=expField('Canvas')
 const {width:w,height:h}=node.getBoundingClientRect()
 if(w<1||h<1)return
 const dpi=Math.min(2,window.devicePixelRatio||1)
 if(node.width!==Math.round(w*dpi))node.width=Math.round(w*dpi)
 if(node.height!==Math.round(h*dpi))node.height=Math.round(h*dpi)
 const g=node.getContext('2d')
 let points=e.mode==='path'?[xy[e.start],...e.bends,xy[expValue('To')]]:
  e.mode==='gate'?plannedPoints(d,e.link):[xy[e.stop]]
 const [xs,ys]=e.view==='all'?[[330,1450],[126,891]]:[points.map(p=>p[0]),points.map(p=>p[1])]
 const x0=(Math.max(...xs)+Math.min(...xs))/2,y0=(Math.max(...ys)+Math.min(...ys))/2
 const span=e.mode==='area'?185:70
 const z=Math.min((w-90)/Math.max(span,Math.max(...xs)-Math.min(...xs)),(h-85)/Math.max(span,Math.max(...ys)-Math.min(...ys)))
 const u=x=>w/2+(x-x0)*z,v=y=>h/2+(y-y0)*z
 g.setTransform(dpi,0,0,dpi,0,0)
 g.fillStyle='#e6eee6';g.fillRect(0,0,w,h)
 if(distantWoods){g.globalAlpha=.24;g.drawImage(distantWoods,u(-80),v(-230),2080*z,1520*z);g.globalAlpha=1}
 for(const [id,edge] of Object.entries(edges))designStroke(g,u,v,edge.p,roadKeys.includes(id)?'#6587a1':'#81a99c',3)
 paintDesign(g,u,v,d)
 const dot=(pair,r,color)=>{
  g.beginPath();g.arc(u(pair[0]),v(pair[1]),r,0,Math.PI*2);g.fillStyle=color;g.fill()
 }
 if(e.mode==='path'){
  g.setLineDash([7,4]);designStroke(g,u,v,points,'#6838a5',3);g.setLineDash([])
  for(const bend of e.bends){dot(bend,6,'white');dot(bend,4,'#6838a5')}
 }else if(e.mode==='gate'){
  designStroke(g,u,v,points,'#0b6956',4)
  const pos=designPoint(points,clamp(expNumber('Position')/100,.01,.99))
  dot(pos,10,'white');dot(pos,7,'#c3610c')
 }
 const selected=e.mode==='area'?[e.stop]:e.mode==='path'?[e.start,expValue('To')]:e.link.startsWith('new_')?
  [e.link.slice(4),d.paths[e.link.slice(4)].dest]:[pathStart(e.link),pathEnd(e.link)]
 for(const k of ids)if(!selected.includes(k)){dot(xy[k],5,'#fff');dot(xy[k],3.5,'#287567')}
 g.font='600 12px system-ui, sans-serif';g.textBaseline='middle'
 for(const [i,k] of selected.entries()){
  dot(xy[k],9,'white');dot(xy[k],7,'#104c40')
  const label=translate(names(k)),tw=Math.min(w-8,g.measureText(label).width+16)
  const x=clamp(u(xy[k][0])-tw/2,3,w-tw-3),y=clamp(v(xy[k][1])+(i?14:-37),3,h-26)
  g.beginPath();g.roundRect(x,y,tw,23,6);g.fillStyle='#104c40';g.fill()
  g.fillStyle='white';g.fillText(label,x+8,y+12,tw-14)
 }
 node.onclick=event=>{
  const box=node.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top
  const distance=([a,b])=>Math.hypot(x-u(a),y-v(b))
  if(e.mode==='area'){
   const k=ids.slice().sort((a,b)=>distance(xy[a])-distance(xy[b]))[0]
   if(distance(xy[k])>24)return
   e.stop=k;return editorFields()
  }
  if(e.mode==='gate'){
   let best=Infinity,pct=0
   for(let j=1;j<=99;j++){
    const delta=distance(designPoint(points,j/100))
    if(delta<best){best=delta;pct=j}
   }
   expField('Position').value=pct
  }else{
   if(e.bends.length>=48)return issue('A path accepts up to 48 bends.')
   e.bends.push([clamp(Math.round(x0+(x-w/2)/z),0,2000),clamp(Math.round(y0+(y-h/2)/z),0,1200)])
  }
  drawEditor()
 }
}
function commitDesign(input,remember=true){
 const next=checkedLayout(input)
 if(remember){
  trialSettings.undo.push(trialSettings.layout)
  if(trialSettings.undo.length>30)trialSettings.undo.shift()
 }
 trialSettings.layout=next
 study.minutes=labInteger('labMinutes')
 clearStudyOutput()
 editorForm()
}
function editorAction(action){
 const s=study,e=s.editor
 if(action==='bend'){e.bends.pop();return drawEditor()}
 if(action==='undo'){
  if(!trialSettings.undo.length)return issue(tr('No earlier edit.','മുമ്പത്തെ മാറ്റമില്ല.'))
  return commitDesign(trialSettings.undo.pop(),false)
 }
 if(action==='reset')return commitDesign(emptyLayout())
 if(action==='save')return saveFile('sabarimala-design.json',JSON.stringify(trialSettings.layout,null,2),'application/json')
 if(!['apply','delete'].includes(action))return
 const d=clone(trialSettings.layout),mode=e.mode
 if(action==='apply'){
  for(const input of expField('Specs').querySelectorAll('input'))if(!input.reportValidity())return
 }
 if(mode==='path'){
  const k=e.start
  if(action==='delete'){delete d.paths[k];delete d.gates['new_'+k]}
  else d.paths[k]={dest:expValue('To'),share:expNumber('Share'),lanes:expNumber('Lanes'),metres:expNumber('Length'),minutes:expNumber('Time'),bends:e.bends}
  s.focus=k
 }else if(mode==='gate'){
  if(action==='delete')delete d.gates[e.link]
  else d.gates[e.link]={position:expNumber('Position'),rate:expNumber('Rate')}
  s.focus=e.link.startsWith('new_')?e.link.slice(4):pathStart(e.link)
 }else{
  if(action==='delete')delete d.stops[e.stop]
  else d.stops[e.stop]={cap:expNumber('Cap'),area:expNumber('Area'),limit:expNumber('Limit')}
  s.focus=e.stop
 }
 try{commitDesign(d)}catch(error){issue(error.message)}
}
