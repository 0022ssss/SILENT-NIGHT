import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

/* hinged doors for every ordinary doorway: E opens and closes them, the father lets himself through */
export function createDoors({scene,solids,FL,HOLES,occ,noise,thud,clearHoles}){
const wood=new THREE.MeshStandardMaterial({color:0x7a4e30,roughness:.5,emissive:0x140a05}),panel=new THREE.MeshStandardMaterial({color:0x63391f,roughness:.55,emissive:0x0e0603}),brass=new THREE.MeshStandardMaterial({color:0xc9a04a,metalness:.9,roughness:.3});
const root=new THREE.Group();scene.add(root);
const seen=new Set(),list=[];
for(const h of HOLES){if(!(h.y0<.1&&h.w>=1&&h.w<=1.25&&h.y1>2.1&&h.y1<2.45))continue;const k=[h.axis,h.fixed,h.c,h.f].join();if(seen.has(k))continue;seen.add(k);
  const alongX=h.axis==='x',w=h.w-.05,hinge=h.c-h.w/2+.03;
  const exterior=alongX?h.fixed===5||h.fixed===-10.6:h.fixed===-12||h.fixed===16.4;
  const pos=alongX?V(hinge,h.f,h.fixed):V(h.fixed,h.f,hinge),center=alongX?V(h.c,h.f,h.fixed):V(h.fixed,h.f,h.c);
  const g=new THREE.Group();g.position.copy(pos);g.rotation.y=alongX?0:-Math.PI/2;root.add(g);
  const leaf=new THREE.Group();g.add(leaf);const H=h.y1-.04;
  const box=(a,b,c,m,x,y,z)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;leaf.add(o);return o};
  box(w,H,.05,wood,w/2,H/2+.01,0);for(const [y,ph] of[[.55,.7],[1.55,1]])for(const s of[-1,1])box(w-.3,ph,.012,panel,w/2,y,s*.028);
  for(const s of[-1,1]){const k2=new THREE.Mesh(new THREE.SphereGeometry(.035,12,10),brass);k2.position.set(w-.1,1.02,s*.06);leaf.add(k2)}
  /* swing toward whichever side has fewer things in the way */
  const hits=s=>{const d=w+.05,b=alongX?new THREE.Box3(V(hinge-.05,h.f+.3,s>0?h.fixed+.1:h.fixed-d),V(hinge+.08,h.f+2,s>0?h.fixed+d:h.fixed-.1)):new THREE.Box3(V(s>0?h.fixed+.1:h.fixed-d,h.f+.3,hinge-.05),V(s>0?h.fixed+d:h.fixed-.1,h.f+2,hinge+.08));return occ.filter(q=>q.b.intersectsBox(b)).length};
  const side=exterior?(h.fixed===5||h.fixed===16.4?1:-1):hits(1)<=hits(-1)?1:-1;
  /* leaf turns about +y: local +x goes toward local -z for positive angles */
  const open=(alongX?-side:side)*1.62;
  const closed=alongX?[hinge,h.c+h.w/2-.03,h.fixed-.035,h.fixed+.035]:[h.fixed-.035,h.fixed+.035,hinge,h.c+h.w/2-.03];
  const ajar=[1e9,1e9,1e9,1e9];
  const solid=[0,0,0,0,h.f-1,h.f+2.2];solid.door=true;solids.push(solid);
  const d={h,alongX,center,g,leaf,open,closedRect:closed,ajarRect:ajar,solid,isOpen:!exterior&&h.f<1,a:0,q:{o:leaf.children[0],b:new THREE.Box3()}};
  d.a=d.isOpen?open:0;occ.push(d.q);list.push(d)}
function place(d){d.leaf.rotation.y=d.a;d.g.updateMatrixWorld(true);d.q.b.setFromObject(d.q.o)}
function set(d,v,loud=1){if(d.isOpen===v)return;d.isOpen=v;for(let i=0;i<4;i++)d.solid[i]=(v?d.ajarRect:d.closedRect)[i];clearHoles(d.q.b);noise(.18,v?700:350,.3*loud,'bandpass',2);if(!v)thud(.6*loud)}
for(const d of list){for(let i=0;i<4;i++)d.solid[i]=(d.isOpen?d.ajarRect:d.closedRect)[i];place(d)}
const uv=(d,x,z)=>d.alongX?[x,z]:[z,x];
/* would closing the door trap somebody in the frame? */
const occupied=(d,p)=>{const [u,v]=uv(d,p.x,p.z);return Math.abs(p.y-d.h.f)<1&&Math.abs(u-d.h.c)<d.h.w/2+.15&&Math.abs(v-d.h.fixed)<.32};
let moving=false;
return{list,set,occupied,get moving(){return moving},
  reset(){for(const d of list){set(d,!(d.alongX?d.h.fixed===5||d.h.fixed===-10.6:d.h.fixed===-12||d.h.fixed===16.4)&&d.h.f<1,0);d.a=d.isOpen?d.open:0;place(d)}},
  near(x,z,y,fx,fz){let best=null,bd=1.15;for(const d of list){if(Math.abs(d.h.f-y)>.3)continue;const dx=d.center.x-x,dz=d.center.z-z,l=Math.hypot(dx,dz);if(l<bd&&(l<.45||(dx*fx+dz*fz)/l>.45)){bd=l;best=d}}return best},
  /* a closed door between p and its next waypoint t */
  inWay(p,t){return list.find(d=>{if(d.isOpen||Math.abs(d.h.f-p.y)>.6)return false;const [u,v]=uv(d,p.x,p.z),[,tv]=uv(d,t.x,t.z),a=v-d.h.fixed,b=tv-d.h.fixed;return Math.abs(u-d.h.c)<d.h.w/2+.35&&Math.abs(a)<.75&&(a*b<0||Math.abs(b)<.35)})},
  between(ax,az,bx,bz,y){for(const d of list){if(d.isOpen||Math.abs(d.h.f-y)>.6)continue;const [au,av]=uv(d,ax,az),[bu,bv]=uv(d,bx,bz),a=av-d.h.fixed,b=bv-d.h.fixed;if(a*b<0){const u=au+(bu-au)*a/(a-b);if(Math.abs(u-d.h.c)<d.h.w/2)return true}}return false},
  update(dt){moving=false;for(const d of list){const want=d.isOpen?d.open:0;if(Math.abs(want-d.a)>.002){moving=true;d.a+=(want-d.a)*(1-Math.exp(-dt*9));if(Math.abs(want-d.a)<=.002)d.a=want;place(d)}}}};
}
