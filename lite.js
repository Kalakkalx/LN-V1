import * as T from 'three'
const sheet=new Image();sheet.src='./poses.webp'
const vector=new T.Vector3(),matrix=new T.Matrix4(),color=new T.Color()
export function lite(canvas){
 const ctx=canvas.getContext('2d')
 return {setPixelRatio(){},setSize(w,h){canvas.width=w;canvas.height=h},
 render(scene,camera,people,hero,clock,title,gun){
 const w=canvas.width,h=canvas.height
 const sky=ctx.createLinearGradient(0,0,0,h*.55);sky.addColorStop(0,'#78ccea');sky.addColorStop(1,'#ffe3bc')
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
 const horizon=h*(.5+Math.tan(camera.rotation.x)*camera.projectionMatrix.elements[5]/2)
 ctx.fillStyle='#595962';ctx.fillRect(0,horizon,w,h)
 function project(x,y,z){
  vector.set(x,y,z).applyMatrix4(camera.matrixWorldInverse)
  const d=-vector.z;vector.applyMatrix4(camera.projectionMatrix)
  return [(1+vector.x)*w/2,(1-vector.y)*h/2,d]
 }
 const queue=[]
 function polygon(points,fill){
  if(points.some(p=>p[2]<.06))return
  ctx.fillStyle=fill;ctx.beginPath();for(const p of points)ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fill()
 }
 const sides=[[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[2,3,7,6]]
 for(const chunk of scene.children.filter(o=>o.isGroup&&o.visible&&o.userData.street)){
  const z=chunk.position.z
  for(let i=-8;i<8;i+=4)polygon([[-.06,i],[.06,i],[.06,i+2],[-.06,i+2]].map(([a,b])=>project(a,.01,z+b)),'#f6e2b0')
  for(const o of chunk.children){
   if(o.isInstancedMesh){
    for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,matrix);const m=matrix.elements
     const x=m[12],y=m[13],depth=z+m[14],a=m[0]/2,b=m[5]/2,c=m[10]/2
     const [u,v,d]=project(x,y,depth)
     if(d<.1||d>40||u< -h*4/d||u>w+h*4/d)continue
     o.getColorAt(i,color);const fill=color.getStyle(),shade=color.multiplyScalar(.65).getStyle()
     queue.push([d,()=>{
      if(o.geometry.type==='IcosahedronGeometry'){
       ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(u,v,h*a*1.6/d,h*b*1.6/d,0,0,7);ctx.fill();return
      }
      const pts=Array.from({length:8},(_,k)=>project(x+(k&1?a:-a),y+(k&2?b:-b),depth+(k&4?c:-c)))
      polygon(sides[camera.position.z>depth?1:0].map(j=>pts[j]),shade)
      polygon(sides[camera.position.x>x?3:2].map(j=>pts[j]),fill)
      if(camera.position.y>y+b)polygon(sides[4].map(j=>pts[j]),fill)
     }])
    }
   }else if(o.position.y>2){
    const [u,v,d]=project(o.position.x,o.position.y,z+o.position.z)
    if(d>1)queue.push([d-2,()=>ctx.drawImage(o.material.map.image,u-h*1.52/d,v-h*.45/d,h*3.04/d,h*.9/d)])
   }
  }
 }
 function person(root,head,fall,rider,main){
  const {x,y,z}=root.position,[u,v,d]=project(x,y,z)
  if(d<=.1||!sheet.naturalWidth)return
  const size=h*2*camera.projectionMatrix.elements[5]/2/d,angle=root.rotation.y-camera.rotation.y
  const col=a=>(Math.round(a*4/Math.PI)%8+8)%8
  const row=title&&main||rider?0:Math.floor(clock*6)%4
  queue.push([d,()=>{
   ctx.save();ctx.translate(u,v);ctx.rotate(Math.min(1,fall*1.6)*1.52);ctx.scale(size/320,size/320)
   ctx.fillStyle='#14132466';ctx.beginPath();ctx.ellipse(0,0,59,12,0,0,7);ctx.fill()
   ctx.drawImage(sheet,col(angle)*144,row*320+68,144,252,-72,-241,144,252)
   ctx.drawImage(sheet,col(angle+head)*144,row*320,144,68,-72,-309,144,68)
   if(rider){
    ctx.fillStyle='#191e26';ctx.fillRect(-19,-110,38,112);ctx.fillStyle='#de4025';ctx.fillRect(-42,-148,84,71)
    ctx.fillStyle='#ffdd92';ctx.fillRect(-26,-135,52,24);ctx.fillStyle='#26252e';ctx.fillRect(-63,-157,126,10)
   }
   if(main&&gun.visible){ctx.fillStyle='#24252a';ctx.fillRect(34,-226,23,53);ctx.fillStyle='#f78229';ctx.fillRect(34,-219,23,10)}
   ctx.restore()
  }])
 }
 for(const p of people)if(p.root.visible)person(p.root,p.b.Head.rotation.y,p.fall,p.rider,false)
 person(hero,0,0,false,true)
 queue.sort((a,b)=>b[0]-a[0]);for(const [d,draw] of queue){ctx.globalAlpha=Math.min(1,(42-d)/14);draw()}ctx.globalAlpha=1
 }}
}
