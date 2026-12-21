// Non-uniform spacing keeps short segments visible across widely different scales.
// Each polyline is a logical transport connection. Distances use travel times,
// never the screen-space separation of markers.
// Each site's local drawing is embedded in the same continuous world as the roads.
// One set of projected coordinates drives paths, people, labels and hit tests.
const sites={
 nil:{x:565,y:693,level:8},
 pamba:{x:906,y:539,level:8},
 temple:{x:1362,y:199,level:9}
}
function sitePoint(id,point){
 const site=sites[id],[x,y]=move(...point)
 return [site.x+(x-cx)/site.level,site.y+(y-cy)/site.level]
}
const xy={
 road:[394,823],check:[749,669],
 neeli:[965,382],appa:[981,306],sabari:[1060,269],mar:[1125,332],sara:[1186,263],
 swamy:[1295,534],erum:[427,206],perur:[409,294],koyi:[478,301],kala:[502,367],azh:[558,412],
 inchi:[641,387],mukku:[669,460],kari:[761,467],sath:[768,159],pul:[996,167],up:[1084,440]
}
const siteFor={}
for(const [id,marks] of Object.entries(hubMarks)){
 for(const [k,point] of Object.entries(marks)){
  siteFor[k]=id
  xy[k]=sitePoint(id,point)
 }
}
const sitePath=(k,...points)=>points.map(p=>sitePoint(k,p))
const way={
 road:[[417,776],[459,775],...sitePath('nil',[-210,68],[-138,54],[-84,33],[2,33])],
 nil:[...sitePath('nil',[4,33],[72,33],[100,-29],[92,-137],[113,-271]),[689,704],[701,648]],
 check:[[806,640],...sitePath('pamba',[35,304],[12,140],[-51,111],[-74,73],[-29,43])],
 pamba:sitePath('pamba',[-41,25],[-41,-12]),
 ghat:[...sitePath('pamba',[-87,-7,6],[-87,-117,6],[-19,-208]),[957,455],[929,421]],
 neeli:[[1004,344]],appa:[[1015,278]],sabari:[[1101,307]],mar:[[1154,304]],
 sara:[[1202,273],...sitePath('temple',[0,311,15],[0,136,15])],
 hall:sitePath('temple',[0,84],[0,70]),
 steps:sitePath('temple',[0,53,10],[0,30,10]),
 temple:sitePath('temple',[35,31,9],[37,-20,10],[38,-38,10],[56,-58,8],[56,-102,8]),
 malik:sitePath('temple',[24,-96,2],[-53,-89,2],[-55,34],[-57,51],[-57,68]),
 prasad:sitePath('temple',[-26,64,2],[-16,48,8.6],[18,47,8.6],[38,37,8],[53,50,7],[53,85,7]),
 chan:[...sitePath('temple',[44,143,8],[45,306,8]),[1408,323],[1361,391],[1393,440],[1346,465],[1358,519]],
 swamy:[[1278,592],[1194,574],[1142,630],[1068,595],[1024,618],...sitePath('pamba',[226,158],[114,43],[32,43])],
 back:[...sitePath('pamba',[12,140],[35,304]),[869,692],[844,747],[800,772],[764,722],[698,795],[648,797],...sitePath('nil',[78,240],[56,150],[63,33],[-84,33])],
 erum:[[470,239],[426,268]],perur:[[435,316]],koyi:[[500,317]],kala:[[511,397]],azh:[[599,412]],inchi:[[654,413]],mukku:[[706,448]],
 kari:[[795,456],[821,491],...sitePath('pamba',[-163,14],[-79,14])],
 sath:[[828,190],[860,145],[928,163]],pul:[[1055,148],[1103,204],[1170,196],...sitePath('temple',[0,311,15],[0,136,15])],
 up:[[1146,405],[1100,365]],alt:[[999,447],[1024,479]]
}
const lab={
 road:['Laha',47,37],nil:['Nilakkal',-33,-101],check:['Chalakkayam',-23,58],pamba:['Pamba',-99,-15],
 ghat:['Triveni',-72,-23],neeli:['Neelimala',-89,7],appa:['Appachimedu',-90,-19],sabari:['Sabaripeedam',-72,-42],
 mar:['Marakkoottam',98,17],sara:['Saramkuthi',-40,-61],hall:['Nadapanthal',-65,-51],
 steps:['18 steps',28,55],temple:['Sannidhanam',-65,-61],malik:['Malikappuram',27,-14],prasad:['Prasadam',6,43],
 chan:['Chandranandan Rd',-8,55],swamy:['Swamy Ayyappan Rd',-87,-29],back:['Pamba return',56,63],
 home:['Departure',-1,68],erum:['Erumeli',43,-49],perur:['Perur Thodu',-84,-24],koyi:['Koyikkakavu',73,-38],mukku:['Mukkuzhi',-70,23],kala:['Kaalaketti',92,-7],
 azh:['Azhutha',-60,41],inchi:['Inchipparakota',63,-45],kari:['Karimala',-70,31],sath:['Sathram',9,65],
 pul:['Pulmedu',13,-47],up:['Alternative climb',60,31]
}
const geo={
 nil:[9.39236,77.01292,'N4409804696'],home:[9.38912,77.01344,'W705094318'],
 pamba:[9.40652,77.06911,'N12475740028'],ghat:[9.41351,77.07058,'N3655712204'],neeli:[9.41973,77.06967,'N4665272175'],
 appa:[9.42304,77.06788,'N4665273137'],sabari:[9.42676,77.07118,'N3655702493'],mar:[9.42737,77.07327,'N3655702491'],
 sara:[9.43094,77.07876,'N13266465126'],temple:[9.43459,77.08139,'W361046610'],malik:[9.43577,77.08055,'W361043015'],
 erum:[9.47996,76.84398,'W337624742'],sath:[9.51210,77.08661,'N3816538209'],pul:[9.47376,77.09438,'N13266465127']
}
const blue='#337ccb',violet='#7952ad',amber='#e67f0d',pine='#008879'
const largeNodes=Object.keys(sites)
const returns=['prasad','chan','swamy','back','home']
const busLegs=['nil','check','back']
function linkColor(k){return k==='road'||busLegs.includes(k)?blue:returns.includes(k)?pine:ids.indexOf(k)>=19&&k!=='up'?violet:amber}
function smooth(points){
 let a=points
 for(let j=0;j<3;j++){
  let b=[a[0]]
  for(let i=1;i<a.length;i++){
   const p=a[i-1],q=a[i]
   b.push([p[0]*.72+q[0]*.28,p[1]*.72+q[1]*.28],[p[0]*.28+q[0]*.72,p[1]*.28+q[1]*.72])
  }
  b.push(a.at(-1));a=b
 }
 return a
}
function pathObject(points){
 const p=smooth(points)
 let d=[0]
 for(let i=1;i<p.length;i++)d.push(d.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
 const xs=p.map(a=>a[0]),ys=p.map(a=>a[1])
 return {p,dist:d.at(-1),bounds:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],at(f){
  let l=Math.max(0,Math.min(1,f))*d.at(-1),i=1
  let end=p.length-1
  while(i<end){const mid=(i+end)>>1;if(d[mid]<l)i=mid+1;else end=mid}
  const a=p[i-1],dx=p[i][0]-a[0],dy=p[i][1]-a[1],t=(l-d[i-1])/(d[i]-d[i-1]||1)
  return [a[0]+dx*t,a[1]+dy*t,Math.atan2(dy,dx)]
 }}
}
// Extend a stop's main walkway along its local axis before bending the path.
// This keeps the painted route and walking groups off the service buildings.
const wideStops=['road','erum','sath','check']
function stopWidth(k){return wideStops.includes(k)?46:36}
function stopScale(k){return wideStops.includes(k)?.48:.39}
function gatePoint(k,side){
 const [x,y]=xy[k],d=(stopWidth(k)+3)*stopScale(k)*side
 return [x+d*cos(rotation),y+d*tilt*sin(rotation)]
}
const edges={}
for(const id of ids){
 const dest=loc[id][2]
 if(!dest)continue
 const path=[xy[id]]
 const direction=xy[id][0]<xy[dest][0]?1:-1
 if(!siteFor[id])path.push(gatePoint(id,direction))
 path.push(...(way[id]||[]))
 if(!siteFor[dest])path.push(gatePoint(dest,-direction))
 path.push(xy[dest])
 edges[id]=pathObject(path)
}
edges.alt=pathObject([xy.ghat,...way.alt,gatePoint('up',-1),xy.up])
function modelAt(x,y,scale,draw){
 const old=[cx,cy,sc];cx=x;cy=y;sc=scale
 try{return draw()}finally{[cx,cy,sc]=old}
}
function busAt(x,y,r=0,s=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(r);ctx.scale(s,s)
 rect(-10,-3,22,10,3,'#18271475');rect(-11,-5,22,10,2.2,'#f8f9f1','#1b3f52')
 rect(-10,.3,20,3.8,.8,'#b73c24');rect(-9,-2,15,2,.3,'#5284a0')
 for(let i=0;i<4;i++)rect(i*4-8,-2,.8,2,0,'#e1e5df')
 rect(7,-3,2,6,.6,'#244c5d');ctx.restore()
}
function pressure(k){const r=sim.places[k].here/sim.cfg.places[k].cap;return warningColors[outlook.level(r)]}
function altVisible(){return !!(sim.cfg.alt||sim.places.up.here||sim.places.up.incoming||sim.places.up.onLink)}
function edgeVisible(k){return (k!=='up'&&k!=='alt')||altVisible()}
function edgeColor(k){return k==='alt'?amber:linkColor(k)}
function vehicleLink(k){return k==='road'||busLegs.includes(k)}
