import * as THREE from 'three';
import {createCharacter} from './player.js';
import {L,pick} from './lines.js';
import {mergeStill,meshesOf} from './merge.js';

/* the night sky stage: home screen, opening, two ending films and the lobby */
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp,ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
export function createCinema(renderer,sfx){
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,400);
const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const sky=stops=>tex(4,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);stops.forEach(([a,c])=>q.addColorStop(a,c));g.fillStyle=q;g.fillRect(0,0,w,h)});
const NIGHTSKY=sky([[0,'#030716'],[.5,'#0c1a3c'],[.75,'#1d3462'],[1,'#31466e']]),DAWNSKY=sky([[0,'#2b3a6e'],[.45,'#8a6b96'],[.68,'#f2996a'],[1,'#ffd9a0']]);
const hemi=new THREE.HemisphereLight(0x8fa8e8,0x2a2030,1.7),key=new THREE.DirectionalLight(0xcfdcff,2.4),rim=new THREE.DirectionalLight(0xffd39a,1.3);
key.position.set(4,9,8);rim.position.set(9,6,-12);scene.add(hemi,key,rim);
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o}),flat=(c,o={})=>new THREE.MeshBasicMaterial({color:c,fog:false,...o});
const mesh=(g,m,x=0,y=0,z=0,to=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);to.add(o);return o};
const box=(w,h,d,m,x,y,z,to)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,to);
const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
/* stars, moon, sun */
const pts=(n,f,size,color,op=1)=>{const a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(f(i),i*3);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));const p=new THREE.Points(g,new THREE.PointsMaterial({color,size,transparent:true,opacity:op,fog:false,map:dot,depthWrite:false}));scene.add(p);return p};
const dot=tex(32,32,g=>{const q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,32,32)});
const stars=pts(700,()=>[(rnd()-.5)*300,rnd()*120-8,-90-rnd()*30],.75,0xdfe8ff,.9);
const snow=pts(900,()=>[(rnd()-.5)*36,rnd()*18-6,rnd()*22-10],.09,0xffffff,.85);
const sprite=(t,s,x,y,z,o={})=>{const p=new THREE.Sprite(new THREE.SpriteMaterial({map:t,fog:false,depthWrite:false,...o}));p.scale.setScalar(s);p.position.set(x,y,z);scene.add(p);return p};
const moonT=tex(256,256,g=>{g.fillStyle='#fdf3d4';g.beginPath();g.arc(128,128,126,0,7);g.fill();g.fillStyle='rgba(180,160,120,.22)';for(let i=0;i<26;i++){g.beginPath();g.arc(50+rnd()*156,50+rnd()*156,5+rnd()*20,0,7);g.fill()}});
const glow=c=>tex(128,128,g=>{const q=g.createRadialGradient(64,64,8,64,64,64);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,128,128)});
const MOON=V(6.5,9.5,-34),moon=sprite(moonT,10.5,MOON.x,MOON.y,MOON.z),halo=sprite(glow('rgba(255,235,190,.55)'),24,MOON.x,MOON.y,MOON.z-1,{blending:THREE.AdditiveBlending});
const sun=sprite(glow('rgba(255,220,150,1)'),18,-9,-6,-40,{blending:THREE.AdditiveBlending});
/* a snowy town far below */
const town=new THREE.Group();scene.add(town);
{const walls=[0x1b2238,0x241d2e,0x1a2a30].map(c=>std(c)),roofM=std(0xb9c6e6,{roughness:1}),win=flat(0xffc968),ground=std(0x8c9cc4,{roughness:1});
  mesh(new THREE.PlaneGeometry(260,110),ground,0,-9,-50,town).rotation.x=-Math.PI/2;
  for(let i=0;i<70;i++){const x=(rnd()-.5)*90,z=-10-rnd()*45,w=1.6+rnd()*1.8,h=1.2+rnd()*2.4,g=new THREE.Group();g.position.set(x,-9,z);town.add(g);
    box(w,h,w,walls[i%3],0,h/2,0,g);const r=mesh(new THREE.ConeGeometry(w*.82,w*.6,4),roofM,0,h+w*.3,0,g);r.rotation.y=Math.PI/4;
    for(let k=0;k<3;k++)if(rnd()<.6)box(.24,.32,.04,win,(k-1)*w*.28,h*.45,w/2+.01,g)}
  for(let i=0;i<60;i++){const x=(rnd()-.5)*90,z=-9-rnd()*44;mesh(new THREE.ConeGeometry(.6,2+rnd()*2,7),std(0x132a24),x,-7.8,z,town)}}
/* the foreground rooftop with its chimney */
const roof=new THREE.Group();scene.add(roof);
{const snowM=std(0xdfe8fb,{roughness:.95}),half=4.2,rise=1.7,len=Math.hypot(half,rise),a=Math.atan2(rise,half);
  for(const s of[-1,1])box(16,.22,len,snowM,0,-rise/2-.11,s*half/2,roof).rotation.x=s*a;
  box(15.6,4,7.6,std(0x39415a),0,-rise-2,0,roof);for(let i=0;i<5;i++){box(.9,1.1,.05,flat(0xffca6a),-6+i*3,-3.2,3.82,roof);box(.05,1.1,.06,std(0x241a14),-6+i*3,-3.2,3.86,roof)}
  const brick=std(0x7a3b2c);box(1.1,2,1.1,brick,3.4,.2,0,roof);box(1.35,.2,1.35,snowM,3.4,1.3,0,roof);box(.7,.04,.7,flat(0x08070a),3.4,1.42,0,roof);
  for(let i=0;i<32;i++){const x=-7.8+i*.5;mesh(new THREE.SphereGeometry(.055,8,6),flat([0xff5a4a,0x5ac878,0x6aa8ff,0xffd860][i%4]),x,-rise-.12,half+.02,roof)}}
/* lobby floor */
const stage=new THREE.Group();scene.add(stage);
{mesh(new THREE.CylinderGeometry(3.6,3.9,.4,48),std(0xdfe8fb,{roughness:1}),0,-.2,0,stage);mesh(new THREE.TorusGeometry(3.6,.07,10,64),std(0xc9a14a,{metalness:.8,roughness:.35}),0,.01,0,stage).rotation.x=Math.PI/2;
  for(const [x,z,h] of[[-2.9,-1.4,2.6],[2.9,-1.5,2.1]]){for(let i=0;i<4;i++)mesh(new THREE.ConeGeometry(h*.3*(1-i*.19),h*.34,12),std(0x1d3a2a),x,h*(.22+i*.2),z,stage);mesh(new THREE.OctahedronGeometry(.13),flat(0xffe27a),x,h*1.02,z,stage)}}
/* sleigh and two reindeer; +x is forward */
const rig=new THREE.Group();scene.add(rig);const legs=[];
{const red=std(0xa3141a,{roughness:.35,metalness:.2}),gold=std(0xd8a84a,{metalness:.9,roughness:.3}),fur=std(0x7a5232,{roughness:1}),pale=std(0xd9bd94,{roughness:1}),dark=std(0x23160f);
  const s=new THREE.Shape();s.moveTo(-1.45,1.5);s.quadraticCurveTo(-1.65,.25,-.9,.2);s.lineTo(.75,.2);s.quadraticCurveTo(1.55,.3,1.5,1.05);s.quadraticCurveTo(1.15,.75,.8,.78);s.lineTo(-.65,.78);s.quadraticCurveTo(-.95,.85,-1.05,1.55);s.closePath();
  const side=new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false});for(const z of[-.6,.52]){mesh(side,red,0,0,z,rig)}
  box(2,.08,1.12,red,-.1,.24,0,rig);box(.08,.95,1.12,red,-1.22,.75,0,rig);
  const tube=(p,r,m,to=rig)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(a=>V(...a))),40,r,8),m,0,0,0,to);
  for(const z of[-.58,.58]){tube([[-1.6,-.02,z],[0,-.12,z],[1.35,-.05,z],[1.85,.25,z],[1.65,.5,z]],.045,gold);for(const x of[-.8,.6])box(.07,.34,.07,gold,x,.07,z,rig);tube([[-1.45,1.52,z],[-1.62,.3,z],[-.9,.18,z],[.75,.18,z],[1.52,.45,z],[1.5,1.07,z]],.03,gold)}
  const sack=mesh(new THREE.SphereGeometry(.45,20,16),std(0x8a6a3c,{roughness:1}),-.75,1,0,rig);sack.scale.set(.9,1.15,1);mesh(new THREE.ConeGeometry(.14,.28,12),std(0x8a6a3c,{roughness:1}),-.75,1.6,0,rig).rotation.x=Math.PI;
  for(const [i,x] of[2.75,4.45].entries()){const d=new THREE.Group();d.position.set(x,.72,0);rig.add(d);
    mesh(new THREE.CapsuleGeometry(.27,.62,6,16),fur,0,0,0,d).rotation.z=Math.PI/2;const neck=mesh(new THREE.CylinderGeometry(.11,.17,.55,12),fur,.52,.3,0,d);neck.rotation.z=-.65;
    mesh(new THREE.SphereGeometry(.17,16,12),fur,.72,.55,0,d).scale.set(1.15,1,1);mesh(new THREE.SphereGeometry(.1,12,10),pale,.9,.5,0,d).scale.set(1.3,.9,.9);mesh(new THREE.SphereGeometry(.055,10,8),i?flat(0xff3020):dark,1.02,.52,0,d);
    mesh(new THREE.SphereGeometry(.09,10,8),pale,-.58,.08,0,d);
    for(const z of[-.11,.11]){mesh(new THREE.ConeGeometry(.05,.16,8),fur,.64,.74,z*1.2,d).rotation.x=z*4;tube([[.7,.68,z],[.6,.95,z*2.4],[.68,1.18,z*3]],.022,pale,d);tube([[.62,.9,z*2.2],[.82,1.02,z*2.8]],.016,pale,d);mesh(new THREE.SphereGeometry(.028,8,6),dark,.86,.6,z*.9,d)}
    for(const x2 of[-.38,.38])for(const z of[-.16,.16]){const h=new THREE.Group();h.position.set(x2,-.12,z);d.add(h);box(.1,.62,.1,fur,0,-.3,0,h);box(.12,.1,.12,dark,0,-.64,0,h);legs.push({h,p:i*1.7+(x2>0?0:2.6)+(z>0?.5:0)})}}
  for(const z of[-.25,.25])tube([[.55,1.12,z*.6],[1.7,.95,z],[2.9,1.05,z],[4.9,1.15,z*.5]],.012,dark);
  tube([[.9,.7,0],[2.2,.55,0],[4.4,.65,0]],.014,gold)}
scene.updateMatrixWorld(true);for(const g of[town,roof,stage])mergeStill(meshesOf(g),g);
const santa=createCharacter(scene,'santa'),dad=createCharacter(scene,'dad');
/* ---------- overlay ---------- */
const el=(css,id)=>{const d=document.createElement('div');d.style.cssText=css;if(id)d.id=id;return d};
const ui=el('position:fixed;inset:0;pointer-events:none;z-index:8','cineUI'),barA=el('position:absolute;left:0;right:0;top:0;height:0;background:#000;transition:height .5s'),barB=el('position:absolute;left:0;right:0;bottom:0;height:0;background:#000;transition:height .5s'),
  cap=el('position:absolute;left:5vw;right:5vw;bottom:14vh;text-align:center;font-size:clamp(17px,2.4vw,28px);letter-spacing:.08em;text-shadow:0 2px 8px #000,0 0 3px #000'),
  head=el('position:absolute;left:0;right:0;top:19vh;text-align:center;font-size:clamp(30px,6vw,76px);letter-spacing:.14em;color:#ffe2a0;text-shadow:0 0 24px rgba(255,180,80,.7),0 3px 10px #000;transition:opacity .8s'),
  hint=el('position:absolute;right:3vw;bottom:3vh;font-size:13px;color:#aab3c8'),fade=el('position:absolute;inset:0;background:#000;opacity:0');
ui.append(fade,barA,barB,head,cap,hint);document.body.append(ui);
let mode=null,t=0,done=null,opt={},said=new Set,lines={};
const say=(k,txt)=>{if(said.has(k))return;said.add(k);cap.textContent=txt};
const once=(k,f)=>{if(!said.has(k)){said.add(k);f()}};
const jingle=()=>{[1319,1568,1319,1760].forEach((f,i)=>sfx.bell(f,.05,.8,i*.13))};
const movie=()=>mode==='open'||mode==='fly'||mode==='dawn';
function show(m,o={}){mode=m;t=0;done=null;opt=o;said=new Set;cap.textContent=head.textContent=hint.textContent='';head.style.opacity=0;fade.style.opacity=0;
  document.body.classList.toggle('cine',!!m);ui.hidden=!m;barA.style.height=barB.style.height=movie()?'10vh':'0';if(!m)return;
  const dawn=m==='dawn';scene.background=dawn?DAWNSKY:NIGHTSKY;sun.visible=dawn;moon.visible=halo.visible=stars.visible=!dawn;hemi.intensity=dawn?2.2:1.7;
  stage.visible=m==='lobby';roof.visible=m!=='lobby';rig.visible=m!=='lobby';santa.root.visible=true;dad.root.visible=false;rig.scale.setScalar(1);rig.rotation.set(0,0,0);santa.root.scale.setScalar(1)}
function play(m,o,after){show(m,o);done=after;hint.textContent='クリック / Space：スキップ';lines={fly:pick(o.dad?L.winDad:L.winSanta),dawn:pick(o.dad?L.dawnDad:L.dawnSanta),kids:pick(L.dawnKids)}}
function finishMovie(){const f=done;done=null;hint.textContent='';if(mode==='open'){show(null)}f?.()}
function skip(){if(!done||t<.5)return false;if(mode==='fly'){t=Math.max(t,10.4);head.textContent=opt.dad?'逃げられた…':'MERRY CHRISTMAS';head.style.opacity=1;cap.textContent=lines.fly}if(mode==='dawn'){t=Math.max(t,9);cap.textContent=lines.dawn}finishMovie();return true}
addEventListener('pointerdown',skip);
addEventListener('keydown',e=>{if(['Space','Enter','KeyE','Escape'].includes(e.code)&&skip()){e.preventDefault();e.stopImmediatePropagation()}},true);
/* ---------- posing ---------- */
const P=(c,dt,x,y,z,heading,o={})=>{c.update(dt,{x,y,z,heading,speed:0,running:false,crouch:false,prone:false,roll:null,slide:false,airborne:false,vy:0,look:0,dead:0,...o});c.setFirst(false)};
const local=(x,y,z)=>rig.localToWorld(V(x,y,z));
/* Santa sitting in the sleigh, holding the reins (optionally waving) */
function ride(dt,wave){rig.updateMatrixWorld(true);const p=local(-.1,.12,0),h=V(1,0,0).applyQuaternion(rig.quaternion);P(santa,dt,p.x,p.y,p.z,Math.atan2(h.x,h.z),{crouch:true});santa.root.scale.setScalar(rig.scale.x);
  santa.hold(wave?[local(-.05+Math.sin(t*9)*.18,2,.55),local(.55,1.05,-.15)]:[local(.55,1.05,.18),local(.55,1.05,-.18)])}
function aim(px,py,pz,lx,ly,lz){const k=cam.aspect<1.5?1.5/cam.aspect:1;cam.position.set(lx+(px-lx)*k,ly+(py-ly)*k,lz+(pz-lz)*k);cam.lookAt(lx,ly,lz)}
function update(dt){if(!mode)return;t+=dt;
  for(const l of legs)l.h.rotation.z=Math.sin(t*(mode==='home'?6:8)+l.p)*(rig.position.y>.4?.6:.04);
  const s=snow.geometry.attributes.position;for(let i=0;i<s.count;i++){let y=s.getY(i)-dt*(.5+(i%7)*.06);if(y<-6)y+=18;s.setY(i,y);s.setX(i,s.getX(i)+Math.sin(t+i)*dt*.1)}s.needsUpdate=true;
  stars.material.opacity=.75+.2*Math.sin(t*1.7);
  if(mode==='home'){aim(-1,2.4,15,-4.2,2.2,0);
    const u=(t/17)%1;rig.position.set(-19+u*38,4.2+Math.sin(u*Math.PI)*2.2+Math.sin(t*1.3)*.2,-9);rig.scale.setScalar(.85);rig.rotation.z=Math.cos(u*Math.PI)*.18;ride(dt,u>.4&&u<.65)}
  else if(mode==='lobby'){aim(Math.sin(t*.2)*.4,2,8.2,0,.3,0);const two=opt.two;dad.root.visible=two;
    P(santa,dt,two?-1.15:0,0,0,two?.75:0);if(two)P(dad,dt,1.15,0,0,-.75)}
  else if(mode==='open'){
    const k=ease(t/4),x=16-18*k,y=10*(1-k)*(1-k)+Math.sin(k*Math.PI)*1.2,z=-22*(1-k);
    rig.position.set(x,y+.02,z);rig.rotation.set(0,Math.PI,-(1-k)*.22*(k<.98));
    once('j',jingle);say('a','……シャン、シャン、シャン……');
    if(t<4.6)ride(dt,t>2.2);else{if(!said.has('land')){said.add('land');sfx.thud(.8)}const j=ease((t-4.6)/.8),a=rig.localToWorld(V(-.1,.2,0)),b=V(.4,0,.6);
      P(santa,dt,a.x+(b.x-a.x)*j,a.y+(b.y-a.y)*j+Math.sin(j*Math.PI)*1.2,a.z+(b.z-a.z)*j,Math.PI/2*j+(1-j)*-Math.PI/2,{airborne:j>0&&j<1,vy:j<.5?2:-2});if(j>=1)santa.hold([V(.1,1.9+Math.sin(t*8)*.1,.75),V(.75,.95,.65)])}
    if(t>2.4)say('b','サンタ「今年も配るぞ、ホッホッホー！」');
    if(t<4)aim(-1,2.6,15,-1+x*.25,1.6+y*.3,z*.2);else{const c=ease((t-4)/1.6);aim(-1+2.2*c,2.6-.9*c,15-8*c,-1.5+2.2*c,1.6-.5*c,0)}
    fade.style.opacity=t<.6?1-t/.6:clamp((t-6.4)/.7,0,1);if(t>7.2)finishMovie()}
  else if(mode==='fly'){aim(-1,2.2,15,0,3.4,0);
    /* take off and cross in front of the moon */
    const k=clamp((t-.8)/8.6,0,1),via=cam.position.clone().lerp(MOON,.62),a=V(-3.5,0,.3),c=via.clone().multiplyScalar(2).sub(a.clone().add(V(20,13,-30)).multiplyScalar(.5)),end=V(20,13,-30);
    const q=k*k*(3-2*k),p=a.clone().multiplyScalar((1-q)*(1-q)).add(c.clone().multiplyScalar(2*q*(1-q))).add(end.clone().multiplyScalar(q*q));
    rig.position.copy(p);rig.rotation.z=Math.sin(clamp(k*3,0,1)*Math.PI/2)*.2+Math.sin(t*2)*.03;ride(dt,true);
    if(opt.dad){dad.root.visible=true;P(dad,dt,1.3,0,.7,.4);dad.hold([V(1.0,1.95+Math.sin(t*10)*.12,.85),V(1.75,.95,.8)])}
    once('j',jingle);if(t>6&&!said.has('j2')){said.add('j2');jingle()}
    if(t>3)say('v',lines.fly);if(t>7){head.textContent=opt.dad?'逃げられた…':'MERRY CHRISTMAS';head.style.opacity=1}
    if(t>10.5)finishMovie()}
  else if(mode==='dawn'){aim(-1,2.3,13,-.8,1.6,0);const rise=ease(t/8);sun.position.set(-9,-7+9*rise,-40);key.color.set(0xffd2a0);
    if(opt.dad){rig.position.set(-30,8,-12);ride(dt,false);dad.root.visible=true;santa.root.visible=false;P(dad,dt,-.3,0,.8,0,{crouch:t>5.5});
      if(t>1)say('k',pick(L.dawnKids));if(t>3.6){cap.textContent=lines.dawn;dad.hold([V(-.75,1.85,1.05),V(.15,1.85,1.05)])}if(t>5.5)head.textContent='DAWN',head.style.opacity=1}
    else{const run=clamp((t-3)/1.6,0,1),go=clamp((t-4.8)/3.6,0,1);
      rig.position.set(-3.2+go*go*24,.05+go*go*8+Math.sin(t*17)*.08*(go>0),-go*9);rig.rotation.z=go*.25+Math.sin(t*14)*.05*(go>0);
      if(t<3){P(santa,dt,1.2,0,.6,0,{speed:0});santa.hold([V(.82+Math.sin(t*13)*.12,1.75,.8),V(1.58-Math.sin(t*13)*.12,1.75,.8)])}
      else if(run<1)P(santa,dt,1.2-4.2*run,Math.sin(run*Math.PI)*.4,.6-.6*run,-Math.PI/2,{speed:4,running:true});else ride(dt,false);
      say('k','チュンチュン……');if(t>1.2)say('v',lines.dawn);if(t>6){head.textContent='時間切れ';head.style.opacity=1}}
    fade.style.opacity=t<.6?1-t/.6:0;if(t>9)finishMovie()}
  if(opt.quiet){cap.textContent=head.textContent=''}
}
return{get mode(){return mode},get t(){return t},get movie(){return !!done},show,play,skip,update,
  quiet(){opt.quiet=true;barA.style.height=barB.style.height='0';cap.textContent=head.textContent=''},
  lobby(two){if(mode==='lobby')opt.two=two},
  render(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.render(scene,cam)}}}
