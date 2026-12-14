import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const ITEMS={bell:['ジングルベル','投げた先に父親をおびき寄せる'],cookie:['クッキーと牛乳','父親が見つけると食べ始める'],orn:['割れないオーナメント','まくと父親が滑る'],wire:['電飾コード','張ると父親がつまずく'],cracker:['クラッカー','近くの父親をひるませる（大きな音）']};
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.5,...o});
const gold=std(0xe0b34a,{metalness:.9,roughness:.3,emissive:0x3a2804}),white=std(0xf4f2ea),green=std(0x14351c),red=std(0xb3161c,{metalness:.5,roughness:.25,emissive:0x200000}),blue=std(0x1d4f9c,{metalness:.6,roughness:.25}),brown=std(0x9a6a34,{roughness:.9}),choc=std(0x3a2010);
const lamp=[0xff4040,0x40e070,0x50a0ff,0xffd040].map(c=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(1.8)}));
const add=(g,geo,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
export function itemModel(type,placed=false){const g=new THREE.Group();
  if(type==='bell'){for(const x of[-.06,.06]){add(g,new THREE.SphereGeometry(.055,16,12),gold,x,.06,0);add(g,new THREE.TorusGeometry(.056,.006,6,20),choc,x,.06,0).rotation.x=Math.PI/2}add(g,new THREE.TorusGeometry(.06,.012,8,20),red,0,.12,0)}
  if(type==='cookie'){add(g,new THREE.CylinderGeometry(.14,.12,.015,24),white,0,.01,0);for(const [x,z] of[[-.05,-.02],[.02,.05],[-.01,.01]]){add(g,new THREE.CylinderGeometry(.045,.045,.014,16),brown,x,.028+x*.1,z);add(g,new THREE.SphereGeometry(.008,6,6),choc,x+.01,.038+x*.1,z)}add(g,new THREE.CylinderGeometry(.038,.032,.11,20),white,.08,.07,-.04)}
  if(type==='orn'){const n=placed?14:5;for(let i=0;i<n;i++){const a=i*2.4,r=placed?.1+.55*Math.sqrt(i/n):(i?.07:0);add(g,new THREE.SphereGeometry(.045,14,10),[red,gold,blue][i%3],Math.cos(a)*r,.045,Math.sin(a)*r)}}
  if(type==='wire'){if(placed){add(g,new THREE.CylinderGeometry(.008,.008,1.5,8),green,0,.11,0).rotation.z=Math.PI/2;for(let i=0;i<13;i++)add(g,new THREE.SphereGeometry(.022,8,8),lamp[i%4],-.72+i*.12,.09,0)}
    else{for(const y of[.015,.035,.055])add(g,new THREE.TorusGeometry(.09,.01,8,24),green,0,y,0).rotation.x=Math.PI/2;for(let i=0;i<8;i++)add(g,new THREE.SphereGeometry(.018,8,8),lamp[i%4],Math.cos(i*.8)*.1,.045,Math.sin(i*.8)*.1)}}
  if(type==='cracker'){const b=add(g,new THREE.CylinderGeometry(.045,.045,.16,16),red,0,.05,0);b.rotation.z=Math.PI/2;for(const s of[-1,1]){const c=add(g,new THREE.ConeGeometry(.045,.08,16,1,true),gold,s*.12,.05,0);c.rotation.z=s*Math.PI/2}}
  return g}
