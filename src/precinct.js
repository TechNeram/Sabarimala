// Relative site geometry read from KSDMA, Sabarimala Crisis Management Plan,
// Zone 1 & 2 and 6–10 drawings (PDF pages 23–28, 34–36). Model units are
// drawing units, not a cadastral survey. Elevations and roof forms are visual.
const W=1560,H=960,L=348,topH=76
let cx=951,cy=457,sc=3.07,rotation=.54,tilt=.65
const cos=Math.cos,sin=Math.sin,sqrt=Math.sqrt,abs=Math.abs
let meshBuilder=null
let ctx,seed=13,routeOn=true,peopleOn=true,labelsOn=true
function rnd(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296 }
function move(x,y,z=0){return [cx+sc*(cos(rotation)*x-sin(rotation)*y),cy+sc*(tilt*(sin(rotation)*x+cos(rotation)*y)-sqrt(1-tilt*tilt)*z)]}
function poly(p,c,stroke,w=1,close=true){ctx.beginPath();for(let i=0;i<p.length;i++)ctx[i?'lineTo':'moveTo'](...p[i]);if(close)ctx.closePath();if(c){ctx.fillStyle=c;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.stroke()}}
function line(p,c,w=1){poly(p,null,c,w,false)}
function dot(x,y,r,c){if(meshBuilder)return;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function oval(x,y,a,b,c,r=0){if(meshBuilder)return;ctx.beginPath();ctx.ellipse(x,y,a,b,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function P(p,c,stroke,w){if(meshBuilder)return meshBuilder.polygon(p,c);poly(p.map(v=>move(...v)),c,stroke,w)}
function Q(p,c,w){if(meshBuilder)return meshBuilder.line(p,c,w);line(p.map(v=>move(...v)),c,w*sc)}
function block(x,y,w,d,z=0){return [[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]]}
function plane(x,y,w,d,z,c){P(block(x,y,w,d,z),c)}
function fade(c,n){return '#'+[1,3,5].map(i=>('0'+Math.min(255,Math.max(0,Math.round(parseInt(c.slice(i,i+2),16)*n))).toString(16)).slice(-2)).join('')}
function box(x,y,w,d,h,c,b=0){
 if(meshBuilder)return meshBuilder.box(x,y,w,d,h,c,b)
 const k=b+h
 P([[x,y+d,b],[x+w,y+d,b],[x+w,y+d,k],[x,y+d,k]],fade(c,.88),'#42321b22',.14*sc)
 P([[x+w,y,b],[x+w,y+d,b],[x+w,y+d,k],[x+w,y,k]],fade(c,.65),'#42321b30',.14*sc)
 plane(x,y,w,d,k,c)
}
function cast(x,y,w,d,h,z=0){
 if(meshBuilder){meshBuilder.polygon([[x,y,z],[x+w,y,z],[x+w+h*.65,y+h*.42,z],[x+w+h*.65,y+d+h*.42,z],[x+h*.65,y+d+h*.42,z],[x,y+d,z]],'#928e78',.045);return}
 P([[x,y,z],[x+w,y,z],[x+w+h*.86,y+h*.27,z],[x+w+h*.86,y+d+h*.27,z],[x+h*.86,y+d+h*.27,z],[x,y+d,z]],'#16271f40')
}
function strip(ps,width,c){Q(ps,c,width)}
function road(ps,width,c='#c3bfaf'){
 strip(ps,width+2,'#807e69');strip(ps,width+1,'#f6ebda');strip(ps,width,c)
}
function roof(x,y,w,d,h,c,high=3,edging=true){
 const k=Math.min(w,d)*.42
 const a=[x,y,h],b=[x+w,y,h],f=[x+w,y+d,h],g=[x,y+d,h]
 const l=[x+k,y+k,h+high],r=[x+w-k,y+k,h+high],u=[x+w-k,y+d-k,h+high],v=[x+k,y+d-k,h+high]
 box(x,y,w,d,.62,fade(c,.6),h-.62)
 P([a,b,r,l],fade(c,1.07));P([a,l,v,g],fade(c,1.22));P([l,r,u,v],fade(c,1.13))
 P([g,v,u,f],fade(c,.94));P([b,r,u,f],fade(c,.72))
 const interp=(a,b,t)=>a.map((e,i)=>e+(b[i]-e)*t)
 for(let i=.45;i<w;i+=.85){
  const t=i/w; Q([interp(g,f,t),interp(v,u,t)],i%1.7>.85?'#ffffff2e':'#45291222',.13)
 }
 for(let i=.45;i<d;i+=.82){const t=i/d;Q([interp(b,f,t),interp(r,u,t)],'#362f2c30',.13)}
 if(c==='#e3a342'||c==='#c68a33'||c==='#c58736'){
  for(let t=.1;t<1;t+=.1){
   Q([interp(g,v,t),interp(f,u,t),interp(b,r,t)],'#71390052',.075)
   Q([interp(g,v,t+.012),interp(f,u,t+.012),interp(b,r,t+.012)],'#fff2a274',.055)
  }
 }
 if(edging){Q([a,l,r,b],'#fff1c39a',.34);Q([g,v,u,f],'#fff1c3a0',.31);Q([l,v],'#fff1c3b0',.31);Q([u,r],'#fff1c3b0',.31);Q([g,f,b],fade(c,1.25),.28)}
}
const roofs=['#9eaea9','#90a2ae','#b56c4a','#c37c51','#a94e2f','#b1ada3','#7894a0','#a7b2b7','#c2b39c']
function hall(x,y,w,d,h,c='#b45f40',base=0,flat=false){
 cast(x,y,w,d,h,base);box(x,y,w,d,h,'#ede4d1',base)
 for(let z=base+1;z<base+h-1.7;z+=4.5){
  for(let a=x+1;a<x+w-1.5;a+=3.15)P([[a,y+d,z],[a+1.45,y+d,z],[a+1.45,y+d,z+2.2],[a,y+d,z+2.2]],'#47524e')
  for(let a=y+1;a<y+d-1.5;a+=3.15)P([[x+w,a,z],[x+w,a+1.53,z],[x+w,a+1.53,z+2.13],[x+w,a,z+2.13]],'#293b38')
  if(meshBuilder){
   for(let a=x+1;a<x+w-1.5;a+=3.15)P([[a,y,z],[a+1.45,y,z],[a+1.45,y,z+2.2],[a,y,z+2.2]],'#485653')
   for(let a=y+1;a<y+d-1.5;a+=3.15)P([[x,a,z],[x,a+1.53,z],[x,a+1.53,z+2.13],[x,a,z+2.13]],'#364d47')
  }
  if(z+4<base+h)box(x-.3,y-.3,w+.6,d+.6,.38,'#e4d7c5',z+3.26)
 }
 if(flat){box(x-.4,y-.4,w+.8,d+.8,.65,'#c4c0b0',h+base);box(x+1,y+1,w*.28,d*.3,2.2,'#f4ead5',h+base+.65);box(x+w*.6,y+d*.6,2,2,1.4,'#5f7071',h+base+.65)}
 else roof(x-.86,y-.86,w+1.72,d+1.72,h+base,c,Math.min(w,d)*.23)
}
function pole(x,y,z,h,r=1,c='#f7bb43'){
 let [X,Y]=move(x,y,z+h)
 Q([[x,y,z],[x,y,z+h]],'#684021',r+.42); Q([[x-.11,y+.14,z],[x-.11,y+.14,z+h]],c,r)
 for(let j=0;j<3;j++)oval(X,Y+sc*j*r*1.21,sc*r*(1.16-j*.13),.5*sc*r,c)
 dot(X,Y-r*sc,r*sc*.76,'#fff0a1')
}
function shrine(x,y,w,d,z,gold=true){
 const c=gold?'#e3a342':'#a54a2c'
 cast(x,y,w,d,13,z);box(x,y,w,d,1.7,'#bcb4a0',z);box(x+1,y+1,w-2,d-2,6,'#784426',z+1.7)
 for(let X=2;X<w-2;X+=2.7)box(x+X,y+d-1,.64,.6,5,'#efb543',z+2.1)
 roof(x-2,y-2,w+4,d+4,z+7.8,c,5.8)
 box(x+w*.17,y+d*.17,w*.66,d*.66,4.1,'#9f551e',z+10)
 roof(x+w*.10,y+d*.1,w*.8,d*.8,z+14,c,5.5)
 for(let i=-1;i<=1;i++)pole(x+w/2+i*2.9,y+d/2,z+18.5,i===0?2.7:1.6,.56)
 if(gold){
  for(let i=0;i<19;i++){
   const px=x+.5+i*(w-1)/18
   const py=y+d+1.5
   const h=z+7.72-abs(sin(i*Math.PI/6))*.65
   const [gx,gy]=move(px,py,h)
   dot(gx,gy,.19*sc,i%3?'#ffcb37':'#e86812')
  }
  for(let i=-1;i<=1;i++)box(x+w*.5-1.56+i*.95,y+d,.82,.3,3.8,'#402518',z+1.7)
 }
}
function paintTree(x,y,r){
 let [a,b]=move(x,y),R=sc*r
 if(a+2*R<L||a-R>W||b+R<topH||b-R*2>H)return
 oval(a+R*.5,b,R*1.1,R*.7,'#10261b35',.17)
 oval(a+R*.36,b-R*.08,R*.96,R*.54,'#10261b48',.22)
 let hue=['#487451','#5e8250','#789752','#507b48','#567e4e','#4f7d55','#779651','#426f49','#628a58','#547e44'][Math.floor(rnd()*10)]
 let k=rnd()*.34+.78
 oval(a,b-R*.55,R,R*.89,fade(hue,k*.67))
 for(let i=0;i<13;i++){
  const angle=i*2.4, d=R*sqrt(i/13)*.8,dx=cos(angle)*d,dy=sin(angle)*d
  const color=fade(hue,k*(1.04-.22*(dx+dy)/R-.14*rnd()))
  dot(a+dx,b-R*.72+dy,.29*R+.1*rnd()*R,color)
  for(let j=0;j<25;j++){
   const tx=(rnd()-.55)*R*.59,ty=(rnd()-.6)*R*.53
   const r=R*(.033+.087*rnd())
   oval(a+dx+tx,b-R*.72+dy+ty,r,r*.83,fade(color,.82+.56*rnd()-(tx+ty)*.56/R))
  }
 }
}
function fence(x,y,u,v,h=1.7,z=0){
 let l=Math.ceil(Math.hypot(x-u,y-v)/2.6)
 for(let i=0;i<=l;i++){let X=x+(u-x)*i/l,Y=y+(v-y)*i/l;Q([[X,Y,z],[X,Y,z+h]],'#505655',.29)}
 Q([[x,y,z+h],[u,v,z+h]],'#474641',.47);Q([[x,y,z+h+.12],[u,v,z+h+.12]],'#fff6e1',.21)
}
function stairs(x,y,w,n,length,z){
 for(let j=0;j<n;j++){let d=length/n;box(x,y+j*d,w,d+.04,z*(n-j)/n,'#efb657')}
 for(let a of [x-.67,x+w+.6]){Q([[a,y,z+1],[a,y+length,1]],'#7e522e',1.52); Q([[a,y,z+1.5],[a,y+length,1.5]],'#ffdf82',.76)}
}
function bridge(points,w=6,h=7){
 let height=points.map(p=>[...p,h])
 for(let i=0;i<points.length-1;i++){
 const [x,y]=points[i],[u,v]=points[i+1],l=Math.ceil(Math.hypot(x-u,y-v)/10)
 for(let j=0;j<=l;j++){let a=x+(u-x)*j/l,b=y+(v-y)*j/l;box(a-1,b-1,2,2,h,'#bcb5a3')}
 }
 Q(points.map(([x,y])=>[x+6,y+1]),'#10282742',w+2)
 Q(points.map(p=>[...p,h-1.1]),'#7e7767',w+1.6);Q(height,'#fff9df',w+1);Q(height,'#c7bca7',w-.8)
}
function precinct(){
 seed=415
 ctx.lineJoin='round';ctx.lineCap='round'
 let pad=[]
 for(let i=0;i<=120;i++){let t=i/120*Math.PI*2,k=.97+rnd()*.05;pad.push([218*k*Math.sign(cos(t))*Math.pow(abs(cos(t)),.8),259*k*Math.sign(sin(t))*Math.pow(abs(sin(t)),.8)])}
 P(pad,'#bebca8')
 for(let i=0;i<3700;i++){let x=rnd()*401-200,y=rnd()*395-193;plane(x,y,.5+rnd()*2,1,0,rnd()>.5?'#faf4d721':'#65573d14')}
 // Service roads, west pond and the paved forecourt
 road([[-271,128],[-175,102],[-135,102],[-102,85],[-58,85],[-52,54],[-51,-65],[-65,-120],[-14,-178],[57,-180],[126,-157],[143,-96],[148,1],[128,89],[78,112],[63,162],[60,309]],9,'#9c9b8d')
 road([[-185,-206],[-105,-79],[-105,31],[-109,144],[-83,208],[-26,220],[90,207],[233,173]],8,'#adab9b')
 road([[-220,-71],[-79,-71],[84,-76],[196,-25]],8,'#b2af9f')
 road([[69,-182],[57,-135],[52,-66],[55,57],[43,88],[42,184],[43,305]],16,'#ded5bd')
 road([[1,355],[1,193],[1,70],[0,37]],34,'#d5c9b1')
 const b=[]
 function add(x,y,w,d,h,c,flat){b.push([x,y,w,d,h,c||roofs[Math.floor(rnd()*roofs.length)],0,flat])}
 // Behind the central enclosure and along the two lateral approaches
 for(let y=-227;y<=185;y+=31){
  for(let x=-207;x<=198;x+=35){
   if((x>-178&&x<140&&y>-188)||(x> -61&&x<121&&y< -153))continue
   if((x/223)**2+(y/262)**2>.93)continue
   if(rnd()<.24){for(let i=0;i<13;i++)tree(x+rnd()*24,y+rnd()*24,2+rnd()*4);continue}
   add(x+2,y+2,21+rnd()*9,12+rnd()*11,4+rnd()*10,null,rnd()<.24)
  }
 }
 for(let i=0;i<145;i++){let t=rnd()*Math.PI*2;tree(199*cos(t)+rnd()*13,241*sin(t)+rnd()*14,4+rnd()*6)}
 add(-118,-160,42,14,11);add(-119,-136,33,19,14,null,true);add(-119,-110,36,22,9)
 add(-64,-162,22,39,9);add(-37,-169,35,17,8);add(-35,-144,17,28,12,'#91aaba');add(-10,-141,22,24,10)
 add(-70,-111,22,23,9,null,true);add(-41,-108,32,20,8);add(1,-106,29,19,8,'#9b523b')
 add(-124,-58,25,20,10);add(-120,-29,20,24,9);add(-118,18,19,29,12,null,true)
 add(-88,-57,20,32,10,'#cc7951');add(-67,-58,9,32,6)
 add(-88,32,23,16,6);add(-92,54,24,16,9,null,true)
 add(-6,-211,99,34,10,'#85a9ac');add(99,-210,20,31,11);add(96,-151,20,45,7,'#ab6143')
 add(75,-91,27,20,9);add(105,-82,13,29,8)
 add(73,-57,29,20,6);add(74,-30,14,28,8);add(96,-29,23,31,12,null,true)
 add(71,10,15,28,7);add(94,20,30,13,9);add(79,47,52,12,7)
 b.sort((a,b)=>(a[0]+a[2])*.57+a[1]+a[3]-(b[0]+b[2])*.57-b[1]-b[3])
 b.forEach(a=>hall(...a))
 for(let i=0;i<150;i++){let x=rnd()*344-166;tree(x,-245+rnd()*15,2+rnd()*6)}
 for(let j=0;j<65;j++)tree(-158+rnd()*25,-156+rnd()*312,2+rnd()*5)
 for(let i=0;i<50;i++){let x=rnd()*217-102;tree(x,-172+rnd()*3,1+rnd()*3.5)}
 for(let i=0;i<40;i++)tree(-144+rnd()*15,-122+rnd()*197,2.5+rnd()*3.9)
 for(let i=0;i<16;i++)tree(-46+rnd()*5,-150+rnd()*57,2.5+rnd()*2)
 for(let i=0;i<22;i++)tree(91+rnd()*4,-153+rnd()*57,3+rnd()*2)
 for(let i=0;i<6;i++)plane(-92+i,-17+i,31-2*i,40-2*i,0,i%2?'#b5a88d':'#e7d6ae')
 plane(-86,-11,19,28,0,'#4e9692')
 for(let i=0;i<65;i++)plane(-85+rnd()*17,-11+rnd()*27,1.5,.25,0,'#a4c9b977')
 // Malikappuram
 box(23,-152,53,48,2.3,'#e5d6b7')
 hall(24,-150,48,8,4,'#a74d31',2.3);hall(24,-140,9,30,3.5,'#964d31',2.3)
 shrine(41,-137,17,15,2.3,false);hall(64,-142,8,34,3.5,'#974524',2.3)
 hall(25,-111,24,6,3.4,'#a55034',2.3)
 for(let x=-40;x<38;x+=10)hall(x,-64,8,10,5.5,'#b55a3a')
 
 // Elevated granite court, shrine and surrounding tiled galleries.
 cast(-46,-42,89,95,8);box(-46,-42,89,95,7.8,'#aca28e')
 box(-46,-42,89,95,.7,'#e9d6b0',7.8)
 for(let y=-41;y<=52;y+=2)Q([[-46,y,8.51],[43,y,8.51]],'#7a654523',.15)
 for(let x=-46;x<=43;x+=2)Q([[x,-42,8.51],[x,53,8.51]],'#7a654523',.15)
 
 hall(-32,-31,63,8.2,5.2,'#9b4d2e',8.5)
 hall(-32,-20,8,39,4.7,'#9b4b2c',8.5)
 hall(-19,-17,38,5.5,4.5,'#b77736',8.5)
 hall(-20,-11,5,24,4.5,'#c58736',8.5)
 shrine(-10,-10,20,17,8.5)
 hall(14,-11,5,26,5,'#b37a34',8.5)
 hall(-20,13,40,5,5.2,'#c68a33',8.5)
 hall(23,-21,8,38,5,'#9b4b2c',8.5)
 hall(-32,21,23,7,4.4,'#9f512c',8.5)
 hall(10,21,21,7,4.4,'#9f512c',8.5)
 hall(-6,20,12,10,5.2,'#d29d43',8.5)
 for(let x of [-9,9]){pole(x,33,8.6,8,.58,'#dc9230')}
 pole(-.5,35,8.6,26,.83)
 for(let x of [-40,-29,-18,16,27,38])pole(x,49,8.6,2.4,.47)
 fence(-45,52,-7,52,1.5,8.6);fence(7,52,43,52,1.5,8.6)
 for(let x of [-12,12])fence(x,31,x,50,1.45,8.6)
 stairs(-5.5,53,11,18,16,8.5)
 
 for(let x of [-9,9]){
  box(x-1.5,53,3,4,9,'#a48e71')
  for(let j=0;j<4;j++)box(x-1.66,52.9,3.32,4.2,.3,'#c9aa73',.95+2.5*j)
  pole(x,55,9,3,.65)
 }
 for(let y=76;y<178;y+=16){streetLight(19,y);streetLight(-19,y)}
 // Vertical circulation, service rows, counters, queue lanes
 
 hall(-54,56,21,10,5.2,'#ad5d3d')
 queueRails(-54,67,21,18,6)
 layPaving(-14,70,30,66)
 for(const x of [-7,-3.5,0,3.5,7])fence(x,73,x,83,1.17)
 hall(-93,104,30,15,10,'#81a4ac');hall(-96,128,19,38,10,'#c4b9aa',0,true)
 hall(-67,124,21,36,11,'#b76c53');hall(-71,168,34,14,9,'#9aa5a7')
 hall(-53,95,19,23,7,'#7a9699');hall(-31,85,9,73,5,'#bc6542')
 hall(23,94,12,78,5,'#88a7ad');hall(71,81,38,15,10,'#a7b5b5')
 hall(71,120,17,35,11,'#74a0ac');hall(91,120,16,35,11,'#74a0ac')
 for(let j=0;j<18;j++)tree(121+rnd()*12,75+rnd()*112,2+rnd()*5)
 for(let x=-15;x<=15;x+=3){fence(x,83,x,176)}
 for(let a of [-15,15])for(let y=98;y<189;y+=10)box(a,y,1,1,8,'#b6b199')
 for(let y=136;y<269;y+=28)roof(-17,y,34,27.8,9,'#9fbbb8',3.4)
 bridge([[40,-38],[56,-58],[56,-102]],6,8)
 bridge([[38,37],[53,50],[53,105],[44,143],[45,306]],7,7)
 handrails([[38,37],[53,50],[53,105],[44,143],[45,306]],7,7)
 handrails([[40,-38],[56,-58],[56,-102]],6,8)
 
 for(let y=167;y<245;y+=29)hall(71,y,44,18,8,roofs[1+Math.floor(rnd()*7)])
 for(let j=0;j<65;j++)tree(137+rnd()*92,125+rnd()*110,3+rnd()*6)
 for(let j=0;j<30;j++)tree(-87+rnd()*40,193+rnd()*78,2+rnd()*4)
}

// Cloth, head bundles and two opposing strides are resolved at close range.
const clothes=['#242c38','#2c3640','#26373d','#172632','#243444','#274668','#d96821','#e2ac50','#3f3937','#673427','#edebe3','#3b5a80']
function pilgrim(x,y,s,index,phase=0){
 const cloth=clothes[index%clothes.length]
 oval(x+s*.39,y,s*.74,s*.24,'#13232156',.24)
 if(s*mapScale()<3.8){
  oval(x,y-.7*s,.39*s,.72*s,cloth)
  dot(x,y-1.47*s,.3*s,index%6?'#40261e':'#e4872d')
  return
 }
 ctx.save();ctx.translate(x,y);ctx.scale(s,s)
 const stride=phase?.17*sin(5*phase+index):0
 for(const side of [-1,1]){
  oval(side*.15+stride*side,-.16,.09,.25,'#643d2c',side*stride)
  oval(side*.34,-.94,.092,.31,'#8a5033',-side*.2+stride)
 }
 oval(0,-.65,.34,.39,fade(cloth,.76))
 oval(0,-1,.375,.48,cloth)
 oval(-.09,-1.13,.22,.25,'#ffffff18')
 dot(0,-1.43,.245,'#8f5337')
 oval(-.025,-1.55,.25,.19,'#31211e')
 if(index%3){
  const c=index%6===1?'#d97625':index%5===2?'#175593':'#223347'
  oval(0,-1.68,.33,.18,c,-.09)
  oval(-.075,-1.76,.19,.08,fade(c,1.35))
 }
 ctx.restore()
}
