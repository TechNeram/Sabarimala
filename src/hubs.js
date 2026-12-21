// Detailed scenes share the network state. Geometry is illustrative.
function hubGround(k){
 seed=200
 P([[-143,-94],[-90,-160],[79,-164],[140,-119],[149,79],[108,157],[-100,157],[-151,90]],'#c9c1a8')
 if(k==='nil'){
  road([[-210,68],[-138,54],[-84,33],[72,33],[100,-29],[92,-137],[113,-271]],17,'#848983')
  road([[78,240],[56,150],[63,33]],13,'#8f8f85')
  road([[-150,-103],[-111,-104],[88,-105]],10,'#a7a593')
  for(let y of [-104,-45]){
   for(let x of [-128,-68,-8]){
    plane(x,y,53,51,0,'#96998c')
    for(let j=0;j<=4;j++){
     for(let i=0;i<10;i++){
      const X=x+2+i*5,Y=y+2+j*10
      Q([[X,Y],[X,Y+6]],'#ece6d3',.26)
     }
    }
   }
  }
  for(let i=0;i<18;i++)tree(-122+i*10,-113,2+rnd()*2.5)
  hall(53,-90,26,101,7,'#879fa3')
  layPaving(-28,42,62,47)
  queueRails(-24,45,54,42,9)
  counterBank(-24,39,54,9,'#688d89')
  counterBank(-125,56,26,5,'#607f9b')
  queueRails(-125,61,26,29,5)
  crossing(34,25,16)
  crossing(-36,25,16)
  for(const y of [-114,-55,9])for(let x=-126;x<38;x+=15)tree(x,y,1.9+rnd())
  for(let i=0;i<9;i++)Q([[79,-82+i*11,.01],[104,-82+i*11,.01]],'#ececd499',.46)
  hall(-94,54,53,31,9,'#bd6948')
  hall(-65,104,55,24,8,'#829fa2')
  hall(4,103,41,19,9,'#aaa89b')
  hall(91,59,37,22,9,'#c18b6b')
  hall(95,91,36,20,6,'#9cb6bd')
  hall(-114,-142,90,13,8,'#b7886b')
  shrine(-4,-141,29,22,1,false)
  for(let x=-112;x<65;x+=24){streetLight(x,17);bench(x,20,6)}
  for(let i=0;i<23;i++)tree(-130+rnd()*210,141+rnd()*13,1.7+rnd()*3)
  for(let j=0;j<10;j++)tree(82+rnd()*5,43+6*j,2+rnd()*2)
 }else{
  road([[35,304],[12,140],[-51,111],[-74,73],[-29,43],[114,43],[226,158]],19,'#8f9186')
  road([[-163,14],[-79,14],[21,15],[93,-24],[76,-99],[84,-201]],10)
  road([[-41,25],[-41,-75],[-19,-208]],13)
  let pts=[[196,-270],[165,-136],[90,-86],[50,-72],[-18,-43],[-105,-78],[-189,-42],[-302,-75]]
  waterside(pts)
  for(let i=0;i<17;i++){
   tree(-180+i*10,-135-luck(i,82)*17,luck(i,81)*5+3)
   if(i<12)tree(94+i*7,-32-luck(i,72)*14,luck(i,287)*5+2)
  }
  for(let j=0;j<8;j++)box(-70,-30+j*2.5,89,2.5,j*.43,'#dacab0')
  bridge([[-87,-7],[-87,-117]],9,6);bridge([[45,-27],[30,-128]],8,5)
  handrails([[-87,-7],[-87,-117]],9,6);handrails([[45,-27],[30,-128]],8,5)
  for(let i=0;i<7;i++){bench(-111+i*16,2,7);streetLight(-108+i*16,-1)}
  for(let i=0;i<11;i++)tree(-123+i*19,142+rnd()*8,2+rnd()*5)
  shrine(-19,-139,26,24,1,false)
  hall(-117,26,38,29,9,'#cf7449');hall(-119,66,26,23,7,'#618e9e')
  layPaving(-63,19,96,32)
  queueRails(-59,19,72,31,8)
  queueRails(23,65,17,49,5)
  crossing(-71,37,12)
  hall(-56,60,77,21,10,'#a8bcb9');hall(41,66,25,62,6,'#8aabaf')
  hall(72,65,26,71,6,'#97a0a1')
  hall(49,2,55,22,8,'#be653f')
  hall(104,-45,21,47,6,'#879ea8')
  hall(-115,-153,48,26,6,'#a38877');hall(45,-146,37,21,7,'#cb925b')
  for(let j=0;j<7;j++)tree(-131+rnd()*9,49+j*10,2+rnd()*2)
 }
}
const hubMarks={
 nil:{nil:[2,58,0],home:[-97,39,1]},
 pamba:{pamba:[-22,37,2],ghat:[-30,-17,1],back:[32,86,0]},
 temple:{hall:[0,107,1],steps:[0,69,0],temple:[0,31,9],malik:[50,-127,20],prasad:[-43,68,0],chan:[51,100,9]}
}
function localVehicles(k){
 if(k==='nil'){
  for(const y of [-104,-45])for(const x of [-128,-68,-8]){
   for(let j=0;j<=4;j++)for(let i=0;i<10;i++){
    const X=x+2+i*5,Y=y+2+j*10
    if(luck(i+j*10,x*101+y)>=sim.parked/Math.max(1,sim.cfg.parking))continue
    let col=['#faf7ed','#c4c6bf','#428292','#4f5f70','#864934'][Math.floor(luck(i*12+j,120+x+y)*5)]
    cast(X+.6,Y,3.5,6,1.5);box(X+.6,Y,3.5,6,1.8,col);plane(X+.8,Y+1,3.1,3,1.9,'#425453');plane(X+.8,Y+1.7,3.1,1.6,1.99,col)
   }
  }
  for(let j=0;j<Math.min(9,Math.ceil(sim.cfg.buses/20));j++)parkedBus(86,-78+11*j,false,j)
 }else if(k==='pamba'){
  for(let j=0;j<Math.min(7,Math.ceil(sim.cfg.buses/23));j++)parkedBus(-47+j*10,87,true,j)
 }
}
function localGuards(page){
 for(const [k,pos] of Object.entries(hubMarks[page])){
  let [x,y]=move(...pos)
  if(guards){
   const count=sim.cfg.places[k].police
   for(let j=0;j<Math.min(count,32);j++){
    const side=j%2?1:-1,n=Math.floor(j/2)
    let [a,b]=k==='steps'?move(side*6.2,54+n*1.8,Math.max(0,8.8-n*.86)):[x+side*23-3*n,y+5*n]
    oval(a,b,2.3,4.3,'#997243');dot(a,b-4,2.25,'#203e60')
   }
  }
 }
}
function siteFacilities(page){
 return page==='temple'?[
  ['Annadanam','meal',[39,-188,13],'malik','food',-105,-36],
  ['Toilets','wc',[85,131,15],'hall','wc',104,35],
  ['Security','shield',[2,159,10],'hall','security',-97,35],
  ['Water','water',[-65,109,10],'hall','water',-45,-42]]:
 page==='pamba'?[
  ['Bathing ghats','water',[-54,-22,4],'ghat','bath',-100,-17],
  ['Ganapathy Temple','temple',[-5,-128,20],'ghat','',0,-61],
  ['Meal hall','meal',[-105,44,11],'pamba','food',-30,-55],
  ['Toilets','wc',[116,-22,10],'pamba','wc',45,-62],
  ['Medical care','med',[82,13,10],'pamba','aid',20,-56],
  ['Rest shelter','bed',[61,106,12],'pamba','rest',120,85],['Water','water',[78,-121,13],'pamba','water',53,-40]]:
 [['Entry scans','shield',[6,41,4],'nil','scan',90,-42],
  ['Spot booking','book',[-114,60,6],'nil','spot',-66,-31],
  ['Parking','parking',[-66,-62,2],'nil','park',-65,-70],
  ['KSRTC buses','bus',[88,-34,5],'nil','bus',75,-56],
  ['Meal hall','meal',[-67,64,17],'nil','food',-114,31],
  ['Toilets','wc',[39,116,11],'nil','wc',-41,54],
  ['First aid','med',[107,73,13],'nil','aid',36,-60],
  ['Drinking water','water',[103,107,9],'nil','water',62,51],
  ['Rest shelter','bed',[-48,120,11],'nil','rest',-26,49]]
}

function parkedBus(x,y,vertical,index){
 const c=['#c43432','#b53629','#3a7970','#ad271a','#ad302c'][index%5]
 const w=vertical?4.6:15,d=vertical?15:4.6
 cast(x,y,w,d,4)
 box(x,y,w,d,3.7,'#f4f0d9')
 box(x-.03,y-.03,w+.06,d+.06,1.1,c,.65)
 box(x-.04,y-.04,w+.08,d+.08,.27,c,3.42)
 for(let i=0;i<8;i++){
  const f=i*1.76+.35
  if(vertical)box(x+w,y+f,.1,1.54,1.22,'#274653',2)
  else box(x+f,y+d,1.54,.11,1.22,'#385963',2)
 }
 if(vertical)box(x+.17,y+d,w-.34,.1,1.57,'#253f4b',1.8)
 else box(x+w,y+.21,.1,d-.42,1.57,'#29424c',1.8)
 for(let i=0;i<2;i++)box(x+w*.33+(vertical?0:i*5),y+d*.28+(vertical?i*5:0),1.7,1.7,.24,'#b5b6ad',3.72)
}
