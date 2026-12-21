// Coordinates are in the route drawing, including the detailed grounds of each site.
// Only screen-space overlays (labels, pointers, the locator) use CSS pixels.
const routeFrame={x:954,y:518,width:1212,height:884}
const maxZoom=64
let camera={x:routeFrame.x,y:routeFrame.y,zoom:1}
let viewport={width:1,height:1,x:0,y:0,fit:1,dpr:1}
let flight=null
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const mapScale=()=>viewport.fit*camera.zoom
function projectScreen(x,y){
 const s=mapScale()
 return [viewport.x+(x-camera.x)*s,viewport.y+(y-camera.y)*s]
}
function worldPoint(x,y,view=camera){
 const s=viewport.fit*view.zoom
 return [view.x+(x-viewport.x)/s,view.y+(y-viewport.y)/s]
}
function boundedView(x,y,zoom){
 const z=clamp(zoom,1,maxZoom)
 // The entire route fits at 1x. Allow even the outermost stops to be centred.
 const reach=Math.min(1,1.45*(1-1/z))
 const dx=routeFrame.width*reach/2,dy=routeFrame.height*reach/2
 return {x:clamp(x,routeFrame.x-dx,routeFrame.x+dx),y:clamp(y,routeFrame.y-dy,routeFrame.y+dy),zoom:z}
}
function anchoredView(point,x,y,zoom){
 const z=clamp(zoom,1,maxZoom)
 return boundedView(point[0]-(x-viewport.x)/(viewport.fit*z),point[1]-(y-viewport.y)/(viewport.fit*z),z)
}
function setCamera(next){
 camera=next
 lastMove=performance.now()
 bufferDirty=true
 $('bubble').style.display='none'
}
function rescale(mult,x=viewport.x,y=viewport.y){
 flight=null
 setCamera(anchoredView(worldPoint(x,y),x,y,camera.zoom*mult))
}
// Interpolate the visible width so a jump to a distant stop first pulls back.
function flyTo(x,y,zoom){
 const dest=boundedView(x,y,zoom)
 const distance=Math.hypot(camera.x-dest.x,camera.y-dest.y)
 const change=Math.abs(Math.log2(dest.zoom/camera.zoom))
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || (change<.001&&distance*mapScale()<1)){
  flight=null;setCamera(dest);return
 }
 const travel=Math.min(camera.zoom,dest.zoom,680/Math.max(distance,1))
 const mid=Math.max(1,travel)
 const steps=Math.log2(camera.zoom*dest.zoom/(mid*mid))
 flight={start:performance.now(),duration:clamp(200+steps*68+distance*.14,230,900),from:camera,dest,mid}
 $('bubble').style.display='none'
}
function animateCamera(t){
 if(!flight)return
 const {start,duration,from,dest,mid}=flight
 const a=clamp((t-start)/duration,0,1)
 if(a>=1){flight=null;setCamera(dest);return}
 const u=a*a*(3-2*a)
 // Keep a destination in view when zooming into it from the overview.
 const out=Math.log(from.zoom/mid),into=Math.log(dest.zoom/mid)
 const blend=out+into<1e-6?u:Math.min(1,Math.max(0,out/(out+into)))
 let z,f
 if(out+into<1e-6){z=from.zoom;f=u}
 else if(blend===0||blend===1){
  z=from.zoom*Math.pow(dest.zoom/from.zoom,u)
  f=(1/from.zoom-1/z)/(1/from.zoom-1/dest.zoom)
 }else{
  z=mid*Math.exp(Math.abs(out-(out+into)*u))
  f=u<blend?.5*(1/z-1/from.zoom)/(1/mid-1/from.zoom):1-.5*(1/z-1/dest.zoom)/(1/mid-1/dest.zoom)
 }
 setCamera(boundedView(from.x+(dest.x-from.x)*f,from.y+(dest.y-from.y)*f,z))
}
function fitRoute(){flyTo(routeFrame.x,routeFrame.y,1)}
function resize(){
 const b=$('board').getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1)
 const width=b.width,height=b.height
 if(!width||!height)return
 canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
 const gap=width<600?44:50
 viewport={width,height,x:width/2,y:(height-gap)/2+5,dpr,
  fit:Math.min((width-12)/routeFrame.width,(height-gap)/routeFrame.height)}
 invalidate()
}
