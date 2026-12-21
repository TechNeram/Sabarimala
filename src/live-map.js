const reportColors={free:'#168562',busy:'#cf7208',crowded:'#b73224',held:'#a12c38',unknown:'#687c78'}
function reportColor(row){
 if(!row||row.stale||!row.usable&&row.kind!=='estimate')return reportColors.unknown
 return reportColors[row.usable&&row.flow==='held'?'held':row.level]
}
function liveButtons(){
 $('layers').innerHTML=but('labels','Labels',labelsOn?'sel':'')+but('people',tr('Animation','ചലനം'),peopleOn?'sel':'')+but('paths','Routes',routeOn?'sel':'')
 $('legend').innerHTML=[
  ['free',tr('Free flow','സുഗമം')],['busy',tr('Busy','തിരക്ക്')],['held',tr('Crowded / held','കടുത്ത തിരക്ക് / തടഞ്ഞു')],
  ['unknown',tr('No recent report','പുതിയ വിവരമില്ല')]
 ].map(([key,text])=>'<span><i style="background:'+reportColors[key]+'"></i>'+text+'</span>').join('')+
 '<span class="note">'+(peopleOn?tr('People and vehicles are simulated','ആളുകളും വാഹനങ്ങളും സിമുലേഷനാണ്'):tr('Movement hidden','ചലനം മറച്ചിരിക്കുന്നു'))+'</span>'
}
function drawLiveLabels(frame){
 personHits.length=0
 markers=[];boxes=[];reserved=[]
 for(const key of ['zoom','layers','locator','mapTools','terrainTools','terrainBadge']){
  const node=$(key)
  if(!node.hidden)reserved.push({x:node.offsetLeft,y:node.offsetTop,w:node.offsetWidth,h:node.offsetHeight})
 }
 const order=new Set([...(detail?[current]:[]),'temple','pamba','nil','mar','sara','neeli','appa','hall','ghat'])
 for(const k of order){
  if(!Object.hasOwn(liveStops,k))continue
  let x,y
  if(frame){
   const p=frame.project(mountain.stops[k])
   if(!frame.visible(p,0))continue
   x=p[0]/frame.scale;y=p[1]/frame.scale
  }else [x,y]=projectScreen(...xy[k])
  if(x<0||x>viewport.width||y<0||y>viewport.height||markers.some(p=>Math.hypot(x-p.x,y-p.y)<17))continue
  markers.push({k,x,y})
 }
 for(const {k,x,y} of markers){
  const r=detail&&k===current?10:7
  dot(x,y+1,r+2,'#12372b55');dot(x,y,r+1,white);dot(x,y,r-1,reportColor(live.view.rows[k]))
  if(detail&&k===current)dot(x,y,3,white)
 }
 if(!labelsOn)return
 for(const {k,x,y} of markers){
  const row=live.view.rows[k]
  const value=row?.usable||row?.kind==='estimate'&&!row.stale?reportWait(row):'—'
  placeTag({k,px:x,py:y,title:reportName(k)+(k==='nil'?tr(' · Spot',' · സ്പോട്ട്'):''),value,dx:0,dy:-36})
 }
}
