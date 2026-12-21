// Local metric frame, x east, y south, z up. The route lines connect
// landmarks schematically. Distances in the simulation remain independent.
const mountain={
 x:0,y:0,z:0,distance:260,yaw:.36,pitch:.61,enabled:false,tiles:null,status:'idle',
 focused:'temple',cache:null,anchors:{},stops:{},paths:{},meshes:{},revision:0,mode:'orbit'
}
const metreLon=111320*Math.cos(9.43*Math.PI/180),metreLat=110600
const groundXY=(lat,lon)=>[(lon-77.08)*metreLon,(9.43-lat)*metreLat]
// Unsurveyed waypoints and fallback contour heights for offline use. The
// broad valley/ridge sequence follows the NTCA landscape profiles, figs 3–5.
const hillGuides={
 road:[9.368,76.974,235],nil:[...geo.nil.slice(0,2),325],check:[9.392,77.054,207],
 pamba:[...geo.ghat.slice(0,2),205],neeli:[...geo.neeli.slice(0,2),312],appa:[...geo.appa.slice(0,2),411],
 sabari:[...geo.sabari.slice(0,2),421],mar:[...geo.mar.slice(0,2),393],sara:[...geo.sara.slice(0,2),436],
 temple:[...geo.temple.slice(0,2),470],swamy:[9.417,77.078,290],up:[9.421,77.074,347],
 erum:[...geo.erum.slice(0,2),70],perur:[9.456,76.88,131],koyi:[9.451,76.898,160],
 kala:[9.444,76.918,221],azh:[9.438,76.932,160],inchi:[9.432,76.95,502],
 mukku:[9.431,76.973,285],kari:[9.435,77.011,625],sath:[...geo.sath.slice(0,2),865],pul:[...geo.pul.slice(0,2),1065]
}
const hillBases=Object.fromEntries(Object.entries(hillGuides).map(([k,[lat,lon,z]])=>[k,[...groundXY(lat,lon),z]]))
const hillKnots=[...Object.values(hillBases),[-5000,1300,520],[1300,1200,605],[2850,-2200,870],
 [-2200,-2800,746],[-10500,-3200,820],[-16500,-5500,580],[-11500,1200,225],[400,3100,184]]
function hillNoise(x,y,unit,offset){
 x=x/unit+offset;y=y/unit-offset
 const a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b
 const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy)
 return (luck(a,b)*(1-u)+luck(a+1,b)*u)*(1-v)+(luck(a,b+1)*(1-u)+luck(a+1,b+1)*u)*v
}
function profileHeight(x,y){
 let sum=0,weight=0,nearest=Infinity
 for(const p of hillKnots){
  const d=(p[0]-x)**2+(p[1]-y)**2
  const w=1/((d+48000)*(d+48000))
  nearest=Math.min(nearest,d);weight+=w;sum+=w*p[2]
 }
 const hills=hillNoise(x,y,2150,35)*530+hillNoise(x,y,670,16)*185+hillNoise(x,y,246,9)*67-275
 return Math.max(38,sum/weight+hills*Math.min(1,nearest/700000))
}
// Terrarium PNGs in Web Mercator, z11. Six tiles span the entire study
// area. Keep the profile terrain until every pixel grid is available.
const tileSpan=256*2048
const tilePixel=(lat,lon)=>[(lon+180)/360*tileSpan-1461*256-.5,
 (1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*tileSpan-969*256-.5]
function decodeTerrarium(red,green,blue){return red*256+green+blue/256-32768}
function gridHeight(grid,x,y){
 const a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b,i=b*768+a
 return (grid[i]*(1-fx)+grid[i+1]*fx)*(1-fy)+(grid[i+768]*(1-fx)+grid[i+769]*fx)*fy
}
function landHeight(x,y){
 if(!mountain.tiles)return profileHeight(x,y)
 const [u,v]=tilePixel(9.43-y/metreLat,77.08+x/metreLon)
 const edge=Math.min(u,v,766-u,510-v)
 if(edge<=0)return profileHeight(x,y)
 const z=gridHeight(mountain.tiles,u,v)
 return edge>=18?z:z*edge/18+profileHeight(x,y)*(1-edge/18)
}
function platformRadius(k){return k==='temple'?246:k==='pamba'?184:k==='nil'?185:53}
function terrainHeight(x,y){
 let z=landHeight(x,y)
 for(const k in mountain.anchors){
  const p=mountain.anchors[k],r=platformRadius(k),a=Math.abs(x-p[0]),b=Math.abs(y-p[1])
  if(a>r*1.9||b>r*1.9)continue
  const d=Math.max(a,b,(a+b)*.62)/r
  if(d<=1)return p[2]
  if(d<1.85){
   const f=(d-1)/.85
   z=p[2]+(z-p[2])*f*f*(3-2*f)
  }
 }
 return z
}
async function loadRelief(){
 if(mountain.status==='loading'||mountain.tiles)return
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),15000)
 mountain.status='loading';terrainBadge()
 try{
  const grid=new Float32Array(768*512)
  await Promise.all(Array.from({length:6},async(_,i)=>{
   const a=i%3,b=Math.floor(i/3)
   const url='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/'+(1461+a)+'/'+(969+b)+'.png'
   const r=await fetch(url,{signal:ctl.signal,credentials:'omit',referrerPolicy:'no-referrer'})
   if(!r.ok)throw Error('Elevation tile unavailable')
   const bitmap=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none'})
   if(bitmap.width!==256||bitmap.height!==256){bitmap.close();throw Error('Tile dimensions')}
   const tile=document.createElement('canvas')
   tile.width=256;tile.height=256
   const context=tile.getContext('2d')
   context.drawImage(bitmap,0,0);bitmap.close()
   const pixels=context.getImageData(0,0,256,256).data
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const j=4*(y*256+x)
    const h=decodeTerrarium(pixels[j],pixels[j+1],pixels[j+2])
    if(pixels[j+3]!==255||h< -150||h>4000)throw Error('Invalid terrain sample')
    grid[(b*256+y)*768+a*256+x]=h
   }
  }))
  const above=mountain.z-terrainHeight(mountain.x,mountain.y)
  mountain.tiles=grid;mountain.status='ready'
  buildMountain()
  mountain.z=terrainHeight(mountain.x,mountain.y)+above
 }catch{ctl.abort();mountain.status='offline'}
 finally{clearTimeout(timeout);terrainBadge();bufferDirty=true}
}
function atBase(k,x,y,z=0){
 const p=mountain.anchors[k]
 return [p[0]+x,p[1]+y,p[2]+z]
}
function routeDeck(k){
 const at=(site,...points)=>points.map(p=>atBase(site,...p))
 const ground=(...points)=>points.map(([x,y])=>[x,y,null])
 // Separate the approach and return lanes and route people over the
 // raised footbridges, through the waiting hall and up the 18 steps.
 const shape={
  road:[...ground([-8950,6530],[-8550,5960],[-8100,6210],[-7780,5100]),...at('nil',[-210,68],[-138,54],[-84,33],[2,33])],
  nil:[...at('nil',[4,33],[72,33],[100,-29],[92,-137],[113,-271]),...ground([-6520,4040],[-6200,4390],[-5100,4020],[-4230,4650],[-3730,4300])],
  check:[...ground([-2520,3500],[-1930,3570],[-1550,2990],[-1230,2870]),...at('pamba',[35,304],[12,140],[-51,111],[-74,73],[-29,43])],
  pamba:at('pamba',[-41,25],[-41,-12]),
  ghat:[...at('pamba',[-79,3],[-87,-7,6],[-87,-117,6],[-19,-208]),...ground([-1240,1430],[-1090,1340],[-1270,1200])],
  neeli:ground([-1210,1060],[-1470,985],[-1220,872]),
  appa:ground([-1170,617],[-995,616],[-1080,440]),sabari:ground([-869,211],[-853,306]),
  mar:ground([-534,144],[-443,139],[-367,-92]),sara:at('temple',[-16,346],[0,268],[0,136]),
  hall:at('temple',[0,84],[0,70]),steps:at('temple',[0,53,8.55],[0,30,8.55]),
  temple:at('temple',[33,31,8.6],[38,-38,8.6],[56,-58,8],[56,-102,8]),
  malik:at('temple',[24,-96,2.4],[-53,-89],[-55,34],[-57,51],[-57,68]),
  prasad:at('temple',[-26,64,1],[-16,48,8.6],[18,47,8.6],[38,37,8],[53,50,7],[53,85,7]),
  chan:[...at('temple',[44,143,7],[45,306,7]),...ground([354,89],[164,440],[240,730],[-143,950],[-12,1190])],
  swamy:[...ground([-334,1592],[-521,1524],[-576,1850]),...at('pamba',[226,158],[114,43],[32,43])],
  back:[...at('pamba',[12,140],[35,304]),...ground([-1470,2870],[-1820,3650],[-3060,4500],[-4310,4810],[-5490,4420],[-5840,4780]),...at('nil',[78,240],[56,150],[63,33],[-84,33])],
  alt:[...at('pamba',[45,-27,5],[30,-128,5]),...ground([-745,1460],[-923,1250])],
  up:ground([-507,793],[-869,587],[-495,420]),sath:ground([1240,-7930],[675,-6610],[1550,-6350],[1120,-5770]),
  pul:[...ground([1260,-4300],[1770,-3730],[946,-2720],[1315,-2120],[625,-1520],[587,-645]),...at('temple',[244,141],[30,199])],
  erum:ground([-24800,-4920],[-23620,-3550],[-22900,-3720]),
  perur:ground([-21150,-2900],[-20650,-2260]),koyi:ground([-18640,-2210],[-18580,-1570]),
  kala:ground([-16900,-1460],[-16725,-950]),azh:ground([-15775,-510],[-14700,-709]),
  inchi:ground([-12960,150],[-12570,-419]),mukku:ground([-10730,-328],[-9860,65],[-9210,-712]),
  kari:[...ground([-7080,-166],[-6490,453],[-5310,171],[-4620,1310],[-3190,955],[-2900,1340],[-1900,1580]),...at('pamba',[-163,14],[-79,14])]
 }
 return [mountain.stops[pathStart(k)],...shape[k],mountain.stops[pathEnd(k)]]
}
function buildTrail(k){
 const knots=routeDeck(k),points=[],distances=[0]
 const start=pathStart(k),end=pathEnd(k)
 const local=siteFor[start]&&siteFor[start]===siteFor[end]
 for(let j=1;j<knots.length;j++){
  const a=knots[j-1],b=knots[j]
  const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(local?2:14)))
  for(let i=points.length?1:0;i<=n;i++){
   const f=i/n,x=a[0]+f*(b[0]-a[0]),y=a[1]+f*(b[1]-a[1])
   const h=terrainHeight(x,y)
   let z=a[2]!==null&&b[2]!==null&&Math.hypot(b[0]-a[0],b[1]-a[1])<335?
    a[2]*(1-f)+b[2]*f:h
   if(k==='steps'&&j===1)z=mountain.anchors.temple[2]+Math.min(18,Math.floor(18*f)+1)*8.5/18
   const prev=points.at(-1)
   if(prev)distances.push(distances.at(-1)+Math.hypot(x-prev[0],y-prev[1],z-prev[2]))
   points.push([x,y,z+.17])
  }
 }
 const length=distances.at(-1)
 return {points,length,at(f,lateral=0){
  const d=clamp(f,0,1)*length
  let i=1,hi=distances.length-1
  while(i<hi){const m=(i+hi)>>1;if(distances[m]<d)i=m+1;else hi=m}
  const a=points[i-1],b=points[i],t=(d-distances[i-1])/(distances[i]-distances[i-1]||1)
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  return [a[0]+(b[0]-a[0])*t-Math.sin(angle)*lateral,a[1]+(b[1]-a[1])*t+Math.cos(angle)*lateral,a[2]+(b[2]-a[2])*t,angle]
 }}
}
function buildMountain(){
 const m=mountain
 for(const [k,[x,y]] of Object.entries(hillBases))m.anchors[k]=[x,y,landHeight(x,y)]
 for(const k of ids){
  const site=siteFor[k]
  const coord=site?hubMarks[site][k]:[0,0,0]
  const z={home:0,pamba:0,ghat:0,temple:8.55,malik:2.4,steps:0,hall:0,chan:7}[k]||0
  m.stops[k]=atBase(site||k,coord[0],coord[1],z)
 }
 for(const k of Object.keys(edges))m.paths[k]=buildTrail(k)
 m.corridors=new Map()
 for(const {points} of Object.values(m.paths))for(const p of points){
  for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
   const key=(Math.floor(p[0]/30)+u)*100000+Math.floor(p[1]/30)+v
   if(!m.corridors.has(key))m.corridors.set(key,[])
   m.corridors.get(key).push(p)
  }
 }
 m.meshes={};m.cache=null;m.revision++
}
