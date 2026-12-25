import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* materials that look the same count as one, so their meshes can be drawn together */
const PROPS=['type','side','transparent','opacity','depthWrite','depthTest','alphaTest','roughness','metalness','emissiveIntensity','bumpScale','sheen','sheenRoughness','clearcoat','clearcoatRoughness','vertexColors','toneMapped','polygonOffset','polygonOffsetFactor','polygonOffsetUnits','flatShading','fog','envMapIntensity','blending','wireframe'];
export function look(m){
  const k=PROPS.map(p=>m[p]);
  for(const c of['color','emissive','sheenColor'])k.push(m[c]?m[c].toArray().join():'');
  for(const t of['map','normalMap','roughnessMap','metalnessMap','bumpMap','emissiveMap','aoMap','alphaMap'])k.push(m[t]?m[t].uuid:'');
  if(m.normalScale)k.push(m.normalScale.x,m.normalScale.y);
  k.push(m.userData.flatColor||'');return k.join('|')}
const ok=o=>o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&o.visible&&o.geometry?.attributes?.position&&o.material&&!Array.isArray(o.material)&&!o.material.isShaderMaterial&&!o.material.userData?.keepMap;

/* bake still meshes into a few big ones. region(mesh, box) names the part of the world a mesh is kept with */
export function mergeStill(list,target,{region,world=true}={}){
  const buckets=new Map(),out=[],box=new THREE.Box3();
  for(const o of list){if(!ok(o))continue;
    const r=region?region(o,box.setFromObject(o)):'',k=[look(o.material),o.castShadow,o.receiveShadow,!!o.geometry.attributes.uv,o.renderOrder,r].join('#');
    let b=buckets.get(k);if(!b)buckets.set(k,b={mat:o.material,cast:o.castShadow,recv:o.receiveShadow,order:o.renderOrder,region:r,list:[]});b.list.push(o)}
  for(const b of buckets.values()){
    if(b.list.length<2){if(region){b.list[0].userData.region=b.region;out.push(b.list[0])}continue}
    const geos=b.list.map(m=>{const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();if(!g.attributes.normal)g.computeVertexNormals();
      for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);g.morphAttributes={};
      const mx=world?m.matrixWorld:(m.updateMatrix(),m.matrix);g.applyMatrix4(mx);
      if(mx.determinant()<0)for(const a of Object.values(g.attributes)){const n=a.itemSize,s=a.array;for(let i=0;i<a.count;i+=3)for(let c=0;c<n;c++){const p=(i+1)*n+c,q=(i+2)*n+c,t=s[p];s[p]=s[q];s[q]=t}}
      return g});
    const g=mergeGeometries(geos,false);for(const q of geos)q.dispose();if(!g)continue;
    const mesh=new THREE.Mesh(g,b.mat);mesh.castShadow=b.cast;mesh.receiveShadow=b.recv;mesh.renderOrder=b.order;mesh.userData.region=b.region;target.add(mesh);out.push(mesh);
    for(const m of b.list)m.parent?.remove(m)}
  return out}
/* parts that move together (a door leaf, a wardrobe): merge the direct children of one group */
export const mergeGroup=(g,keep)=>mergeStill(g.children.filter(o=>o!==keep&&!o.children.length),g,{world:false});
export const meshesOf=root=>{const l=[];root.traverse(o=>{if(o.isMesh)l.push(o)});return l};
/* a small object made of many pieces, still at the origin: same look, a few draws instead of dozens */
export const pack=g=>{g.updateMatrixWorld(true);mergeStill(meshesOf(g),g);return g};
export const freeze=root=>root.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});
