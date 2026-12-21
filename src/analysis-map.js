// The comparison maps use the same terrain, paths and landmark coordinates
// as the simulator. Marker colour is shared across both scenarios.
const studyColours=['#087560','#c27a0a','#bd4726','#962237']
function studyBand(ratio){
 return ratio>=1?3:ratio>=.85?2:ratio>=.7?1:0
}
function studyLegend(){
 const levels=[tr('Below 70%','70% താഴെ'),'70–84%','85–99%','100%+']
 return '<div class="studyKey">'+tr('Holding limit','പരിധി')+levels.map((t,i)=>'<span><i style="background:'+studyColours[i]+'"></i>'+t+'</span>').join('')+'</div>'
}
function studyRoute(node,frame,focus,zoom,layout=null){
 const box=node.getBoundingClientRect()
 if(!box.width||!box.height)return
 const w=box.width,h=box.height,dpr=Math.min(2,window.devicePixelRatio||1)
 const width=Math.round(w*dpr),height=Math.round(h*dpr)
 if(node.width!==width||node.height!==height){node.width=width;node.height=height}
 const g=node.getContext('2d')
 const [x0,y0,spanX,spanY]=zoom==='place'?[...xy[focus],240,164]:
  zoom==='climb'?[1130,373,595,515]:[889,509,1120,765]
 const s=Math.min((w-34)/spanX,(h-34)/spanY)
 const u=(x)=>w/2+(x-x0)*s,v=(y)=>h/2+(y-y0)*s
 g.setTransform(dpr,0,0,dpr,0,0)
 g.fillStyle='#e7efe6';g.fillRect(0,0,w,h)
 if(distantWoods){
  g.globalAlpha=.32
  g.drawImage(distantWoods,u(-80),v(-230),2080*s,1520*s)
  g.globalAlpha=1
  // Blend the edge of the terrain tile on a wide, shallow viewport.
  for(const [x,dx] of [[u(-80),1],[u(2000),-1]]){
   if(x<0||x>w)continue
   const fade=g.createLinearGradient(x,0,x+dx*340*s,0)
   fade.addColorStop(0,'#e7efe6');fade.addColorStop(1,'#e7efe600')
   g.fillStyle=fade;g.fillRect(x,0,dx*340*s,h)
  }
 }
 g.lineCap='round';g.lineJoin='round'
 const value=(k,j)=>frame.values[frameIndex[k]+j]
 const marks=[]
 for(const [k,edge] of Object.entries(edges)){
  if((k==='alt'||k==='up')&&!value('up',0)&&!value('up',2)&&!value('up',5))continue
  const id=pathStart(k),road=roadKeys.includes(k),count=value(id,2)
  g.beginPath()
  for(const [x,y] of edge.p)g.lineTo(u(x),v(y))
  g.lineWidth=road?6:5;g.strokeStyle='#fffffff5';g.stroke()
  g.lineWidth=road?3.4:2.6
  g.strokeStyle=value(id,3)>0?'#bf5833':road?'#457597':'#438373'
  g.stroke()
  // Dashes indicate the volume on a link, not individual coordinates.
  if(count>0){
   g.setLineDash([2,Math.max(4,18-Math.log2(count+1))])
   g.lineDashOffset=-(frame.t%20)*1.5
   g.strokeStyle='#fff';g.lineWidth=1.4;g.stroke()
   g.setLineDash([]);g.lineDashOffset=0
  }
 }
 if(layout)paintDesign(g,u,v,layout,frame.design)
 const order=new Set([focus,'temple','nil','pamba','mar','neeli','sara','erum','sath','swamy','kari','check','road',...ids])
 for(const k of order){
  if(k==='up'&&k!==focus&&!value(k,0)&&!value(k,5)&&!value(k,2))continue
  const x=u(xy[k][0]),y=v(xy[k][1])
  if(x<0||y<0||x>w||y>h||marks.some(a=>Math.hypot(a.x-x,a.y-y)<10))continue
  const ratio=value(k,0)/value(k,4)
  const color=studyColours[studyBand(ratio)]
  const circle=(r,fill)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill()}
  if(k===focus){circle(14,'#073d3830');circle(10,'#093e35')}
  circle(k===focus?8:6,'#fff');circle(k===focus?6:4.5,color)
  marks.push({x,y,k,color})
 }
 const occupied=[]
 for(const {x,y,k,color} of marks){
  const active=k===focus
  if(!active&&occupied.length>=(w<600?6:10))continue
  const title=translate(names(k))+'   '+fmt(value(k,1))
  const size=w<460?11:12
  g.font='600 '+size+'px "Helvetica Neue",Arial,sans-serif'
  const tw=Math.ceil(g.measureText(title).width)+18,th=24
  const possible=[[0,-26],[0,27],[tw/2+13,0],[-tw/2-13,0],[0,-49],[0,49]]
  for(const [dx,dy] of possible){
   const a=clamp(x+dx-tw/2,4,w-tw-4),b=y+dy-th/2
   if(b<3||b+th>h-3||occupied.some(r=>a<r.x+r.w+4&&a+tw+4>r.x&&b<r.y+th+3&&b+th+3>r.y))continue
   if(!active&&marks.some(m=>m.x>a-6&&m.x<a+tw+6&&m.y>b-6&&m.y<b+th+6))continue
   g.beginPath();g.moveTo(x,y);g.lineTo(clamp(x,a,a+tw),clamp(y,b,b+th))
   g.strokeStyle='#536f64';g.lineWidth=1;g.stroke()
   g.beginPath();g.roundRect(a,b,tw,th,6)
   g.fillStyle=active?'#0b5144':'#fffffffa';g.fill()
   g.strokeStyle=active?'#0b5144':'#cedbd4';g.stroke()
   g.fillStyle=active?'#fff':color;g.textBaseline='middle'
   g.fillText(title,a+9,b+th/2)
   occupied.push({x:a,y:b,w:tw,k})
   break
  }
 }
 node.onclick=e=>{
  const rect=node.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top
  const hit=occupied.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+24)||
   marks.find(m=>Math.hypot(x-m.x,y-m.y)<13)
  if(hit){study.focus=hit.k;$('labFocus').value=hit.k;paintStudyFrame()}
 }
}
function studyGraph(series,label,position=null){
 const n=Math.max(...series.map(a=>a.length)),width=800,h=76
 const ceiling=Math.max(1,...series.map(a=>Math.max(...a)))
 const x=i=>Math.round(i*width/Math.max(1,n-1)),y=v=>h-4-Math.round((h-9)*v/ceiling)
 const line=(a,index)=>{
  const step=Math.max(1,Math.floor(a.length/800)),pts=[]
  for(let i=0;i<a.length;i+=step)pts.push(x(i)+','+y(Math.max(...a.slice(i,i+step))))
  if(pts.length===1)pts.push(width+','+y(a[0]))
  return '<polyline points="'+pts.join(' ')+'" stroke="'+(index?'#b45c14':'#0a6b56')+'" stroke-width="2.2" vector-effect="non-scaling-stroke" fill="none"/>'
 }
 return '<svg class="labGraph" viewBox="0 0 800 76" preserveAspectRatio="none" aria-label="'+label+'" role="img">'+
  [0,1,2].map(i=>'<path d="M0 '+(5+i*33)+'h800" stroke="#dce7e2" stroke-dasharray="3 5"/>').join('')+
  series.map(line).join('')+(position===null?'':'<path id="labCursor" d="M0 0V76" transform="translate('+x(position)+' 0)" stroke="#193f36" stroke-width="2"/>')+'</svg>'
}
