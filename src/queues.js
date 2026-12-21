function queueRails(x,y,width,length,lanes){
 for(let i=0;i<=lanes;i++){
  const a=x+i*width/lanes
  fence(a,y,a,y+length,1.25)
  box(a-.19,y-.3,.38,.38,1.52,'#bd7d24')
  box(a-.24,y-.35,.48,.48,.21,'#f8d16e',1.52)
 }
}
function counterBank(x,y,width,lanes,roofColor){
 cast(x,y,width,3.7,3.3)
 box(x,y,width,3.7,2.8,'#d1b794')
 for(let i=0;i<lanes;i++){
  const a=x+(i+.12)*width/lanes
  const w=width/lanes*.76
  box(a,y+3.7,w,.14,1.32,'#244648',1.02)
  box(a-.14,y+3.7,w+.28,.54,.12,'#fbefcd',.9)
  box(a+w*.43,y+3.85,.09,.13,1.3,'#dacfaa',1.05)
 }
 roof(x-.6,y-.65,width+1.2,5,3.1,roofColor,1.1)
}
function bench(x,y,width){
 for(const a of [x+.35,x+width-.7])box(a,y,.4,1.05,.64,'#7a7366')
 box(x,y,width,1.2,.24,'#dbc7a2',.64)
}
function waitingBay(x,y,width,depth){
 plane(x,y,width,depth,.04,'#c9b999')
 for(const dx of [0,width])for(const dy of [0,depth*.5,depth])box(x+dx,y+dy,.32,.32,4.1,'#788a86')
 for(const dx of [0,width])fence(x+dx,y,x+dx,y+depth,1.25)
 for(let i=0;i<3;i++)bench(x+.8,y+2+i*3.2,width-1.6)
 // A section of each roof is cut away so the waiting area stays visible.
 roof(x-.46,y-.42,width+1.2,depth*.34,4.2,'#7294a1',1)
}
function campQueues(k,width){
 if(k==='mar'||k==='sara'){
  for(let i=0;i<3;i++)waitingBay(-21+i*14,6,13,15)
  for(let i=0;i<4;i++)fence(-21+i*14,3,-21+i*14,6,1.4)
  return
 }
 if(k==='check'){
  counterBank(-23,4,46,8,'#7197a4')
  queueRails(-23,9,46,11,8)
 }else if(['sath','mukku','azh','koyi'].includes(k)){
  counterBank(-12,5,23,4,'#5e8569')
  queueRails(-12,10,23,9,4)
  fence(-width+4,7,-13,7);fence(12,7,width-5,7)
 }else{
  queueRails(-14,6,28,11,4)
  bench(16,9,8);bench(16,14,8)
 }
}
function crossing(x,y,width){
 for(let i=0;i<8;i++)plane(x+i*.82,y,.46,width,.07,'#f3ecca')
}
function layPaving(x,y,w,d,size=2){
 for(let i=0;i<=w;i+=size)Q([[x+i,y,.02],[x+i,y+d,.02]],'#67584533',.07)
 for(let i=0;i<=d;i+=size)Q([[x,y+i,.02],[x+w,y+i,.02]],'#67584533',.08)
 for(let i=0;i<w*d/(size*size)*.43;i++){
  const a=x+Math.floor(luck(i,89)*w/size)*size,b=y+Math.floor(luck(i,327)*d/size)*size
  plane(a,b,size-.04,size-.04,.04,i%2?'#ffebbc2b':'#7865431f')
 }
}
function plantFringe(k){
 const temple=k==='temple'
 const rx=temple?222:155,ry=temple?255:169
 for(let i=0;i<500;i++){
  const angle=luck(i,186)*Math.PI*2
  const r=1+luck(i,98)*.46
  const x=rx*r*Math.sign(cos(angle))*Math.pow(abs(cos(angle)),.83)
  const y=ry*r*Math.sign(sin(angle))*Math.pow(abs(sin(angle)),.83)
  tree(x,y,3.4+luck(i,150)*5.6)
 }
}
function waterside(pts){
 const points=smooth(pts)
 strip(points,57,'#c2ac83');strip(points,54,'#e4d1a9')
 strip(points,48,'#98cac3');strip(points,41,'#5bacaf');strip(points,32,'#42959e')
 for(let i=0;i<420;i++){
  const index=1+Math.floor(luck(i,99)*(points.length-2))
  const [x,y]=points[index],[x0,y0]=points[index-1],a=Math.atan2(y-y0,x-x0)
  const stone=i%3===0
  const bank=(luck(i,210)-.5)*(stone?55:37)
  const shift=stone?(bank>0?24:-24)+luck(i,105)*5:bank
  const u=x-shift*sin(a),v=y+shift*cos(a)
  const [X,Y]=move(u,v)
  const rad=.6+luck(i,892)*1.3
  if(stone){
   oval(X,Y,rad*sc,rad*sc*.68,'#52452a66')
   oval(X,Y-rad*sc*.28,rad*sc*.86,rad*sc*.53,['#a19b8e','#998876','#c1b499','#d8be9c'][i%4])
  }else{
   const dx=cos(a)*rad*3,dy=sin(a)*rad*3
   Q([[u,v],[u+dx*.35,v+dy*.35+.4],[u+dx,v+dy]],i%4?'#c8ffff59':'#1979847a',.14+luck(i,23)*.28)
  }
 }
}
function handrails(points,width,z){
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1],[a,b]=points[i]
  const d=Math.hypot(a-x,b-y)
  for(const side of [-1,1]){
   const dx=side*(y-b)/d*(width/2-.2),dy=side*(a-x)/d*(width/2-.2)
   fence(x+dx,y+dy,a+dx,b+dy,1.4,z)
  }
 }
}
function streetLight(x,y){
 const a=move(x,y,7)
 Q([[x,y],[x+6,y+2]],'#192d213b',.28)
 box(x-.35,y-.35,.7,.7,1,'#74776a')
 Q([[x,y,1],[x,y,7]],'#414d50',.23)
 Q([[x-.06,y,1],[x-.06,y,7]],'#d5dbcb',.08)
 oval(a[0],a[1],sc*.57,sc*.33,'#e4d8b8')
 dot(a[0],a[1]-sc*.26,sc*.45,'#fcf7da')
}
