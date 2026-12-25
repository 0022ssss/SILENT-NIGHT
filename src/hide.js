import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

/* wardrobes: placed against free stretches of wall, away from doors, pictures and furniture */
export function placeClosets({scene,solids,FL,WALLS,HOLES,occ,blocked,floorAt}){
const W=.95,Dp=.6,H=2.05;
const wood=new THREE.MeshStandardMaterial({color:0x8a5a36,roughness:.5,emissive:0x1c0f07}),dark=new THREE.MeshStandardMaterial({color:0x3a2212,roughness:.6,emissive:0x080402}),brass=new THREE.MeshStandardMaterial({color:0xc9a04a,metalness:.9,roughness:.3});
const cands=[];
for(const [a,b,c,d,e] of WALLS){const f=e>1?FL:0,alongX=b-a>d-c,u0=alongX?a:c,u1=alongX?b:d;if(u1-u0<W)continue;
  for(let u=u0+W/2;u<=u1-W/2+.01;u+=.2)for(const s of[-1,1]){const face=s>0?(alongX?d:b):(alongX?c:a),n=alongX?V(0,0,s):V(s,0,0),
    x=alongX?u:face+s*(Dp/2+.01),z=alongX?face+s*(Dp/2+.01):u;
    if(x<-11.95||x>16.35||z<-10.55||z>4.95||x>7.6&&x<10.2&&z>-3.4&&z<3.3)continue;
    if(HOLES.some(h=>h.y0<.1&&Math.abs(h.f-f)<.3&&Math.hypot((h.axis==='x'?h.c:h.fixed)-x,(h.axis==='x'?h.fixed:h.c)-z)<h.w/2+.95))continue;
    const hx=alongX?W/2:Dp/2,hz=alongX?Dp/2:W/2,box=new THREE.Box3(V(x-hx+.02,f+.25,z-hz-.004),V(x+hx-.02,f+H,z+hz+.004));
    if(!alongX){box.min.set(x-hx-.004,f+.25,z-hz+.02);box.max.set(x+hx+.004,f+H,z+hz-.02)}
    if(occ.some(q=>q.b.intersectsBox(box)))continue;
    let clear=true;for(const depth of[.35,.7,1.05])for(const du of[-.4,0,.4]){const px=x+n.x*(Dp/2+depth)+(alongX?du:0),pz=z+n.z*(Dp/2+depth)+(alongX?0:du);if(blocked(px,pz,f)||floorAt(px,pz,f)!==f)clear=false}
    if(clear)cands.push({x,z,f,n,hx,hz,alongX})}}
const want=[[-3,3,0],[3,-9,0],[-9,0,0],[14,3,0],[-3,3,1],[4,-9,1],[-10,3,1],[14,-3,1],[-5,-7,1]],out=[];
for(const [tx,tz,l] of want){let best=null,bd=6.5;for(const c of cands){if((c.f>1?1:0)!==l||out.some(o=>o.f===c.f&&Math.hypot(o.x-c.x,o.z-c.z)<3.5))continue;const d=Math.hypot(c.x-tx,c.z-tz);if(d<bd){bd=d;best=c}}if(best)out.push(best)}
for(const c of out){const g=new THREE.Group();g.position.set(c.x,c.f,c.z);g.rotation.y=Math.atan2(c.n.x,c.n.z);scene.add(g);c.parts=[g];c.group=g;
  const box=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o)};
  box(W,H,.04,dark,0,H/2,-Dp/2+.02);for(const s of[-1,1])box(.05,H,Dp,wood,s*(W/2-.025),H/2,0);box(W+.06,.07,Dp+.04,wood,0,H,0);box(W,.1,Dp,wood,0,.05,0);
  const leaves=[-1,1].map(s=>{const hinge=new THREE.Group();hinge.position.set(s*.43,0,Dp/2-.015);g.add(hinge);
    const part=(w,h,d,m,x,y,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x-s*.43,y,z);o.castShadow=o.receiveShadow=true;hinge.add(o)},x=s*.215;
    for(const k of[-.19,.19])part(.05,1.9,.03,wood,x+k,1.05);part(.43,.9,.03,wood,x,.55);for(let y=1.05;y<2;y+=.085)part(.34,.055,.018,wood,x,y);part(.025,.14,.03,brass,s*.045,1.02,.027);c.parts.push(hinge);return{hinge,s}});
  let openT=0,a=0;c.swing=t=>openT=t;c.tick=dt=>{openT-=dt;const want=openT>0?1.9:0;c.moving=Math.abs(want-a)>.002;a=c.moving?a+(want-a)*(1-Math.exp(-dt*9)):want;for(const l of leaves)l.hinge.rotation.y=l.s*a};
  solids.push([c.x-c.hx,c.x+c.hx,c.z-c.hz,c.z+c.hz,c.f-1,c.f+2.2]);
  c.front=V(c.x+c.n.x*(Dp/2+.45),c.f,c.z+c.n.z*(Dp/2+.45));c.eye=V(c.x+c.n.x*(Dp/2+.05),c.f+1.45,c.z+c.n.z*(Dp/2+.05));c.yaw=Math.atan2(-c.n.x,-c.n.z)}
return out}
