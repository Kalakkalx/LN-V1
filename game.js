import * as T from 'three'
import {GLTFLoader} from './loader.js'
import {clone} from './clone.js'
import {street,bike} from './street.js'
const $=id=>document.getElementById(id), scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.055,44)
const canvas=$('view'),context=canvas.getContext('webgl2',{antialias:true})
const renderer=context?new T.WebGLRenderer({canvas,context}):(await import('./lite.js')).lite(canvas)
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();window.onresize=resize
scene.background=new T.Color(0xffe2bb);scene.fog=new T.Fog(0xffe2bb,14,41)
scene.add(new T.HemisphereLight(0xfff8ee,0xd5bdae,2))
const sun=new T.DirectionalLight(0xffe5c1,2.1);sun.position.set(-5,9,4);scene.add(sun)
const chunks=Array.from({length:5},(_,i)=>street(i))
scene.add(...chunks)
chunks.forEach(c=>c.userData.street=true)
const pi=Math.PI, clamp=T.MathUtils.clamp
let mode='title',x=0,z=0,yaw=0,pitch=0,hint=5,score=0,panic=0,flash=0,clock=0,stickX=0,stickY=0,audio
let ammo=30,reload=0,jump=0,sprint=false,zoom=false
const radar=$('map').getContext('2d')
function drawHud(){
 $('ammo').textContent=reload>0?'RELOADING':ammo+' / ∞'
 const degrees=((Math.round(-yaw*180/pi)%360)+360)%360
 $('compass').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8]+'  '+degrees+'°'
 radar.fillStyle='#142b3ae6';radar.fillRect(0,0,180,180)
 radar.fillStyle='#435462';radar.fillRect(62,0,56,180)
 radar.fillStyle='#aab4bb';radar.fillRect(89,0,2,180)
 for(const p of people){
  if(p.fall)continue
  radar.fillStyle=p.rider?'#ffd35b':'#ff7868'
  radar.beginPath();radar.arc(90+p.x*5,108+(p.z-z)*3,4,0,7);radar.fill()
 }
 radar.save();radar.translate(90+x*5,108);radar.rotate(-yaw)
 radar.fillStyle='#6ee8ff';radar.beginPath();radar.moveTo(0,-14);radar.lineTo(10,10);radar.lineTo(0,6);radar.lineTo(-10,10);radar.fill();radar.restore()
}
$('jump').onpointerdown=()=>{if(!jump)jump=.65}
$('reload').onpointerdown=()=>{if(ammo<30&&!reload)reload=1.05}
$('sprint').onclick=()=>{sprint=!sprint;$('sprint').classList.toggle('active',sprint)}
$('zoom').onclick=()=>{zoom=!zoom;camera.fov=zoom?43:63;camera.updateProjectionMatrix();$('zoom').classList.toggle('active',zoom)}
const keys={},people=[],shadowMat=new T.MeshBasicMaterial({color:0x201827,opacity:.36,transparent:true,depthWrite:false})
const model=await new GLTFLoader().loadAsync('./Crimson.glb').catch(e=>{$('start').textContent='Reload to retry';throw e})
const hero=model.scene;scene.add(hero)
function pose(root){
 const bones={}
 root.traverse(o=>{if(o.isBone)bones[o.name.replaceAll('.','')]=o;if(o.isSkinnedMesh)o.frustumCulled=false})
 for(const bone of Object.values(bones))bone.rest=bone.quaternion.clone()
 return bones
}
const player=pose(hero)
function spawn(p,i,initial=false){
 p.x=p.rider?(i%2?2.1:-2.1):(Math.random()-.5)*8
 p.z=z-(initial?4+i*2.28:23+Math.random()*11)
 p.angle=i%2?pi:0;p.escape=p.angle;p.fall=0;p.delay=0;p.root.visible=true
}
for(let i=0;i<14;i++){
 const root=new T.Group(),body=clone(hero),rider=i%4===2||i===7
 root.add(body)
 const shade=new T.Mesh(new T.CircleGeometry(1,16),shadowMat)
 shade.rotation.x=-pi/2;shade.scale.set(.41,rider?1.08:.34,1);shade.position.y=.012;root.add(shade)
 if(rider){const vehicle=bike();vehicle.rotation.y=pi;root.add(vehicle);body.position.y=.08}
 scene.add(root)
 const p={root,body,b:pose(body),rider,i};people.push(p);spawn(p,i,true)
}
function walk(b,t,ride=false){
 for(const side of ['L','R']){
  const a=Math.sin(t)*(side==='L'?1:-1)
  for(const [part,angle] of [['Thigh',ride?1.32:a*.57],['Shin',ride?-1.4:-Math.max(0,-a)*.78],['UpperArm',ride?1.19:-a*.51],['Forearm',ride?.4:.33]]){
   const bone=b[part+side];bone.quaternion.copy(bone.rest);bone.rotateX(angle)
  }
 }
}
function sound(freq,duration){
 if(!audio)return
 const osc=audio.createOscillator(),gain=audio.createGain()
 osc.type='triangle';osc.frequency.value=freq;osc.frequency.exponentialRampToValueAtTime(38,audio.currentTime+duration)
 gain.gain.value=.46;gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration)
}
const marker=new T.Vector3()
function shoot(cx=innerWidth/2,cy=innerHeight/2){
 if(mode!=='play'||flash>.05||reload>0)return
 if(--ammo===0)reload=1.05
 sound(860,.18);flash=.19
 if(panic<2.9){
  panic=3.7
  for(const p of people)p.escape=Math.atan2(p.x-x,p.z-z)+(Math.random()-.5)*1.7
 }
 let target=null,best=Infinity
 for(const p of people){
  if(p.fall||!p.root.visible)continue
  marker.set(p.x,1,p.z).project(camera)
  if(Math.abs(marker.z)>1)continue
  const d=Math.hypot(x-p.x,z-p.z),size=innerHeight/d
  const error=Math.hypot((marker.x+1)*innerWidth/2-cx,((1-marker.y)*innerHeight/2-cy)*.5)
  if(error<Math.max(21,size*.46)&&error<best){best=error;target=p}
 }
 $('msg').textContent='ஓடுங்கடா!'
 if(target){
  target.fall=.001;score+=target.rider?20:10
  $('msg').textContent=target.rider?'அடப்பாவி!  +20':'ஐயையோ!  +10'
  sound(1450,.28)
 }
}
function update(p,dt){
 const {root,body,b,rider,i}=p
 const distance=Math.hypot(p.x-x,p.z-z)
 const facing=-(p.x-x)*Math.sin(yaw)-(p.z-z)*Math.cos(yaw)
 if(p.fall){
  p.fall+=dt
  const f=Math.min(1,p.fall/.64)
  root.rotation.z=-f*f*1.53;root.position.y=f*(rider?.35:.22)
  if(rider)p.z+=Math.cos(p.angle)*dt*3*(1-f)
  b.Head.rotation.y=2*pi*f
  if(facing<0||distance>36||(p.fall>5&&people.every(q=>q.fall))){spawn(p,i);root.visible=false;return}
 }else{
  root.rotation.z=0;root.position.y=0
  const running=panic>0&&panic<3.25
  if(running)p.angle=p.escape
  const speed=panic>3.25?0:rider?4.5:running?3.65:1.02
  p.x+=Math.sin(p.angle)*speed*dt;p.z+=Math.cos(p.angle)*speed*dt
  if(Math.abs(p.x)>5){p.x=clamp(p.x,-5,5);p.angle=-p.angle}
  if(distance>36||p.z>z+2||distance<.75){spawn(p,i);return}
  walk(b,clock*(running?12:5)+i,rider)
  const look=Math.atan2(x-p.x,z-p.z)-p.angle
  b.Head.rotation.y=panic>3.25?(3.7-panic)/.45*(2*pi+Math.atan2(Math.sin(look),Math.cos(look))):running?look:Math.sin(clock+i)*.25
 }
 root.position.x=p.x;root.position.z=p.z;root.rotation.y=p.angle
 body.rotation.y=0;root.visible=facing>0&&distance<37
}
const gun=new T.Group();hero.add(gun)
for(const [w,h,d,y,zz,c] of [[.13,.15,.5,1.32,.74,0x273344],[.14,.06,.24,1.38,.72,0xff8526],[.09,.22,.12,1.2,.56,0x13171c]]){
 const part=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:c}));part.position.set(-.22,y,zz);gun.add(part)
}
function run(){
 if(!audio&&window.AudioContext)audio=new AudioContext()
 audio?.resume()
 if(mode!=='pause'){
  hint=5;score=panic=flash=x=z=yaw=pitch=0
  people.forEach((p,i)=>spawn(p,i,true))
 }
 mode='play';$('menu').hidden=true;$('hud').hidden=false
}
function stop(){
 if(mode!=='play')return
 mode='pause';$('hud').hidden=true;$('menu').hidden=false
 $('label').textContent='PAUSED  •  '+score+' POINTS'
 $('start').textContent='RESUME ▶'
 stickX=stickY=0;knob.style.transform=''
}
$('start').disabled=false;$('start').textContent='PLAY  ▶';$('start').onclick=run
$('pause').onclick=()=>stop();window.onblur=()=>stop()
window.onkeydown=e=>{keys[e.code]=true;if(e.code==='Space')shoot();if(e.code==='Escape')mode==='pause'?run():stop()}
window.onkeyup=e=>keys[e.code]=false
const stick=$('stick'),knob=stick.firstChild
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 const r=stick.getBoundingClientRect()
 stickX=clamp((e.clientX-r.left-r.width/2)/34,-1,1);stickY=clamp((e.clientY-r.top-r.width/2)/34,-1,1)
 knob.style.transform='translate('+stickX*23+'px,'+stickY*23+'px)'
}
stick.onlostpointercapture=()=>{stickX=stickY=0;knob.style.transform=''}
$('fire').onpointerdown=()=>shoot()
const view=$('view')
let drag
view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,0]}
view.onpointermove=e=>{
 if(!drag)return
 let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 drag=[e.clientX,e.clientY,drag[2]+Math.abs(dx)+Math.abs(dy)]
 yaw-=dx*.006;pitch=clamp(pitch-dy*.003,-.36,.28)
}
view.onpointerup=e=>{if(drag&&drag[2]<10)shoot(e.clientX,e.clientY);drag=null}
view.onpointercancel=()=>drag=null
let last=performance.now()
function frame(now){
 requestAnimationFrame(frame)
 const elapsed=(now-last)/1000,dt=Math.min(.08,elapsed);last=now
 if(mode==='pause'||mode==='end')return
 const title=mode==='title'
 clock+=dt
 if(!title){
  hint-=elapsed
  jump=Math.max(0,jump-dt)
  if(reload>0){reload-=dt;if(reload<=0)ammo=30}
  drawHud()
  panic=Math.max(0,panic-dt);flash=Math.max(0,flash-dt)
  const forward=(keys.KeyW?1:0)-(keys.KeyS?1:0)-stickY,right=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stickX
  yaw+=dt*2*((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))
  x=clamp(x+dt*(sprint?7:4)*(right*Math.cos(yaw)-forward*Math.sin(yaw)),-4.5,4.5)
  z=Math.min(0,z-dt*(sprint?7:4)*(forward*Math.cos(yaw)+right*Math.sin(yaw)))
  walk(player,clock*8*(Math.abs(forward)+Math.abs(right)>.1?1:0))
  player.UpperArmR.quaternion.copy(player.UpperArmR.rest);player.UpperArmR.rotateX(1.53+flash)
  player.ForearmR.quaternion.copy(player.ForearmR.rest);player.ForearmR.rotateX(.09)
  hero.position.set(x,Math.sin(jump*pi/.65)*.78,z);hero.rotation.y=yaw+pi
  camera.position.set(x+2.1*Math.sin(yaw)+.55*Math.cos(yaw),1.63,z+2.1*Math.cos(yaw)-.55*Math.sin(yaw))
  camera.rotation.set(pitch-.07,yaw,0,'YXZ')
  $('stats').textContent='★ '+score
  $('msg').hidden=flash<=0&&panic<3.14;$('tip').hidden=hint<=0
  $('aim').style.color=flash?'orange':'white'
 }else{
  const tall=camera.aspect<.85
  camera.position.set(0,1.4,0);camera.rotation.set(tall?-.31:-.12,0,0)
  hero.position.set(tall?.08:.42*camera.aspect,0,tall?-1.42:-1.53)
  hero.rotation.y=-.32;player.Head.rotation.y=.22+Math.sin(clock)*.12
 }
 gun.visible=!title
 if(!title&&people.filter(p=>!p.fall).length<7&&people.length<25){
  const body=clone(people[0].body),root=new T.Group()
  const original=people[0].b
  body.traverse(o=>{if(o.isBone)o.quaternion.copy(original[o.name.replaceAll('.','')].rest)})
  root.add(body);scene.add(root)
  const extra={root,body,b:pose(body),rider:false,i:people.length,escape:pi}
  spawn(extra,extra.i);people.push(extra)
 }
 const base=Math.floor((-z+8)/16)
 for(let i=0;i<5;i++){
  const n=base+i,chunk=chunks[n%5];chunk.position.z=-16*n
  chunk.visible=i===0||Math.cos(yaw)>-.05&&i<=3
 }
 camera.updateMatrixWorld()
 for(const p of people)update(p,dt)
 if(context)renderer.render(scene,camera)
 else renderer.render(scene,camera,people,hero,clock,title,gun)
}
requestAnimationFrame(frame)
