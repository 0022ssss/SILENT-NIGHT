import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeStill,mergeGroup,meshesOf,freeze} from './merge.js';
import A from './assets.js';
import {createCinema} from './cinema.js';
import {L,pick} from './lines.js';
import {createGame} from './game.js';
import {createYard} from './yard.js';

const $=s=>document.querySelector(s);
let initQ=2;try{const s=localStorage.getItem('sn_q');if(s!==null&&+s>=0&&+s<=5)initQ=+s}catch{}
const renderer=new THREE.WebGLRenderer({canvas:$('#c'),antialias:initQ>=3,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x070d1c);
const decor=new THREE.Group();scene.add(decor);
const camera=new THREE.PerspectiveCamera(68,1,.05,90);
let seed=7; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

const TL=new THREE.TextureLoader(),texList=[];
function tex(url,rx=1,ry=1,color=false){const t=TL.load(url);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;texList.push(t);return t}
function pbr(k,rx,ry,o={}){return new THREE.MeshStandardMaterial({map:tex(A[k+'_c'],rx,ry,true),normalMap:tex(A[k+'_n'],rx,ry),roughnessMap:tex(A[k+'_r'],rx,ry),...o})}
function canvasTex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;texList.push(t);return t}
const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.75,...o});
function box(w,h,d,mat,x,y,z,o={}){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=o.cast??true;m.receiveShadow=true;(o.to||scene).add(m);return m}
let WY=0,WH=3.1;const FL=3.25;const solids=[]; const solid=(x0,x1,z0,z1,y0=WY-1,y1=WY+2.2)=>solids.push([x0,x1,z0,z1,y0,y1]);

/* ---------- shell ---------- */
const H=3.1;
function rbox(w,h,d,mat,x,y,z,o={}){const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(o.r??.02,w/2.2,h/2.2,d/2.2)),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;(o.to||scene).add(m);return m}
const floorMat=pbr('floor',6.4,6.2,{color:0xb89a80});floorMat.userData.flatColor='#7c624e';
box(28.6,.1,15.8,floorMat,2.2,-.05,-2.8,{cast:false});
const ceilM=pbr('plaster',12,8,{color:0xb5aea4}),upFloor=pbr('floor',12,7,{color:0x9c8270});upFloor.userData.flatColor='#6e5746';
for(const [x0,x1,z0,z1] of[[-12.1,8.2,-10.7,5.1],[8.2,9.7,-10.7,-2.8],[8.2,9.7,2.6,5.1],[9.7,16.5,-10.7,5.1]]){box(x1-x0,.08,z1-z0,ceilM,(x0+x1)/2,H+.04,(z0+z1)/2);box(x1-x0,.07,z1-z0,upFloor,(x0+x1)/2,FL-.035,(z0+z1)/2)}
box(28.6,.12,15.8,ceilM,2.2,FL+2.81,-2.8);
const paper=(base,stripe)=>{const t=canvasTex(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);g.fillStyle=stripe;for(let x=0;x<w;x+=64){g.fillRect(x,0,22,h);g.fillRect(x+30,0,3,h)}for(let i=0;i<2500;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.06})`;g.fillRect(rnd()*w,rnd()*h,2,2)}});t.userData.flatColor=base;return t};
const plasterN=tex(A.plaster_n,1,1);
const wallLiving=std(0xffffff,{map:paper('#5d6b58','#54614f'),normalMap:plasterN,roughness:.9});
const wallHall=std(0xffffff,{map:paper('#8a7a68','#837362'),normalMap:plasterN,roughness:.9});
const wallKit=std(0xffffff,{map:paper('#9a9c8c','#959787'),roughness:.85});
const wallDin=std(0xffffff,{map:paper('#5a2f30','#512a2b'),roughness:.9});
const aoTex=canvasTex(4,64,(g)=>{const k=g.createLinearGradient(0,0,0,64);k.addColorStop(0,'rgba(0,0,0,0)');k.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=k;g.fillRect(0,0,4,64)});
const aoMat=new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false});
function ao(len,x,y,z,axis,s,ceil){const g=new THREE.PlaneGeometry(len,.45);g.translate(0,.225,0);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,aoMat);m.rotation.y=axis==='x'?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2);if(ceil){const h=new THREE.Group();h.scale.y=-1;h.position.set(x,y,z);m.material=aoMat.clone();m.material.side=THREE.DoubleSide;h.add(m);decor.add(h)}else{m.position.set(x,y,z);decor.add(m)}}
const trim=std(0xd9d2c4,{roughness:.45});
const woodDark=pbr('wood',1,1,{color:0xb08a6a});woodDark.userData.flatColor='#5e422c';
const HOLES=[],WINDOWS=[];
const exterior=(axis,fixed)=>axis==='x'?fixed===5||fixed===-10.6:fixed===-12||fixed===16.4;
const sidingM=new THREE.MeshStandardMaterial({roughness:.85,map:(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#8f9aab';g.fillRect(0,0,128,128);for(let y=0;y<128;y+=32){const q=g.createLinearGradient(0,y,0,y+32);q.addColorStop(0,'#98a3b4');q.addColorStop(.85,'#808b9d');q.addColorStop(1,'#454d5c');g.fillStyle=q;g.fillRect(0,y,128,32)}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})()});sidingM.userData.flatColor='#8894a6';
/* wall along an axis with openings [center,width,bottom,top] */
function wall(axis,fixed,a,b,mat,holes=[],t=.14){
  for(const [c,w,y0,y1] of holes)HOLES.push({axis,fixed,c,w,y0,y1,f:WY});
  const seg=(u0,u1,y0,y1)=>{if(u1-u0<.01||y1-y0<.01)return;const g=new THREE.BoxGeometry(axis==='x'?u1-u0:t,y1-y0,axis==='x'?t:u1-u0);
    const uv=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<uv.count;i++){const cu=(axis==='x'?p.getX(i):p.getZ(i))+(u0+u1)/2,cv=p.getY(i)+(y0+y1)/2;if(Math.abs(n.getY(i))<.5)uv.setXY(i,cu/1.1,cv/1.1)}
    const m=new THREE.Mesh(g,mat);m.position.set(axis==='x'?(u0+u1)/2:fixed,WY+(y0+y1)/2,axis==='x'?fixed:(u0+u1)/2);m.castShadow=m.receiveShadow=true;scene.add(m);
    if(exterior(axis,fixed)){const q=new THREE.Mesh(g.clone(),sidingM);if(axis==='x')q.scale.z=.14;else q.scale.x=.14;q.position.copy(m.position);q.position[axis==='x'?'z':'x']+=(fixed===5||fixed===16.4?1:-1)*(t/2+.012);q.receiveShadow=true;scene.add(q)}
    if(y0<1) axis==='x'?solid(u0,u1,fixed-t/2,fixed+t/2):solid(fixed-t/2,fixed+t/2,u0,u1)};
  let u=a;
  for(const [c,w,y0,y1] of [...holes].sort((p,q)=>p[0]-q[0])){seg(u,c-w/2,0,WH);seg(c-w/2,c+w/2,0,y0);seg(c-w/2,c+w/2,y1,WH);u=c+w/2}
  seg(u,b,0,WH);
  const base=(u0,u1)=>{for(const s of[-1,1]){const d=fixed+s*(t/2+.008),mid=(u0+u1)/2,e=fixed+s*t/2;for(const [y,c] of[[WY+.004,false],[WY+WH-.004,true]])ao(u1-u0,axis==='x'?mid:e,y,axis==='x'?e:mid,axis,s,c);
    box(axis==='x'?u1-u0:.02,.14,axis==='x'?.02:u1-u0,trim,axis==='x'?(u0+u1)/2:d,WY+.07,axis==='x'?d:(u0+u1)/2,{cast:false});
    box(axis==='x'?u1-u0:.04,.09,axis==='x'?.04:u1-u0,trim,axis==='x'?(u0+u1)/2:d,WY+WH-.045,axis==='x'?d:(u0+u1)/2,{cast:false})}};
  for(const [c,w,y0,y1] of holes)if(y0<.1&&!(axis==='x'&&(fixed===-2.4||fixed===-4.6))){const P=(u,y,du,dy)=>box(axis==='x'?du:t+.06,dy,axis==='x'?t+.06:du,trim,axis==='x'?u:fixed,WY+y,axis==='x'?fixed:u,{cast:false});for(const k of[-1,1])P(c+k*w/2,y1/2,.09,y1);P(c,y1+.04,w+.18,.1)}
  let v=a;for(const [c,w,y0] of [...holes].sort((p,q)=>p[0]-q[0])){if(y0<.1){base(v,c-w/2);v=c+w/2}}base(v,b);
}
function windowAt(axis,fixed,c,w,y0,y1,inward){
  if(exterior(axis,fixed)&&w>=1)WINDOWS.push({axis,fixed,c,w,y0,f:WY});
  const P=(u,y,off,du,dy,dt,mat,o)=>box(axis==='x'?du:dt,dy,axis==='x'?dt:du,mat,axis==='x'?u:fixed+off,WY+y,axis==='x'?fixed+off:u,o);
  const m=(y0+y1)/2,h=y1-y0;
  P(c,y0,0,w+.16,.08,.24,trim);P(c,y1,0,w+.16,.1,.2,trim);
  for(const s of[-1,1])P(c+s*w/2,m,0,.08,h,.2,trim);
  P(c,m,0,.04,h,.05,trim);P(c,m,0,w,.04,.05,trim);
  P(c,m,0,w,h,.008,new THREE.MeshStandardMaterial({color:0x9fc4ff,transparent:true,opacity:.07,roughness:.05,metalness:.6,depthWrite:false}),{cast:false,to:decor});
  /* curtains */
  const cm=std(0x5a1217,{roughness:.95,side:THREE.DoubleSide});
  for(const s of[-1,1]){const g=new THREE.PlaneGeometry(.42,h+.55,24,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*48)*.035);g.computeVertexNormals();
    const k=new THREE.Mesh(g,cm);const u=c+s*(w/2+.14),d=fixed+inward*.15;
    k.position.set(axis==='x'?u:d,WY+m-.05,axis==='x'?d:u);k.rotation.y=axis==='x'?0:Math.PI/2;k.castShadow=k.receiveShadow=true;decor.add(k)}
  P(c,y1+.24,inward*.15,w+.8,.03,.03,std(0x8a6a30,{metalness:.8,roughness:.35}),{to:decor});
}
wall('x',-3,-6.8,5,wallLiving,[[3.3,1.4,0,2.4]]);
wall('x',5,-6.8,5,wallLiving,[[-3,2.2,.8,2.35],[1.6,2.2,.8,2.35]]);
wall('z',-6.8,-3,5,wallLiving,[[1.4,1.3,0,2.35]]);
wall('z',5,-3,5,wallHall,[[.6,2.8,0,2.45]]);
wall('x',-3,5,9.6,wallHall,[[6.5,1.4,0,2.4]]);
wall('x',5,5,9.6,wallHall,[[6.6,1.05,0,2.2]]);
wall('z',9.6,-3,5,wallHall,[[3.7,1.2,0,2.3]]);
wall('z',-6.8,-10.6,-3,wallKit,[[-9.3,1.1,0,2.3],[-3.7,1.1,0,2.3]]);
wall('x',-10.6,-6.8,1.6,wallKit,[[-5.9,1.1,0,2.2],[-2.8,1.6,1.1,2.3]]);
wall('x',-10.6,1.6,9.6,wallDin,[[3.8,1.5,.8,2.35],[7.4,1.5,.8,2.35]]);
wall('z',9.6,-10.6,-3,wallDin,[[-4.6,1.2,0,2.3]]);
wall('z',1.6,-10.6,-3,wallDin,[[-6.8,2.6,0,2.45]]);
windowAt('x',5,-3,2.2,.8,2.35,-1);windowAt('x',5,1.6,2.2,.8,2.35,-1);
windowAt('x',-10.6,-2.8,1.6,1.1,2.3,1);windowAt('x',-10.6,3.8,1.5,.8,2.35,1);windowAt('x',-10.6,7.4,1.5,.8,2.35,1);
for(const [z0,z1] of[[-3,-.8],[2,5]])box(.01,H-.23,z1-z0,wallLiving,4.924,H/2+.025,(z0+z1)/2,{cast:false});

for(const y of[.55,1.45])for(const x of[6.35,6.85])box(.34,.62,.02,woodDark,x,y,4.955);
box(.06,.06,.08,std(0xc9a45a,{metalness:.9,roughness:.25}),6.98,1.05,4.93);
for(const x of[6.04,7.16])box(.09,2.3,.18,trim,x,1.15,5);box(1.22,.1,.18,trim,6.6,2.26,5);
for(const z of[-.8,2])box(.2,2.45,.07,trim,5,1.225,z);box(.2,.1,2.85,trim,5,2.48,.6);
/* ---- wings ---- */
const sty=(a,b)=>std(0xffffff,{map:paper(a,b),roughness:.9}),wSt=sty('#4a3b30','#43352b'),wLa=sty('#8c9a9e','#849296'),wPan=sty('#a39878','#9b9070'),wGar=std(0x8a8a86,{normalMap:plasterN,roughness:.95}),wBk=sty('#7d7a6a','#757262'),wWk=std(0x6f665a,{normalMap:plasterN,roughness:.95});
function outer(axis,fixed,a,b,mat,wins,inward){wall(axis,fixed,a,b,mat,wins.map(c=>[c,1.2,.9,2.2]));wins.forEach(c=>windowAt(axis,fixed,c,1.2,.9,2.2,inward))}
outer('z',-12,-10.6,-6.2,wPan,[-8.4],1);outer('z',-12,-6.2,-1,wLa,[-3.6],1);outer('z',-12,-1,5,wSt,[2],1);
outer('x',5,-12,-6.8,wSt,[-9.4],-1);outer('x',-10.6,-12,-6.8,wPan,[-9.4],1);
wall('x',-1,-12,-6.8,wSt,[[-8,1.1,0,2.3]]);wall('x',-6.2,-12,-6.8,wLa,[[-10.6,1.1,0,2.3]]);
outer('z',16.4,-10.6,-6.2,wWk,[-8.4],-1);outer('z',16.4,-6.2,-3,wBk,[-4.6],-1);wall('z',16.4,-3,5,wGar);
wall('x',5,9.6,16.4,wGar);outer('x',-10.6,9.6,12.6,wBk,[11],1);outer('x',-10.6,12.6,16.4,wWk,[14.5],1);
wall('x',-3,9.6,16.4,wBk,[[14.5,1.3,0,2.3]]);wall('x',-6.2,9.6,16.4,wBk,[[11,1.1,0,2.3],[14.5,1.1,0,2.3]]);wall('z',12.6,-10.6,-6.2,wWk,[[-9.4,1.1,0,2.3]]);
{const con=std(0x55565a,{map:tex(A.plaster_c,4,4,true),roughness:.6}),f=new THREE.Mesh(new THREE.PlaneGeometry(6.66,7.86),con);f.rotation.x=-Math.PI/2;f.position.set(13,.008,1);f.receiveShadow=true;scene.add(f);
for(let i=0;i<9;i++)rbox(4.6,.25,.06,std(0xc9c6bd,{roughness:.6}),13,.15+i*.265,4.9)}
/* stairs: z 2.6 (bottom) to -2.8 (top) */
for(let i=0;i<18;i++){const y=(i+1)*FL/18,z=2.6-i*.3-.15;box(1.4,y,.3,std(0xcfc8b8),8.9,y/2,z);box(1.45,.045,.34,woodDark,8.9,y+.02,z+.01);box(.045,.95,.045,trim,8.23,y+.47,z)}
{const L=Math.hypot(5.4,FL),k=rbox(.08,.08,L,woodDark,8.23,FL/2+1.05,-.1);k.rotation.x=Math.atan(FL/5.4)}
box(.09,1.15,.09,woodDark,8.23,.575,2.68);solid(8.12,8.24,-2.8,2.66,-1,8);solid(9.54,9.7,-3,2.6,-1,8);
box(.14,FL-H,7.8,trim,9.6,(H+FL)/2,1);

/* ---------- fireplace ---------- */
const brick=pbr('brick',1.4,1.4,{color:0xc9a797});brick.userData.flatColor='#8a5547';
for(const s of[-1,1])box(.45,1.25,.55,brick,s*.78,.625,-2.66);
box(2.01,.42,.55,brick,0,1.46,-2.66);
box(1.5,1.05,.56,brick,0,2.23,-2.68);
box(1.12,1.25,.06,std(0x0b0908,{roughness:1}),0,.625,-2.9);
box(2.3,.09,.72,woodDark,0,1.72,-2.6);
box(2.1,.06,.9,std(0x3b3734,{roughness:.55}),0,.03,-2.45);
solid(-1.1,1.1,-3,-2.25);
const stone=std(0x8d857a,{roughness:.7,normalMap:plasterN}),iron=std(0x151311,{metalness:.8,roughness:.45});
for(const s of[-1,1]){rbox(.13,1.3,.09,stone,s*.63,.65,-2.37);rbox(.2,.14,.12,stone,s*.63,.07,-2.36);rbox(.19,.1,.11,stone,s*.63,1.29,-2.36)}
rbox(1.5,.16,.1,stone,0,1.35,-2.37);rbox(.2,.22,.13,stone,0,1.35,-2.36);rbox(2.2,.05,.64,woodDark,0,1.66,-2.61);rbox(2.42,.035,.78,woodDark,0,1.775,-2.58);
for(const s of[-1,1]){box(.04,.3,.04,iron,s*.4,.21,-2.34,{to:decor});const k=new THREE.Mesh(new THREE.SphereGeometry(.05,12,10),std(0xb08d45,{metalness:.9,roughness:.3}));k.position.set(s*.4,.39,-2.34);decor.add(k);box(.04,.04,.42,iron,s*.4,.09,-2.53,{to:decor})}
for(let i=0;i<7;i++)box(.014,.2,.014,iron,-.3+i*.1,.17,-2.34,{to:decor});box(.8,.018,.018,iron,0,.27,-2.34,{to:decor});
for(let i=0;i<4;i++)rbox(.16,.14,7.8,woodDark,-5.5+i*3.3,H-.07,1,{r:.015});
const logM=pbr('wood',1,1,{color:0x3a261a,emissive:0x551500,emissiveIntensity:.7});
for(const [x,y,r] of[[-.15,.13,.25],[.2,.14,-.3],[0,.24,.05]]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.07,.08,.65,10),logM);l.position.set(x,y,-2.62);l.rotation.set(0,r,Math.PI/2);l.castShadow=true;decor.add(l)}
const fireMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{t:{value:0},o:{value:0}},
vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform float t,o;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){vec2 p=vec2(v.x*5.+o,v.y*3.-t*2.6);float k=n(p)*.65+n(p*2.3)*.35;float s=smoothstep(.5,.0,abs(v.x-.5))*(1.-v.y);float a=smoothstep(.12,.5,s*(k+.45)-v.y*.12);
gl_FragColor=vec4(mix(vec3(.9,.16,.01),vec3(1.,.75,.25),a*(1.-v.y))*2.2,a*.85);}`});
const flames=[];
for(let i=0;i<3;i++){const m=fireMat.clone();m.uniforms.o.value=i*7.3;const f=new THREE.Mesh(new THREE.PlaneGeometry(.75,.75),m);f.position.set((i-1)*.08,.5,-2.66+i*.05);decor.add(f);m.userData.mesh=f;flames.push(m)}
/* stockings + garland + candles */
for(const [x,c] of[[-.65,0x8c1418],[0,0x1d4a2a],[.65,0x8c1418]]){
  const sh=new THREE.Shape();sh.moveTo(-.07,.17);sh.lineTo(.07,.17);sh.lineTo(.07,-.07);sh.quadraticCurveTo(.08,-.11,.14,-.12);sh.quadraticCurveTo(.21,-.14,.19,-.2);sh.quadraticCurveTo(.17,-.26,.07,-.25);sh.quadraticCurveTo(-.08,-.23,-.07,-.1);sh.closePath();
  const sk=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3}),std(c,{roughness:1}));sk.position.set(x,1.46,-2.3);sk.castShadow=true;decor.add(sk);
  const cuff=new THREE.Mesh(new THREE.CapsuleGeometry(.034,.12,4,10),std(0xe8e2d5,{roughness:1}));cuff.rotation.z=Math.PI/2;cuff.position.set(x,1.63,-2.26);decor.add(cuff)}

/* ---------- greenery & lights ---------- */
const bulbColors=[0xff3b30,0xffb52e,0x34d17a,0x3f8cff,0xfff0c4];
const bulbGeo=new THREE.SphereGeometry(.018,8,6),bulbMats=bulbColors.map(c=>new THREE.MeshStandardMaterial({color:0x111111,emissive:c,emissiveIntensity:3.2}));
const bulbBuckets=Array.from({length:5},()=>[]);
function bulb(x,y,z,s=1){bulbBuckets[(rnd()*5)|0].push(x,y,z,s)}
const needleTex=canvasTex(128,128,(g)=>{g.lineCap='round';for(let i=0;i<150;i++){const y=rnd()*118+5,len=12+rnd()*30*(1-y/150),s=rnd()<.5?-1:1;g.strokeStyle=`hsl(${135+rnd()*25},${35+rnd()*20}%,${11+rnd()*17}%)`;g.lineWidth=1.6;g.beginPath();g.moveTo(64,y);g.lineTo(64+s*len,y+8+rnd()*8);g.stroke()}g.strokeStyle='#2b1c10';g.lineWidth=3;g.beginPath();g.moveTo(64,0);g.lineTo(64,128);g.stroke()});
const needleMat=new THREE.MeshStandardMaterial({map:needleTex,alphaTest:.4,side:THREE.DoubleSide,roughness:.9});
function needles(n,fn){const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),needleMat,n),d=new THREE.Object3D();for(let i=0;i<n;i++){fn(d,i);d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.castShadow=im.receiveShadow=true;decor.add(im)}
needles(260,d=>{const x=(rnd()-.5)*2.25;d.position.set(x,1.79+rnd()*.05,-2.33+rnd()*.1);d.scale.setScalar(.11+rnd()*.07);d.rotation.set(-1.2+rnd(),rnd()-.5,Math.PI/2+rnd()-.5)});
for(let i=0;i<22;i++)bulb(-1.08+i*.103,1.79+rnd()*.06,-2.24);
const TX=-5.6,TZ=-1.9;
{const sk=new THREE.Mesh(new THREE.ConeGeometry(.85,.14,28,3,true),std(0x7c1a1d,{roughness:1,side:THREE.DoubleSide}));sk.position.set(TX,.08,TZ);sk.receiveShadow=true;decor.add(sk);
const gm=std(0xd9b868,{metalness:.9,roughness:.25}),bg=new THREE.SphereGeometry(.014,6,4),im=new THREE.InstancedMesh(bg,gm,420),d=new THREE.Object3D();
for(let i=0;i<420;i++){const k=i/420,y=.6+k*1.5-Math.abs(Math.sin(i*.16))*.05,R=.82*(1-(y-.42)/1.85)+.07,a=i*.085;d.position.set(TX+Math.cos(a)*R*1.02,y,TZ+Math.sin(a)*R*1.02);d.updateMatrix();im.setMatrixAt(i,d.matrix)}decor.add(im)}
needles(900,d=>{const k=Math.pow(rnd(),1.25),y=.42+k*1.85,R=.82*(1-k)+.07,a=rnd()*Math.PI*2,s=.2+.24*(1-k);
  d.position.set(TX+Math.cos(a)*R*.62,y,TZ+Math.sin(a)*R*.62);d.rotation.set(0,0,0);d.rotateY(-a+Math.PI/2);d.rotateX(1.85+rnd()*.35);d.scale.set(s,R*.95+.1,1)});
for(let i=0;i<120;i++){const k=i/120,y=.5+k*1.75,R=(.82*(1-(y-.42)/1.85)+.06)*.98,a=i*.62;bulb(TX+Math.cos(a)*R,y,TZ+Math.sin(a)*R)}
for(let i=0;i<34;i++){const k=rnd(),y=.55+k*1.5,R=.82*(1-(y-.42)/1.85)*.9,a=rnd()*6.28;const o=new THREE.Mesh(new THREE.SphereGeometry(.045,14,10),std(i%2?0xb3161c:0xd0a646,{metalness:.85,roughness:.22}));o.position.set(TX+Math.cos(a)*R,y,TZ+Math.sin(a)*R);decor.add(o)}
box(.14,.5,.14,woodDark,TX,.25,TZ);
const star=new THREE.Mesh(new THREE.OctahedronGeometry(.1),new THREE.MeshStandardMaterial({color:0x332200,emissive:0xffc547,emissiveIntensity:3}));star.position.set(TX,2.36,TZ);star.scale.z=.4;scene.add(star);
solid(TX-.65,TX+.65,TZ-.65,TZ+.65);
const wrap=(c,d)=>canvasTex(128,128,(g)=>{g.fillStyle=c;g.fillRect(0,0,128,128);g.fillStyle=d;for(let y=8;y<128;y+=32)for(let x=(y%64?8:24);x<128;x+=32){g.beginPath();g.arc(x,y,4,0,7);g.fill()}});
for(const [x,z,w,h,c,rc] of[[-4.8,-1.55,.42,.26,'#7a1116',0xe7d8a8],[-5.15,-.95,.3,.34,'#1c4d31',0xc22b2b],[-6.05,-1.05,.5,.2,'#1d2f5c',0xdedede],[-4.75,-2.4,.34,.4,'#b89448',0x6d0f14],[-6.3,-1.6,.26,.18,'#d9d2c4',0x1c4d31]]){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rnd()-.5;decor.add(g);const rm=std(rc,{roughness:.3,metalness:.25});
  rbox(w,h,w,std(0xffffff,{map:wrap(c,'rgba(255,240,210,.35)'),roughness:.45}),0,h/2,0,{to:g});rbox(w+.008,h+.008,.045,rm,0,h/2,0,{to:g,r:.008});rbox(.045,h+.01,w+.008,rm,0,h/2,0,{to:g,r:.008});
  for(const k of[-1,1]){const t=new THREE.Mesh(new THREE.TorusGeometry(.05,.012,8,20),rm);t.position.set(k*.045,h+.035,0);t.rotation.set(0,0,k*.7);t.scale.y=.65;t.castShadow=true;g.add(t)}}
/* rug */
const rugT=canvasTex(512,384,(g,w,h)=>{g.fillStyle='#4c1518';g.fillRect(0,0,w,h);[[14,'#b59a6a',6],[30,'#1f2a3a',16],[50,'#b59a6a',3]].forEach(([m,c,l])=>{g.strokeStyle=c;g.lineWidth=l;g.strokeRect(m,m,w-2*m,h-2*m)});g.strokeStyle='#a98d62';g.lineWidth=2;for(let x=90;x<430;x+=48)for(let y=90;y<300;y+=48){g.beginPath();g.moveTo(x,y-16);g.lineTo(x+16,y);g.lineTo(x,y+16);g.lineTo(x-16,y);g.closePath();g.stroke()}for(let i=0;i<14000;i++){g.fillStyle=`rgba(${rnd()<.5?0:255},200,160,${rnd()*.07})`;g.fillRect(rnd()*w,rnd()*h,2,2)}});rugT.userData.flatColor='#4c1518';
box(4.6,.015,3.4,std(0xffffff,{map:rugT,normalMap:plasterN,roughness:1}),0,.008,.1,{cast:false});
{const fr=new THREE.InstancedMesh(new THREE.BoxGeometry(.09,.006,.008),std(0xcab894,{roughness:1}),408),d=new THREE.Object3D();let n=0;for(let i=0;i<204;i++)for(const k of[-1,1]){d.position.set(k*2.335,.006,.1-1.68+i*.0165);d.updateMatrix();fr.setMatrixAt(n++,d.matrix)}fr.receiveShadow=true;decor.add(fr)}
box(1.4,.012,3.4,std(0xffffff,{map:rugT,roughness:1}),6.6,.006,1.6,{cast:false});
/* ---------- kitchen ---------- */
const cab=std(0x3f5347,{roughness:.5}),steel=std(0xaeb4b8,{metalness:.85,roughness:.32}),brassM=std(0xb59455,{metalness:.9,roughness:.3});
const stoneT=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#cfc9bf';g.fillRect(0,0,w,h);g.strokeStyle='rgba(90,85,80,.35)';for(let i=0;i<40;i++){g.lineWidth=rnd()*2;let x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=rnd()*60-20;y+=rnd()*36-18;g.lineTo(x,y)}g.stroke()}});stoneT.userData.flatColor='#cfc9bf';
const counterM=std(0xffffff,{map:stoneT,roughness:.18,metalness:.1});
const tileT=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#8f8a80';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<4;x++){g.fillStyle=`hsl(40,18%,${78+rnd()*7}%)`;g.fillRect(x*64+(y%2)*32+2,y*32+2,60,28)}},6,1);tileT.userData.flatColor='#c8c2b4';
const tileM=std(0xffffff,{map:tileT,roughness:.2});
/* counter run: along (ax) with the front facing dir */
function counter(cx,cz,len,depth,face,upper){const g=new THREE.Group();g.position.set(cx,0,cz);g.rotation.y=face;scene.add(g);
  box(len,.1,depth-.08,std(0x16130f),0,.05,-.04,{to:g});rbox(len,.78,depth,cab,0,.49,0,{to:g,r:.01});rbox(len+.04,.045,depth+.05,counterM,0,.905,.01,{to:g,r:.012});
  const n=Math.max(1,Math.round(len/.55)),w=len/n;for(let i=0;i<n;i++){const x=-len/2+w*(i+.5);rbox(w-.05,.52,.022,cab,x,.4,depth/2+.008,{to:g,r:.008});rbox(w-.05,.14,.022,cab,x,.775,depth/2+.008,{to:g,r:.008});rbox(.14,.018,.028,brassM,x,.775,depth/2+.035,{to:g,r:.007});rbox(.018,.13,.028,brassM,x+w*.32,.52,depth/2+.035,{to:g,r:.007})}
  if(upper){box(len,.55,.02,tileM,0,1.2,-depth/2+.012,{to:g,cast:false});for(const [u0,u1] of upper){const uw=u1-u0,m=Math.max(1,Math.round(uw/.55));rbox(uw,.75,.34,cab,(u0+u1)/2,1.87,-depth/2+.17,{to:g,r:.01});for(let i=0;i<m;i++){const x=u0+uw/m*(i+.5);rbox(uw/m-.05,.68,.022,cab,x,1.87,-depth/2+.35,{to:g,r:.008});rbox(.018,.12,.028,brassM,x+uw/m*.3,1.67,-depth/2+.378,{to:g,r:.007})}}}
  g.updateMatrixWorld(true);const k=new THREE.Box3().setFromObject(g);solid(k.min.x,k.max.x,k.min.z,k.max.z);solids[solids.length-1].h=.93}
counter(-3.02,-10.2,4.45,.64,0,[[-2.22,-.73],[1.22,2.22]]);
counter(.2,-10.2,.3,.64,0);
counter(-6.39,-6.4,4,.64,Math.PI/2,[[-1.9,1.9]]);
counter(-2.8,-6.8,2.6,1.1,0);
rbox(.82,1.95,.72,steel,.75,.975,-10.15,{r:.05});box(.8,.012,.01,std(0x222222),.75,1.28,-9.785);for(const [y,h] of[[1.6,.42],[.9,.6]])rbox(.03,h,.05,steel,.43,y,-9.76,{r:.012});solid(.33,1.17,-10.6,-9.75);
rbox(.62,.02,.42,std(0x555c60,{metalness:.9,roughness:.25}),-2.8,.935,-10.18,{r:.008});
{const fa=new THREE.Mesh(new THREE.TorusGeometry(.11,.017,10,24,Math.PI),steel);fa.position.set(-2.8,1.1,-10.32);fa.rotation.y=Math.PI/2;fa.castShadow=true;decor.add(fa);box(.034,.18,.034,steel,-2.8,1.01,-10.43,{to:decor})}
for(const x of[-3.5,-2.1]){const sh=new THREE.Mesh(new THREE.CylinderGeometry(.07,.17,.16,20,1,true),std(0x1e2623,{side:THREE.DoubleSide,metalness:.6,roughness:.4}));sh.position.set(x,2.3,-6.8);decor.add(sh);box(.012,.72,.012,iron,x,2.74,-6.8,{cast:false,to:decor});const b=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.2,1.2)}));b.position.set(x,2.25,-6.8);decor.add(b)}
box(3.2,.012,4,std(0xffffff,{map:rugT,normalMap:plasterN,roughness:1}),5.6,.008,-7,{cast:false});
/* mugs, books */
function mug(x,y,z,c){const m=std(c,{roughness:.25}),b=new THREE.Mesh(new THREE.CylinderGeometry(.042,.036,.095,20,1,true),m);m.side=THREE.DoubleSide;b.position.set(x,y+.048,z);b.castShadow=true;decor.add(b);const h=new THREE.Mesh(new THREE.TorusGeometry(.028,.008,8,16),m);h.position.set(x+.048,y+.048,z);decor.add(h)}
function books(x,y,z,n){for(let i=0;i<n;i++){const t=.025+rnd()*.025,o=rbox(.24-rnd()*.05,t,.17,std([0x6d1f22,0x1f3a52,0x2f4a32,0x8a6b3a,0x3a2a3f][(rnd()*5)|0],{roughness:.6}),x,y+t/2,z,{r:.006,to:decor});o.rotation.y=rnd()*.6-.3;y+=t}}
mug(-3.2,.928,-6.7,0x8c1b1f);mug(-2.3,.928,-6.95,0xe4ded0);books(-6.35,.928,-4.7,3);books(-1.2,0,4.4,7);books(4.2,0,-.2,4);

/* ========== second floor ========== */
WY=FL;WH=2.75;
const pap=(a,b)=>std(0xffffff,{map:paper(a,b),roughness:.9});
const wC=pap('#857963','#7e735e'),wOl=pap('#3d5575','#384f6d'),wEm=pap('#8a5a6b','#815463'),wPa=pap('#6b6a5c','#646356'),wNo=pap('#4f6b4a','#496344'),wLi=pap('#6f5a86','#67537d'),wGr=pap('#73604a','#6c5a45'),wBa=pap('#8fa3a6','#88999c');
const dr=c=>[c,1.2,0,2.25];
wall('x',-2.4,-6.8,8.2,wC,[dr(-4.3),dr(.7),dr(5.7)]);
wall('x',-4.6,-6.8,9.6,wC,[dr(-4.7),dr(-.6),dr(3.5),dr(7.6)]);
wall('x',5,-6.8,-1.8,wOl,[[-4.3,1.6,.8,2.1]]);wall('x',5,-1.8,3.2,wEm,[[.7,1.6,.8,2.1]]);wall('x',5,3.2,8.2,wPa,[[5.7,1.8,.8,2.1]]);
wall('x',-10.6,-6.8,-2.6,wNo,[[-4.7,1.4,.8,2.1]]);wall('x',-10.6,-2.6,1.4,wBa,[[-.6,.9,1.4,2.1]]);wall('x',-10.6,1.4,5.6,wGr,[[3.5,1.4,.8,2.1]]);wall('x',-10.6,5.6,9.6,wLi,[[7.6,1.4,.8,2.1]]);
wall('z',-6.8,-10.6,-4.6,wNo,[[-8.6,1.2,0,2.25]]);wall('z',-6.8,-4.6,-2.4,wC,[[-3.5,2,0,2.35]]);wall('z',-6.8,-2.4,5,wOl,[[3.6,1.2,0,2.25]]);
wall('z',9.6,-10.6,-4.6,wLi,[[-5.8,1.2,0,2.25]]);wall('z',9.6,-4.6,-2.4,wC,[[-3.5,2,0,2.35]]);
wall('z',8.2,-2.4,5,wPa);wall('z',9.6,-2.4,5,wC);wall('x',5,8.2,9.6,wC);
wall('z',-1.8,-2.4,5,wEm);wall('z',3.2,-2.4,5,wPa,[[-.9,1.1,0,2.25]]);
wall('z',-2.6,-10.6,-4.6,wBa,[[-6,1.1,0,2.25]]);wall('z',1.4,-10.6,-4.6,wGr);wall('z',5.6,-10.6,-4.6,wLi,[[-6,1.1,0,2.25]]);
/* upstairs wings */
const wPl=pap('#9a7b45','#92743f'),wCl=pap('#6d6a66','#66635f'),wSg=pap('#5b5348','#544c42'),wGu=pap('#4f6670','#495f69'),wLb=pap('#503b34','#49362f'),wSw=pap('#8b7180','#846a79');
const o=(axis,fixed,a,b,mat,wins,inw)=>{wall(axis,fixed,a,b,mat,wins.map(c=>[c,1.1,.8,2.1]));wins.forEach(c=>windowAt(axis,fixed,c,1.1,.8,2.1,inw))};
o('z',-12,-10.6,-6,wSg,[-8.3],1);o('z',-12,-6,-1,wCl,[-3.5],1);o('z',-12,-1,5,wPl,[2],1);o('x',5,-12,-8.6,wPl,[-10.3],-1);o('x',5,-8.6,-6.8,wC,[-7.7],-1);o('x',-10.6,-12,-8.6,wSg,[-10.3],1);o('x',-10.6,-8.6,-6.8,wC,[-7.7],1);
wall('z',-8.6,-10.6,-6,wSg,[[-8.3,1.1,0,2.25]]);wall('z',-8.6,-6,-1,wCl,[[-3.5,1.1,0,2.25]]);wall('z',-8.6,-1,5,wPl,[[2,1.1,0,2.25]]);
wall('x',-1,-12,-8.6,wPl,[[-10.3,1.1,0,2.25]]);wall('x',-6,-12,-8.6,wCl,[[-10.3,1.1,0,2.25]]);
o('z',16.4,-10.6,-6,wSw,[-8.5],-1);o('z',16.4,-6,-1,wLb,[-3.5],-1);o('z',16.4,-1,5,wGu,[2],-1);o('x',5,11.4,16.4,wGu,[14],-1);o('x',5,9.6,11.4,wC,[10.5],-1);o('x',-10.6,11.4,16.4,wSw,[14],1);o('x',-10.6,9.6,11.4,wC,[10.5],1);
wall('z',11.4,-10.6,-6,wSw,[[-8.5,1.1,0,2.25]]);wall('z',11.4,-6,-1,wLb,[[-3.5,1.1,0,2.25]]);wall('z',11.4,-1,5,wGu,[[1.5,1.1,0,2.25]]);
wall('x',-1,11.4,16.4,wGu,[[14,1.1,0,2.25]]);wall('x',-6,11.4,16.4,wLb,[[14,1.1,0,2.25]]);
for(const [c,w] of[[-4.3,1.6],[.7,1.6],[5.7,1.8]])windowAt('x',5,c,w,.8,2.1,-1);
for(const [c,w] of[[-4.7,1.4],[3.5,1.4],[7.6,1.4]])windowAt('x',-10.6,c,w,.8,2.1,1);windowAt('x',-10.6,-.6,.9,1.4,2.1,1);

/* door frames, open doors, name plates */
const plate=(t)=>{const m=std(0xffffff,{map:canvasTex(256,64,(g)=>{g.fillStyle='#e9dfc6';g.fillRect(0,0,256,64);g.fillStyle='#4a2a1a';g.font='bold 34px Georgia';g.textAlign='center';g.fillText(t,128,44)})});m.userData.keepMap=true;return m};
for(const [x,z,dir,name] of[[-4.3,-2.4,1,'OLIVER'],[.7,-2.4,1,'EMMA'],[5.7,-2.4,1,'MOM & DAD'],[-4.7,-4.6,-1,'NOAH'],[-.6,-4.6,-1,'BATH'],[3.5,-4.6,-1,'GRANDPA'],[7.6,-4.6,-1,'LILY']]){
  for(const k of[-1,1])box(.08,2.25,.2,trim,x+k*.62,FL+1.125,z);box(1.32,.1,.2,trim,x,FL+2.29,z);
  box(.34,.09,.012,plate(name),x+.88,FL+1.55,z-dir*.085,{cast:false})}
/* beds */
function bed(x,z,ry,w,color,kid){const g=new THREE.Group();g.position.set(x,FL,z);g.rotation.y=ry;scene.add(g);const L=kid?1.85:2.1,o={to:g};
  const sheet=std(0xd9d6cc,{roughness:.9}),cover=std(color,{roughness:.95,normalMap:plasterN});
  for(const i of[-1,1])for(const j of[-1,1])rbox(.09,.3,.09,woodDark,i*(w/2-.02),.15,j*(L/2-.02),o);
  rbox(w+.08,.16,L+.04,woodDark,0,.34,0,o);rbox(w+.14,kid?.8:1.1,.08,woodDark,0,kid?.6:.75,-L/2-.05,{to:g,r:.035});
  rbox(w,.2,L,sheet,0,.5,0,{to:g,r:.08});rbox(w+.06,.1,L*.68,cover,0,.61,L*.15,{to:g,r:.05});rbox(w+.04,.05,.16,sheet,0,.665,-L*.18,{to:g,r:.02});
  for(const i of(w>1.4?[-1,1]:[0]))rbox(w>1.4?w/2-.14:w-.3,.13,.36,sheet,i*w/4,.66,-L/2+.3,{to:g,r:.065});
  g.updateMatrixWorld(true);const k=new THREE.Box3().setFromObject(g);solid(k.min.x,k.max.x,k.min.z,k.max.z);Object.assign(solids[solids.length-1],{h:.7,bed:true})}
bed(-5.7,-.9,Math.PI/2,1.1,0x24497a,1);bed(-.7,.3,Math.PI/2,1.1,0xa8486a,1);bed(7.05,1.3,-Math.PI/2,1.9,0x5c2630,0);
bed(-5.1,-9.5,0,1.1,0x2f6b3c,1);bed(2.35,-9.4,0,1.2,0x6b5232,0);bed(8.6,-9.5,0,1.1,0x6a4a92,1);
for(const [x,z,c] of[[-4.3,1.8,'#24497a'],[.9,2.2,'#a8486a'],[-4.6,-7,'#2f6b3c'],[7.4,-7,'#6a4a92']]){const rm=std(0xffffff,{map:canvasTex(256,256,g=>{for(let i=8;i>0;i--){g.fillStyle=i%2?c:'#cbb995';g.beginPath();g.arc(128,128,i*16,0,7);g.fill()}for(let i=0;i<5000;i++){g.fillStyle=`rgba(0,0,0,${rnd()*.15})`;g.fillRect(rnd()*256,rnd()*256,2,2)}}),roughness:1});rm.userData.flatColor=c;const m=new THREE.Mesh(new THREE.CircleGeometry(1.05,40),rm);m.rotation.x=-Math.PI/2;m.position.set(x,FL+.006,z);m.receiveShadow=true;scene.add(m)}
/* letters to Santa */
function letter(x,y,z,name,a){const lm=std(0xffffff,{map:canvasTex(210,280,g=>{g.fillStyle='#f3ecd8';g.fillRect(0,0,210,280);g.fillStyle='#3a2b22';g.font='22px cursive';g.fillText('Dear Santa,',18,46);for(let i=0;i<7;i++)g.fillRect(18,78+i*22,120+rnd()*55,3);g.fillStyle='#a3232a';g.fillText(name,100,256)})});lm.userData.keepMap=true;const m=new THREE.Mesh(new THREE.PlaneGeometry(.21,.28),lm);m.rotation.set(-Math.PI/2,0,a);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m)}
/* bathroom */
{const por=std(0xe8e8e4,{roughness:.12,metalness:.05});
const tfm=std(0xffffff,{map:canvasTex(128,128,g=>{g.fillStyle='#d5d8d6';g.fillRect(0,0,128,128);g.fillStyle='#3f4a52';g.fillRect(0,0,64,64);g.fillRect(64,64,64,64)},6,9),roughness:.25});tfm.userData.flatColor='#9aa2a4';
const tf=new THREE.Mesh(new THREE.PlaneGeometry(3.86,5.86),tfm);tf.rotation.x=-Math.PI/2;tf.position.set(-.6,FL+.007,-7.6);tf.receiveShadow=true;scene.add(tf);
rbox(.95,.12,1.9,por,-2,FL+.1,-9.5,{r:.05});for(const [w,d,x,z] of[[.12,1.9,-2.42,-9.5],[.12,1.9,-1.58,-9.5],[.95,.12,-2,-10.4],[.95,.12,-2,-8.6]])rbox(w,.55,d,por,x,FL+.33,z,{r:.055});solid(-2.55,-1.45,-10.6,-8.5);
const bw=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.16,0],[.12,.18],[.2,.3],[.23,.4],[.18,.4],[.13,.3],[0,.28]].map(p=>new THREE.Vector2(...p)),28),por);bw.position.set(1,FL,-9.9);bw.castShadow=true;scene.add(bw);rbox(.46,.4,.18,por,1,FL+.6,-10.4,{r:.04});solid(.7,1.3,-10.6,-9.65);
rbox(.6,.8,1.1,cab,1.02,FL+.4,-7,{r:.015});rbox(.66,.05,1.16,counterM,1.02,FL+.825,-7);rbox(.34,.08,.44,por,1,FL+.87,-7,{r:.035});box(.04,.16,.04,steel,1.2,FL+.93,-7);
box(.02,.8,.9,std(0x8fa0b0,{metalness:1,roughness:.06}),1.31,FL+1.6,-7,{cast:false});solid(.7,1.4,-7.58,-6.42)}
bed(14.9,3,-Math.PI/2,1.4,0x2e5560,0);
bed(-10.8,4.0,-Math.PI/2,1.0,0xb8862f,1);
WY=0;WH=3.1;
/* laundry + guest toilet */
{const white=std(0xdedfdc,{roughness:.3,metalness:.2}),glass=std(0x202830,{metalness:.7,roughness:.1});
for(const z of[-5.6,-4.75]){rbox(.7,.9,.78,white,-11.55,.45,z,{r:.04});const d=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.03,32),glass);d.rotation.z=Math.PI/2;d.position.set(-11.19,.45,z);decor.add(d);const q=new THREE.Mesh(new THREE.TorusGeometry(.25,.025,10,32),std(0x9aa0a5,{metalness:.9,roughness:.3}));q.rotation.y=Math.PI/2;q.position.copy(d.position);decor.add(q)}solid(-12,-11.15,-6.05,-4.3);
const por=std(0xe8e8e4,{roughness:.12});const bw=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[.16,0],[.12,.18],[.2,.3],[.23,.4],[.18,.4],[.13,.3],[0,.28]].map(p=>new THREE.Vector2(...p)),28),por);bw.position.set(10.3,0,-9.9);scene.add(bw);rbox(.46,.4,.18,por,10.3,.6,-10.4,{r:.04});solid(10,10.6,-10.6,-9.65);
rbox(.55,.8,.9,cab,12.2,.4,-7.4);rbox(.6,.05,.96,counterM,12.2,.825,-7.4);rbox(.32,.08,.42,por,12.18,.87,-7.4,{r:.035});solid(11.9,12.5,-7.9,-6.9)}

/* ---------- pictures on the walls ---------- */
const BADART=[];
const gilt=std(0x8a6b32,{metalness:.75,roughness:.38}),ebony=std(0x1d1410,{roughness:.4}),matte=std(0xe6dfcf,{roughness:.9});
/* axis/fixed = the wall, u = position along it, y = centre height, side = which face */
function hang(axis,fixed,u,y,side,w,h,map,o={}){
  const f=y>FL?FL:0;for(const q of HOLES)if(q.axis===axis&&Math.abs(q.fixed-fixed)<.01&&q.f===f&&Math.abs(q.c-u)<(q.w+w)/2+.08&&y-h/2<q.f+q.y1&&y+h/2>q.f+q.y0)BADART.push([axis,fixed,u,+y.toFixed(1)]);
  const g=new THREE.Group(),d=fixed+side*(o.off??.085);g.position.set(axis==='x'?u:d,y,axis==='x'?d:u);g.rotation.y=axis==='x'?(side>0?0:Math.PI):side*Math.PI/2;decor.add(g);
  const pic=new THREE.MeshStandardMaterial({map,roughness:.6,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.07});
  if(!o.paper){const t=Math.min(.065,w*.11),m=o.frame||gilt;rbox(w+t*2,t,.04,m,0,h/2+t/2,0,{to:g,r:.012});rbox(w+t*2,t,.04,m,0,-h/2-t/2,0,{to:g,r:.012});for(const k of[-1,1])rbox(t,h,.04,m,k*(w/2+t/2),0,0,{to:g,r:.012});if(o.mat)box(w,h,.008,matte,0,0,-.008,{to:g,cast:false})}
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w-(o.mat?.07:0),h-(o.mat?.07:0)),pic);p.position.z=o.paper?-.012:0;p.rotation.z=o.tilt||0;p.receiveShadow=true;g.add(p)}
const art=Array.from({length:8},(_,i)=>tex(A['art'+i],1,1,true));
/* old family portraits, painted softly in code */
function portrait(people,hue){return canvasTex(256,320,(g,W,H)=>{const bg=g.createRadialGradient(128,120,20,128,160,230);bg.addColorStop(0,`hsl(${hue},28%,52%)`);bg.addColorStop(1,`hsl(${hue},32%,14%)`);g.fillStyle=bg;g.fillRect(0,0,W,H);
  const n=people.length,S=n>2?.98:n>1?1.3:1.75;g.filter='blur(1.1px)';
  people.forEach(([kind,cloth,hair],i)=>{const k=kind==='child'?(n>2?.76:.88):1,s=S*k,x=n>2?[76,182,96,172][i]:n>1?68+i*120:128,y=n>2?(kind==='child'?222-i%2*8:128-i%2*10):n>1?158+i*12:(kind==='child'?165:148);
    const shade=(cx,cy,r,a,b)=>{const q=g.createRadialGradient(cx-r*.35,cy-r*.35,r*.1,cx,cy,r*1.25);q.addColorStop(0,a);q.addColorStop(1,b);return q};
    g.fillStyle=shade(x,y+100*s,110*s,cloth,'#140d0b');g.beginPath();g.moveTo(x-90*s,H);g.bezierCurveTo(x-86*s,y+52*s,x-42*s,y+46*s,x,y+46*s);g.bezierCurveTo(x+42*s,y+46*s,x+86*s,y+52*s,x+90*s,H);g.fill();
    g.fillStyle='#e9e2d4';g.beginPath();g.moveTo(x-18*s,y+46*s);g.lineTo(x,y+74*s);g.lineTo(x+18*s,y+46*s);g.fill();
    if(kind==='woman'){g.fillStyle=shade(x,y,64*s,hair,'#1a0f0a');g.beginPath();g.ellipse(x,y+8*s,52*s,62*s,0,0,7);g.fill()}
    g.fillStyle='#a9775c';g.fillRect(x-13*s,y+26*s,26*s,26*s);
    g.fillStyle=shade(x,y,48*s,'#f0c8a6','#8d5c45');g.beginPath();g.ellipse(x,y,33*s,42*s,0,0,7);g.fill();
    g.fillStyle=shade(x,y-28*s,44*s,hair,'#1a0f0a');g.beginPath();g.ellipse(x,y-27*s,37*s,22*s,0,Math.PI*.95,Math.PI*2.05);g.quadraticCurveTo(x+8*s,y-22*s,x-36*s,y-18*s);g.fill();
    g.strokeStyle='rgba(60,32,20,.75)';g.lineWidth=2.4*s;for(const e of[-1,1]){g.beginPath();g.moveTo(x+e*7*s,y-9*s);g.quadraticCurveTo(x+e*14*s,y-12*s,x+e*21*s,y-9*s);g.stroke();g.fillStyle='#2a1810';g.beginPath();g.ellipse(x+e*13*s,y-3*s,3.4*s,2.4*s,0,0,7);g.fill();if(kind==='old'){g.beginPath();g.arc(x+e*13*s,y-3*s,10*s,0,7);g.stroke()}}
    g.beginPath();g.moveTo(x+1*s,y-1*s);g.quadraticCurveTo(x+5*s,y+12*s,x-2*s,y+13*s);g.stroke();g.strokeStyle='#8a3a30';g.beginPath();g.moveTo(x-11*s,y+23*s);g.quadraticCurveTo(x,y+30*s,x+11*s,y+23*s);g.stroke()});
  g.filter='none';for(let i=0;i<9000;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,240,210'},${rnd()*.09})`;g.fillRect(rnd()*W,rnd()*H,1.5,1.5)}})}
const dad=['man','#7a1f22','#5a3a22'],mom=['woman','#2f4a3a','#8a5a2a'],kid1=['child','#2c4a74','#b8893f'],kid2=['child','#93405a','#6a3f22'],gpa=['old','#4b4038','#cfcac0'],gma=['woman','#5b4a6a','#c9c3ba'];
const family=portrait([dad,mom,kid1,kid2],28),couple=portrait([dad,mom],205),kids=portrait([kid1,kid2],40),elders=portrait([gpa,gma],32),solo=[portrait([kid1],215),portrait([kid2],345),portrait([gpa],30),portrait([mom],150)];
/* living room */
hang('x',-3,-2.15,1.75,1,.95,.7,art[0]);hang('x',-3,1.9,1.85,1,.4,.5,family,{mat:1,frame:ebony});hang('x',-3,1.55,1.35,1,.24,.3,solo[1],{frame:gilt});
hang('x',5,-.7,1.7,-1,1.3,.95,art[1]);hang('x',5,3.6,1.85,-1,.5,.62,family,{mat:1});hang('x',5,4.4,1.55,-1,.36,.45,kids,{frame:ebony,mat:1});
hang('z',-6.8,3.7,1.7,1,1.15,.85,art[5]);
/* hall: photo wall over the console */
[[2.9,1.75,.36,.45,couple],[3.45,1.9,.44,.55,family],[4.05,1.68,.3,.38,solo[0]],[4.5,1.95,.3,.38,solo[1]],[3.1,1.3,.26,.2,art[2]],[3.95,1.25,.34,.26,art[4]]].forEach(([z,y,w,h,m],i)=>hang('z',5,z,y,1,w,h,m,{frame:i%2?gilt:ebony,mat:1}));
hang('x',-3,8.5,1.7,1,.9,.68,art[6]);hang('x',5,8.4,1.7,-1,1.1,.82,art[3]);
/* up the stairs */
[family,solo[0],couple,solo[3],kids,elders,solo[1]].forEach((m,i)=>{const z=2.1-i*.72;hang('z',9.6,z,Math.max(0,(2.6-z)/5.4*FL)+1.55+(i%2)*.18,-1,.36,.46,m,{frame:i%2?ebony:gilt,mat:1})});
/* dining, kitchen side, study */
hang('x',-10.6,2.35,1.75,1,.8,.6,art[7]);hang('x',-10.6,5.6,1.8,1,.95,.72,art[2]);hang('x',-10.6,8.9,1.75,1,.8,.6,art[4]);hang('z',9.6,-8.9,1.75,-1,1.1,.82,art[3]);hang('z',9.6,-3.6,1.7,-1,.4,.5,elders,{mat:1});
hang('z',1.6,-4.0,1.45,1,.42,.32,art[1],{frame:ebony});hang('z',-12,-.2,1.75,1,.6,.75,elders,{mat:1});
/* upstairs corridor */
[[-2.4,-2.6,couple],[-2.4,-1,art[0]],[-2.4,2.6,kids],[-2.4,4,art[6]],[-4.6,-2.7,art[2]],[-4.6,1.5,elders],[-4.6,5.5,family],[-4.6,8.7,art[4]]].forEach(([z,x,m],i)=>{const land=art.includes(m);hang('x',z,x,FL+1.65,z===-2.4?-1:1,land?.7:.42,land?.52:.52,m,{frame:i%2?gilt:ebony,mat:!land})});
hang('z',8.2,1.3,FL+1.85,-1,1.2,.8,art[1]);hang('z',3.2,2.9,FL+1.6,1,.42,.52,couple,{mat:1});
hang('z',1.4,-7,FL+1.7,1,.42,.52,elders,{mat:1});hang('z',1.4,-7.7,FL+1.5,1,.34,.42,solo[2],{frame:ebony,mat:1});hang('z',11.4,-2,FL+1.7,1,.8,.6,art[7]);
/* children's crayon drawings, taped up */
const crayon=(kind)=>canvasTex(256,192,(g,W,H)=>{g.fillStyle='#f2eee2';g.fillRect(0,0,W,H);g.lineCap='round';const L=(c,w,pts)=>{g.strokeStyle=c;g.lineWidth=w;for(let t=0;t<2;t++){g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x+rnd()*3-1.5,y+rnd()*3-1.5));g.stroke()}};
  L('#3a7d3a',6,[[0,170],[60,164],[140,172],[256,166]]);
  if(kind===0){L('#2f7d44',5,[[60,40],[30,110],[50,108],[18,156],[104,156],[72,108],[92,110],[60,40]]);L('#c8322b',4,[[150,120],[150,160],[196,160],[196,120],[150,120],[173,104],[196,120]])}
  else if(kind===1){L('#c8322b',5,[[60,90],[36,158],[92,158],[68,90]]);g.strokeStyle='#c98d6a';g.lineWidth=4;g.beginPath();g.arc(64,72,18,0,7);g.stroke();L('#c8322b',5,[[46,58],[76,24],[84,56]]);L('#7a4a2a',5,[[150,116],[222,116],[222,140],[150,140],[150,116]]);L('#7a4a2a',4,[[156,140],[156,164]]);L('#7a4a2a',4,[[214,140],[214,164]]);L('#7a4a2a',3,[[222,116],[240,86],[232,62]]);L('#c8322b',7,[[240,88],[244,90]])}
  else{for(const [x,h,c] of[[50,90,'#2c4a94'],[100,80,'#a8486a'],[150,52,'#c8862b'],[196,46,'#6a4a92']]){g.strokeStyle=c;g.lineWidth=4;g.beginPath();g.arc(x,160-h,13,0,7);g.stroke();L(c,4,[[x,173-h],[x,142]]);L(c,4,[[x-14,166],[x,142],[x+14,166]]);L(c,4,[[x-16,190-h],[x+16,190-h]])}}
  L('#d9a520',4,[[214,22],[222,44],[200,30],[230,30],[208,44],[214,22]]);g.fillStyle='rgba(230,215,140,.75)';g.fillRect(0,0,34,13);g.fillRect(222,0,34,13)});
[[-1.8,-1,3.0,0],[-1.8,-1,3.55,2],[3.2,-1,2.0,1],[3.2,-1,2.6,2]].forEach(([x,side,z,k],i)=>hang('z',x,z,FL+1.35+(i%2)*.2,side,.42,.31,crayon(k),{paper:1,tilt:(rnd()-.5)*.16}));
hang('x',-4.6,-3.4,FL+1.4,-1,.42,.31,crayon(0),{paper:1,tilt:.07});hang('x',-4.6,8.8,FL+1.3,-1,.4,.3,crayon(1),{paper:1,tilt:-.08});
window.BADART=BADART;

/* ---------- outside ---------- */
const snowT=tex(A.snow_c,30,30,true);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(90,90),std(0x9fb3d6,{map:snowT,roughness:.85}));ground.rotation.x=-Math.PI/2;ground.position.y=-.025;ground.receiveShadow=true;scene.add(ground);
function house(x,z,ry,w){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;decor.add(g);
  const m=std(0x2a3142,{roughness:.95});box(w,3.6,4,m,0,1.8,0,{to:g,cast:false});
  const s=new THREE.Shape([new THREE.Vector2(-w/2-.3,0),new THREE.Vector2(w/2+.3,0),new THREE.Vector2(0,1.9)]);
  const r=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:4.4,bevelEnabled:false}),std(0xb9c6e0));r.position.set(0,3.6,-2.2);g.add(r);
  const lit=new THREE.MeshBasicMaterial({color:new THREE.Color(1.5,.85,.35)}),dark=std(0x0a0f1a,{roughness:.2});
  for(let i=-1;i<=1;i++)for(const y of[1.1,2.7])box(.7,.8,.05,rnd()<.4?lit:dark,i*w/3.2,y,2.01,{to:g,cast:false});
  for(let i=0;i<=30;i++){const lx=-w/2+i*w/30,lz=2.08,cs=Math.cos(ry),sn=Math.sin(ry);bulb(x+lx*cs+lz*sn,3.56,z-lx*sn+lz*cs,1.6)}}
house(-24,1,Math.PI/2,7);house(-23,-14,Math.PI/2.4,6);house(26,0,-Math.PI/2,7);house(-4,20,Math.PI,8);house(10,21,Math.PI,6);house(-2,-25,0,8);house(15,-22,-.3,6);
{const d=new THREE.Object3D();for(let c=0;c<5;c++){const b=bulbBuckets[c],n=b.length/4;if(!n)continue;const im=new THREE.InstancedMesh(bulbGeo,bulbMats[c],n);for(let i=0;i<n;i++){d.position.set(b[i*4],b[i*4+1],b[i*4+2]);d.scale.setScalar(b[i*4+3]);d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.instanceMatrix.needsUpdate=true;decor.add(im)}}
const {sleighL}=createYard({scene,solids,FL,rnd,canvasTex,decor});
box(.1,3.2,.1,std(0x10141c,{metalness:.7}),-15,1.6,1.2);
box(.3,.22,.3,new THREE.MeshBasicMaterial({color:new THREE.Color(3,2.1,1)}),-15,3.3,1.2,{cast:false});
const moon=new THREE.Mesh(new THREE.SphereGeometry(1.3,24,16),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.75,2.1)}));moon.position.set(-48,24,14);scene.add(moon);
const SN=6000,sp=new Float32Array(SN*3);
for(let i=0;i<SN;i++){let x,z;do{x=-22+rnd()*46;z=-18+rnd()*32}while(x>-12.3&&x<16.7&&z>-10.9&&z<5.3);sp.set([x,rnd()*8,z],i*3)}
const snowG=new THREE.BufferGeometry();snowG.setAttribute('position',new THREE.BufferAttribute(sp,3));
const flake=canvasTex(32,32,g=>{const r=g.createRadialGradient(16,16,0,16,16,15);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32)});
const snow=new THREE.Points(snowG,new THREE.PointsMaterial({map:flake,size:.06,transparent:true,depthWrite:false,color:0xcfdcff}));const fallT={value:0};
/* the flakes fall in the vertex shader; the processor no longer moves 6000 points every frame */
snow.material.onBeforeCompile=q=>{q.uniforms.snowT=fallT;q.vertexShader='uniform float snowT;attribute float num;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y=mod(transformed.y-snowT*(.35+mod(num,7.)*.04),8.);transformed.x+=.08*(cos(num)-cos(snowT+num));')};
snowG.setAttribute('num',new THREE.BufferAttribute(Float32Array.from({length:SN},(_,i)=>i),1));
scene.add(snow);

/* ---------- lights ---------- */
const hemiL=new THREE.HemisphereLight(0x5876b0,0x33231a,1.7);scene.add(hemiL);
const moonL=new THREE.DirectionalLight(0x8aa8ff,3.6);moonL.position.set(-20,14,6);moonL.target.position.set(2,0,-3);scene.add(moonL,moonL.target);
Object.assign(moonL.shadow.camera,{left:-21,right:21,top:17,bottom:-17,near:1,far:60});moonL.shadow.bias=-.0004;moonL.shadow.normalBias=.03;
function pl(c,i,d,x,y,z){const l=new THREE.PointLight(c,i,d,2);l.position.set(x,y,z);l.shadow.bias=-.003;l.shadow.normalBias=.03;l.shadow.camera.near=.08;scene.add(l);return l}
const fireL=pl(0xff7a2a,13,10,0,.62,-2.15),streetL=pl(0xffc27a,25,12,-15,3.1,1.2);
/* x, height, z, colour, power, reach. Only the nearest lamps are lit, from a fixed pool */
const LAMPS=[[-5.9,2.5,-11.4,0xffc080,3,6],[6.6,2.6,5.7,0xffc48a,3,6],[-3,2.4,9.5,0x9fb8ff,4,10],[-4.8,1.3,-1,0xffa04a,2.4,4.5],[8,2.4,3.6,0xffb870,6,8],[6,2.4,4.2,0x8fb0ff,2.5,6],[-4.8,2.5,3,0x6f8fd8,4.5,8],[1.5,2.5,3.2,0xffb070,2.5,7],[5.6,1.45,-7,0xffab55,5.5,8],[-2.8,2.15,-6.8,0xffd0a0,6,8],[-4.5,2,-9,0x7f9cff,3.5,7],
[-9.4,2.1,2,0xffb26a,4.5,7],[-9.4,2.4,-3.6,0xcfe0ff,4,7],[-9.4,2.3,-8.4,0xffc080,3,6],[13,2.6,1,0xc8d8ff,6,9],[13,2.4,-4.6,0xffc48a,4,7],[11,2.3,-8.4,0xbcd4ff,3.5,6],[14.5,2.3,-8.4,0xffa860,4,6],
...[[-3,2.4,-3.5,0xffc48a,4],[6.8,2.4,-3.5,0xffc48a,4],[-7.7,2.4,-3.5,0xffc48a,3.5],[-7.7,2.4,3,0x8fa8ff,3],[-7.7,2.4,-8,0x8fa8ff,3],[10.5,2.4,-3.5,0xffc48a,3.5],[10.5,2.4,2,0x8fa8ff,3],[10.5,2.4,-8,0x8fa8ff,3],
[-4.3,2,1.2,0x6f9dff,4],[.7,2,1.2,0xff9ab5,3.5],[6,1.6,2.8,0xffb366,3.5],[-4.7,2,-7.5,0x86d08a,3.5],[-.6,2.3,-7.5,0xbfe0ff,2.5],[3.5,2,-7.5,0xffa860,3.5],[7.6,2,-7.5,0xb59aff,3.5],[-10.3,2,2,0xffd070,4],[-10.3,2.3,-3.5,0xcfd8e8,2.5],[-10.3,2,-8.3,0xffa860,2.5],[14,2,2,0x7fc0d0,3.5],[14,2,-3.5,0xffb060,4],[14,2,-8.5,0xf0a0c0,3]].map(([x,y,z,c,i])=>[x,FL+y,z,c,i,7])];
const pool=Array.from({length:9},()=>({l:pl(0,0,7,0,-20,0),k:-1,base:0}));
let upstairs=false,lx=1e9,lz=1e9,lf=1e9,lq=-1;
function lights(feet,fl){upstairs=feet>FL/2;const vx=game.viewPos.x,vz=game.viewPos.z,lim=Q[q].lights;
  if(lim>0&&(Math.hypot(vx-lx,vz-lz)>.2||Math.abs(feet-lf)>.3||q!==lq)){lx=vx;lz=vz;lf=feet;lq=q;
    const d=LAMPS.map(([x,y,z],k)=>[Math.hypot(x-vx,z-vz)+5*Math.abs((y>FL?FL:0)-feet),k]).sort((a,b)=>a[0]-b[0]),edge=d[Math.min(lim,d.length-1)][0],near=new Map(d.slice(0,lim).map(([v,k])=>[k,Math.min(1,(edge-v)/2.5)]));
    for(let idx=0;idx<lim;idx++){const s=pool[idx];if(!near.has(s.k))s.k=-1}
    const used=new Set();for(let idx=0;idx<lim;idx++)used.add(pool[idx].k);
    const free=[...near.keys()].filter(k=>!used.has(k));
    for(let idx=0;idx<lim;idx++){const s=pool[idx];if(s.k<0)s.k=free.shift()??-1;if(s.k<0){s.base=0;s.l.intensity=0;continue}const [x,y,z,c,i,r]=LAMPS[s.k];s.l.position.set(x,y,z);s.l.color.set(c);s.l.distance=r;s.base=i*near.get(s.k)}}
  for(let idx=0;idx<lim;idx++){const s=pool[idx];s.l.intensity=s.base}
  if(fireL.visible)fireL.intensity=13*fl*Math.max(0,1-feet/1.6)}

/* ---------- models ---------- */
const f0=new THREE.Group(),f1=new THREE.Group(),decor0=new THREE.Group(),decor1=new THREE.Group();f0.add(decor0);f1.add(decor1);scene.add(f0,f1);
const proxy0=new THREE.Group(),proxy1=new THREE.Group();proxy0.visible=proxy1.visible=false;scene.add(proxy0,proxy1);
const proxyMat=new THREE.MeshLambertMaterial({color:0x6b5642});
const glbCache=new Map();
const tops={};const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
async function model(name,x,y,z,ry=0,o={}){
  let p=glbCache.get(name);
  if(!p){const u=A.models[name],buf=u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength);p=loader.parseAsync(buf,'').then(r=>r.scene);glbCache.set(name,p)}
  const g=(await p).clone(true);g.rotation.y=ry;if(o.s)g.scale.setScalar(o.s);
  g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g),c=b.getCenter(new THREE.Vector3());
  if(o.on)y=tops[o.on]??y;g.position.set(x-c.x,y-(o.hang?b.max.y:b.min.y),z-c.z);
  if(o.id)tops[o.id]=y+b.max.y-b.min.y;
  g.traverse(m=>{if(!m.isMesh)return;m.castShadow=!o.hang;m.receiveShadow=true;
    /* 'transmission' glass makes three.js draw the whole house a second time; plain see-through glass does not */
    const q=m.material;if(q.transmission>0){q.transmission=0;q.transparent=true;q.depthWrite=false;q.opacity=/wine_(red|light)/.test(q.name)?.85:/wine_clear/.test(q.name)?.6:.3;q.roughness=Math.min(q.roughness,.12)}});
  const up=y>FL-.5;(!o.solid&&!o.id?(up?decor1:decor0):(up?f1:f0)).add(g);
  if(o.solid||o.id){g.updateMatrixWorld(true);const k=new THREE.Box3().setFromObject(g),f=up?FL:0;
    if(o.solid){solid(k.min.x,k.max.x,k.min.z,k.max.z,f-1,f+2.2);solids[solids.length-1].h=k.max.y-f}
    const sz=k.getSize(new THREE.Vector3()),ct=k.getCenter(new THREE.Vector3());
    if(sz.x>.05&&sz.y>.05&&sz.z>.05){const pm=new THREE.Mesh(new THREE.BoxGeometry(sz.x,sz.y,sz.z),proxyMat);pm.position.copy(ct);(up?proxy1:proxy0).add(pm)}}
  return g}
const jobs=[
 ['sofa_03',0,0,1.5,Math.PI,{solid:1}],['sofa_03',-3.4,0,1,Math.PI/2,{solid:1}],['ArmChair_01',2.9,0,-.8,-Math.PI/3,{solid:1}],['ArmChair_01',-2.6,0,-1.3,Math.PI/5,{solid:1}],['coffee_table_round_01',0,0,-.1,0,{solid:1}],
 ['wooden_bookshelf_worn',4.68,0,-2.0,-Math.PI/2,{solid:1}],['side_table_tall_01',-1.65,0,1.55,0,{solid:1,id:'side'}],['potted_plant_01',4.4,0,4.4,0,{solid:1}],
 ['vintage_grandfather_clock_01',5.34,0,-2.2,Math.PI/2,{solid:1}],['ClassicConsole_01',5.35,0,3.5,Math.PI/2,{solid:1,id:'console'}],
 ['rubber_boots',5.5,0,4.55,Math.PI],['brass_candleholders',-.75,1.79,-2.52,0],['mantel_clock_01',.15,1.79,-2.55,0],
 ['hanging_picture_frame_02',-3.4,1.6,-2.9,0],
 ['book_encyclopedia_set_01',.15,.48,-.1,.4],['Chandelier_01',0,H-.08,.6,0,{hang:1}],
 ['throw_pillows_01',.55,.5,1.55,Math.PI],['ceramic_vase_01',5.35,0,3.5,0,{on:'console'}],['vintage_oil_lamp',-1.65,0,1.55,0,{on:'side'}],
 ['covered_car',13,0,.6,0,{solid:1}],['painted_wooden_shelves',16,0,-1.6,-Math.PI/2,{solid:1}],['metal_tool_chest',16,0,.6,-Math.PI/2,{solid:1}],['wooden_ladder',16.1,0,2.4,-Math.PI/2],['cardboard_box_01',10.2,0,-2.4,.3,{solid:1}],['cardboard_box_01',10.9,0,-2.5,-.2,{solid:1}],['Barrel_01',15.8,0,4.3,0,{solid:1}],
 ['painted_wooden_shelves',-11.7,0,-9.4,Math.PI/2,{solid:1}],['painted_wooden_shelves',-7.6,0,-10.25,0,{solid:1}],['cardboard_box_01',-7.3,0,-8.4,.2,{solid:1}],['wine_barrel_01',-11.4,0,-7,0,{solid:1}],['cardboard_box_01',-9,0,-7,.5,{solid:1}],
 ['wicker_basket_02',-11.4,0,-3.4,0],['plastic_broom',-7.2,0,-1.4,0],['wooden_bookshelf_worn',-11.7,0,.4,Math.PI/2,{solid:1}],['wooden_bookshelf_worn',-11.7,0,3.6,Math.PI/2,{solid:1}],['metal_office_desk',-9.2,0,4.4,Math.PI,{solid:1,id:'st'}],['painted_wooden_chair_01',-9.2,0,3.5,0,{solid:1}],['vintage_oil_lamp',-9.5,0,4.4,0,{on:'st'}],['sofa_02',-9.4,0,1.15,0,{solid:1}],
 ['tool_cart',15.6,0,-7.2,0,{solid:1}],['metal_office_desk',14.9,0,-10.1,0,{solid:1}],['wooden_crate_02',15.7,0,-8.6,.3,{solid:1}],['wooden_crate_02',12.0,0,-5.6,-.2,{solid:1}],['potted_plant_01',15.8,0,-3.6,0,{solid:1}],
 ['dining_table',5.6,0,-7,Math.PI/2,{solid:1,id:'table'}],
 ...[[4.7,-7.55,Math.PI/2],[4.7,-6.45,Math.PI/2],[6.5,-7.55,-Math.PI/2],[6.5,-6.45,-Math.PI/2],[5.6,-8.4,0],[5.6,-5.6,Math.PI]].map(([x,z,a])=>['dining_chair_02',x,0,z,a,{solid:1}]),
 ['vintage_cabinet_01',9.2,0,-6.8,-Math.PI/2,{solid:1}],['ornate_mirror_01',1.72,1.2,-9.3,Math.PI/2],['wall_clock',1.72,1.9,-4.4,Math.PI/2],
 ['carrot_cake',5.6,0,-7,0,{on:'table'}],['wine_bottles_01',5.65,0,-7.65,.5,{on:'table'}],['brass_candleholders',5.6,0,-6.45,Math.PI/2,{on:'table'}],['carved_wooden_plate',5.25,0,-6.4,0,{on:'table'}],['carved_wooden_plate',5.95,0,-7.5,0,{on:'table'}],
 ['electric_stove',-.42,0,-10.2,0,{solid:1,id:'stove'}],['brass_pot_01',-.55,0,-10.25,0,{on:'stove'}],['brass_pan_01',-6.35,.93,-7.8,.8],['vintage_electric_kettle',-5,.93,-10.25,.5],['wooden_bowl_01',-2.8,.93,-6.8,0],['food_apple_01',-2.8,.96,-6.8,0],['wicker_basket_01',-6.35,.93,-5.6,0],
 /* upstairs */
 ['small_wooden_table_01',-2.4,FL,3.8,-Math.PI/2,{solid:1,id:'d1'}],['painted_wooden_chair_01',-3.2,FL,3.8,Math.PI/2,{solid:1}],['television_02',-6.3,FL,1.7,Math.PI/2,{solid:1}],['gaming_console',-5.7,FL,1.9,.6],['american_football',-4,FL,2.4,1],['alarm_clock_01',-6.5,FL,.1,Math.PI/2],['side_table_01',-6.45,FL,.1,0,{solid:1}],
 ['painted_wooden_cabinet',2.7,FL,4,-Math.PI/2,{solid:1}],['Rockingchair_01',2.2,FL,1.2,-Math.PI/2,{solid:1}],['rubber_duck_toy',.4,FL,2.4,2],['small_wooden_table_01',-1.2,FL,4.4,0,{solid:1,id:'d2'}],
 ['drawer_cabinet',7.85,FL,-.15,-Math.PI/2,{solid:1}],['drawer_cabinet',7.85,FL,2.75,-Math.PI/2,{solid:1}],['vintage_wooden_drawer_01',3.6,FL,2,Math.PI/2,{solid:1}],['ornate_mirror_01',3.3,FL+1.1,2,Math.PI/2],
 ['small_wooden_table_01',-3.2,FL,-9.9,0,{solid:1,id:'d3'}],['wooden_bookshelf_worn',-6.45,FL,-5.8,Math.PI/2,{solid:1}],['baseball_bat',-6.4,FL,-5.2,.4],['american_football',-4.4,FL,-6.6,.3],
 ['ArmChair_01',3.4,FL,-7.6,-Math.PI/5,{solid:1}],['television_02',1.9,FL,-5.8,Math.PI/2,{solid:1}],['wheelchair_01',4.9,FL,-9.2,-.5,{solid:1}],
 ['painted_wooden_cabinet',6,FL,-8.2,Math.PI/2,{solid:1}],['small_wooden_table_01',6.4,FL,-10.1,0,{solid:1,id:'d4'}],['rubber_duck_toy',7.6,FL,-7,-1],
 ['wooden_bookshelf_worn',16.1,FL,-4.8,-Math.PI/2,{solid:1}],['wooden_bookshelf_worn',16.1,FL,-2.1,-Math.PI/2,{solid:1}],['ArmChair_01',13,FL,-2.4,Math.PI/5,{solid:1}],['painted_wooden_cabinet',11.9,FL,4.4,Math.PI/2,{solid:1}],['side_table_01',15.9,FL,1.6,0,{solid:1}],
 ['small_wooden_table_01',14,FL,-10.1,0,{solid:1}],['painted_wooden_chair_01',14,FL,-9.3,Math.PI,{solid:1}],['painted_wooden_shelves',16,FL,-7,-Math.PI/2,{solid:1}],['wicker_basket_02',11.9,FL,-10.1,0],
 ['sofa_02',-11.4,FL,.4,Math.PI/2,{solid:1}],['american_football',-9.6,FL,1,1],['rubber_duck_toy',-9.4,FL,3,0],['boombox',-11.7,FL,2.6,Math.PI/2],
 ['painted_wooden_shelves',-11.7,FL,-4.6,Math.PI/2,{solid:1}],['cardboard_box_01',-9.1,FL,-5.4,.4,{solid:1}],['wooden_crate_02',-11.3,FL,-10,.2,{solid:1}],['cardboard_box_01',-9.2,FL,-10.1,-.3,{solid:1}],['cardboard_box_01',-11.4,FL,-6.6,.8,{solid:1}],
 ['ClassicConsole_01',2,FL,-2.75,Math.PI,{solid:1,id:'uc'}],['ceramic_vase_01',2,0,-2.75,0,{on:'uc'}]];

/* ---------- quality ---------- */
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.5,.45,.9);composer.addPass(bloom);composer.addPass(new OutputPass());
const Q=[
  {px:.38,moon:0,pt:0,bloom:false,snow:0,lights:0,torch:false,low:true,aniso:1,flat:true,perf:true},
  {px:.45,moon:0,pt:0,bloom:false,snow:0,lights:2,torch:false,low:true,aniso:1,flat:true,perf:false},
  {px:.65,moon:0,pt:0,bloom:false,snow:900,lights:5,torch:false,low:true,aniso:2,flat:false,perf:false},
  {px:.85,moon:1024,pt:0,bloom:true,snow:2200,lights:7,torch:true,low:false,aniso:4,flat:false,perf:false},
  {px:1,moon:2048,pt:512,bloom:true,snow:4000,lights:9,torch:true,low:false,aniso:8,flat:false,perf:false},
  {px:1.5,moon:4096,pt:1024,bloom:true,snow:6000,lights:9,torch:true,low:false,aniso:8,flat:false,perf:false}
];
let q=initQ,flatOn=false,perfOn=false,fpsCap=0;try{const f=+localStorage.getItem('sn_fps');if(f===30||f===60)fpsCap=f}catch{}
let bright=1.45;
const lambertMap=new WeakMap();
function lambertOf(m){if(!m||(!m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial))return m;let l=lambertMap.get(m);
  if(!l){const keep=!!m.userData?.keepMap,fc=m.userData?.flatColor||m.map?.userData?.flatColor;
    const col=fc?new THREE.Color(fc):(m.map&&!keep&&m.color.r>.96&&m.color.g>.96&&m.color.b>.96?new THREE.Color(0x9a8f82):m.color.clone());
    l=new THREE.MeshLambertMaterial({color:col,map:keep?m.map:null,vertexColors:!!m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,alphaTest:m.alphaTest,emissive:m.emissive?m.emissive.clone():new THREE.Color(0),emissiveIntensity:m.emissiveIntensity||0});
    lambertMap.set(m,l)}return l}
function setPerf(on){if(on===perfOn)return;perfOn=on;
  fireL.visible=!on;sleighL.visible=!on;
  if(on){fireL.intensity=0;sleighL.intensity=0}else sleighL.intensity=2.2;
  fill.distance=on?9:3.5;
  const walk=o=>{if(o.userData?.char)return;
    if(o.isMesh&&o.material){if(on){if(!o.userData._om)o.userData._om=o.material;const orig=o.userData._om;o.material=Array.isArray(orig)?orig.map(lambertOf):lambertOf(orig)}
      else if(o.userData._om){o.material=o.userData._om}}
    for(let i=0;i<o.children.length;i++)walk(o.children[i])};
  walk(scene);game.setPerf?.(on)}
function setFlat(on){if(on===flatOn)return;flatOn=on;const seen=new Set();
  scene.traverse(o=>{if(!o.material)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m||seen.has(m))continue;seen.add(m);
    let ch=false;for(const k of['normalMap','roughnessMap','bumpMap']){if(!(k in m))continue;
      if(on&&m[k]){m.userData['_o_'+k]=m[k];m[k]=null;ch=true}
      else if(!on&&m.userData['_o_'+k]){m[k]=m.userData['_o_'+k];delete m.userData['_o_'+k];ch=true}}
    if('sheen' in m){if(on&&m.sheen){m.userData._os=m.sheen;m.sheen=0;ch=true}else if(!on&&m.userData._os!==undefined){m.sheen=m.userData._os;delete m.userData._os;ch=true}}
    if(ch)m.needsUpdate=true}})}
function setShadow(l,size){l.castShadow=!!size;if(size&&l.shadow.mapSize.x!==size){l.shadow.mapSize.set(size,size);l.shadow.map?.dispose();l.shadow.map=null}}
function apply(){const c=Q[q],pr=Math.min(devicePixelRatio,c.px);renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(pr);composer.setSize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;camera.far=c.perf?42:90;camera.updateProjectionMatrix();setShadow(moonL,c.moon);setShadow(fireL,c.pt);shAll=2;game.setTorchShadow?.(c.torch);game.setLowLights?.(c.flat);
  const anyShadow=!!(c.moon||c.pt||c.torch);renderer.shadowMap.enabled=anyShadow;renderer.shadowMap.autoUpdate=anyShadow;if(!anyShadow)renderer.shadowMap.needsUpdate=false;
  for(let i=0;i<pool.length;i++){pool[i].l.visible=i<c.lights;if(i>=c.lights){pool[i].k=-1;pool[i].base=0;pool[i].l.intensity=0}}
  for(const t of texList){if(t.anisotropy!==c.aniso){t.anisotropy=c.aniso;t.needsUpdate=true}}
  decor.visible=decor0.visible=decor1.visible=!c.flat;
  if(!c.perf)setPerf(false);setFlat(c.flat);if(c.perf)setPerf(true);
  if(c.perf){f0.visible=f1.visible=false;proxy0.visible=proxy1.visible=true}else{proxy0.visible=proxy1.visible=false;if(!c.low)f0.visible=f1.visible=true}
  lq=-1;bloom.enabled=c.bloom;snow.visible=c.snow>0;snowG.setDrawRange(0,c.snow);renderer.toneMappingExposure=bright;
  document.querySelectorAll('[data-q]').forEach(b=>b.classList.toggle('on',+b.dataset.q===q));
  document.querySelectorAll('[data-fps]').forEach(b=>b.classList.toggle('on',+b.dataset.fps===fpsCap));
  try{localStorage.setItem('sn_q',q)}catch{}}
document.querySelectorAll('[data-fps]').forEach(b=>b.onclick=()=>{fpsCap=+b.dataset.fps;try{localStorage.setItem('sn_fps',fpsCap)}catch{};apply()});
addEventListener('resize',apply);

/* ---------- sound (synthesised) ---------- */
let ac,crackleBuf=null;function sound(){if(ac)return ac.resume();ac=new AudioContext();const n=ac.sampleRate*3,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}
  const s=ac.createBufferSource();s.buffer=b;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=380;const g=ac.createGain();g.gain.value=.12;s.connect(f).connect(g).connect(ac.destination);s.start();
  const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.11;lg.gain.value=160;lfo.connect(lg).connect(f.frequency);lfo.start();
  const cn=ac.sampleRate*.02|0;crackleBuf=ac.createBuffer(1,cn,ac.sampleRate);const cd=crackleBuf.getChannelData(0);for(let i=0;i<cn;i++)cd[i]=(Math.random()*2-1)*Math.pow(1-i/cn,4)}
function crackle(vol){if(!ac||!crackleBuf||vol<.02)return;const s=ac.createBufferSource();s.buffer=crackleBuf;const g=ac.createGain();g.gain.value=vol*(.2+Math.random()*.6);s.connect(g).connect(ac.destination);s.start()}

/* ---------- controls ---------- */
const pos=new THREE.Vector3(1.6,1.62,-1.3);let running=false,mode='title';
renderer.localClippingEnabled=true;
const cv=$('#c');
/* lamps out of reach add exactly nothing, so do not compute their shading */
THREE.ShaderChunk.lights_fragment_begin=THREE.ShaderChunk.lights_fragment_begin.replaceAll('RE_Direct( directLight, geometryPosition','if ( directLight.visible ) RE_Direct( directLight, geometryPosition');
/* the in-game HUD is laid out for at least 1100x700 and shrunk as a whole on smaller windows, so its parts keep their places */
const fitHud=()=>{const h=$('#hud'),s=Math.min(1,innerWidth/1100,innerHeight/700);h.style.transform=`scale(${s})`;h.style.width=innerWidth/s+'px';h.style.height=innerHeight/s+'px'};
addEventListener('resize',fitHud);fitHud();
const panel=id=>{$('#board').hidden=!!id||mode!=='over';$('#result').hidden=!!id||mode!=='over';for(const p of['how','set','net','rank'])$('#'+p).hidden=p!==id;$('#menu').classList.toggle('sub',!!id)};
const cine=createCinema(renderer,{bell:(...a)=>bell(...a),thud:v=>bell(70,.3*v,.35)}),TEST=location.hash.includes('test');
function showMenu(m){$('#hud').hidden=true;mode=m;panel(null);$('#menu').hidden=false;$('#menu').className=m;running=false;cv.style.cursor='';document.exitPointerLock?.();if(window.SN?.ready)$('#go').textContent=m==='pause'?'続ける':'ゲームスタート';$('#contB').hidden=!(m!=='pause'&&m!=='over'&&window.SN?.ready&&game.hasSave);
  $('#board').hidden=m!=='over';$('#restartB').hidden=m==='pause'&&!!game.net;$('#result').hidden=m!=='over';$('#restartB').textContent=m==='over'?(game.net?'ロビーへ戻る':'もう一度'):'最初からやり直す';$('#titleB').textContent=m==='over'?'ホームへ戻る':'タイトルへ戻る';if(m==='title'){cine.show('home');startMusic()}(m==='over'?$('#restartB'):$('#go')).focus()}
function begin(){cine.show(null);$('#hud').hidden=false;mode='game';running=true;game.requestLock?.()}
function play(fresh){stopMusic();sound();if(fresh){game.reset();newRun()}else run=null;$('#menu').hidden=true;document.activeElement?.blur();
  if(fresh&&!TEST){mode='cine';running=false;cine.play('open',{},begin)}else begin()}
addEventListener('keydown',e=>{if(e.code==='Escape'&&mode==='game')showMenu('pause')});
$('#go').onclick=()=>{if(mode==='title')game.setMode(false);play(mode==='title')};$('#dadB').onclick=()=>{game.setMode(true);play(true)};
$('#contB').onclick=()=>{if(game.loadSave())play(false)};
/* ---------- player name and personal best (kept in this browser) ---------- */
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const clean=v=>[...String(v??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,'').trim()].slice(0,12).join('');
const esc=v=>v.replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
let playerName=clean(store.get('sn_name'));
const best=role=>{const v=parseFloat(store.get('sn_best_'+role));return v>0?v:null};
const mmss=s=>{const c=Math.floor(s*100);return`${Math.floor(c/6000)}:${String(Math.floor(c/100)%60).padStart(2,'0')}.${String(c%100).padStart(2,'0')}`};
function showBest(){const a=best('santa'),b=best('dad');$('#bests').textContent=a||b?`自己ベスト　サンタ ${a?mmss(a):'－'}　父親 ${b?mmss(b):'－'}`:''}
for(const i of document.querySelectorAll('.pname')){i.value=playerName;i.addEventListener('input',()=>{playerName=clean(i.value);store.set('sn_name',playerName);for(const o of document.querySelectorAll('.pname'))if(o!==i)o.value=playerName});i.addEventListener('keydown',e=>e.stopPropagation())}
showBest();
/* the nickname is also stored on the server; the game never waits for it and ignores failures */
if(location.protocol.startsWith('http')){let timer=0,busy=false,saved='';
  const post=body=>fetch('/api/player',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const save=async()=>{const name=playerName;if(busy||!name||name===saved)return;busy=true;
    try{let me=null;try{me=JSON.parse(store.get('sn_player'))}catch{}
      let r=await post(me?{name,id:me.id,token:me.token}:{name});
      if(me&&r.status===404)r=await post({name});
      if(r.ok){const d=await r.json();if(d.token)store.set('sn_player',JSON.stringify({id:d.id,token:d.token}));saved=name}}catch{}
    busy=false;if(playerName!==saved&&saved===name)later()};
  const later=()=>{clearTimeout(timer);timer=setTimeout(save,1200)};
  for(const i of document.querySelectorAll('.pname'))i.addEventListener('input',later);
  later()}
/* ---------- ranking: one table per side; the shared one needs the server, else this browser's records ---------- */
const online=location.protocol.startsWith('http');
const api=async(url,body)=>{const r=await fetch(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined);if(!r.ok)throw r.status;return r.json()};
let run=null;
function newRun(){const role=game.dadMode?'dad':'santa';run=online?api('/api/run',{role}).then(d=>d.run).catch(()=>null):null}
async function account(){let me=null;try{me=JSON.parse(store.get('sn_player'))}catch{}if(me)return me;
  const d=await api('/api/player',{name:playerName||'ななし'});me={id:d.id,token:d.token};store.set('sn_player',JSON.stringify(me));return me}
const localTop=role=>{try{const a=JSON.parse(store.get('sn_top_'+role));return Array.isArray(a)?a.filter(o=>o&&o.ms>0).slice(0,10):[]}catch{return[]}};
function tableHtml(role,rows,source,ms){let mark=false;const me=clean(playerName)||'ななし';
  return `<h3>${role==='dad'?'父親':'サンタ'}ランキング</h3><p>${source}</p><table><tr><th>順位</th><th>名前</th><th>タイム</th></tr>`+
    (rows.length?rows.map((o,i)=>{const mine=!mark&&ms&&o.ms===ms&&o.name===me;if(mine)mark=true;return`<tr class="${mine?'me':''}"><td>${i+1}</td><td>${esc(clean(o.name))}</td><td>${mmss(o.ms/1000)}</td></tr>`}).join(''):'<tr><td colspan="3">まだ記録がありません</td></tr>')+'</table>'}
function table(role,rows,source,ms){$('#board').innerHTML=tableHtml(role,rows,source,ms)}
let asked=0;
async function ranking(role,ms){const n=++asked,mine=localTop(role),ticket=run;run=null;
  if(ms){mine.push({name:clean(playerName)||'ななし',ms});mine.sort((a,b)=>a.ms-b.ms);mine.length=Math.min(10,mine.length);store.set('sn_top_'+role,JSON.stringify(mine))}
  table(role,mine,'この端末の記録',ms);if(!online)return;
  try{let d=null;const t=ms&&await ticket;
    if(t){try{d=await api('/api/score',{...await account(),run:t,ms})}catch(e){if(e===404){store.set('sn_player','null');d=await api('/api/score',{...await account(),run:t,ms})}}}
    d||=await api('/api/scores?role='+role);if(n===asked)table(role,d.top,'みんなの記録（上位10人）',ms)}
  catch{if(n===asked)table(role,mine,'この端末の記録（サーバーの記録は読めませんでした）',ms)}}
let rankAsk=0;
async function showRank(role){const n=++rankAsk,mine=localTop(role);
  $('#rkS').classList.toggle('on',role==='santa');$('#rkD').classList.toggle('on',role==='dad');
  $('#rkBox').innerHTML=tableHtml(role,mine,'この端末の記録',0);if(!online)return;
  try{const d=await api('/api/scores?role='+role);if(n===rankAsk)$('#rkBox').innerHTML=tableHtml(role,d.top,'みんなの記録（上位10人）',0)}
  catch{if(n===rankAsk)$('#rkBox').innerHTML=tableHtml(role,mine,'この端末の記録（サーバーの記録は読めませんでした）',0)}}
/* ---------- result ---------- */
const hhmm=(c,n)=>{const m=Math.min(420,Math.floor(c/n*420));return`AM ${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`};
function result(reason,asDad,st){
  const title=asDad?(reason==='caught'?pick(['侵入者確保！','なんだこの変態は！','現行犯逮捕！','通報不要、捕獲完了']):reason==='dawn'?'朝まで守り切った！':'逃げられた…'):(reason==='caught'?pick(['捕まった…','身柄を確保されました','サンタ、御用']):reason==='dawn'?'時間切れ':'メリークリスマス！');
  const quote=pick(asDad?(reason==='caught'?L.caught2:reason==='dawn'?L.dawnDad:L.winDad):(reason==='caught'?L.caughtSanta:reason==='dawn'?L.dawnSanta:L.winSanta));
  const win=asDad?reason!=='win':reason==='win',f=st.clock/st.night,
    rank=!win?'－':asDad?(reason==='caught'?(f<.35?'S':f<.6?'A':'B'):st.delivered<=1?'A':'B'):(st.spots===0&&st.hearts===3?'S':st.hearts===3&&st.spots<=2?'A':st.hearts>=2?'B':'C');
  /* a time counts only for finishing the job, without "continue" */
  const role=asDad?'dad':'santa',t=st.time,ranked=(asDad?reason==='caught':reason==='win')&&!st.continued,old=best(role),record=ranked&&(!old||t<old);
  if(record)store.set('sn_best_'+role,String(t));showBest();
  const time=`<div class="time">${mmss(t)}${record?'<em>自己ベスト更新！</em>':''}</div><p class="note">${playerName?esc(playerName)+'　':''}${ranked?`自己ベスト ${mmss(best(role))}`:st.continued?'「つづきから」を使ったので記録の対象外':'記録の対象外'}</p>`;
  $('#result').innerHTML=`${win?`<div class="rank">${rank}</div>`:''}<h2>${title}</h2><p>${quote}</p>${time}<table><tr><td>時刻</td><td>${hhmm(st.clock,st.night)}</td></tr><tr><td>配達</td><td>${st.delivered} / 4</td></tr>${asDad?'':`<tr><td>発見された回数</td><td>${st.spots}回</td></tr>`}<tr><td>${asDad?'サンタを倒した回数':'倒された回数'}</td><td>${3-st.hearts}回</td></tr></table>`;
  showMenu('over');cine.quiet();ranking(role,ranked?Math.round(t*1000):0)}
function onOver(reason,has,asDad,st){const next=()=>result(reason,asDad,st);mode='cine';running=false;
  if(reason==='caught')next();else cine.play(reason==='dawn'?'dawn':'fly',{dad:asDad},next)}
$('#howB').onclick=()=>panel('how');$('#setB').onclick=()=>panel('set');$('#rankB').onclick=()=>{panel('rank');showRank('santa')};$('#rkS').onclick=()=>showRank('santa');$('#rkD').onclick=()=>showRank('dad');for(const b of document.querySelectorAll('.back'))b.onclick=()=>panel(null);
$('#restartB').onclick=()=>game.net?lobby.back():play(true);$('#titleB').onclick=()=>{if(game.net)lobby.quit();game.setMode(false);game.reset();showMenu('title')};

/* menu sounds and a short original music-box loop on the title screen */
let music=null;
function bell(f,vol,len,at=0){if(!ac)return;const t=ac.currentTime+at;for(const [m,v] of[[1,1],[2.76,.25]]){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol*v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len)}}
function startMusic(){if(music)return;sound();const n=[659,0,988,880,0,784,659,0,587,0,784,740,0,587,494,0];let i=0;music=setInterval(()=>{if(n[i])bell(n[i],.05,1.8);if(i%8===0)bell(n[i]/4,.05,3);i=(i+1)%n.length},330)}
function stopMusic(){clearInterval(music);music=null}
addEventListener('pointerdown',()=>{if(mode==='title'&&window.SN?.ready)startMusic()});
for(const b of document.querySelectorAll('#menu button')){b.addEventListener('mouseenter',()=>{if(!b.disabled){bell(1320,.03,.25);b.focus({preventScroll:true})}});b.addEventListener('click',()=>bell(1760,.06,.5))}
document.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{q=+b.dataset.q;apply()});
$('#sens').oninput=e=>{game.sens=+e.target.value};$('#setB').addEventListener('click',()=>$('#sens').value=game.sens);
/* lobby: connecting needs server/index.js; the match starts when both players press ready */
let lobby=null;
{let ws=null,timer=0,role='santa',inRoom=false,two=false,me=false,you=false,lag='',other='';const msg=t=>$('#netMsg').textContent=t,online=location.protocol.startsWith('http');
const send=o=>ws?.readyState===1&&ws.send(JSON.stringify(o));
function draw(){cine.lobby(two||role==='dad');const tag=(n,on,ok,name)=>`<span class="${ok?'ok':''}">${name?`<b>${esc(name)}</b><br>`:''}${n}<br><small>${!on?'待っています…':ok?'準備OK！':'準備中'}</small></span>`,mine=role==='santa';
  $('#tags').innerHTML=tag('サンタ'+(mine?'（あなた）':''),mine||two,mine?me:you,mine?playerName:other)+(two||!mine?tag('父親'+(mine?'':'（あなた）'),!mine||two,mine?you:me,mine?other:playerName):'');
  $('#roleRow').hidden=!inRoom;$('#roleS').classList.toggle('on',mine);$('#roleD').classList.toggle('on',!mine);
  $('#readyB').hidden=!two;$('#readyB').textContent=me?'準備OKを取り消す':'準備OK';
  if(two)msg(me&&you?'2人とも準備OK！ まもなく始まります。':'2人そろいました。役職を選んで両方が「準備OK」を押すと始まります。'+lag)}
function reset(){clearInterval(timer);inRoom=two=me=you=false;lag=other='';role='santa'}
function leave(){const s=ws;ws=null;s?.close();reset()}
function start(){me=you=false;stopMusic();sound();clearInterval(timer);$('#menu').classList.remove('lobby');$('#menu').hidden=true;document.activeElement?.blur();
  game.startNet(role,d=>send({t:'game',d}));newRun();begin()}
function stop(){game.stopNet();game.setMode(false);game.reset()}
const open=first=>{leave();draw();msg('接続中…（サーバーが眠っていると約1分かかります）');$('#netCode').textContent='';
  const s=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
  s.onopen=()=>s.send(JSON.stringify(first));s.onerror=()=>ws===s&&msg('接続できませんでした。');
  s.onmessage=e=>{if(ws!==s)return;const m=JSON.parse(e.data);
    if(m.t==='room'){inRoom=true;role=m.role;$('#netCode').textContent=m.code;msg(first.t==='create'?'このコードを友達に伝えてください。役職も選べます。':'部屋に入りました。');draw()}
    if(m.t==='role'){role=m.role;me=you=false;draw()}
    if(m.t==='ready'){two=true;send({t:'relay',d:{name:playerName}});draw();clearInterval(timer);timer=setInterval(()=>send({t:'relay',d:{ping:performance.now()}}),1500)}
    if(m.t==='relay'){const d=m.d;if(d.ping!=null)send({t:'relay',d:{pong:d.ping}});if(d.pong!=null){lag=`（往復 ${Math.round(performance.now()-d.pong)} ミリ秒）`;draw()}if('ready'in d){you=!!d.ready;draw()}if('name'in d){other=clean(d.name);draw()}}
    if(m.t==='start')start();
    if(m.t==='game')game.netReceive(m.d);
    if(m.t==='left'&&game.net){stop();showMenu('title');openPanel();msg('相手が抜けたので対戦を終了しました。')}
    else if(m.t==='left'){reset();$('#netCode').textContent='';draw();msg('相手が抜けました。部屋を作り直してください。')}
    if(m.t==='error')msg(m.message)}};
function openPanel(){stopMusic();panel('net');$('#menu').classList.add('lobby');reset();cine.show('lobby',{two:!online});$('#netCode').textContent='';msg(online?'部屋を作るか、コードを入れて参加してください。':'このファイルを直接開いた状態ではつながりません（見た目の確認用）。サーバーのURLから開いてください。');
  const offline=()=>{$('#tags').innerHTML=`<span>${playerName?`<b>${esc(playerName)}</b><br>`:''}サンタ</span><span>父親</span>`;$('#readyB').hidden=true;$('#roleRow').hidden=true};if(online)draw();else{offline();$('#net .pname').oninput=offline}for(const b of['#netMake','#netJoin'])$(b).disabled=!online};
$('#net .pname').addEventListener('input',()=>{send({t:'relay',d:{name:playerName}});draw()});
$('#roleS').onclick=()=>send({t:'role',role:'santa'});$('#roleD').onclick=()=>send({t:'role',role:'dad'});
$('#readyB').onclick=()=>{me=!me;send({t:'relay',d:{ready:me}});draw()};
$('#netB').onclick=openPanel;
lobby={quit(){leave();stop()},back(){stop();showMenu('title');panel('net');$('#menu').classList.add('lobby');cine.show('lobby',{two});me=you=false;draw();clearInterval(timer);timer=setInterval(()=>send({t:'relay',d:{ping:performance.now()}}),1500)}};
$('#netMake').onclick=()=>open({t:'create'});$('#netJoin').onclick=()=>open({t:'join',code:$('#netIn').value.trim().toUpperCase()});
$('#net .back').addEventListener('click',()=>{leave();$('#menu').classList.remove('lobby');cine.show('home')})}
$('#br').oninput=e=>{bright=+e.target.value;renderer.toneMappingExposure=bright};
const fill=new THREE.PointLight(0xffd9b0,.8,3.5,2);scene.add(fill);
const archRoots=scene.children.filter(o=>o!==decor&&o!==f0&&o!==f1&&o!==proxy0&&o!==proxy1&&o!==snow&&o!==moon&&o!==star&&!o.isLight);
/* ---------- nothing is drawn that cannot be seen ---------- */
const inside=(x,z)=>x>-11.9&&x<16.3&&z>-10.5&&z<4.92,stairs=(x,z,m=0)=>x>5-m&&x<11.4+m&&z>-5-m&&z<4.92+m;
/* 'a' ground-floor rooms, 'b' upstairs rooms, 'o' always drawn: outdoors, walls, and all that can be seen through the stairwell */
const regionOf=(o,b)=>{const x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2;
  if(b.min.x<-11.93||b.max.x>16.33||b.min.z<-10.53||b.max.z>4.93||!inside(x,z)||b.max.x>5&&b.min.x<11.4&&b.max.z>-5||b.min.y<-.2||b.max.y>FL+2.95)return'o';
  return b.max.y<FL?'a':b.min.y>FL-.12?'b':'o'};
const rooms={a:[],b:[]},casters=[],FIRE=new THREE.Box3(new THREE.Vector3(-7,-1,-4.5),new THREE.Vector3(7,3,5));
function tidy(){scene.updateMatrixWorld(true);
  const arch=mergeStill(archRoots.flatMap(meshesOf),scene),deco=mergeStill(meshesOf(decor),decor,{region:regionOf});
  for(const g of[proxy0,proxy1])mergeStill(meshesOf(g),g);
  for(const d of game.doors.list)mergeGroup(d.leaf,d.q.o);for(const g of game.closetParts)mergeGroup(g);
  const props=[f0,f1].flatMap(g=>g.children.concat(g.children.flatMap(c=>c===decor0||c===decor1?c.children:[]))).filter(c=>c!==decor0&&c!==decor1),bx=new THREE.Box3();
  for(const c of props){const r=regionOf(c,bx.setFromObject(c));rooms[r]?.push(c);const near=r!=='b'&&bx.intersectsBox(FIRE);for(const m of meshesOf(c))if(m.castShadow){m.userData.nearFire=near;casters.push(m)}}
  for(const m of deco){const r=m.userData.region;rooms[r]?.push(m);if(r!=='o'&&m.castShadow){m.userData.nearFire=r==='a';casters.push(m)}}
  /* children asleep, wardrobes and inner doors: only on the floor where they can be seen */
  for(const o of[...game.beds,...game.closets.map(c=>c.group),...game.doors.list.map(d=>d.g)]){const r=regionOf(o,bx.setFromObject(o));if(r==='o')continue;rooms[r].push(o);const near=bx.intersectsBox(FIRE);for(const m of meshesOf(o))if(m.castShadow){m.userData.nearFire=near;casters.push(m)}}
  for(const g of[...arch,decor,f0,f1,proxy0,proxy1])freeze(g)}
let shownRooms='';
function showRooms(k){if(k===shownRooms)return;shownRooms=k;for(const r of['a','b'])for(const o of rooms[r])o.visible=k.includes(r)}
/* ---------- shadows are redrawn only while something that casts one is moving ---------- */
let shAll=2,shTurn=0,shSet='',shWas=false,shFire=false,shIdle=0;const shPos=[];
function castSet(k){if(k===shSet)return;shSet=k;for(const m of casters)m.castShadow=k==='all'||k==='fire'&&m.userData.nearFire}
function shadows(outside){
  const c=Q[q];if(!renderer.shadowMap.enabled)return;
  const a=moonL.shadow,b=fireL.shadow;a.autoUpdate=b.autoUpdate=false;a.needsUpdate=b.needsUpdate=false;
  let moon=false,fire=false,moonZone=false,fireZone=false,moving=game.shadowMove;shIdle=(shIdle+1)%6;
  game.movers.forEach((r,i)=>{const p=r.position,o=shPos[i]||(shPos[i]={x:0,y:0,z:0,v:null,r:0}),mv=Math.abs(p.x-o.x)+Math.abs(p.y-o.y)+Math.abs(p.z-o.z)>.002||Math.abs(r.rotation.y-o.r)>.004||r.visible!==o.v;
    if(mv){o.x=p.x;o.y=p.y;o.z=p.z;o.v=r.visible;o.r=r.rotation.y}
    /* moonlight only comes in near the outer walls */
    const edge=p.x<-8.6||p.x>13||p.z<-7.2||p.z>1.6,hearth=p.y<1.6&&Math.hypot(p.x,p.z+2.2)<8.5;
    moonZone||=edge;fireZone||=hearth;if(mv||shIdle===i){moon||=edge;fire||=hearth}});
  if(moving){moon=fire=true}if(moonZone!==shWas){moon=true;shWas=moonZone}if(fireZone!==shFire){fire=true;shFire=fireZone}
  if(!c.moon)moon=false;if(!c.pt||game.viewPos.y>1.6)fire=false;
  if(shAll>0){shAll--;if(shAll){castSet('all');a.needsUpdate=!!c.moon}else{castSet('fire');b.needsUpdate=!!c.pt}return}
  /* one light per frame, each with only the things that can throw a shadow in it */
  shTurn^=1;if(moon&&fire){if(shTurn)fire=false;else moon=false}
  if(game.torchOn)castSet('all');else if(moon)castSet(outside?'out':'all');else if(fire)castSet('fire');
  a.needsUpdate=moon;b.needsUpdate=fire}
const game=createGame({scene,camera,canvas:cv,solids,FL,pos,WINDOWS,HOLES,onOver,isRunning:()=>running,sound:()=>ac});
addEventListener('keydown',e=>{if($('#menu').hidden)return;const list=[...document.querySelectorAll('#menu button')].filter(b=>!b.disabled&&b.offsetParent);const i=list.indexOf(document.activeElement);
  if(e.code==='ArrowDown'||e.code==='ArrowUp'){e.preventDefault();const b=list[(i+(e.code==='ArrowDown'?1:-1)+list.length)%list.length];b?.focus();bell(1320,.03,.25)}
  if((e.code==='Enter'||e.code==='Space')&&i>=0){e.preventDefault();list[i].click()}});
const floorAt=(x,z,y)=>x<-12||x>16.4||z<-10.6||z>5?0:x>8.2&&x<9.6&&z>-2.8&&z<2.6?(2.6-z)/5.4*FL:y>FL/2?FL:0;
const blocked=(x,z,y)=>Math.abs(floorAt(x,z,y)-y)>.35||solids.some(([a,b,c,d,e,f])=>y>e&&y<f&&x>a-.24&&x<b+.24&&z>c-.24&&z<d+.24);
let indoorAmt=1,wasOut=false;const _fp=new THREE.Vector3();
function frame(t,dt){
  if(cine.mode){cine.update(dt);if(cine.mode){cine.render();return}}
  game.update(t,dt);const feet=game.viewPos.y,vx=game.viewPos.x,vz=game.viewPos.z;
  _fp.set(vx,camera.position.y,vz);
  fill.position.set(camera.position.x,camera.position.y+.25,camera.position.z);fill.intensity=camera.position.distanceTo(_fp)<.6?.2:.8;
  const pf=!!Q[q].perf;
  const fl=pf?1:.85+.09*Math.sin(t*11.3)+.06*Math.sin(t*23.7)+.05*Math.sin(t*5.1);lights(feet,fl);
  const inHouse=vx>-12.1&&vx<16.5&&vz>-10.7&&vz<5.1?1:0;indoorAmt+=(inHouse-indoorAmt)*Math.min(1,dt*6);
  const nearStairs=vx>7.4&&vx<10.2&&vz>-3.5&&vz<3.4;
  if(pf){f0.visible=f1.visible=false;if(inHouse&&!nearStairs){proxy0.visible=!upstairs;proxy1.visible=upstairs}else{proxy0.visible=proxy1.visible=true}}
  else{proxy0.visible=proxy1.visible=false;if(Q[q].low&&inHouse&&!nearStairs){f0.visible=!upstairs;f1.visible=upstairs}else{f0.visible=f1.visible=true}}
  const hides=inHouse&&!stairs(vx,vz,-1)&&inside(camera.position.x,camera.position.z);showRooms(!hides?'ab':upstairs?'b':'a');
  game.cullDad(!pf&&hides,Math.abs(camera.position.y-game.dadPos.y-1.5)>2);
  if(!inHouse!==wasOut){wasOut=!inHouse;shAll=2}shadows(wasOut);
  streetL.visible=!pf&&!(Q[q].flat&&inHouse);
  const noMoonShadow=!Q[q].moon,dark=game.blackout,nvg=!!game.nvg;
  if(nvg){
    hemiL.color.setHex(0x88ffaa);hemiL.groundColor.setHex(0x285535);hemiL.intensity=1.95;
    moonL.color.setHex(0x88ffaa);moonL.intensity=1.2;
    for(const s of pool)s.l.intensity*=.08;if(fireL.visible)fireL.intensity*=.5;fill.color.setHex(0x88ffaa);fill.intensity=.95;
  }else{
    hemiL.color.setHex(0x5876b0);hemiL.groundColor.setHex(0x33231a);moonL.color.setHex(0x8aa8ff);fill.color.setHex(0xffd9b0);
    if(dark){
      hemiL.intensity=THREE.MathUtils.lerp(.38,.12,indoorAmt);
      moonL.intensity=noMoonShadow?THREE.MathUtils.lerp(1.6,.05,indoorAmt):1.6;
      for(const s of pool)s.l.intensity*=.03;if(fireL.visible)fireL.intensity*=.4;fill.intensity*=.12;
    }else{
      hemiL.intensity=noMoonShadow?THREE.MathUtils.lerp(1.45,pf?.76:.62,indoorAmt):1.7;
      moonL.intensity=noMoonShadow?THREE.MathUtils.lerp(3.6,pf?.24:.15,indoorAmt):3.6;
      if(pf)fill.intensity*=THREE.MathUtils.lerp(1,1.15,indoorAmt);
      else if(noMoonShadow)fill.intensity*=THREE.MathUtils.lerp(1,.55,indoorAmt);
    }
  }
  if(!pf&&!Q[q].flat){const dim=game.dimFire;if(dim)fireL.intensity*=.22;flames.forEach(m=>{m.uniforms.t.value=t;const f=m.userData.mesh;f.scale.setScalar(dim?.45:1);f.position.y=dim?.28:.5});bulbMats.forEach((m,i)=>m.emissiveIntensity=dark?.05:2.6+1.4*Math.sin(t*1.7+i*1.9))}
  if(Q[q].snow)fallT.value+=dt;
  if(running&&Math.random()<dt*9)crackle(.5/(1+Math.hypot(vx,vz+2.3,feet*2)**2*.2));
  Q[q].bloom?composer.render():renderer.render(scene,camera);
}
let last=performance.now();
function loop(now){requestAnimationFrame(loop);const cap=!running&&!cine.mode?12:fpsCap;if(cap&&now-last<1000/cap-1.5)return;const dt=Math.min(.05,(now-last)/1000);last=now;frame(now/1000,dt)}
window.SN={get lobby(){return lobby},renderer,camera,scene,cine,WINDOWS,HOLES,solids,pos,blocked,floorAt,game,view(x,z,y,p,h=0){game.test.place(x,z,h);game.test.look(y,p)},quality(n){q=n;apply()},draw(t=3){frame(t,0.016)},title(v){mode=v?'title':'game'},ready:false};
(async()=>{try{
  let n=0;const step=async j=>{await model(...j);$('#go').textContent=`読み込み中 ${++n}/${jobs.length}`};
  await Promise.all(jobs.filter(j=>!j[5]?.on).map(step));await Promise.all(jobs.filter(j=>j[5]?.on).map(step));window.SN.tops=tops;for(const [d,x,z,n,a] of[['d1',-2.4,3.8,'Oliver',.3],['d2',-1.2,4.4,'Emma',-.2],['d3',-3.2,-9.9,'Noah',.15],['d4',6.4,-10.1,'Lily',-.3]])letter(x,tops[d]+.004,z,n,a);
  game.init(tops);tidy();apply();try{renderer.compile(scene,camera)}catch{}cine.show('home');$('#go').textContent='ゲームスタート';$('#go').disabled=false;$('#contB').hidden=!game.hasSave;$('#go').focus();window.SN.ready=true;if(!location.hash.includes('test'))requestAnimationFrame(loop);
}catch(e){$('#err').textContent='読み込みに失敗しました。ページを再読み込みしてください。 '+e.message}})();
