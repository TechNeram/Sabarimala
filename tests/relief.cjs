// Geometry and software-rendering checks. No browser, network or native
// drawing package is required. The canvas only owns an RGBA byte buffer.
'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const sources=['model','precinct','art','camera','queues','hubs','network','terrain','people',
 'relief','mesh','hills','mountain-people','mountain-ui']
const code=sources.map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n')
const document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)})})})}
const run=new Function('assert','document',code+`
const sim=new Simulation(preset('surge'))
const visibleIds=()=>ids.filter(k=>k!=='up'||altVisible())
let guards=false,lastMove=-200
ctx={};
(`+main.toString()+')()')
run(assert,document)
function main(){
 const finite=p=>p.every(Number.isFinite)
 const near=(a,b)=>assert(Math.abs(a-b)<.00001,a+' vs '+b)
 buildMountain()
 const m=mountain
 assert.deepEqual(Object.keys(m.stops).sort(),[...ids].sort())
 assert.deepEqual(Object.keys(m.paths).sort(),[...pathKeys,...roadKeys].sort())
 for(const [k,trail] of Object.entries(m.paths)){
  assert(trail.length>0&&trail.points.every(finite),k)
  for(const f of [0,.1,.6,1])assert(finite(trail.at(f,1.6)),k)
  for(const [at,stop] of [[0,pathStart(k)],[1,pathEnd(k)]]){
   const p=trail.at(at)
   near(p[0],m.stops[stop][0]);near(p[1],m.stops[stop][1])
  }
 }
 assert(m.stops.temple[2]>m.stops.pamba[2])
 assert(m.paths.steps.at(.55)[2]>m.paths.steps.at(.01)[2])
 console.log('PASS all stops, trail and vehicle endpoints, finite geometry, uphill approach and steps')
 for(const [k,[lat,lon]] of Object.entries(hillGuides)){
  const [x,y]=tilePixel(lat,lon)
  assert(x>18&&y>18&&x<748&&y<492,k)
 }
 near(decodeTerrarium(129,139,128),395.5)
 const grid=new Float32Array(768*512).fill(310)
 grid[255]=110;grid[256]=210
 near(gridHeight(grid,255.5,.5),235)
 m.tiles=grid;buildMountain()
 for(const stop of Object.values(m.anchors))near(stop[2],310)
 m.tiles=null;buildMountain()
 console.log('PASS terrain tile footprint, Terrarium RGB, interpolation across a tile seam and offline recovery')
 const [x,y,z]=m.stops.temple
 Object.assign(m,{x,y,z,distance:150})
 for(const yaw of [0,.6,1.9,-2.28,3.14]){
  m.yaw=yaw
  const lens=cameraLens(m,360,455)
  const p=lens.project([x+12,y-27,z])
  const a=lens.planePoint(p[0],p[1])
  near(a[0],x+12);near(a[1],y-27)
 }
 const frame=new MountainFrame(280,160,1)
 frame.start(m);frame.sky()
 const paint=(z,c)=>frame.triangle([16,10,z],[88,115,z],[144,12,z],c)
 const i=65+280*25
 paint(10,101);paint(20,102);assert.equal(frame.color[i],101)
 frame.store();paint(8,103);assert.equal(frame.color[i],103)
 frame.restore();assert.equal(frame.color[i],101)
 frame.triangle([15,10,5],[75,112,-2],[141,12,5],104)
 assert(frame.color.includes(104))
 console.log('PASS orbit inverse, near-plane clipping, occlusion and restoration of the static depth buffer')
 sim.run(15)
 const state=()=>[sim.total,sim.t,sim.inFlight,sim.done,sim.waiting,...pathKeys.map(k=>sim.paths[k].count),...ids.map(k=>sim.places[k].here)]
 const before=state()
 m.yaw=.33
 for(const k of Object.keys(m.anchors)){
  const mesh=makeSiteGeometry(k)
  assert(mesh.faces.length>10&&mesh.vertices.every(finite),k)
  if(k==='temple')m.meshes[k]=mesh
 }
 const shot=new MountainFrame(520,376,1)
 shot.start(m)
 drawMountainStatic(shot)
 mountainPopulation(shot,.2)
 assert(personHits.length>25)
 const pilgrim=personHits.find(hit=>hit.p.path&&!hit.p.stopped)
 assert(pilgrim)
 const pos=personPoint3D(pilgrim.p,.2)
 assert(finite(pos))
 assert.notDeepEqual(personPoint3D(pilgrim.p,.8),pos)
 const previous=shot.color.slice()
 shot.restore();mountainPopulation(shot,.8)
 assert(!shot.color.every((value,j)=>value===previous[j]))
 assert.deepEqual(state(),before)
 console.log('PASS building meshes, moving pilgrims, picking and camera independence from simulation state')
}
