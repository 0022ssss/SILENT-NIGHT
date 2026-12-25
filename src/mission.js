import * as THREE from 'three';
import {pack,mergeGroup,meshesOf} from './merge.js';
import KID from './kid_data.js';
import {CHIMNEY,chimneyTop} from './yard.js';

/* children, letters, scattered toys, wrapping, delivery and the chimney intro */
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp;
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.6,...o});
function add(to,g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;to.add(o);return o}
const box=(to,w,h,d,m,x,y,z)=>add(to,new THREE.BoxGeometry(w,h,d),m,x,y,z);
const ball=(to,r,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=add(to,new THREE.SphereGeometry(r,24,18),m,x,y,z);o.scale.set(sx,sy,sz);return o};
const cyl=(to,a,b,h,m,x,y,z,n=20)=>add(to,new THREE.CylinderGeometry(a,b,h,n),m,x,y,z);

/* ---------- toys (about 30 cm, origin on the floor) ---------- */
const TOYS=[
['くまのぬいぐるみ',g=>{const f=std(0x9a6234,{roughness:1}),l=std(0xd8b084,{roughness:1}),k=std(0x111111,{roughness:.2});ball(g,.085,f,0,.09,0,1,1.1,.9);ball(g,.075,f,0,.235,0);for(const s of[-1,1]){ball(g,.03,f,s*.058,.3,0);ball(g,.017,l,s*.058,.3,.018);ball(g,.035,f,s*.1,.12,.015,1,1.5,1);ball(g,.04,f,s*.06,.035,.06,1,.9,1.4);ball(g,.009,k,s*.028,.25,.068)}ball(g,.032,l,0,.215,.062,1,.8,.8);ball(g,.01,k,0,.225,.09);box(g,.09,.025,.02,std(0xb01c24),0,.165,.072)}],
['赤いミニカー',g=>{const r=std(0xc4161c,{metalness:.5,roughness:.25}),k=std(0x0d0d0f),w=std(0x9fc4e8,{metalness:.8,roughness:.1});box(g,.17,.065,.3,r,0,.075,0);box(g,.15,.065,.15,r,0,.14,-.02);box(g,.153,.042,.11,w,0,.142,-.02);for(const x of[-.09,.09])for(const z of[-.095,.095]){cyl(g,.045,.045,.03,k,x,.045,z).rotation.z=Math.PI/2;cyl(g,.018,.018,.034,std(0xcfd2d6,{metalness:1}),x,.045,z).rotation.z=Math.PI/2}for(const x of[-.05,.05])ball(g,.018,new THREE.MeshBasicMaterial({color:0xfff2b0}),x,.085,.15,1,1,.4)}],
['ロボット',g=>{const m=std(0x9aa6b4,{metalness:.9,roughness:.3}),k=std(0x2b3540,{metalness:.7}),e=new THREE.MeshBasicMaterial({color:0x50f0ff});box(g,.14,.13,.09,m,0,.145,0);box(g,.11,.085,.085,m,0,.265,0);for(const s of[-1,1]){box(g,.018,.018,.01,e,s*.027,.275,.046);box(g,.035,.12,.04,k,s*.095,.14,0);box(g,.045,.08,.055,k,s*.04,.04,0)}box(g,.06,.012,.01,k,0,.243,.046);box(g,.08,.05,.01,k,0,.155,.047);ball(g,.012,new THREE.MeshBasicMaterial({color:0xff4040}),-.018,.155,.055);cyl(g,.004,.004,.05,k,0,.33,0);ball(g,.012,e,0,.36,0)}],
['お人形',g=>{const d=std(0xc2397f),s=std(0xf1c3a4),h=std(0xe0b04a),k=std(0x23303f);cyl(g,.04,.1,.16,d,0,.11,0);ball(g,.06,s,0,.255,0);ball(g,.068,h,0,.27,-.015);for(const q of[-1,1]){ball(g,.032,h,q*.07,.22,-.02,1,1.8,1);ball(g,.008,k,q*.022,.258,.056);cyl(g,.012,.012,.09,s,q*.075,.15,0).rotation.z=q*.7;cyl(g,.014,.014,.07,s,q*.03,.035,0)}box(g,.075,.015,.02,std(0xffffff),0,.19,.035)}],
['サッカーボール',g=>{const w=std(0xf2f2f2,{roughness:.4}),k=std(0x14161a,{roughness:.4});ball(g,.12,w,0,.12,0);const t=(1+Math.sqrt(5))/2;for(const [a,b,c] of[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]]){const n=V(a,b,c).normalize(),p=add(g,new THREE.CircleGeometry(.038,5),k,n.x*.1195,.12+n.y*.1195,n.z*.1195);p.lookAt(n.clone().multiplyScalar(2).add(V(0,.12,0)))}}],
['きしゃ',g=>{const b=std(0x1f4fa8,{roughness:.35}),r=std(0xc4161c),k=std(0x15171b),y=std(0xe8b52e,{metalness:.6});cyl(g,.055,.055,.18,b,0,.11,.04).rotation.x=Math.PI/2;box(g,.13,.13,.1,r,0,.14,-.1);box(g,.15,.02,.12,k,0,.215,-.1);box(g,.13,.03,.31,k,0,.055,-.01);cyl(g,.032,.018,.08,k,0,.195,.09);ball(g,.022,y,0,.17,.02);for(const x of[-.07,.07])for(const z of[-.11,0,.1])cyl(g,.038,.038,.022,y,x,.038,z).rotation.z=Math.PI/2}],
['ロケット',g=>{const w=std(0xeeeef0,{metalness:.4,roughness:.25}),r=std(0xd23a1e);cyl(g,.06,.065,.2,w,0,.17,0);add(g,new THREE.ConeGeometry(.06,.11,20),r,0,.325,0);cyl(g,.03,.045,.04,std(0x40444a,{metalness:1}),0,.05,0);ball(g,.028,std(0x3a8fd8,{metalness:.8,roughness:.1}),0,.2,.055,1,1,.45);for(let i=0;i<3;i++){const p=new THREE.Group();p.rotation.y=i*Math.PI*2/3;g.add(p);box(p,.012,.11,.07,r,0,.07,.085).rotation.x=.35}}],
['きょうりゅう',g=>{const s=std(0x3f8a3a,{roughness:.9}),b=std(0xc8c46a,{roughness:.9}),k=std(0x111111);ball(g,.08,s,0,.13,-.02,1,.95,1.35);ball(g,.05,b,0,.11,.02,.9,.9,1.3);cyl(g,.035,.05,.13,s,0,.21,.08).rotation.x=.6;ball(g,.052,s,0,.285,.14,1,.85,1.35);for(const x of[-.035,.035])ball(g,.01,k,x,.305,.175);const t=add(g,new THREE.ConeGeometry(.055,.22,16),s,0,.11,-.2);t.rotation.x=-1.75;for(const x of[-.055,.055])for(const z of[-.07,.04])cyl(g,.025,.03,.09,s,x,.045,z);for(let i=0;i<5;i++)add(g,new THREE.ConeGeometry(.018,.04,4),std(0xe0701c),0,.215-i*.012-(i>3?.02:0),.02-i*.045)}],
['たいこ',g=>{const r=std(0xb51f26,{roughness:.35}),w=std(0xf0e8d4,{roughness:.8}),y=std(0xd8a84a,{metalness:.9,roughness:.3});cyl(g,.11,.11,.11,r,0,.065,0,32);cyl(g,.108,.108,.114,w,0,.065,0,32);for(const h of[.015,.115])add(g,new THREE.TorusGeometry(.112,.009,8,40),y,0,h,0).rotation.x=Math.PI/2;for(let i=0;i<10;i++){const a=i*Math.PI/5,p=cyl(g,.004,.004,.11,y,Math.sin(a)*.114,.065,Math.cos(a)*.114,8);p.rotation.z=i%2?.45:-.45;p.rotation.y=a}for(const s of[-1,1]){const p=cyl(g,.007,.007,.24,std(0x8a5a2a),0,.135+s*.006,s*.02,8);p.rotation.z=Math.PI/2;p.rotation.y=s*.45}}],
['ひこうき',g=>{const w=std(0xf0f0f2,{metalness:.3,roughness:.3}),r=std(0x1c7a8a);cyl(g,.035,.035,.24,w,0,.09,0).rotation.x=Math.PI/2;ball(g,.035,w,0,.09,.12);ball(g,.035,w,0,.09,-.12,1,1,1.6);box(g,.34,.012,.075,r,0,.09,.02);box(g,.13,.01,.045,r,0,.1,-.14);box(g,.01,.08,.05,r,0,.14,-.14);for(const x of[-.05,.05])ball(g,.022,std(0x15171b),x,.025,.04);ball(g,.028,std(0x88c4ee,{metalness:.8,roughness:.1}),0,.115,.07,1,.8,1.4)}]];
const RIBBON=[0x1f5fa8,0xc4408a,0x2f8a4a,0x7a48b0,0xc4161c,0xd8a010,0x108a9a,0xe0601c];

export function createMission(C){
const {scene,FL,S,say,noise,click,thud,santa}=C;
const root=new THREE.Group();scene.add(root);
/* ---------- sleeping children ---------- */
const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
function headGeo(d,hair){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(bytes(hair?d.hp:d.p)),3));
  if(!hair){const c=new Uint8Array(bytes(d.c)),f=new Float32Array(c.length),q=new THREE.Color();for(let i=0;i<c.length;i+=3){q.setRGB(c[i]/255,c[i+1]/255,c[i+2]/255,THREE.SRGBColorSpace);q.toArray(f,i)}g.setAttribute('color',new THREE.BufferAttribute(f,3))}
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(hair?d.hi:d.i)),1));g.computeVertexNormals();return g}
const zTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.font='bold 46px serif';g.fillStyle='#cfe0ff';g.textAlign='center';g.fillText('Z',32,48);return new THREE.CanvasTexture(c)})();
/* name, bed x, bed z, bed rotation, model, hair, pyjama, blanket, letter x, letter z, desk id, tilt */
const KIDS=[['オリバー',-5.7,-.9,Math.PI/2,'boy',0x8a5a26,0x2c4a74,0x24497a,-2.4,3.8,'d1',.4],['エマ',-.7,.3,Math.PI/2,'girl',0x5a3018,0x93405a,0xa8486a,-1.2,4.4,'d2',-.35],['ノア',-5.1,-9.5,0,'boy',0x1c130e,0x35643a,0x2f6b3c,-3.2,-9.9,'d3',-.45],['リリー',8.6,-9.5,0,'girl',0xc99a48,0x6a4a92,0x6a4a92,6.4,-10.1,'d4',.35]].map(([name,x,z,ry,model,hair,pj,cover,lx,lz,desk,tilt])=>{
  const bed=new THREE.Group();bed.position.set(x,FL,z);bed.rotation.y=ry;root.add(bed);
  const roll=new THREE.Group();roll.position.set(0,.815,-.62);roll.rotation.z=tilt;bed.add(roll);const head=new THREE.Group();head.rotation.x=-Math.PI/2;roll.add(head);
  const d=KID[model],skin=std(0xffffff,{vertexColors:true,roughness:.65});add(head,headGeo(d),skin);add(head,headGeo(d,true),std(hair,{roughness:.55,side:THREE.DoubleSide}));
  const lid=std(0xdca88c,{roughness:.6}),lash=std(0x3a241a);for(const e of d.eyes){ball(head,.0145,lid,e[0],e[1],e[2]-.0022,1.12,.95,1);add(head,new THREE.TorusGeometry(.0092,.0011,6,14,Math.PI*.85),lash,e[0],e[1]+.0028,e[2]+.0124).rotation.z=Math.PI*1.075}
  [-.032,.004,.036].forEach((fx,i)=>ball(head,.03,std(hair,{roughness:.55}),fx,.066-Math.abs(fx)*.22,.033,1.15,.55,.6).rotation.z=(i-1)*-.35-.12);
  if(model==='girl')for(const s of[-1,1])ball(head,.036,std(hair,{roughness:.55}),s*.075,-.075,-.05,.8,1.7,.8);
  const pjm=std(pj,{roughness:.95});ball(bed,.1,pjm,0,.68,-.37,1.7,.65,1.15);
  const bl=std(cover,{roughness:.95});const body=add(bed,new THREE.CapsuleGeometry(.17,.62,8,24),bl,0,.63,.06);body.rotation.x=Math.PI/2;body.scale.set(1.35,1,.62);
  for(const s of[-1,1])ball(bed,.07,bl,s*.09,.66,.5,1,.8,1.5);
  const zz=[0,1,2].map(i=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:zTex,transparent:true,depthWrite:false}));bed.add(s);return s});
  mergeGroup(head);mergeGroup(bed);bed.updateMatrixWorld(true);
  return{name,x,z,desk,lx,lz,tilt,bed,roll,zz,head:bed.localToWorld(V(0,.82,-.62)),want:-1,fake:null,read:false,done:false,stir:0}});

/* ---------- presents ---------- */
const sparkTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,1,32,32,30);r.addColorStop(0,'#fff6c0');r.addColorStop(.3,'#ffd04088');r.addColorStop(1,'#ffd04000');g.fillStyle=r;g.fillRect(0,0,64,64);g.fillStyle='#fff';g.fillRect(31,8,2,48);g.fillRect(8,31,48,2);return new THREE.CanvasTexture(c)})();
function giftBox(i){const g=new THREE.Group(),paper=std([0x9c1b22,0x1d5a38,0x23457e,0xd8d2c0][i%4],{roughness:.35,metalness:.15}),rb=std(RIBBON[i%8],{roughness:.3,metalness:.4});
  box(g,.32,.24,.28,paper,0,.12,0);box(g,.328,.248,.05,rb,0,.12,0);box(g,.05,.248,.288,rb,0,.12,0);for(const s of[-1,1]){const t=add(g,new THREE.TorusGeometry(.038,.014,8,20),rb,s*.04,.27,0);t.rotation.y=Math.PI/2;t.rotation.x=s*.7}return pack(g)}
let items=[],spots=[],letterAt=[];
const SPOTS=[[-4,1,0],[-8,-4,0],[-9,2,0],[-6,3.5,0],[-10,-6,0],[-4,-6,0],[0,-6,0],[5.6,-4.2,0],[7,3,0],[3,3,0],[10.5,-8,0],[13,-4.6,0],[13,3.5,0],[14,-9,0],[2,-9,0],[-8,-9,0],[-4,-3.5,1],[4,-3.5,1],[-10,0,1],[13,0,1],[5,1,1],[-4,1,1],[10.5,-8,1],[-8,-9,1],[1.5,-7,1],[13,4,1],[-10,-6,1],[3,3,1]];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- HUD ---------- */
const el=(css,html='')=>{const d=document.createElement('div');d.style.cssText='position:fixed;pointer-events:none;color:#eee9dd;text-shadow:0 1px 3px #000;'+css;d.innerHTML=html;(document.getElementById('hud')||document.body).appendChild(d);return d};
const list=el('left:14px;top:12px;font-size:13px;line-height:1.7;background:#0007;padding:6px 10px;border-radius:6px');
const paper=el('left:50%;top:44%;transform:translate(-50%,-50%);width:300px;padding:22px 26px;background:#f3ecd8;color:#3a2b22;text-shadow:none;font:18px/1.9 serif;box-shadow:0 8px 40px #000a;display:none;white-space:pre-line');
const prog=el('left:50%;top:69%;transform:translateX(-50%);width:200px;height:10px;border:1px solid #eee;background:#0009;display:none','<i style="display:block;height:100%;background:#e8c050"></i>');
const carryEl=el('right:14px;bottom:40px;font-size:14px');
const skipEl=el('right:16px;top:3vh;z-index:3;font-size:13px;display:none','E／Space：スキップ');
let hudKey='';
function hud(){const k=KIDS.map(c=>c.name+c.read+c.done+c.want+c.fake).join()+S.delivered;if(k===hudKey)return;hudKey=k;
  list.innerHTML=`配達 ${S.delivered}/4<br>`+KIDS.map(c=>{const w=c.fake!=null?c.fake:c.want;return`${c.done?'✔':'・'}${c.name}：${c.done?'届けた':c.read&&items[w]?TOYS[items[w].type][0]:'？？？（手紙を読む）'}`}).join('<br>')}

/* ---------- state ---------- */
let letterT=0,letter=null,carry=null,wrap=null,intro=null,T=0;
function place(it){it.g.position.set(it.spot.x,it.spot.y,it.spot.z);it.g.rotation.set(0,it.rot,0);it.spark.visible=!it.gone}
function makeItem(type,spot,rot){const g=new THREE.Group();TOYS[type][1](g);pack(g);root.add(g);const spark=new THREE.Sprite(new THREE.SpriteMaterial({map:sparkTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));root.add(spark);return{type,g,spark,spot,rot,wrapped:false,gone:false}}
const clearItems=()=>{for(const it of items){root.remove(it.g);root.remove(it.spark)}items=[]};
const save=()=>({items:items.map(it=>({type:it.type,spot:it.spot.toArray(),rot:it.rot,wrapped:it.wrapped,gone:it.gone,at:it.g.position.toArray(),ry:it.g.rotation.y})),kids:KIDS.map(c=>[c.want,c.read,c.done])});
function load(d){intro=null;stopShow();carry=null;wrap=null;letter=null;paper.style.display='none';prog.style.display='none';carryEl.textContent='';S.carry=false;list.style.display='';hudKey='';
  clearItems();items=d.items.map(o=>{const it=makeItem(o.type,V(...o.spot),o.rot);
    if(o.wrapped){root.remove(it.g);it.g=giftBox(o.type);root.add(it.g);it.wrapped=true}
    it.gone=o.gone;if(o.gone){it.g.position.fromArray(o.at);it.g.rotation.set(0,o.ry,0);it.spark.visible=false}else place(it);return it});
  d.kids.forEach(([want,read,done],i)=>Object.assign(KIDS[i],{want,fake:null,read,done,stir:0}))}
function makeItems(){clearItems();
  const types=shuffle(TOYS.map((_,i)=>i)).slice(0,8),pool=shuffle(spots.slice()),pick=[];
  for(const min of[4.5,3,1.5]){for(const p of pool){if(pick.length>=8)break;if(!pick.includes(p)&&pick.every(q=>p.distanceTo(q)>min))pick.push(p)}}
  items=types.map((type,i)=>makeItem(type,pick[i],Math.random()*6.28));
  shuffle([0,1,2,3,4,5,6,7]).slice(0,4).forEach((k,i)=>{KIDS[i].want=k;KIDS[i].fake=null})}
function reset(){
  stopShow();carry=null;wrap=null;letter=null;paper.style.display='none';prog.style.display='none';carryEl.textContent='';S.delivered=0;S.carry=false;hudKey='';
  for(const c of KIDS){c.read=c.done=false;c.fake=null;c.stir=0}
  if(spots.length){makeItems();hud();startIntro()}}
function init(tops){
  spots=SPOTS.map(([x,z,l])=>V(x,l*FL,z)).filter(C.reachable);
  letterAt=KIDS.map(c=>V(c.lx,FL+(tops[c.desk]!=null?tops[c.desk]-FL:.75),c.lz));
  if(tops.d1!=null)KIDS.forEach((c,i)=>letterAt[i].y=tops[c.desk]);reset()}

/* ---------- story intro: rooftop jump, stuck in the chimney, the sack bursts ---------- */
const barCss='position:fixed;left:0;right:0;height:0;background:#000;pointer-events:none;transition:height .5s';
const barT=el(barCss+';top:0'),barB=el(barCss+';bottom:0'),fadeEl=el('inset:0;background:#000;opacity:0'),cap=el('left:0;right:0;bottom:3.5vh;text-align:center;font-size:clamp(15px,2.3vw,24px);letter-spacing:.06em');
const roofL=new THREE.PointLight(0xffd9a8,0,7,1.6);scene.add(roofL);
const sack=new THREE.Group();{const m=std(0x8a6a42,{roughness:1}),gm=new THREE.SphereGeometry(.3,32,24),p=gm.attributes.position;for(let i=0;i<p.count;i++){const k=1+.09*Math.sin(p.getX(i)*31+p.getY(i)*17)*Math.sin(p.getZ(i)*23);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*1.08,p.getZ(i)*k)}gm.computeVertexNormals();
  add(sack,gm,m);add(sack,new THREE.ConeGeometry(.13,.2,16,1,true),m,0,.36,0).rotation.x=Math.PI;add(sack,new THREE.TorusGeometry(.09,.022,8,20),std(0xd6a54a,{metalness:.8}),0,.3,0).rotation.x=Math.PI/2}sack.visible=false;root.add(sack);
const clipPlane=new THREE.Plane(V(0,-1,0),1.22);
function clipSanta(on){santa.root.traverse(o=>{if(o.isMesh)for(const m of[].concat(o.material)){m.clippingPlanes=on?[clipPlane]:null;m.clipShadows=true}})}
function startIntro(){intro={t:0,did:{}};list.style.display='none';for(const it of items){it.g.visible=false;it.spark.visible=false}}
function stopShow(){skipEl.style.display='none';barT.style.height=barB.style.height='0';fadeEl.style.opacity=0;cap.textContent='';roofL.intensity=0;sack.visible=false;clipSanta(false);santa.root.scale.setScalar(1);santa.root.rotation.z=0}
function endIntro(){if(!intro)return;intro=null;stopShow();list.style.display='';for(const it of items){it.g.visible=true;place(it)}
  C.pos.set(0,1.62,-1.5);S.feet=0;S.jy=0;S.heading=0;C.afterIntro();C.checkpoint()}
const ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
const rim=chimneyTop(FL),CX=CHIMNEY.x,CZ=CHIMNEY.z,roofY=rim-.73;
const LINES=[[.3,'12月24日、深夜。サンタは今年も、子供たちの家にやってきた。'],[3.4,'サンタ「ホッホッホー！ とうっ！」'],[4.9,'サンタ「……ん？」'],[5.8,'サンタ「ぐぬぬ……お、お腹が……つっかえた……！」'],[7.1,'サンタ「ふんっ……ぬおおおお……！」'],[8.7,'サンタ「あちっ！ あちちち！ 下で火が燃えとる！！」'],[11,'スポンッ！！'],[12.2,'ドサーッ！！　袋が破裂して、プレゼントが家中に飛び散った！'],[13.9,'二階の父親「……なんだ、今の音は！？」']];
function once(k,f){if(!intro.did[k]){intro.did[k]=1;f()}}
function look(camera,a,b){camera.position.set(...a);camera.lookAt(...b);camera.updateMatrixWorld(true)}
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
function pose(dt,x,y,z,heading,air,vy){C.pos.set(x,1.62,z);santa.update(dt,{x,y,z,heading,speed:0,running:false,crouch:false,prone:false,roll:null,slide:false,airborne:air,vy,look:0,dead:0});santa.setFirst(false)}
const flail=(x,y,z,t,up,w)=>santa.hold([-1,1].map(s=>V(x+s*(w+Math.sin(t*12+s*2)*.13),y+up+Math.cos(t*14+s)*.17,z+.12+Math.sin(t*9+s)*.1)));
function introStep(dt,camera){intro.t+=dt;const t=intro.t;
  skipEl.style.display='block';barT.style.height=barB.style.height='11vh';
  let line='';for(const [at,txt] of LINES)if(t>=at)line=txt;cap.textContent=line;
  fadeEl.style.opacity=t<.8?1-t/.8:clamp(1-Math.abs(t-8)/.35,0,1);
  if(t<8){
    /* on the roof */
    roofL.position.set(CX+1,rim+1.1,CZ+1.3);roofL.intensity=5;
    if(t<3.4){pose(dt,CX-1.25,roofY,CZ,.5,false,0);if(t>1.6)santa.hold([V(CX-1.65,roofY+.95,CZ+.2),V(CX-.75+Math.sin(t*9)*.15,roofY+1.85,CZ+.2)]);
      sack.visible=true;sack.scale.setScalar(1);sack.position.set(CX-1.85,roofY+.3,CZ+.05)}
    else if(t<4.6){const k=(t-3.4)/1.2,x=CX-1.25+1.25*ease(k*1.15),y=roofY+(rim-.95-roofY)*k+Math.sin(Math.PI*k)*1.45;
      once('jump',()=>noise(.35,900,.3,'bandpass',1));pose(dt,x,y,CZ,.5*(1-k),true,k<.5?2:-3);flail(x,y,CZ,t,1.65,.35);sack.position.set(x-.55,y+1.55,CZ)}
    else{once('stuck',()=>{thud(1);C.shake(.12);for(let i=0;i<14;i++)C.puff(V(CX+(Math.random()-.5)*.8,rim+.05,CZ+(Math.random()-.5)*.8),0xf4f7ff,.16,1,V((Math.random()-.5)*1.4,.4+Math.random(),(Math.random()-.5)*1.4),false,2)});
      const push=t>7.1?Math.abs(Math.sin((t-7.1)*9))*.09:0,boing=Math.exp(-(t-4.6)*4)*Math.sin((t-4.6)*22)*.16,y=rim-.95+boing-push+Math.sin(t*11)*.012;
      pose(dt,CX,y,CZ,Math.sin(t*3.1)*.35,false,0);flail(CX,y,CZ,t,1.45,.62);santa.root.rotation.z=Math.sin(t*7)*.09;santa.root.scale.set(1+push*1.2,1-push*.7,1+push*1.2);
      if((t*2.4|0)!==((t-dt)*2.4|0))thud(.4);sack.position.set(CX+.66,rim+.2,CZ+.1)}
    if(t<3.4){const k=ease(t/3.4);look(camera,mix([8,2.4,14],[2.6,rim+.9,1.5],k),mix([0,3,0],[CX-.55,rim-.1,CZ],k))}
    else{const k=ease((t-4.4)/1.2);look(camera,mix([2.6,rim+.9,1.5],[1.25,rim+.55,-.55],k),mix([CX-.55,rim-.1,CZ],[CX,rim+.05,CZ],k))}
  }else{
    /* inside: only the legs hang out of the fireplace */
    roofL.intensity=0;santa.root.rotation.z=0;const z0=-2.58;
    if(t<11){once('inside',()=>clipSanta(true));
      const y=.14+Math.sin(t*12)*.05-ease((t-10.2)/.8)*.14,x=Math.sin(t*7.5)*.06;pose(dt,x,y,z0,Math.sin(t*5)*.4,true,Math.sin(t*10)*3);
      const q=1+Math.abs(Math.sin(t*6))*.07;santa.root.scale.set(q,1,q);
      for(const [n,p] of[['l',0],['r',Math.PI]]){const a=santa.root.getObjectByName('thigh_'+n),c=santa.root.getObjectByName('calf_'+n);a.rotation.set(-.35+Math.sin(t*11+p)*.75,0,(n==='l'?1:-1)*.12);c.rotation.set(.5+Math.cos(t*11+p)*.55,0,0)}
      santa.root.updateMatrixWorld(true);santa.hold([V(x-.22,1.6,z0),V(x+.22,1.6,z0)]);sack.visible=false;
      if((t*5|0)!==((t-dt)*5|0)){C.puff(V((Math.random()-.5)*.8,1.2,-2.4),0x2a2622,.09,.9,V(0,-1.1,.15),false,2.5);if(Math.random()<.5)thud(.25)}}
    else{once('pop',()=>{clipSanta(false);santa.root.scale.setScalar(1);thud(1);noise(.25,600,.8,'lowpass',2);C.shake(.14);for(let i=0;i<18;i++)C.puff(V((Math.random()-.5),.2+Math.random(),-2.3),0x3a332c,.2,1.1,V((Math.random()-.5)*1.5,Math.random()*.6,.6+Math.random()),false,3)});
      const k=clamp((t-11)/.6,0,1),y=(1-k)*.14+Math.sin(k*Math.PI)*.35,z=z0+k*1.08;pose(dt,0,y,z,0,k<1,k<.5?1:-3);if(k<1)flail(0,y,z,t,1.3,.6);
      if(t<12.2){sack.visible=true;const w=clamp((t-11.6)/.6,0,1);sack.scale.setScalar(1+w*w*1.1+Math.sin(t*40)*.05*w);sack.position.set(.72,.32*sack.scale.y,-1.55)}
      else{once('burst',()=>{sack.visible=false;noise(.9,900,1,'lowpass',2);noise(.4,3000,.6,'highpass',3);C.shake(.24);for(let i=0;i<36;i++)C.puff(V(.72,.6,-1.55),i%2?0xc8a878:[0xff5a4a,0x5ac878,0x6aa8ff,0xffd860][i%4],.07+Math.random()*.08,1.4,V((Math.random()-.5)*4,Math.random()*3,(Math.random()-.3)*3),false,1.4)})}
      items.forEach((it,i)=>{const u=(t-12.2-i*.06)/1.3;if(u<0||u>1){it.g.visible=false;return}it.g.visible=true;const a=-1.35+i*.385;
        it.g.position.set(.72+Math.sin(a)*u*2.8,.6+Math.sin(u*Math.PI*.8)*2,-1.55+Math.cos(a)*u*1.9);it.g.rotation.set(t*7+i,t*5,i)})}
    const k=ease((t-13.7)/1.2),c=ease((t-10.8)/.6);look(camera,mix([.45,.8,-.75],[.95,1.15,.25],c),mix(mix([0,.82,-2.5],[.1,.85,-2.4],c),[0,2.7,-2.3],k))}
  if(t>15.6)endIntro()}

/* ---------- interaction ---------- */
const flat=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
const nearItem=()=>{const p=C.sPos();let best=null,d=1.2;for(const it of items){if(it.gone||it===carry)continue;const q=it.g.position,l=flat(q,p.x,p.z);if(l<d&&Math.abs(q.y-S.feet)<1.2&&!C.wallBetween(p.x,p.z,q.x,q.z,S.feet)){d=l;best=it}}return best};
const nearLetter=()=>{const p=C.sPos();return KIDS.findIndex((c,i)=>!c.done&&Math.abs(letterAt[i].y-S.feet-.7)<1.1&&flat(letterAt[i],p.x,p.z)<1.4&&!C.wallBetween(p.x,p.z,c.lx,c.lz,S.feet))};
const nearKidLetter=p=>KIDS.findIndex((c,i)=>!c.done&&c.fake==null&&letterAt[i]&&Math.abs(letterAt[i].y-p.y-.7)<1.2&&flat(letterAt[i],p.x,p.z)<1.6&&!C.wallBetween(p.x,p.z,c.lx,c.lz,p.y));
function swapLetter(i,forced){const c=KIDS[i];if(!c||c.done||!items.length)return -1;
  let fk=forced!=null&&items[forced]&&forced!==c.want?forced:-1;
  if(fk<0){const pool=items.map((_,k)=>k).filter(k=>k!==c.want&&!items[k].gone);if(!pool.length)return -1;fk=pool[Math.random()*pool.length|0]}
  c.fake=fk;hudKey='';hud();return fk}
const nearKid=()=>{const p=C.sPos();return Math.abs(S.feet-FL)<.3?KIDS.find(c=>flat(p,c.x,c.z)<1.5&&!C.wallBetween(p.x,p.z,c.x,c.z,S.feet)):null};
const nameOf=it=>TOYS[it.type][0];
function openLetter(i){const c=KIDS[i];c.read=true;letter=c;letterT=7;click(.4);
  const w=c.fake!=null?c.fake:c.want;
  paper.textContent=`サンタさんへ\n\nことしは いい子にしていました。\n${nameOf(items[w])} が ほしいです。\n\n${c.name}より\n\n（E：とじる）`;paper.style.display='block';hud()}
const closeLetter=()=>{letter=null;paper.style.display='none'};
function pickUp(it){carry=it;S.carry=true;it.spark.visible=false;click(.5);say(it.wrapped?`${nameOf(it)}の箱を持った。`:`${nameOf(it)}を拾った。ソリでラッピングする。`)}
function putDown(){const it=carry,p=C.sPos(),h=S.heading;let x=p.x+Math.sin(h)*.5,z=p.z+Math.cos(h)*.5;if(C.blocked(x,z,S.feet)){x=p.x;z=p.z}
  it.spot=V(x,S.feet,z);carry=null;S.carry=false;place(it);thud(.2)}
function deliver(c){const it=carry;
  if(!it.wrapped){say('サンタ「このままは渡せない。ソリでラッピングしないと」');return}
  if(c.done){say(`${c.name}にはもう届けた。`);return}
  if(items[c.want]!==it){
    const wasFake=c.fake!=null&&items[c.fake]===it;
    if(wasFake){c.fake=null;c.read=false;c.stir=4;hudKey='';hud();noise(.6,1100,.6,'bandpass',2);say(`${c.name}「ちがう！！ こんなの頼んでない！ パパ、サンタがここにいるよ！！」`,3.6);C.alarm(c.name);return}
    c.stir=2.5;noise(.5,900,.4,'bandpass',2);say(`${c.name}「んん……これじゃない……パパぁ……」`,3);C.alarm();return}
  c.done=true;c.fake=null;c.stir=1.5;carry=null;S.carry=false;it.gone=true;S.delivered++;
  const q=c.bed.localToWorld(V(.12,.73,.45));it.g.position.copy(q);it.g.rotation.set(0,c.bed.rotation.y+.3,0);click(.8);
  C.checkpoint();say(S.delivered>=4?'全員に届けた！ ソリに戻って帰ろう。':`${c.name}に届けた。（${c.name}「……むにゃ……ありがと……」）`,4);hud()}
/* returns true when the key press was used */
function interact(){
  if(letter){closeLetter();return true}
  if(wrap!=null)return true;
  if(carry){
    const c=nearKid();if(c){deliver(c);return true}
    if(C.nearSleigh()){if(!carry.wrapped){wrap=0;say('サンタ「包むぞ……」（E を押し続ける）',2);return true}return false}
    if(C.nearWindow())return false;
    const i=nearLetter();if(i>=0){openLetter(i);return true}
    putDown();return true}
  const i=nearLetter();if(i>=0&&!KIDS[i].read){openLetter(i);return true}
  const it=nearItem();if(it){pickUp(it);return true}
  if(i>=0){openLetter(i);return true}
  return false}
function prompt(){
  if(letter)return'E：手紙をとじる';if(wrap!=null)return'ラッピング中…（E を押し続ける）';
  if(carry){const c=nearKid();if(c)return c.done?'':carry.wrapped?`E：${c.name}に${nameOf(carry)}を届ける`:'ラッピングしてから届ける';
    if(C.nearSleigh())return carry.wrapped?'':'E 長押し：ラッピング';if(C.nearWindow())return'';return nearLetter()>=0?'E：手紙を読む':'E：プレゼントを置く'}
  const i=nearLetter();if(i>=0&&!KIDS[i].read)return'E：手紙を読む';const it=nearItem();if(it)return`E：${nameOf(it)}を持つ`;return i>=0?'E：手紙を読む':''}
function cancelWrap(msg){if(wrap==null)return;wrap=null;prog.style.display='none';if(msg)say(msg,1.6)}

/* ---------- per frame ---------- */
function update(dt,run,keys){T+=dt;
  for(const c of KIDS){c.stir=Math.max(0,c.stir-(run?dt:0));c.roll.rotation.z=c.tilt+(c.stir>0?Math.sin(c.stir*9)*.18:0);
    c.zz.forEach((s,i)=>{const u=(T*.35+i/3)%1;s.position.set(.1+u*.22,.98+u*.5,-.62);s.scale.setScalar(.06+u*.08);s.material.opacity=c.stir>0||c.done&&i?0:Math.sin(u*Math.PI)*.8})}
  items.forEach((it,i)=>{if(!it.spark.visible)return;const p=it.g.position;it.spark.position.set(p.x,p.y+.42+Math.sin(T*2+i)*.03,p.z);it.spark.scale.setScalar(.09+.05*Math.abs(Math.sin(T*2.4+i*2)))});
  if(run){if(letter&&(letterT-=dt)<0)closeLetter();
    if(wrap!=null){if(!keys.KeyE||S.speed>.2||!C.nearSleigh())cancelWrap('ラッピングを中断した。');else{const n=wrap+dt/4;if((n*9|0)!==(wrap*9|0)){noise(.14,4200,.22,'bandpass',1);S.heard=Math.max(S.heard,3)}wrap=n;
      if(wrap>=1){wrap=null;const old=carry.g,g=giftBox(carry.type);g.position.copy(old.position);root.remove(old);root.add(g);carry.g=g;carry.wrapped=true;click(.9);say(`ラッピング完了！（中身：${nameOf(carry)}）`)}}}}
  prog.style.display=wrap!=null?'block':'none';if(wrap!=null)prog.firstChild.style.width=wrap*100+'%';
  carryEl.textContent=carry?`持ち物：${nameOf(carry)}（${carry.wrapped?'ラッピング済み':'未包装'}）`:'';hud()}
/* put the carried present in Santa's hands (or before the camera in first person) */
function hands(camera,face,firstPerson,rolling){if(!carry)return;const g=carry.g;
  if(rolling){g.position.copy(santa.root.getObjectByName('hand_r').getWorldPosition(V()));return}
  if(firstPerson){const d=camera.getWorldDirection(V()),u=V(0,1,0).applyQuaternion(camera.quaternion);g.position.copy(camera.position).addScaledVector(d,.62).addScaledVector(u,-.42);face=Math.atan2(d.x,d.z)}
  else{const c=santa.root.getObjectByName('spine_03').getWorldPosition(V());g.position.set(c.x+Math.sin(face)*.38,c.y-.24,c.z+Math.cos(face)*.38)}
  g.rotation.set(0,face,0);g.updateMatrixWorld(true);
  santa.hold([g.localToWorld(V(-.18,.1,0)),g.localToWorld(V(.18,.1,0))])}

const netState=()=>({items:items.map(it=>{const p=it.g.position;return[it.type,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),+it.g.rotation.y.toFixed(2),it.wrapped?1:0,it.gone?1:0]}),kids:KIDS.map(c=>[c.want,c.read?1:0,c.done?1:0,c.fake==null?-1:c.fake])});
function netApply(d){if(!Array.isArray(d.items)||d.items.length>12)return;
  if(d.items.length!==items.length||d.items.some((o,i)=>o[0]!==items[i].type||!!o[5]!==items[i].wrapped)){
    if(d.items.some(o=>!TOYS[o[0]]))return;clearItems();items=d.items.map(o=>{const it=makeItem(o[0],V(o[1],o[2],o[3]),o[4]);if(o[5]){root.remove(it.g);it.g=giftBox(o[0]);root.add(it.g);it.wrapped=true}return it})}
  d.items.forEach((o,i)=>{const it=items[i];it.g.position.set(o[1],o[2],o[3]);it.g.rotation.set(0,o[4],0);it.g.visible=true;it.gone=!!o[6];it.spark.visible=!it.gone});
  d.kids?.forEach(([want,read,done,fake],i)=>KIDS[i]&&Object.assign(KIDS[i],{want,read:!!read,done:!!done,fake:fake!=null&&fake>=0?fake:null}))}
return{beds:KIDS.map(c=>c.bed),netState,netApply,nearKidLetter,swapLetter,kidName:i=>KIDS[i]?.name||'',quiet(v){for(const d of[list,carryEl,paper])d.style.visibility=v?'hidden':''},root,sack,save,load,reset,init,interact,prompt,update,hands,introStep,endIntro,cancelWrap,
  get intro(){return!!intro},get dimFire(){return!!intro&&intro.t>=8&&intro.t<11},get carrying(){return!!carry},get wrapping(){return wrap!=null},
  test:{KIDS,get items(){return items},get carry(){return carry},get spots(){return spots.length},get letterAt(){return letterAt}}};
}
