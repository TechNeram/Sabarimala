// Cache the relief and small textures separately from the camera. Geometry is
// always drawn in route units so adjoining sites have no rectangular borders.
function makeSurface(width,height,paint){
 const surface=document.createElement('canvas')
 surface.width=Math.ceil(width);surface.height=Math.ceil(height)
 const old=ctx,oldSeed=seed
 ctx=surface.getContext('2d')
 ctx.lineJoin='round';ctx.lineCap='round'
 try{paint()}finally{ctx=old;seed=oldSeed}
 return surface
}
let relief,groundTile
const treeSprites=[]
function prepareTrees(){
 if(treeSprites.length)return
 for(let i=0;i<16;i++){
  treeSprites.push(makeSurface(164,148,()=>{
   seed=3574+i*19367
   ctx.translate(70-cx,99-cy)
   paintTree(0,0,54/sc)
  }))
 }
}
function tree(x,y,r){
 if(meshBuilder)return meshBuilder.tree(x,y,r)
 const [a,b]=move(x,y)
 const size=sc*r/54
 const sprite=treeSprites[Math.floor(rnd()*treeSprites.length)]
 ctx.drawImage(sprite,a-70*size,b-99*size,164*size,148*size)
}
function prepareTerrain(){
 prepareTrees()
 if(relief)return
 relief=makeSurface(2048,1400,()=>{
  ctx.translate(0,180)
  seed=85
  const g=ctx.createLinearGradient(200,-90,1410,1080)
  g.addColorStop(0,'#c3d6b1');g.addColorStop(.54,'#8eaf82');g.addColorStop(1,'#acc08e')
  ctx.fillStyle=g;ctx.fillRect(0,-180,2048,1400)
  const ridges=['#c8d69b','#daedbd','#739e73','#567f64','#477a64','#84b373','#bed694']
  for(let i=0;i<64;i++){
   const x=120+rnd()*1780,y=rnd()*1250,r=90+rnd()*235
   ctx.save();ctx.translate(x,y);ctx.rotate(-.85+rnd()*.53);ctx.scale(1,.49)
   const col=ridges[i%7],g=ctx.createRadialGradient(0,0,3,0,0,r)
   g.addColorStop(0,col+'cf');g.addColorStop(1,col+'00');ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore()
  }
  for(let n=0;n<108;n++){
   const pts=[]
   for(let x=0;x<=2060;x+=10){
    const y=n*20-340-.25*x
    pts.push([x,y+65*sin(.006*x+.006*y)+26*sin(.016*x-.012*y)+10*sin(.024*y+.040*x)+2*cos(.085*x-.05*y)])
   }
   line(pts,'#eff8da40',1)
  }
  for(let i=0;i<52000;i++){
   const x=rnd()*2048,y=rnd()*1400-180,r=1+rnd()*3
   dot(x,y,r,i%3?'#336e4716':'#f0efa220')
  }
 })
 groundTile=makeSurface(512,512,()=>{
  seed=728
  for(let i=0;i<1200;i++){
   const x=rnd()*512,y=rnd()*512,r=.4+rnd()*3
   oval(x,y,r,r*.65,i%3?'#294b301c':'#f2f9bc47',x)
  }
 })
}
function woodland(bounds){
 const [x0,y0,x1,y1]=bounds,s=mapScale()
 if(s>3){
  const size=36
  for(let x=Math.floor(x0/size)*size;x<x1;x+=size){
   for(let y=Math.floor(y0/size)*size;y<y1;y+=size)ctx.drawImage(groundTile,x,y,size,size)
  }
 }
 // Indexed patches stay in the same place while the visible area changes.
 const spacing=24
 for(let i=Math.floor(x0/spacing)-1;i<=Math.ceil(x1/spacing);i++){
  for(let j=Math.floor(y0/spacing)-1;j<=Math.ceil(y1/spacing);j++){
   const x=i*spacing,y=j*spacing
   seed=Math.floor(luck(i,j)*4294967295)
   const grass=Math.hypot(x-990,y-161)<94
   const count=Math.floor((sin(x*.019+y*.011)+cos(y*.042-x*.013)+2.2)*(grass?1.4:10)*rnd())
   for(let n=0;n<count;n++){
    const a=x+rnd()*spacing,b=y+rnd()*spacing,r=1.15+rnd()*2.95
    const sprite=treeSprites[Math.floor(rnd()*treeSprites.length)]
    ctx.drawImage(sprite,a-1.3*r,b-1.84*r,3.04*r,2.74*r)
   }
  }
 }
}
const river=smooth([[0,580],[319,539],[498,500],[599,542],[681,532],[755,553],
 ...sitePath('pamba',[-302,-75],[-189,-42],[-105,-78],[-18,-43],[50,-72],[90,-86],[165,-136],[196,-270]),
 [1076,513],[1131,503],[1240,664],[1412,683],[1383,768],[1666,858],[2130,920]])
function drawLandscape(bounds){
 prepareTerrain()
 ctx.fillStyle='#a4bd92'
 ctx.fillRect(bounds[0],bounds[1],bounds[2]-bounds[0],bounds[3]-bounds[1])
 ctx.drawImage(relief,0,-180)
 woodland(bounds)
 line(river,'#435c4266',22);line(river,'#e3d7ad',20);line(river,'#429da3',17.5)
 line(river,'#65b7b9',13);line(river,'#8acdcc',6)
 if(mapScale()>2){
  for(let j=0;j<6;j++)line(river.map(([x,y])=>[x,y+j*2.3-6+.5*sin(x*.25+j)]),'#cbf3dd88',.11)
 }
}
function routeGround(){
 for(const [k,e] of Object.entries(edges)){
  if(!edgeVisible(k)||!inFrame(e.bounds,8))continue
  const road=vehicleLink(k),w=road?6.2:3.3
  line(e.p,'#304e3966',w+1.5);line(e.p,'#f3e6cb',w+.65)
  line(e.p,road?'#939890':'#cfb890',w)
  if(mapScale()>3){
   ctx.save()
   ctx.setLineDash(road?[2.2,2.5]:[.4,1.1])
   line(e.p,road?'#fff5d6':'#e7d7ad',road?.19:.22)
   ctx.restore()
  }
 }
}
// Small stops are original, illustrative layouts. Their services and queue
// counts come from the same model as the three larger sites.
const camps={}
const facilityIcons={aid:'med',wc:'wc',rest:'bed',water:'water',food:'meal',verify:'shield'}
for(const k of ids){
 if(siteFor[k])continue
 const n=ids.indexOf(k),large=wideStops.includes(k)
 const scale=stopScale(k)
 const services=Object.keys(loc[k][7]).map((kind,i,all)=>{
  const x=(i-(all.length-1)*.5)*18
  return {kind,x,y:-20-Math.floor(luck(n,i)*5),height:kind==='water'?3:6}
 })
 camps[k]={x:xy[k][0],y:xy[k][1],scale,services,large,n}
}
function atCamp(k,fn){
 const c=camps[k]
 return modelAt(c.x,c.y,c.scale,()=>fn(c))
}
function campGround(k){
 atCamp(k,({n,services,large})=>{
  seed=1000+n*153
  const width=stopWidth(k)
  P([[-width,-15],[-width+6,-37],[width-10,-35],[width,-25],[width,12],[width-7,21],[-width+7,21],[-width,15]],'#d3c4a6')
  road([[-width,0],[width,0]],large?9:6,large?'#969c95':'#c4b295')
  if(k!=='pul'){
   for(let i=0;i<19;i++)tree(-width+rnd()*width*2,-37-rnd()*8,2+rnd()*4)
  }
  for(const x of [-30,0,30])streetLight(x,-7)
  layPaving(-width+4,-14,2*width-8,9)
  for(const {kind,x,y,height} of services){
   const color={rest:'#70959f',food:'#b56442',aid:'#ecece1',wc:'#829caa',verify:'#b66241'}[kind]
   if(kind==='water'){
    box(x-4,y-3,8,7,1.2,'#d2d6c6')
    box(x-3,y-2,6,4,3,'#46889a',1.2)
    for(let i=-2;i<=2;i+=2)pole(x+i,y+3,1.2,1.6,.15,'#dfdfcc')
   }else{
    hall(x-7,y-5,14,10,height,color,0,kind==='aid')
    if(kind==='aid'){
     plane(x-3,y-.8,6,1.6,height+.8,'#bf5945')
     plane(x-.8,y-3,1.6,6,height+.82,'#bf5945')
    }
   }
  }
  if(['erum','kala','sabari'].includes(k))shrine(-width+2,6,12,12,0,false)
  else if(k==='road'){
   for(let j=0;j<3;j++){
    if(meshBuilder)parkedBus(j*24-33,-10,false,j)
    else busAt(...move(j*24-26,-8,0),.37,.88*sc)
   }
  }else if(['perur','appa','neeli','swamy','kari'].includes(k)){
   hall(-width+3,7,13,10,4,roofs[(n+2)%roofs.length])
  }
  layPaving(-22,5,44,15)
  campQueues(k,width)
  for(let j=0;j<5;j++)tree(width-2-rnd()*8,7+rnd()*14,2+rnd()*3)
 })
}
function campGuards(k){
 atCamp(k,()=>{
  if(guards)for(let i=0;i<Math.min(sim.cfg.places[k].police,22);i++){
   const [x,y]=move(-16+1.6*i,5)
   oval(x,y-sc*.7,sc*.46,sc*.8,'#b68b41');dot(x,y-sc*1.55,sc*.4,'#204163')
  }
 })
}
