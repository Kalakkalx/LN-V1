import * as T from 'three'
const cube=new T.BoxGeometry(), globe=new T.IcosahedronGeometry(1,1), wheel=new T.TorusGeometry(.29,.073,6,16)
const paint=new T.MeshLambertMaterial(), dummy=new T.Object3D()
function batch(parent,geometry,parts){
 if(!parts.length)return
 const mesh=new T.InstancedMesh(geometry,paint,parts.length)
 parts.forEach(([x,y,z,w,h,d,color,angle=0,tilt=0],i)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(tilt,0,angle);dummy.updateMatrix()
  mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(color))
 })
 parent.add(mesh)
}
export function bike(){
 const group=new T.Group()
 batch(group,wheel,[-.67,.67].map(z=>[0,.36,z,1,1,1,0x171823,Math.PI/2]))
 batch(group,cube,[[0,.53,0,.34,.36,.57,0x333840],[0,.85,-.27,.39,.27,.57,0xea4525],[0,.88,.28,.38,.13,.68,0x22202a],[0,.7,-.65,.09,.86,.11,0xa4a8ab,0,.12],[0,1.08,-.59,.78,.07,.08,0x22202a],[0,.43,.39,.12,.09,.62,0x74777b],[.22,.4,.48,.1,.12,.82,0xaaa9a3],[0,.91,-.77,.25,.21,.07,0xffefbc]])
 return group
}
function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map:t})
}
const road=texture(512,512,c=>{
 c.fillStyle='#57545a';c.fillRect(0,0,512,512)
 for(let i=0;i<40000;i++){c.fillStyle=Math.random()<.5?'#fff1':'#0002';c.fillRect(Math.random()*512,Math.random()*512,2,1)}
 for(let x of [12,496,255])for(let y=0;y<512;y+=128){c.fillStyle='#efdfb8';c.fillRect(x,y,4,x===255?57:128)}
})
const boards=['டான் டீ கடை','SRI MOBILES','கோவை மெஸ்','DON MOTORS','ராஜா ஸ்டோர்ஸ்','MURUGAN BAKERY'].map((name,i)=>texture(768,128,c=>{
 c.fillStyle=['#ab3023','#105574','#176356'][i%3];c.fillRect(0,0,768,128);c.fillStyle='#fff3c6';c.font='bold 64px Arial';c.textAlign='center';c.fillText(name,384,88,730)
 c.strokeStyle='#ffbc38';c.lineWidth=6;c.strokeRect(6,6,756,116)
}))
export function street(index){
 const group=new T.Group(), boxes=[],leaves=[]
 const ground=new T.Mesh(new T.PlaneGeometry(11,16),road);ground.rotation.x=-Math.PI/2;group.add(ground)
 const dark=0x223443,yellow=0xffac18
 for(let side of [-1,1]){
  const box=(x,y,z,w,h,d,c,a=0)=>boxes.push([side*x,y,z,w,h,d,c,a*side])
  box(7,.07,0,3,.14,16,0xcdb596)
  for(let j=0;j<16;j++)box(5.52,.12,j-7.5,.17,.24,1,j%2?0xf4e7cc:dark)
  for(let j=0;j<2;j++){
   const z=j*8-4,k=(index*4+j+(side===1?2:0))%6,h=[6,8,4,7,5,9][k]
   box(11,h/2,z,6,h,7.92,[0xf7bf76,0x8dd6cb,0xe99f8d,0xf1dcaa,0x9cb6ce,0xe9c68b][k])
   box(11,h,z,6.4,.23,8,0xfff1ce);box(10,h+.6,z,1.4,1.2,1.5,dark)
   box(7.96,1.45,z,.12,2.7,6.5,dark)
   for(let l of [-2,0,2]){
    box(7.82,1.4,z+l,.2,2.8,.12,0xb3a794)
    if(h>=5){box(7.92,4.5,z+l,.15,1.15,1.35,0x365462);box(7.83,4.5,z+l,.1,1.2,.08,0xffffff)}
   }
   box(7.38,2.74,z,1.55,.13,7,0xfbb332)
   for(let i=0;i<14;i++)box(6.63,2.61,z-3.25+i*.5,.12,.28,.5,i%2?0xd33d24:0xffedca)
   const sign=new T.Mesh(new T.PlaneGeometry(6.9,1.06),boards[k]);sign.position.set(side*7.66,3.32,z);sign.rotation.y=-side*Math.PI/2;group.add(sign)
   box(7.25,.64,z,.8,1,3.1,0x985532);box(7.25,1.18,z,.93,.1,3.3,0xe9d7ae)
   for(let i=0;i<6;i++)box(7.1,1.38,z-1+i*.39,.18,.33,.2,i%2?0xeeeecc:yellow)
  }
  box(5.95,3.6,6,.17,7.2,.17,0x685849);box(5.86,6.78,6,1.8,.11,.13,dark)
  for(let x of [5.2,6.4])box(x,6.89,0,.03,.035,16,dark)
  box(6,2,-.2,.32,4,.33,0x72553a)
  for(let j=0;j<5;j++)leaves.push([side*6+Math.sin(j*4),4.3+j%2,-.2+Math.cos(j*4),1.65,1.44,1.6,j%2?0x719b41:0x427643])
  if(side===(index%2?1:-1)){
   box(4.5,.61,3,1.48,.77,2.6,yellow);box(4.5,1.37,3,1.44,.8,2.36,dark);box(4.5,1.88,3,1.57,.25,2.6,0x212326)
   box(4.5,1.39,4.2,1.19,.63,.06,0x7da8ae)
   for(let x of [4,5])box(x,.72,4.32,.24,.2,.08,0xfff3ae)
   for(let x of [3.9,5.1])for(let z of [2.2,3.89])leaves.push([side*x,.31,z,.21,.35,.35,0x202125])
  }
 }
 batch(group,cube,boxes);batch(group,globe,leaves);return group
}
