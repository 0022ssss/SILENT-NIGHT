import * as THREE from 'three';
import {createCharacter} from './player.js';
import {SLEIGH,BOUNDS,LADDER} from './yard.js';
import {createMission} from './mission.js';
import {createMap} from './map.js';
import {L,pick} from './lines.js';
import {placeClosets} from './hide.js';
import {createDoors} from './doors.js';
import {createBot} from './bot.js';
import {ITEMS,itemModel,DAD_ITEMS,dadItemModel,ammoModel} from './items.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=THREE.MathUtils.clamp;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

export function createGame({scene,camera,canvas,solids,FL,pos,WINDOWS,HOLES,onOver,isRunning,sound}){
const outside=(x,z)=>x<-12||x>16.4||z<-10.6||z>5;
const BODY=.2;
const floorAt=(x,z,y)=>outside(x,z)?0:x>8.2&&x<9.6&&z>-2.8&&z<2.6?(2.6-z)/5.4*FL:y>FL/2?FL:0;
const blocked=(x,z,y,low,pass)=>{if(Math.abs(floorAt(x,z,y)-y)>.35)return true;for(const s of solids)if(!(low&&s.bed)&&!(pass&&s.door)&&y>s[4]&&y<s[5]&&x>s[0]-BODY&&x<s[1]+BODY&&z>s[2]-BODY&&z<s[3]+BODY)return true;return false};
const santa=createCharacter(scene,'santa'),dadM=createCharacter(scene,'dad'),deerM=createCharacter(scene,'deer');
const VIEWS=['三人称（後ろ）','一人称','正面（キャラを見る）'];

/* ================= HUD ================= */
const el=(css,html='')=>{const d=document.createElement('div');d.style.cssText='position:fixed;pointer-events:none;color:#eee9dd;text-shadow:0 1px 3px #000;'+css;d.innerHTML=html;(document.getElementById('hud')||document.body).appendChild(d);return d};
const bar=(css,label,color)=>{const d=el(css,`<div style="font-size:12px">${label} <span></span></div><div style="width:200px;height:10px;border:1px solid #ddd8;background:#0008"><i style="display:block;height:100%;background:${color}"></i></div>`);return{d,set(v){d.querySelector('i').style.width=clamp(v,0,100)+'%';d.querySelector('span').textContent=Math.ceil(v)}}};
const peek=el('inset:0;display:none');
const PEEK={closet:'linear-gradient(#000 0 38%,#000c 38% 39%,transparent 39% 43.5%,#000 43.5% 47%,transparent 47% 53%,#000 53% 56.5%,transparent 56.5% 61%,#000c 61% 62%,#000 62%)',bed:'linear-gradient(#000 0 34%,#000d 44%,transparent 56%,transparent 88%,#000b)'};
const slots=el('right:14px;bottom:92px;display:flex;gap:6px');
const vig=el('inset:0;background:radial-gradient(ellipse,transparent 40%,rgba(150,0,0,.85));opacity:0');
const hpS=bar('left:50%;margin-left:-101px;bottom:14px','サンタ HP','#d8483c'),hpD=bar('left:50%;margin-left:-101px;top:112px','父親 HP','#c9a23c');
const hpT=bar('left:50%;margin-left:-101px;bottom:46px','スタミナ','#5fb0d8'),keyEl=el('left:50%;margin-left:112px;bottom:18px;font-size:14px');
const viewEl=el('right:14px;bottom:10px;font-size:12px;opacity:.75'),ammoEl=el('right:14px;bottom:62px;font-size:18px'),promptEl=el('left:0;right:0;bottom:37%;text-align:center;font-size:16px');
const cross=el('left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:4px;background:#fffc;box-shadow:0 0 2px #000');
const hitmark=el('left:50%;top:50%;transform:translate(-50%,-50%);font-size:30px;opacity:0','✕');
const senseEl=el('left:50%;top:70px;transform:translateX(-50%);text-align:center;font-size:13px;width:240px','<div></div><div style="margin:3px auto;width:160px;height:6px;background:#0008"><i style="display:block;height:100%"></i></div>');
const clockEl=el('left:50%;top:8px;transform:translateX(-50%);font-size:24px;letter-spacing:.08em'),heartsEl=el('right:14px;top:8px;font-size:34px;letter-spacing:4px');
const sub=el('left:50%;transform:translateX(-50%);width:max(380px,calc(100% - 480px));bottom:max(148px,22%);text-align:center;font-size:18px'),end=el('inset:0;display:none;align-items:center;justify-content:center;flex-direction:column;background:#000a;font-size:40px');
const nvgEl=el('inset:0;display:none;background:radial-gradient(ellipse at center,rgba(40,255,110,.08) 45%,rgba(0,22,8,.72) 100%),repeating-linear-gradient(0deg,rgba(0,0,0,.14) 0 2px,transparent 2px 4px);mix-blend-mode:screen');
const nvgBadge=el('left:14px;bottom:178px;font-size:12px;letter-spacing:.08em;padding:2px 8px;border-radius:4px;background:#001a0bcc;border:1px solid #4eff8a77;color:#8dffb0;display:none');
const coldEl=el('inset:0;background:radial-gradient(ellipse,transparent 46%,rgba(120,200,255,.55));opacity:0;transition:opacity .25s');
let nvg=false,wasCold=false,subT=0,force=false,muted=1,dadMode=false,bot=null,lastSay='';const say=(t,d=2.6)=>{if(muted<1)return;if(t!==lastSay){lastSay=t;sub.textContent=t}subT=d};
const pk={},botKeys={};let pyaw=0,ppitch=-.08,pview=0;const viewPos=V();

/* ================= sound ================= */
let noiseBuf=null,noiseRate=0;
function getNoiseBuf(ac){if(noiseBuf&&noiseRate===ac.sampleRate)return noiseBuf;noiseRate=ac.sampleRate;const n=ac.sampleRate|0;noiseBuf=ac.createBuffer(1,n,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;return noiseBuf}
function noise(dur,freq,vol,type='lowpass',decay=3){vol*=muted;const ac=sound();if(!ac||vol<.005)return;const s=ac.createBufferSource();s.buffer=getNoiseBuf(ac);if(dur>1)s.loop=true;
  const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;const g=ac.createGain(),t=ac.currentTime,end=t+Math.max(.02,dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(Math.max(.0005,vol*Math.pow(.02,Math.max(.5,decay)/3)),end);
  s.connect(f).connect(g).connect(ac.destination);s.start(t);s.stop(end+.01)}
const boom=v=>{noise(.7,1400,v,'lowpass',4);noise(.25,120,v*1.6,'lowpass',2);noise(.08,4000,v*.6,'highpass',2)};
const click=v=>noise(.05,2500,v,'bandpass',2),thud=v=>noise(.12,180,v,'lowpass',2);

/* ================= guns and rack ================= */
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.6,...o});
const steel=std(0x6d727a,{metalness:.95,roughness:.28}),wood=std(0x5a3016,{roughness:.45});
function mesh(g,m,x,y,z,to){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;to.add(o);return o}
function makeGun(){const g=new THREE.Group();
  const tube=new THREE.CylinderGeometry(.016,.016,.62,16).rotateX(Math.PI/2);for(const x of[-.0165,.0165]){mesh(tube,steel,x,.035,.38,g);mesh(new THREE.CylinderGeometry(.0105,.0105,.004,12).rotateX(Math.PI/2),std(0x020202),x,.035,.691,g)}
  mesh(new THREE.BoxGeometry(.066,.06,.16),steel,0,.022,.005,g);mesh(new THREE.BoxGeometry(.012,.008,.6),steel,0,.056,.38,g);
  mesh(new THREE.CylinderGeometry(.028,.024,.22,12).rotateX(Math.PI/2),wood,0,.005,.25,g).scale.set(1.25,.85,1);
  const s=new THREE.Shape();s.moveTo(-.07,.045);s.lineTo(-.4,.015);s.lineTo(-.42,-.11);s.lineTo(-.37,-.115);s.quadraticCurveTo(-.2,-.045,-.12,-.04);s.quadraticCurveTo(-.07,-.085,-.035,-.075);s.lineTo(-.04,.0);s.lineTo(-.07,.045);
  const st=new THREE.ExtrudeGeometry(s,{depth:.032,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:3,curveSegments:10});st.translate(0,0,-.016);st.rotateY(-Math.PI/2);mesh(st,wood,0,0,0,g);
  mesh(new THREE.TorusGeometry(.028,.004,8,20,Math.PI*1.2).rotateY(Math.PI/2).rotateX(Math.PI*.9),steel,0,-.012,.02,g);
  const bead=mesh(new THREE.SphereGeometry(.006,8,8),std(0xd8a84a,{metalness:1,roughness:.3}),0,.062,.68,g);bead.castShadow=false;return g}
const rack=new THREE.Group();scene.add(rack);const RACKPT=V(-9.8,0,-.4);
mesh(new THREE.BoxGeometry(1.3,.78,.04),std(0x3a2112),-9.9,1.48,-.91,rack);
for(const y of[1.3,1.68])for(const x of[-10.3,-9.5])mesh(new THREE.BoxGeometry(.05,.04,.1),std(0x24140a),x,y-.04,-.85,rack);
for(const x of[-10.6,-9.2])mesh(new THREE.BoxGeometry(.05,.9,.22),std(0x3a2112),x,1.48,-.82,rack);for(const y of[1.02,1.94])mesh(new THREE.BoxGeometry(1.45,.04,.22),std(0x3a2112),-9.9,y,-.82,rack);
const guns=[0,1].map(i=>{const g=makeGun();scene.add(g);return{g,owner:null}});
const rackGun=i=>{guns[i].onRack=true;const g=guns[i].g;g.position.set(-10.04,1.32+i*.38,-.82);g.rotation.set(0,Math.PI/2,0)};
const rackLight=new THREE.PointLight(0xffd2a0,1.1,2.6,2);rackLight.position.set(-9.9,2.25,-.3);scene.add(rackLight);
const iron=std(0x2a2d33,{metalness:.9,roughness:.4}),brass=std(0xe0b34a,{metalness:.95,roughness:.3,emissive:0x5a3c08}),door=new THREE.Group();door.position.set(-10.57,1.48,-.72);scene.add(door);
for(const y of[-.42,.42])mesh(new THREE.BoxGeometry(1.34,.05,.035),iron,.67,y,0,door);for(let i=0;i<=8;i++)mesh(new THREE.CylinderGeometry(.012,.012,.86,8),iron,.015+i*.163,0,0,door);
mesh(new THREE.BoxGeometry(.09,.1,.04),brass,1.27,-.02,.035,door);mesh(new THREE.TorusGeometry(.03,.008,8,16,Math.PI),brass,1.27,.03,.035,door);
function makeKey(){const k=new THREE.Group();mesh(new THREE.TorusGeometry(.045,.012,10,20).rotateX(Math.PI/2),brass,-.07,0,0,k);mesh(new THREE.CylinderGeometry(.011,.011,.14,10).rotateZ(Math.PI/2),brass,.04,0,0,k);for(const x of[.075,.105])mesh(new THREE.BoxGeometry(.016,.014,.04),brass,x,0,.022,k);return k}
const keyObj=makeKey();scene.add(keyObj);const keyLight=new THREE.PointLight(0xffd060,.35,1.3,2);scene.add(keyLight);
let keySpots=[[-9.4,.03,-3.6],[13.5,.03,-8.4],[15,.03,3.5],[-10,FL+.03,3],[13,FL+.03,-4.6],[14,FL+.03,2]];

/* ================= fuse box and flashlight ================= */
const power={off:false,cd:0,react:0,fix:0};const BOX=V(10.15,0,1.2);
const fuse=new THREE.Group();fuse.position.set(9.72,1.45,1.2);scene.add(fuse);
mesh(new THREE.BoxGeometry(.09,.5,.38),std(0x8d949c,{metalness:.7,roughness:.45}),.02,0,0,fuse);mesh(new THREE.BoxGeometry(.02,.4,.28),std(0x3a3f46),.07,0,0,fuse);
const lever=mesh(new THREE.BoxGeometry(.06,.16,.06),std(0xc62a20,{emissive:0x400806}),.1,.07,0,fuse);
const lamp=mesh(new THREE.SphereGeometry(.018,8,8),new THREE.MeshBasicMaterial({color:0x40ff70}),.09,.17,.1,fuse);
const torch=new THREE.SpotLight(0xfff1cc,0,13,.46,.45,1.4);torch.castShadow=true;torch.shadow.mapSize.set(512,512);torch.shadow.camera.near=.2;torch.shadow.autoUpdate=false;torch.shadow.needsUpdate=true;scene.add(torch,torch.target);
const nearFuse=p=>p.y<.5&&Math.hypot(p.x-BOX.x,p.z-BOX.z)<1;
function setPower(off){if(net&&!net.applying&&off!==power.off)ev({e:'power',off});power.off=off;if(!off)nvg=false;lever.position.y=off?-.07:.07;lamp.material.color.set(off?0xff3020:0x40ff70);torch.shadow.autoUpdate=off&&torch.castShadow;
  if(off){power.react=3;power.fix=0;noise(.5,160,.9,'lowpass',2);click(1)}else{power.cd=45;noise(.25,900,.5,'bandpass',2);click(1)}}
function flipBreaker(){if(power.off)return false;if(power.cd>0){say('ブレーカーはまだ動かせない。',1.4);return false}setPower(true);const m=muted;muted=1;say(dadMode?'停電だ！ ガレージのブレーカーを戻せ。':'停電だ！ 父親は懐中電灯で来る。',3);muted=m;return true}
/* the computer father walks to the box and switches the lights back on */
function updateFix(dt){if(power.react>0){power.react-=dt;return false}
  if(Math.hypot(D.pos.x-BOX.x,D.pos.z-BOX.z)>.6||D.pos.y>.5){const g=D.goal;if(!D.path.length||!g||g.distanceTo(BOX)>.1)goto(BOX);follow(dt,2.6);return true}
  D.path=[];D.speed=0;turn(-Math.PI/2,dt,8);if(!power.fix)say(pick(L.power),2);power.fix+=dt;if(power.fix>2.5){setPower(false);D.wait=1;say(pick(L.powerOn),2.5)}return true}
function updatePower(dt){if(!power.off)power.cd-=dt;
  const on=power.off&&D.hp>0;torch.visible=on;torch.intensity=on?55:0;if(!power.off)return;
  const d=dadMode?camera.getWorldDirection(V()):fwdOf(D.heading).setY(-.12).normalize(),f=fwdOf(D.heading);
  torch.position.set(D.pos.x+f.x*.3,D.pos.y+1.35,D.pos.z+f.z*.3);torch.target.position.copy(torch.position).addScaledVector(d,4);torch.target.updateMatrixWorld()}
/* ================= effects ================= */
let perfMode=false;
const fx=[];const flashL=new THREE.PointLight(0xffb060,0,9,2);scene.add(flashL);
const dotTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#fff');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
function puff(p,color,size,life,vel,add=false,grow=1.6){if(perfMode&&!add)return;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));s.position.copy(p);s.scale.setScalar(size);scene.add(s);fx.push({o:s,life,t:0,vel,grow,size})}
function muzzle(p,dir){if(!perfMode){flashL.position.copy(p);flashL.intensity=14}
  puff(p.clone().addScaledVector(dir,.08),0xffd080,.5,.07,V(),true);if(perfMode)return;puff(p.clone().addScaledVector(dir,.2),0xff7020,.3,.09,dir.clone().multiplyScalar(2),true);
  for(let i=0;i<5;i++)puff(p.clone(),0x777777,.1,.9+Math.random()*.6,dir.clone().multiplyScalar(.5+Math.random()).add(V((Math.random()-.5)*.4,.25+Math.random()*.3,(Math.random()-.5)*.4)),false,4)}
function tracer(a,b){const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),new THREE.LineBasicMaterial({color:0xffd59a,transparent:true,opacity:.8}));scene.add(l);fx.push({o:l,life:.07,t:0})}
const holes=[];const holeM=new THREE.MeshBasicMaterial({color:0x07060a,transparent:true,opacity:.85,polygonOffset:true,polygonOffsetFactor:-4});
function bulletHole(p,n){if(perfMode)return;const m=new THREE.Mesh(new THREE.CircleGeometry(.012+Math.random()*.008,7),holeM);m.position.copy(p).addScaledVector(n,.006);m.lookAt(p.clone().add(n));scene.add(m);holes.push(m);if(holes.length>60){const o=holes.shift();scene.remove(o);o.geometry.dispose()}}
function updateFx(dt){flashL.intensity*=Math.exp(-dt*28);for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;const k=f.t/f.life;if(k>=1){scene.remove(f.o);f.o.material.dispose();if(f.o.isLine)f.o.geometry.dispose();fx.splice(i,1);continue}
  f.o.material.opacity=(1-k)*.85;if(f.vel){f.o.position.addScaledVector(f.vel,dt);f.vel.multiplyScalar(Math.exp(-dt*2.5));f.o.scale.setScalar(f.size*(1+k*(f.grow-1)))}}}

/* ================= line of sight and bullets against the world ================= */
let occ=[],occGrid=null,dynOcc=[],occStamp=null,occTick=0,nav=null,WALLS=[];const occSkip=new Set(),OG=2,OX0=-19,OZ0=-17,ONX=21,ONZ=16;
const rc=new THREE.Raycaster(),tv=V();
function collectOccluders(){const skip=new Set([...occSkip,wraps,itemRoot,ammoRoot,dtrapRoot,fuse,santa.root,dadM.root,deerM.root,door,keyObj,rack,...guns.map(g=>g.g)]);scene.updateMatrixWorld(true);occ=[];occGrid=null;
  const walk=o=>{if(skip.has(o))return;if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh){const m=Array.isArray(o.material)?o.material[0]:o.material;
    if(!m.transparent&&!m.isShaderMaterial&&o.visible){const b=new THREE.Box3().setFromObject(o),s=b.getSize(V());
      if(s.x<40&&s.z<40&&b.max.x>-18.5&&b.min.x<22&&b.max.z>-16.5&&b.min.z<14&&b.min.y<6.6&&Math.max(s.x,s.y,s.z)>.12){
        const mn=Math.min(s.x,s.y,s.z),mx=Math.max(s.x,s.y,s.z),md=s.x+s.y+s.z-mn-mx;
        const sight=mx>=.45&&md>=.3,boxFast=sight&&mn<.25&&o.geometry?.type==='BoxGeometry';
        occ.push({o,b,sight,boxFast})}}}o.children.forEach(walk)};walk(scene)}
function buildOccGrid(dynamicSet){const cells=Array.from({length:ONX*ONZ},()=>[]);dynOcc=[];occStamp=new Int32Array(occ.length);
  for(let idx=0;idx<occ.length;idx++){const q=occ[idx];if(dynamicSet?.has(q)){q.sight=true;dynOcc.push(q);continue}q._i=idx;
    const i0=clamp(Math.floor((q.b.min.x-OX0)/OG),0,ONX-1),i1=clamp(Math.floor((q.b.max.x-OX0)/OG),0,ONX-1);
    const j0=clamp(Math.floor((q.b.min.z-OZ0)/OG),0,ONZ-1),j1=clamp(Math.floor((q.b.max.z-OZ0)/OG),0,ONZ-1);
    for(let j=j0;j<=j1;j++){const r=j*ONX;for(let i=i0;i<=i1;i++)cells[r+i].push(q)}}
  occGrid=cells}
function castOne(q,origin,best,sightOnly){if(sightOnly&&!q.sight)return best;const h=rc.ray.intersectBox(q.b,tv);if(!h)return best;
  const inside=q.b.containsPoint(origin),dist=inside?0:h.distanceTo(origin);if(dist>rc.far)return best;
  if(sightOnly&&q.boxFast&&!inside){rc.far=dist;return{distance:dist,point:h.clone(),object:q.o}}
  const r=rc.intersectObject(q.o,false);if(r.length&&r[0].distance<rc.far){rc.far=r[0].distance;return r[0]}return best}
function castWorld(origin,dir,far,sightOnly=false){rc.set(origin,dir);rc.far=far;rc.near=0;let best=null;
  if(!occGrid){for(const q of occ)best=castOne(q,origin,best,sightOnly);return best}
  const ex=origin.x+dir.x*far,ez=origin.z+dir.z*far;
  const i0=clamp(Math.floor((Math.min(origin.x,ex)-OX0)/OG),0,ONX-1),i1=clamp(Math.floor((Math.max(origin.x,ex)-OX0)/OG),0,ONX-1);
  const j0=clamp(Math.floor((Math.min(origin.z,ez)-OZ0)/OG),0,ONZ-1),j1=clamp(Math.floor((Math.max(origin.z,ez)-OZ0)/OG),0,ONZ-1);
  const tk=++occTick;if(tk>1e9){occStamp.fill(0);occTick=1}
  for(const q of dynOcc)best=castOne(q,origin,best,sightOnly);
  for(let j=j0;j<=j1;j++){const r=j*ONX;for(let i=i0;i<=i1;i++){const list=occGrid[r+i];
    for(let k=0;k<list.length;k++){const q=list[k];if(occStamp[q._i]===occTick)continue;occStamp[q._i]=occTick;best=castOne(q,origin,best,sightOnly)}}}
  return best}
const tv2=V();
const canSee=(a,b)=>{tv2.subVectors(b,a);const l=tv2.length();return l<.06||!castWorld(a,tv2.divideScalar(l),l-.05,true)};

/* ================= navigation grid ================= */
const CS=.2,X0=BOUNDS.x0,Z0=BOUNDS.z0,NX=Math.floor((BOUNDS.x1-X0)/CS)+1,NZ=Math.floor((BOUNDS.z1-Z0)/CS)+1;
const NT=NX*NZ*2,pfCost=new Float64Array(NT),pfCame=new Int32Array(NT),pfSeen=new Int32Array(NT);let pfTick=0;
function buildNav(){const Y=new Float32Array(NT).fill(NaN),nb=new Array(NT);
  const id=(i,j,y)=>((y>FL/2?1:0)*NZ+j)*NX+i;const si=Math.round((7.2-X0)/CS),sj=Math.round((1.6-Z0)/CS),start=id(si,sj,0);Y[start]=0;const q=[start];
  for(let h=0;h<q.length;h++){const c=q[h],i=c%NX,j=(c/NX|0)%NZ,y=Y[c];nb[c]=[];
    const ok=(di,dj)=>{const a=i+di,b=j+dj;if(a<0||b<0||a>=NX||b>=NZ)return null;const x=X0+a*CS,z=Z0+b*CS;if(blocked(x,z,y))return null;return[a,b,floorAt(x,z,y)]};
    for(const [di,dj] of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const r=ok(di,dj);if(!r||di&&dj&&!(ok(di,0)&&ok(0,dj)))continue;const k=id(...r);if(Number.isNaN(Y[k])){Y[k]=r[2];q.push(k)}nb[c].push(k)}}
  return{Y,nb,cells:q}}
const nx_=c=>X0+(c%NX)*CS,nz_=c=>Z0+((c/NX|0)%NZ)*CS;
function nearest(p){const l=p.y>FL/2?1:0,base=l*NZ*NX,ci=clamp(Math.round((p.x-X0)/CS),0,NX-1),cj=clamp(Math.round((p.z-Z0)/CS),0,NZ-1);
  let best=-1,bd=1e9;
  for(let r=0;r<=12;r++){const i0=Math.max(0,ci-r),i1=Math.min(NX-1,ci+r),j0=Math.max(0,cj-r),j1=Math.min(NZ-1,cj+r);
    for(let j=j0;j<=j1;j++){const row=base+j*NX;for(let i=i0;i<=i1;i++){if(r>0&&i>i0&&i<i1&&j>j0&&j<j1)continue;const c=row+i,y=nav.Y[c];if(Number.isNaN(y))continue;
      const d=(nx_(c)-p.x)**2+(nz_(c)-p.z)**2+(y-p.y)**2*.5;if(d<bd){bd=d;best=c}}}
    if(best>=0&&r>0)return best}
  for(const c of nav.cells){const d=(nx_(c)-p.x)**2+(nz_(c)-p.z)**2+((nav.Y[c]>FL/2?1:0)!==l?400:0)+(nav.Y[c]-p.y)**2*.5;if(d<bd){bd=d;best=c}}return best}
function walkLine(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.1);let y=a.y;for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(blocked(x,z,y,false,true))return false;y=floorAt(x,z,y)}return Math.abs(y-b.y)<.3}
function findPath(from,to){const s=nearest(from),g=nearest(to);if(s<0||g<0)return[];
  const tk=++pfTick;if(tk>1e9){pfSeen.fill(0);pfTick=1}
  pfSeen[s]=tk;pfCost[s]=0;pfCame[s]=-1;
  const openF=[0],openC=[s],gx=nx_(g),gz=nz_(g),gy=nav.Y[g];
  const push=(f,c)=>{openF.push(f);openC.push(c);let i=openC.length-1;while(i>0){const p=i-1>>1;if(openF[p]<=f)break;openF[i]=openF[p];openC[i]=openC[p];i=p}openF[i]=f;openC[i]=c};
  const pop=()=>{const top=openC[0],lf=openF.pop(),lc=openC.pop();if(openC.length){let i=0;const len=openC.length;for(;;){let a=i*2+1;if(a>=len)break;if(a+1<len&&openF[a+1]<openF[a])a++;if(lf<=openF[a])break;openF[i]=openF[a];openC[i]=openC[a];i=a}openF[i]=lf;openC[i]=lc}return top};
  while(openC.length){const c=pop();if(c===g)break;const cx=nx_(c),cz=nz_(c),cc=pfCost[c],nb=nav.nb[c];if(!nb)continue;
    for(let k=0;k<nb.length;k++){const n=nb[k],nx=nx_(n),nz=nz_(n),v=cc+Math.hypot(nx-cx,nz-cz);
      if(pfSeen[n]!==tk||v<pfCost[n]-1e-6){pfSeen[n]=tk;pfCost[n]=v;pfCame[n]=c;push(v+Math.hypot(nx-gx,nz-gz)+Math.abs(nav.Y[n]-gy)*2,n)}}}
  if(g!==s&&pfSeen[g]!==tk)return[];const path=[];for(let c=g;c>=0&&c!==s;c=pfCame[c])path.push(V(nx_(c),nav.Y[c],nz_(c)));path.reverse();
  const out=[];let a=from.clone(),i=0;while(i<path.length){let j=i;while(j+1<path.length&&j-i<30&&walkLine(a,path[j+1]))j++;out.push(path[j]);a=path[j];i=j+1}return out}

/* ================= state ================= */
const NIGHT=840,SAVE='sn_save';let save=null;try{save=JSON.parse(localStorage.getItem(SAVE))}catch{}
let net=null,lastNow=0;
const store=v=>{if(dadMode||net)return;save=v;try{v?localStorage.setItem(SAVE,JSON.stringify(v)):localStorage.removeItem(SAVE)}catch{}};
const keys={},playerKeys=keys;let yaw=0,pitch=-.08,view=0,camD=2.3,shake=0,vigA=0,over=null,time=0;
const S={},D={},R={x:SLEIGH.x+2.55,z:SLEIGH.z,heading:Math.PI/2,speed:0,t:0,talk:0};
const PATROL=[[0,1,0],[-4,-6,0],[5.6,-4.2,0],[-9,2,0],[7,3,0],[13,-4.6,0],[13,3.5,0],[-8,-4,0],[14,-9,0],[-4,-3.5,1],[4,-3.5,1],[-10,0,1],[13,0,1],[5,1,1],[-4,1,1],[10.5,-8,1],[-8,-9,1],[0,7.5,0],[-14,0,0],[-5,-13,0],[18,0,0]].map(([x,z,l])=>V(x,l*FL,z));
function reset(keepMission){
  Object.assign(S,{feet:0,jy:0,vy:0,onFloor:true,hp:100,stance:'stand',prone:false,rollT:null,slideT:null,cool:0,dir:V(),speed:0,heading:0,gun:null,ammo:0,reserve:0,reload:0,fireCd:0,kick:0,dead:0,noise:0,heard:0,move:V(),boost:0,slow:0,trapT:0});
  Object.assign(D,{pos:V(-3,FL,-3.5),heading:Math.PI/2,state:'patrol',sus:0,hp:100,gun:null,path:[],goal:null,wait:1.5,speed:0,aim:0,fireCd:1,lost:0,last:V(),sees:false,search:0,dead:0,repath:0,punch:0,look:0,step:0,ammo:2,reserve:10,stock:undefined,reload:0,senseT:0,frac:0,bag:['caltrop','fakeletter','snare'],sel:0,crouch:false,jy:0,vy:0,onFloor:true});
  Object.assign(S,{wake:0,hide:null,bag:[],sel:0,carry:false,stam:100,tired:false,used:9,key:false,locked:true,broken:false,vault:null,delivered:0,tries:0});
  nvg=false;setPower(false);power.cd=0;Object.assign(D,{open:null,openCd:0,doorWait:0,down:0,bash:0,busy:null,check:null,stun:0,fall:false,seenT:9});spawnItems();spawnAmmo();dtrapRoot.clear();dtraps=[];doors?.reset();Object.assign(R,{t:0,talk:0});
  {const k=keySpots[Math.random()*keySpots.length|0];keyObj.position.set(...k);keyObj.visible=true;keyLight.position.set(k[0],k[1]+.15,k[2])}
  pos.set(1.6,1.62,-1.3);yaw=2.4;pitch=-.08;S.heading=yaw+Math.PI;over=null;end.style.display='none';
  guns.forEach((g,i)=>{g.owner=null;rackGun(i)});
  say('',0);Object.assign(S,{real:0,continued:false,spots:0,hearts:3,inv:0,down:0,finale:null,clock:0});santa.root.visible=true;wraps.visible=false;if(!keepMission)mission.reset();
  shown=false;Object.assign(D,{stam:100,tired:false,used:9,rackT:0,reload:0,ammo:2,reserve:10,stock:undefined});for(const k in botKeys)botKeys[k]=false;bot?.reset();if(dadMode&&nav){dadStart()}
}
const sPos=()=>V(pos.x,S.feet+S.jy,pos.z);
const fwdOf=h=>V(Math.sin(h),0,Math.cos(h));

/* ================= Santa: input ================= */
const spend=n=>{if(S.tired||S.stam<n){say('息が切れている……',1.2);return false}S.stam-=n;S.used=0;if(S.stam<=0)S.tired=true;return true};
function startRoll(){if(S.hide||S.rollT!=null||S.cool>0||!S.onFloor||over||S.vault||!spend(16))return;S.rollT=0;S.slideT=null;S.prone=false;S.dir.copy(S.move.lengthSq()>0?S.move:fwdOf(S.heading)).normalize();thud(.3)}
const wallBetween=(ax,az,bx,bz,y)=>{if(doors?.between(ax,az,bx,bz,y))return true;for(let i=1;i<14;i++){const x=ax+(bx-ax)*i/14,z=az+(bz-az)*i/14;if(WALLS.some(([a,b,c,d,e,f])=>y+.3>e&&y+.3<f&&x>a&&x<b&&z>c&&z<d))return true}return false};
const atRack=()=>pos.z>-.95&&sPos().distanceTo(RACKPT)<1.3;
function toggleLock(){if(over||!atRack())return;if(!S.key){say('鍵がない。家のどこかにあるはず。');return}if(S.broken){say('扉は壊されている。');return}S.locked=!S.locked;click(.7);say(S.locked?'ラックに鍵をかけた。':'ラックの鍵を開けた。')}
const nearKey=()=>keyObj.visible&&Math.hypot(keyObj.position.x-pos.x,keyObj.position.z-pos.z)<1.3&&Math.abs(keyObj.position.y-S.feet-.7)<1.3&&!wallBetween(pos.x,pos.z,keyObj.position.x,keyObj.position.z,S.feet);
const nearGun=()=>guns.find(g=>!g.owner&&!(g.onRack&&S.locked)&&Math.hypot(g.g.position.x-pos.x,g.g.position.z-pos.z)<1.3&&Math.abs(g.g.position.y-S.feet-1)<1.2&&(g.onRack?pos.z>-.95:!wallBetween(pos.x,pos.z,g.g.position.x,g.g.position.z,S.feet)));
function nearWindow(){for(const w of WINDOWS){const u=w.axis==='x'?pos.x:pos.z,v=w.axis==='x'?pos.z:pos.x;if(Math.abs(w.f-S.feet)<.3&&Math.abs(u-w.c)<w.w/2+.15&&Math.abs(v-w.fixed)<1.0){
  const out=(w.fixed===5||w.fixed===16.4)?1:-1;if(w.f>0&&(v-w.fixed)*out>0)continue;return w}}return null}
function vault(w){const v=w.axis==='x'?pos.z:pos.x,u=w.axis==='x'?pos.x:pos.z,side=Math.sign(v-w.fixed)||1;
  for(const depth of[.6,.85,1.15,1.45])for(const du of[0,-.25,.25,-.5,.5]){const nv=w.fixed-side*depth,nu=THREE.MathUtils.clamp(u,w.c-w.w/2+.1,w.c+w.w/2-.1)+du,x=w.axis==='x'?nu:nv,z=w.axis==='x'?nv:nu;
    if(!blocked(x,z,0)){S.vault={t:0,from:pos.clone(),x,z,fall:S.feet>1,y:S.feet};S.feet=0;S.jy=S.vault.y;S.prone=false;S.rollT=S.slideT=null;S.heading=Math.atan2(x-pos.x,z-pos.z);noise(.35,700,.2,'bandpass',1);return}}
  say('向こう側が塞がれている。')}
const nearLadder=()=>!S.hide&&!S.vault&&S.feet<.5&&Math.hypot(pos.x-LADDER.x,pos.z-LADDER.z)<1.35;
function climbLadder(){let lx=LADDER.inX,lz=LADDER.inZ;
  for(const dx of[0,.3,.6,-.2])for(const dz of[0,.3,-.3,.6,-.6]){if(!blocked(LADDER.inX+dx,LADDER.inZ+dz,FL)){lx=LADDER.inX+dx;lz=LADDER.inZ+dz;break}}
  S.vault={t:0,from:pos.clone(),x:lx,z:lz,y:0,ladder:true,dur:1.45};S.prone=false;S.rollT=S.slideT=null;S.heading=Math.PI/2;noise(.4,650,.22,'bandpass',1)}
const nearSleigh=()=>S.feet<1&&Math.hypot(pos.x-SLEIGH.x,pos.z-SLEIGH.z)<2.2;
const NO=['トナカイ「まだだめです。あと{n}人います」','トナカイ「手ぶらで帰る気ですか？ 僕の残業代は？」','トナカイ「撃たれた？ 知りません。配ってください」','トナカイ「子供の顔、見ましたか？ 見てから言ってください」','トナカイ「はい却下。回れ右」'];
function tryLeave(){if(S.delivered>=4){finish('win');return}S.tries++;R.t=3.2;say(S.tries>=3?'トナカイ「しつこい！」':NO[S.tries===1?0:1+Math.random()*(NO.length-1)|0].replace('{n}',4-S.delivered),3);
  if(S.tries>=3&&S.delivered<4){const d=V(pos.x-SLEIGH.x,0,pos.z-SLEIGH.z).normalize();for(let i=0;i<12;i++){const x=pos.x+d.x*.1,z=pos.z+d.z*.1;if(blocked(x,z,0))break;pos.x=x;pos.z=z}thud(.8);santa.hit();shake=.1}}
function interact(){if(S.down>0||over||S.vault)return;
  if(!S.hide&&!power.off&&nearFuse(sPos())){flipBreaker();return}
  if(S.hide){if(S.hide.type==='closet'){leaveHide();noise(.25,500,.2,'bandpass',1)}return}
  if(nearKey()){S.key=true;keyObj.visible=false;click(.6);say('ラックの鍵を手に入れた。書斎の銃ラックが開けられる。');return}
  {const d=nearDoor();if(d&&!nearLoose()&&!nearKey()){useDoor(d);return}}
  {const c=nearCloset();if(c&&!nearLoose()){enterCloset(c);return}}
  {const o=nearLoose();if(o&&!(S.carry&&nearSleigh())){takeItem(o);return}}
  {const fl=nearFakeLetter();if(fl){triggerFakeLetter(fl);return}}
  if(mission.interact())return;
  if(atRack()&&S.locked&&S.key&&!S.broken){toggleLock();return}
  if(!S.gun){const g=nearGun();if(g){S.gun=g;g.owner='santa';g.onRack=false;if(S.stock===undefined){S.ammo=2;S.reserve=12}else{S.ammo=Math.min(2,S.stock);S.reserve=S.stock-S.ammo}S.reload=0;click(.5);say('ショットガンを手に入れた。クリック（F）：撃つ　R：込める　E：置く');return}}
  if(S.gun&&atRack()&&!S.locked){const g=S.gun;S.gun=null;g.owner=null;S.stock=S.ammo+S.reserve;rackGun(guns.indexOf(g));click(.4);return}
  if(nearLadder()){climbLadder();return}
  const w=nearWindow();if(w){vault(w);return}
  if(nearSleigh()){tryLeave();return}
  if(S.gun){const g=S.gun;S.gun=null;g.owner=null;g.g.position.set(pos.x+Math.sin(S.heading)*.3,S.feet+.03,pos.z+Math.cos(S.heading)*.3);g.g.rotation.set(0,S.heading,Math.PI/2);S.stock=S.ammo+S.reserve;click(.4);return}
  if(S.locked&&atRack())say('ラックには鍵がかかっている。G で開ける。')}
function reload(){if(S.gun&&!S.reload&&S.ammo<2&&S.reserve>0){S.reload=1.5;click(.4)}}
function fire(){if(S.hide||S.down>0||over||S.vault||!S.gun||S.fireCd>0||S.reload||S.rollT!=null)return;if(S.carry||mission.wrapping){if(!S.fireCd||S.fireCd<=0){say('両手がふさがっている。',1.2);S.fireCd=.5}return}if(!S.ammo){click(.5);reload();return}
  S.inv=0;S.ammo--;S.fireCd=.55;S.kick=1;shake=Math.max(shake,.07);boom(.9);
  const dir=V();camera.getWorldDirection(dir);
  const dadP=V(D.pos.x,D.pos.y+(D.jy||0),D.pos.z),dadSt=D.crouch?'crouch':'stand';
  let aim;if(view===2)aim=S.gun.g.position.clone().addScaledVector(fwdOf(yaw+Math.PI),8);
  else{const o=camera.position.clone().addScaledVector(dir,view===0?camD+.3:.3),h=castWorld(o,dir,30),t=rayChar(o,dir,dadP,dadSt,D.heading);aim=t!=null&&(!h||t<h.distance)?o.addScaledVector(dir,t):h?h.point:o.addScaledVector(dir,15)}
  const muz=S.gun.g.localToWorld(V(0,.035,.72));const base=aim.clone().sub(muz).normalize();muzzle(muz,base);
  S.heard=40;const dmg=shoot(muz,base,.045,6,D.hp>0?{p:dadP,st:dadSt,h:D.heading}:null);
  if(dmg&&net){dadM.hit();hitmark.style.opacity=1;ev({e:'shot',n:Math.round(dmg)})}
  else if(dmg&&!D.dead){D.hp=Math.max(0,D.hp-dmg);dadM.hit();hitmark.style.opacity=1;D.sus=1;D.last.copy(sPos());if(D.state!=='arm')D.state=D.gun?'hunt':'arm';D.lost=0;D.goal=null;say(D.hp?'父親「ぐわっ！やったな！」':'父親は気絶した。約30秒で起き上がる。',3)}}
function rayChar(o,d,p,stance,heading){let a,b,r=.28;if(stance==='prone'){const f=fwdOf(heading).multiplyScalar(.72);a=V(p.x,p.y+.18,p.z).sub(f);b=V(p.x,p.y+.18,p.z).add(f);r=.2}else if(stance==='crouch'){a=V(p.x,p.y+.16,p.z);b=V(p.x,p.y+.85,p.z);r=.26}else if(stance==='roll'||stance==='slide'){a=V(p.x,p.y+.15,p.z);b=V(p.x,p.y+.5,p.z);r=.25}else{a=V(p.x,p.y+.2,p.z);b=V(p.x,p.y+1.55,p.z)}
  const ray=new THREE.Ray(o,d),on=V(),sq=ray.distanceSqToSegment(a,b,on);return sq<r*r?on.distanceTo(o):null}
/* 8 pellets; returns total damage to the target */
function shoot(from,dir,spread,per,target){let total=0;
  for(let i=0;i<8;i++){const d=dir.clone().add(V(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(spread*2)).normalize();
    const h=castWorld(from,d,30),t=target?rayChar(from,d,target.p,target.st,target.h):null;
    if(t!=null&&(!h||t<h.distance)){total+=per*clamp(1.4-t/12,.35,1);const p=from.clone().addScaledVector(d,t);if(i%2===0)puff(p,0xf4efe4,.12,.5,V((Math.random()-.5),Math.random(),(Math.random()-.5)),false,2);tracer(from,p)}
    else if(h){tracer(from,h.point);const n=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld):d.clone().negate();if(n.dot(d)>0)n.negate();bulletHole(h.point,n);if(i%2===0)puff(h.point.clone(),0x8a7a68,.07,.6,n.multiplyScalar(.5),false,3)}}
  return total}
addEventListener('keydown',e=>{(dadMode?pk:keys)[e.code]=true;if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(!(isRunning()||force)||e.repeat)return;
  if(dadMode){if(over)return;
    const dslot=['Digit1','Digit2','Digit3'].indexOf(e.code);if(dslot>=0&&dslot<D.bag.length){D.sel=dslot;click(.3)}
    if(e.code==='KeyT')dadUseItem();
    if(e.code==='Space'&&D.onFloor&&!D.crouch&&!(D.stun>0)){D.vy=3.7;D.onFloor=false}
    if(e.code==='KeyV')pview=1-pview;if(e.code==='KeyE')dadUse();if(e.code==='KeyF')dadFire();if(e.code==='KeyR'&&D.gun&&!D.reload&&D.ammo<2){if(D.reserve>0){D.reload=1.8;click(.4)}else say('予備弾がない！',1.4)}return}
  if(over)return;
  if(mission.intro){if(e.code==='KeyE'||e.code==='Space'||e.code==='Enter')mission.endIntro();return}
  if(e.code==='KeyN'){if(power.off){nvg=!nvg;click(.5);say(nvg?'暗視ゴーグル ON':'暗視ゴーグル OFF',1.4)}else say('暗視ゴーグルは停電中に使える。',1.4);return}
  if(e.code==='KeyV')view=(view+1)%3;
  if(S.vault)return;
  if(S.hide){if(e.code==='KeyE')interact();else if((e.code==='KeyZ'||e.code==='Space')&&S.hide.type==='bed')say('ベッドの下では立てない。這って出よう。',1.4);return}
  const slot=['Digit1','Digit2','Digit3'].indexOf(e.code);if(slot>=0&&slot<S.bag.length){S.sel=slot;click(.3)}
  if(e.code==='KeyT')useItem();
  if(S.prone&&(e.code==='Space'||e.code==='KeyZ'||e.code==='KeyC'||e.code==='KeyQ')&&blocked(pos.x,pos.z,S.feet)){say('ここは狭くて立てない。',1.2);return}
  if(e.code==='KeyG')toggleLock();
  if(e.code==='Space'){if(S.prone)S.prone=false;else if(S.onFloor&&S.rollT==null&&S.slideT==null){const q=findHop();if(q)hop(q);else{S.vy=3.7;S.onFloor=false}}}
  if(e.code==='KeyZ'&&S.onFloor&&S.rollT==null){S.prone=!S.prone;S.slideT=null}
  if(e.code==='KeyQ')startRoll();
  if(e.code==='KeyC'){if(S.prone)S.prone=false;else if(S.speed>2.6&&S.cool<=0&&S.onFloor&&!S.vault&&spend(10)){S.slideT=0;S.dir.copy(S.move).normalize();noise(.6,900,.25,'bandpass',1)}}
  if(e.code==='KeyE')interact();if(e.code==='KeyF')fire();if(e.code==='KeyR')reload()});
addEventListener('keyup',e=>(dadMode?pk:keys)[e.code]=false);addEventListener('blur',()=>{for(const o of[keys,pk])for(const k in o)o[k]=false});
const lockHint=el('left:50%;top:42px;transform:translateX(-50%);font-size:12px;letter-spacing:.08em;padding:3px 10px;border-radius:4px;background:#0009;border:1px solid #c9a86a55;display:none','画面をクリックしてカーソルを固定（矢印キーでも操作可）');
const isLocked=()=>document.pointerLockElement===canvas;
function requestLock(){if(over||!isRunning())return;try{const p=canvas.requestPointerLock?.();if(p&&typeof p.catch==='function')p.catch(()=>{})}catch{}}
document.addEventListener('pointerlockchange',()=>{canvas.style.cursor=isLocked()?'none':isRunning()?'crosshair':'';lockHint.style.display=isRunning()&&!over&&!mission.intro&&!isLocked()?'block':'none'});
canvas.addEventListener('mousedown',e=>{if(e.button||!isRunning()||over)return;if(!isLocked()){requestLock();return}(dadMode?dadFire:fire)()});
let sens=1;try{sens=+localStorage.getItem('sn_sens')||1}catch{}
const turnView=(dx,dy)=>{const k=.0023*sens;if(dadMode){pyaw-=dx*k;ppitch=clamp(ppitch-dy*k,-1.3,1.3)}else{yaw-=dx*k;pitch=clamp(pitch-dy*k,-1.45,1.45)}};
/* FPS mouse look while pointer is locked; fallback to arrow keys or drag when unlocked */
addEventListener('mousemove',e=>{if(!isRunning()||over)return;if(isLocked()){turnView(clamp(e.movementX,-400,400),clamp(e.movementY,-400,400))}else if(e.buttons&1&&e.target===canvas){turnView(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200))}});
addEventListener('wheel',e=>{if(!isRunning()||over)return;e.preventDefault();if(!isLocked()){const u=e.deltaMode?30:1;turnView(e.deltaX*u*1.4,e.deltaY*u*1.4)}},{passive:false});

/* ================= Santa: update ================= */
function unstick(p,y,low){if(!blocked(p.x,p.z,y,low))return;for(let r=.05;r<=.8;r+=.05)for(let a=0;a<6.28;a+=.5){const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;if(!blocked(x,z,y,low)){p.x=x;p.z=z;return}}}
function moveSanta(dt){
  const keys=dadMode?botKeys:playerKeys;
  if(over||S.down>0){S.speed=0;return}
  yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*2;pitch=clamp(pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*1.6,-1.45,1.45);
  const f=(keys.KeyW?1:0)-(keys.KeyS?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0),n=Math.hypot(f,s)||1;
  S.move.set((-Math.sin(yaw)*f+Math.cos(yaw)*s)/n,0,(-Math.cos(yaw)*f-Math.sin(yaw)*s)/n);
  S.cool-=dt;S.fireCd-=dt;S.kick*=Math.exp(-dt*9);
  if(S.slow>0)S.slow=Math.max(0,S.slow-dt);
  if(S.trapT>0){S.trapT=Math.max(0,S.trapT-dt);S.speed=0;return}
  if(S.hide?.type==='closet'){S.speed=0;S.stance='stand';S.used+=dt;S.stam=Math.min(100,S.stam+18*dt);yaw=S.hide.c.yaw+clamp(wrap(yaw-S.hide.c.yaw),-.75,.75);pitch=clamp(pitch,-.45,.3);return}
  if(!S.vault&&!dadMode)unstick(pos,S.feet,S.prone);
  S.used+=dt;if(S.used>.6)S.stam=Math.min(100,S.stam+14*dt*(S.prone||keys.KeyC||S.speed<.2?1.3:1));if(S.tired&&S.stam>=25)S.tired=false;
  if(S.vault){const q=S.vault;q.t=Math.min(1,q.t+dt/(q.dur||(q.fall?1.05:.75)));const t=q.t,k=t*t*(3-2*t);
    if(q.ladder){if(t<.72){const u=t/.72;pos.x=q.from.x+(-12.35-q.from.x)*u;pos.z=q.from.z+(LADDER.z-q.from.z)*u;S.jy=(FL+.85)*u}
      else{const u=(t-.72)/.28,s2=u*u*(3-2*u);pos.x=-12.35+(q.x+12.35)*s2;pos.z=LADDER.z+(q.z-LADDER.z)*s2;S.jy=FL+.85*(1-s2)}
      S.speed=0;S.stance='stand';
      if(t>=1){S.vault=null;S.feet=FL;S.jy=0;S.vy=0;S.onFloor=true;S.heard=Math.max(S.heard,4);thud(.35)}return}
    pos.x=q.from.x+(q.x-q.from.x)*k;pos.z=q.from.z+(q.z-q.from.z)*k;
    S.jy=q.fall?(t<.35?q.y+t/.35*.5:(q.y+.5)*(1-((t-.35)/.65)**2)):Math.sin(Math.PI*t)*(q.hop?Math.max(.3,q.hop-.3):.85);S.speed=0;S.stance='stand';
    if(t>=1){S.vault=null;S.jy=0;S.vy=0;S.onFloor=true;S.heard=Math.max(S.heard,q.fall?11:q.hop?4:3);thud(q.fall?1:.35);if(q.fall)shake=.14}return}
  if(S.reload){S.reload-=dt;if(S.reload<=0){const k=Math.min(2-S.ammo,S.reserve);S.ammo+=k;S.reserve-=k;S.reload=0;click(.6)}}
  S.stance=S.rollT!=null?'roll':S.slideT!=null?'slide':S.prone?'prone':keys.KeyC?'crouch':'stand';
  let v=null,dir=S.move;
  if(S.rollT!=null){S.rollT+=dt/.7;v=4.2*(1-.5*S.rollT);dir=S.dir;if(S.rollT>=1){S.rollT=null;S.cool=.35}}
  else if(S.slideT!=null){S.slideT+=dt/.85;v=5.2*(1-S.slideT)+1.2;dir=S.dir;if(S.slideT>=1){S.slideT=null;S.cool=.5}}
  else if(mission.wrapping)S.stance='crouch';
  if(S.boost>0)S.boost=Math.max(0,S.boost-dt);
  if(S.rollT==null&&S.slideT==null&&(f||s)){
    v=S.stance==='prone'?.85:S.stance==='crouch'?1.3:keys.ShiftLeft&&!S.tired?3.9:2.35;
    if(S.boost>0)v*=1.38;
    if(S.slow>0)v*=.55}
  if(keys.ShiftLeft&&!S.tired&&S.stance==='stand'&&S.speed>2.7){S.stam=Math.max(0,S.stam-(S.boost>0?7:13)*dt);S.used=0;if(!S.stam)S.tired=true}
  let moved=0;
  if(v!=null){const dx=dir.x*v*dt,dz=dir.z*v*dt,ox=pos.x,oz=pos.z;
    const low=S.prone;if(dadMode||!blocked(pos.x+dx,pos.z,S.feet,low)){pos.x+=dx;S.feet=floorAt(pos.x,pos.z,S.feet)}if(dadMode||!blocked(pos.x,pos.z+dz,S.feet,low)){pos.z+=dz;S.feet=floorAt(pos.x,pos.z,S.feet)}
    moved=Math.hypot(pos.x-ox,pos.z-oz)/Math.max(dt,1e-4);S.heading=Math.atan2(dir.x,dir.z)}
  S.speed=moved;
  if(!S.onFloor){S.vy-=11*dt;S.jy+=S.vy*dt;if(S.jy<=0){S.jy=0;S.vy=0;S.onFloor=true;S.heard=Math.max(S.heard,5);thud(.25)}}
  /* how far the noise carries this frame */
  if(moved>.2){const r=S.stance==='prone'?.8:S.stance==='crouch'?1.4:S.stance==='roll'||S.stance==='slide'?5.5:moved>2.6?8:4;S.heard=Math.max(S.heard,r)}
}

/* ================= father ================= */
const LINES={get hmm(){return pick(L.hmm)},get see(){return pick(L.see)},get gun(){return pick(L.gun)},get armed(){return pick(L.armed)},get lost(){return pick(L.lost)},get calm(){return pick(L.calm)}};
function goto(p){D.goal=p.clone();D.path=findPath(D.pos,p)}
function follow(dt,speed){if(!D.path.length){D.speed=0;return true}const t=D.path[0];if(D.doorWait>0){D.doorWait-=dt;D.speed=0;return false}
  {const d=doors?.inWay(D.pos,t);if(d){doors.set(d,true);D.doorWait=.55;turn(Math.atan2(d.center.x-D.pos.x,d.center.z-D.pos.z),1,9);D.speed=0;return false}}
  const dx=t.x-D.pos.x,dz=t.z-D.pos.z,d=Math.hypot(dx,dz),step=speed*dt;
  if(d<=Math.max(step,.08)){D.pos.x=t.x;D.pos.z=t.z;D.pos.y=t.y;D.path.shift();return !D.path.length}
  D.pos.x+=dx/d*step;D.pos.z+=dz/d*step;D.pos.y=floorAt(D.pos.x,D.pos.z,D.pos.y);turn(Math.atan2(dx,dz),dt,8);D.speed=speed;return false}
const turn=(h,dt,r)=>{D.heading+=wrap(h-D.heading)*(1-Math.exp(-dt*r))};
/* ---------- hiding: wardrobes and under the beds ---------- */
let closets=[],doors=null;const outPos=V();
const nearDoor=()=>{const f=fwdOf(yaw+Math.PI);return doors?.near(pos.x,pos.z,S.feet,f.x,f.z)};
function useDoor(d){if(d.isOpen&&(doors.occupied(d,{x:pos.x,y:S.feet,z:pos.z})||D.hp>0&&doors.occupied(d,D.pos))){say('何かが挟まって閉まらない。',1.4);return}doors.set(d,!d.isOpen);netDoor(d);S.heard=Math.max(S.heard,3)}
const bedAt=(x,z)=>solids.find(s=>s.bed&&S.feet>s[4]&&S.feet<s[5]&&x>s[0]&&x<s[1]&&z>s[2]&&z<s[3]);
const nearCloset=()=>closets.find(c=>Math.abs(c.f-S.feet)<.3&&Math.hypot(pos.x-c.front.x,pos.z-c.front.z)<.7);
const watched=()=>D.hp>0&&(D.sees||D.seenT<1.2)&&(D.state==='hunt'||D.state==='arm'||D.sus>.5);
function hideIn(h,front){S.hide=h;D.check=null;if(watched()){D.check={p:front.clone()};D.last.copy(front);D.busy=null;goto(front)}D.sees=false;D.frac=0}
function leaveHide(){const h=S.hide;if(!h)return;if(h.type==='closet')h.c.swing(.6);const p=h.type==='closet'?h.c.front:outPos;pos.x=p.x;pos.z=p.z;S.hide=null;S.prone=false;D.check=null}
function enterCloset(c){c.swing(.45);outPos.copy(c.front);S.prone=false;S.rollT=S.slideT=null;pos.x=c.x;pos.z=c.z;yaw=c.yaw;pitch=-.1;S.heading=c.yaw+Math.PI;noise(.25,500,.2,'bandpass',1);hideIn({type:'closet',c},c.front);say('クローゼットに隠れた。（E：出る）',2)}
function updateHide(){
  if(!S.hide||S.hide.type==='bed'){const b=S.prone&&!over&&bedAt(pos.x,pos.z);
    if(b&&!S.hide){hideIn({type:'bed'},outPos);say('ベッドの下に潜った。（這って出る）',2)}
    else if(!b&&S.hide){S.hide=null;D.check=null}
    if(!b&&!bedAt(pos.x,pos.z)&&!blocked(pos.x,pos.z,S.feet))outPos.set(pos.x,S.feet,pos.z)}}
function dragOut(){const t=S.hide.type;if(S.hide.c)S.hide.c.swing(1.8);leaveHide();D.open=null;noise(.5,900,.6,'lowpass',2);thud(1);shake=.12;D.sus=1;D.last.copy(sPos());D.lost=0;D.aim=0;D.fireCd=1.2;D.punch=1.2;D.state=D.gun?'hunt':'arm';if(!D.gun){D.path=[]}say(t==='bed'?'父親「ベッドの下だな！ 出てこい！」':'父親「そこにいるのは分かってるぞ！」',3)}
/* ---------- one-handed vault over anything up to about waist height ---------- */
const HOP=1.15;
function findHop(){const d=S.move.lengthSq()>0?S.move.clone().normalize():fwdOf(yaw+Math.PI),y=S.feet;
  const at=(x,z)=>solids.filter(s=>y+.01>s[4]&&y+.01<s[5]&&x>s[0]&&x<s[1]&&z>s[2]&&z<s[3]);
  let found=null;for(let k=.25;k<=.8&&!found;k+=.05){const q=at(pos.x+d.x*k,pos.z+d.z*k);if(q.length){if(q.some(s=>!(s.h>.25&&s.h<HOP)))return null;found={k,h:Math.max(...q.map(s=>s.h))}}}
  if(!found)return null;let h=found.h;
  for(let k=found.k;k<=2.7;k+=.08){const x=pos.x+d.x*k,z=pos.z+d.z*k,q=at(x,z);if(q.some(s=>!(s.h<HOP))||floorAt(x,z,y)!==y)return null;for(const s of q)h=Math.max(h,s.h);
    if(!q.length&&!blocked(x,z,y))return{x,z,h,d}}
  return null}
function hop(q){if(!spend(8))return;S.vault={t:0,from:pos.clone(),x:q.x,z:q.z,hop:q.h,y:S.feet,dur:.5+.14*Math.hypot(q.x-pos.x,q.z-pos.z)};S.heading=Math.atan2(q.d.x,q.d.z);S.prone=false;S.rollT=S.slideT=null;noise(.3,800,.2,'bandpass',1);S.heard=Math.max(S.heard,4)}
/* ---------- items ---------- */
const itemRoot=new THREE.Group();scene.add(itemRoot);let loose=[],traps=[];
const ammoRoot=new THREE.Group();scene.add(ammoRoot);let ammoBoxes=[];
const dtrapRoot=new THREE.Group();scene.add(dtrapRoot);let dtraps=[],dtrapId=0;
const glow=(o,c)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:c,transparent:true,opacity:.5,depthWrite:false,blending:THREE.AdditiveBlending}));s.scale.setScalar(.22);s.position.y=.22;o.add(s)};
function drop(type,x,y,z){const g=itemModel(type);g.position.set(x,y,z);glow(g,0x9fe8ff);itemRoot.add(g);loose.push({type,g})}
function spawnItems(list){itemRoot.clear();loose=[];traps=[];if(list){for(const [t,x,y,z] of list)drop(t,x,y,z);return}if(!nav)return;
  const cells=nav.cells.filter(c=>{const x=nx_(c),z=nz_(c);return !outside(x,z)&&!(x>7.8&&x<10&&z>-3.2&&z<3)}),types=['bell','cookie','orn','wire','cracker','bell','cookie','orn','wire','cracker'],used=[];
  for(const t of types)for(let i=0;i<60;i++){const c=cells[Math.random()*cells.length|0],p=V(nx_(c),nav.Y[c],nz_(c));if(used.some(q=>q.distanceTo(p)<3.5)||blocked(p.x,p.z,p.y))continue;used.push(p);drop(t,p.x,p.y,p.z);break}}
function spawnAmmo(){ammoRoot.clear();ammoBoxes=[];if(!nav)return;
  const cells=nav.cells.filter(c=>{const x=nx_(c),z=nz_(c);return !outside(x,z)&&!(x>7.8&&x<10&&z>-3.2&&z<3)}),used=[];
  for(let n=0;n<6;n++)for(let i=0;i<60;i++){const c=cells[Math.random()*cells.length|0],p=V(nx_(c),nav.Y[c],nz_(c));
    if(used.some(q=>q.distanceTo(p)<4)||blocked(p.x,p.z,p.y))continue;
    used.push(p);const g=ammoModel();g.position.copy(p);glow(g,0xff8a4a);ammoRoot.add(g);ammoBoxes.push({g,p});break}}
const nearAmmo=()=>ammoBoxes.find(o=>Math.hypot(o.p.x-D.pos.x,o.p.z-D.pos.z)<1.1&&Math.abs(o.p.y-D.pos.y)<.8&&!wallBetween(D.pos.x,D.pos.z,o.p.x,o.p.z,D.pos.y));
const dadAhead=max=>{const f=fwdOf(pyaw+Math.PI);let x=D.pos.x,z=D.pos.z;for(let k=.2;k<=max;k+=.2){const a=D.pos.x+f.x*k,b=D.pos.z+f.z*k;if(floorAt(a,b,D.pos.y)!==D.pos.y||blocked(a,b,D.pos.y))break;x=a;z=b}return V(x,D.pos.y,z)};
function dadUseItem(){if(over||D.stun>0)return;
  if(dadCold()){say('外は寒くて仕掛けられない。',1.6);return}
  const t=D.bag[D.sel];if(!t)return;
  if(t==='fakeletter'){
    const ki=mission.nearKidLetter(D.pos);
    if(ki<0){say('子供部屋の机の手紙の前で使える。',2);return}
    D.bag.splice(D.sel,1);D.sel=Math.max(0,Math.min(D.sel,D.bag.length-1));
    if(net)ev({e:'dtrap',id:++dtrapId,type:'fakeletter',kid:ki,p:[r2(D.pos.x),r2(D.pos.y),r2(D.pos.z)]});
    else mission.swapLetter(ki);
    click(.5);say(`${mission.kidName(ki)}の手紙を偽物にすり替えた！`,2.4);return}
  D.bag.splice(D.sel,1);D.sel=Math.max(0,Math.min(D.sel,D.bag.length-1));
  const p=dadAhead(.95),g=dadItemModel(t);g.position.copy(p);g.rotation.y=D.heading;dtrapRoot.add(g);
  const q={id:++dtrapId,type:t,g,p,yaw:D.heading};dtraps.push(q);
  if(net)ev({e:'dtrap',id:q.id,type:t,p:[r2(p.x),r2(p.y),r2(p.z)],yaw:r2(q.yaw)});
  click(.5);say(`${DAD_ITEMS[t][0]}を仕掛けた。`,1.8)}
const nearFakeLetter=()=>dtraps.find(q=>q.type==='fakeletter'&&Math.hypot(q.p.x-pos.x,q.p.z-pos.z)<1.3&&Math.abs(q.p.y-S.feet)<.8&&!wallBetween(pos.x,pos.z,q.p.x,q.p.z,S.feet));
function triggerFakeLetter(q){const i=dtraps.indexOf(q);if(i>=0){dtrapRoot.remove(q.g);dtraps.splice(i,1)}
  boom(.7);for(let k=0;k<12;k++)puff(V(q.p.x,q.p.y+.25,q.p.z),0xd8cfc0,.18,.9,V((Math.random()-.5)*1.6,.8+Math.random(),(Math.random()-.5)*1.6),false,2.4);
  S.trapT=Math.max(S.trapT,2);shake=Math.max(shake,.12);
  if(net&&!dadMode){ev({e:'dgone',id:q.id,type:'fakeletter',p:[r2(q.p.x),r2(q.p.y),r2(q.p.z)]});say('偽の手紙だった！ 父親の罠だ！',2.6)}
  else if(dadMode){const m=muted;muted=1;map.ping(q.p.x,q.p.z,q.p.y);say('偽手紙が発動した！ サンタの位置が分かった！',2.6);muted=m}
  else say('偽の手紙だった！ 父親の罠だ！',2.6)}
function updateDadTraps(dt){if(over||S.hide||S.vault||S.down>0)return;
  for(let i=dtraps.length-1;i>=0;i--){const q=dtraps[i];
    if(q.type==='fakeletter')continue;
    if(Math.abs(S.feet-q.p.y)>=.8)continue;
    const d=Math.hypot(pos.x-q.p.x,pos.z-q.p.z);
    if(q.type==='caltrop'&&d<.75&&S.speed>.15){
      dtrapRoot.remove(q.g);dtraps.splice(i,1);
      if(dadMode&&!net)shown=true;
      hurt(12);S.slow=Math.max(S.slow,3.5);thud(.7);noise(.25,2200,.45,'bandpass',2);
      if(net&&!dadMode){ev({e:'dgone',id:q.id,type:'caltrop',p:[r2(q.p.x),r2(q.p.y),r2(q.p.z)]});say('まきびしを踏んだ！ 足が遅い！',2.4)}
      else if(dadMode){const m=muted;muted=1;map.ping(q.p.x,q.p.z,q.p.y);say('サンタがまきびしを踏んだ！',2.4);muted=m}
      else say('まきびしを踏んだ！ 足が遅い！',2.4)}
    else if(q.type==='snare'&&d<.7){
      dtrapRoot.remove(q.g);dtraps.splice(i,1);
      S.trapT=Math.max(S.trapT,2.5);thud(1);noise(.2,1200,.6,'bandpass',2);shake=Math.max(shake,.1);
      if(net&&!dadMode){ev({e:'dgone',id:q.id,type:'snare',p:[r2(q.p.x),r2(q.p.y),r2(q.p.z)]});say('足止めトラップに捕まった！',2.4)}
      else if(dadMode){const m=muted;muted=1;map.ping(q.p.x,q.p.z,q.p.y);say('サンタが足止めトラップにかかった！',2.4);muted=m}
      else say('足止めトラップに捕まった！',2.4)}}}
const nearLoose=()=>loose.find(o=>{const p=o.g.position;return Math.hypot(p.x-pos.x,p.z-pos.z)<1&&Math.abs(p.y-S.feet)<.6&&!wallBetween(pos.x,pos.z,p.x,p.z,S.feet)});
function takeItem(o){if(S.bag.length>=3){say('アイテムはもう3つ持っている。（T：使う）',1.6);return}S.bag.push(o.type);S.sel=S.bag.length-1;itemRoot.remove(o.g);loose.splice(loose.indexOf(o),1);click(.6);say(`${ITEMS[o.type][0]}：${ITEMS[o.type][1]}。（T：使う）`,3)}
const ahead=max=>{const f=fwdOf(yaw+Math.PI);let x=pos.x,z=pos.z;for(let k=.2;k<=max;k+=.2){const a=pos.x+f.x*k,b=pos.z+f.z*k;if(floorAt(a,b,S.feet)!==S.feet||blocked(a,b,S.feet))break;x=a;z=b}return V(x,S.feet,z)};
function busy(kind,p,dwell){D.busy={kind,p:p.clone(),dwell,t:14,there:false};D.check=null;D.aim=0;goto(p)}
function stun(t,fall){D.stun=t;D.fall=fall;D.path=[];D.aim=0;D.busy=null;D.sees=false}
function useItem(){if(over||S.down>0||S.vault||S.hide||mission.wrapping)return;const t=S.bag[S.sel];if(!t)return;S.bag.splice(S.sel,1);S.sel=Math.max(0,Math.min(S.sel,S.bag.length-1));S.inv=0;
  const up=D.hp>0&&!dadMode&&!net;
  if(t==='bell'){const p=ahead(5.5),g=itemModel(t);g.position.copy(p);itemRoot.add(g);traps.push({type:t,g,p,t:7,ring:0});netTrap(traps[traps.length-1]);noise(.2,900,.2,'bandpass',1);if(up){busy('bell',p,4);say('父親「ん？ 鈴の音……？」',2.5)}}
  else if(t==='cracker'){const dx=D.pos.x-pos.x,dz=D.pos.z-pos.z,l=Math.hypot(dx,dz),f=fwdOf(yaw+Math.PI);boom(1);S.heard=14;shake=.1;
    for(let i=0;i<30;i++)puff(V(pos.x+f.x*.5,S.feet+1.2,pos.z+f.z*.5),[0xff5a4a,0x5ac878,0x6aa8ff,0xffd860][i%4],.06,1,V(f.x*2+(Math.random()-.5)*1.5,Math.random(),f.z*2+(Math.random()-.5)*1.5),false,1.5);
    if(D.hp>0&&l<3.2&&Math.abs(D.pos.y-S.feet)<1&&(dx*f.x+dz*f.z)/(l||1)>.5&&!wallBetween(pos.x,pos.z,D.pos.x,D.pos.z,S.feet)){if(net)ev({e:'stun',t:2.5});else stun(2.5,false);dadM.hit();say('父親「うおっ！？」',2)}else say('クラッカーは届かなかった。',1.6)}
  else{const p=t==='cookie'?ahead(.6):ahead(t==='wire'?.8:1.2),g=itemModel(t,true);g.position.copy(p);if(t==='wire')g.rotation.y=yaw;itemRoot.add(g);traps.push({type:t,g,p,yaw});netTrap(traps[traps.length-1]);click(.5);say(`${ITEMS[t][0]}を置いた。`,1.4)}}
function updateTraps(dt){for(let i=traps.length-1;i>=0;i--){const q=traps[i];const same=Math.abs(D.pos.y-q.p.y)<.8,dx=D.pos.x-q.p.x,dz=D.pos.z-q.p.z,free=D.hp>0&&!(D.stun>0);let gone=false;
  if(q.type==='bell'){q.t-=dt;q.ring-=dt;if(q.ring<=0){q.ring=.45;const d=Math.hypot(pos.x-q.p.x,pos.z-q.p.z);for(const f of[2100,2640])noise(.3,f,.35/(1+(dadMode?Math.hypot(D.pos.x-q.p.x,D.pos.z-q.p.z):d)*.2),'bandpass',5);if(dadMode)map.ping(q.p.x,q.p.z,q.p.y)}q.g.rotation.z=Math.sin(q.t*30)*.3;gone=q.t<=0}
  else if(q.type==='orn'){if(free&&same&&Math.hypot(dx,dz)<.75&&D.speed>.2){stun(3.5,true);thud(1);noise(.4,2500,.5,'bandpass',2);say('父親「うわああっ！」',2);gone=true}}
  else if(q.type==='wire'){const c=Math.cos(q.yaw),s=Math.sin(q.yaw),u=dx*c-dz*s,w=dx*s+dz*c;if(free&&same&&Math.abs(u)<.8&&Math.abs(w)<.25&&D.speed>.2){stun(3,true);thud(1);say('父親「ぐえっ！ 誰だこんな所に！」',2.5);gone=true}}
  else if(q.type==='cookie'){const d=Math.hypot(dx,dz);if(dadMode){if(free&&same&&d<.9){stun(3,false);say('父親「クッキーか……ひとくちだけ」',2.5);gone=true}}else if(free&&!D.busy&&!q.eaten&&same&&d<6&&(d<1.4||canSee(V(D.pos.x,D.pos.y+1.66,D.pos.z),V(q.p.x,q.p.y+.15,q.p.z)))){busy('cookie',q.p,6);D.busy.trap=q;say('父親「……クッキー？」',2)}gone=gone||!!q.eaten}
  if(gone){if(net)ev({e:'gone',id:q.id});itemRoot.remove(q.g);traps.splice(i,1)}}}
function updateBusy(dt){const b=D.busy;b.t-=dt;
  if(!b.there){const d=Math.hypot(D.pos.x-b.p.x,D.pos.z-b.p.z);if(d<.75||!D.path.length){b.there=true;D.path=[];if(b.kind==='cookie')say('父親「……うまいな、これ」',2.5)}else follow(dt,2.3)}
  else{b.dwell-=dt;D.look+=dt;turn(b.kind==='cookie'?Math.atan2(b.p.x-D.pos.x,b.p.z-D.pos.z):D.heading+Math.sin(D.look*3)*1.6,dt,3)}
  if(b.dwell<=0||b.t<=0){if(b.trap)b.trap.eaten=true;D.busy=null;D.state='patrol';D.sus=.3;D.wait=1;D.path=[]}}
/* ================= playing as the father, against a computer Santa ================= */
/* anything the bot does is heard from a distance and never written on screen */
const asSanta=fn=>{const m=muted;muted=Math.min(.95,1/(1+Math.hypot(pos.x-D.pos.x,pos.z-D.pos.z,(S.feet-D.pos.y)*2)*.4));try{return fn()}finally{muted=m}};
const gauge=el('left:50%;top:70px;transform:translateX(-50%);width:260px;text-align:center;font-size:12px;display:none','<div>サンタ HP <span></span></div><div style="height:12px;border:1px solid #fff9;background:#0009"><i style="display:block;height:100%;background:#d8483c"></i></div>');
let shown=false,pingT=0;
const dadCold=()=>outside(D.pos.x,D.pos.z);
function dadFire(){if(over||D.stun>0||D.fireCd>0)return;
  if(dadCold()){D.fireCd=.4;click(.3);say('外は寒すぎる！ 外では攻撃できない。',1.8);return}
  const f=fwdOf(pyaw+Math.PI);
  if(!D.gun){D.fireCd=.9;D.punch=.25;noise(.12,500,.2,'bandpass',1);const dx=pos.x-D.pos.x,dz=pos.z-D.pos.z,l=Math.hypot(dx,dz);
    if(!S.hide&&l<1.45&&Math.abs(S.feet-D.pos.y)<1&&(dx*f.x+dz*f.z)/(l||1)>.45){thud(1);shown=true;hitmark.style.opacity=1;hurt(20)}return}
  if(D.reload)return;if(!D.ammo){click(.5);if(D.reserve>0)D.reload=1.8;else say('弾切れ！',1.4);return}
  D.ammo--;D.fireCd=.55;D.kick=1;shake=.07;boom(.9);
  const dir=V();camera.getWorldDirection(dir);const o=camera.position.clone().addScaledVector(dir,pview===0?camD+.3:.3),target=S.hide||S.inv>0||S.down>0?null:{p:sPos(),st:S.stance==='slide'?'roll':S.stance,h:S.heading};
  const h=castWorld(o,dir,30),t=target?rayChar(o,dir,target.p,target.st,target.h):null,aim=t!=null&&(!h||t<h.distance)?o.addScaledVector(dir,t):h?h.point:o.addScaledVector(dir,15);
  const muz=D.gun.g.localToWorld(V(0,.035,.72)),base=aim.clone().sub(muz).normalize();muzzle(muz,base);
  const dmg=shoot(muz,base,.045,6,target);if(dmg){shown=true;hitmark.style.opacity=1;hurt(dmg)}
  bot.state.threat.copy(D.pos);bot.state.flee=5;bot.state.lost=0}
const dadRack=()=>!D.gun&&D.pos.y<1&&D.pos.z>-.95&&D.pos.distanceTo(V(-9.8,0,-.4))<1.3;
const dadCloset=()=>{const f=fwdOf(pyaw+Math.PI);return closets.find(c=>Math.abs(c.f-D.pos.y)<.3&&Math.hypot(D.pos.x-c.front.x,D.pos.z-c.front.z)<.9&&(c.x-D.pos.x)*f.x+(c.z-D.pos.z)*f.z>0)};
const dadDoor=()=>{const f=fwdOf(pyaw+Math.PI);return doors.near(D.pos.x,D.pos.z,D.pos.y,f.x,f.z)};
function dadUse(){if(over||D.stun>0)return;
  if(power.off&&nearFuse(D.pos)){setPower(false);say('父親「よし、点いた」',1.6);return}
  const ab=nearAmmo();if(ab){ammoRoot.remove(ab.g);ammoBoxes.splice(ammoBoxes.indexOf(ab),1);D.reserve+=4;if(D.stock!==undefined)D.stock+=4;click(.6);say('ショットガンの弾を拾った（+4発）',2);return}
  if(dadRack()){const g=guns.find(g=>!g.owner);if(g){D.gun=g;g.owner='dad';g.onRack=false;if(D.stock===undefined){D.ammo=2;D.reserve=Math.max(10,D.reserve)}else{D.ammo=Math.min(2,D.stock);D.reserve=D.stock-D.ammo}D.reload=0;D.rackT=.8;click(.8);say('ショットガンを取った。クリック：撃つ　R：込める',3);return}}
  const c=dadCloset();if(c){noise(.4,600,.4,'bandpass',2);c.swing(1.5);if(net)ev({e:'closet',i:closets.indexOf(c)});if(S.hide&&S.hide.c===c){leaveHide();thud(1);shake=.1;shown=true;bot.state.flee=5;bot.state.hideCd=15;bot.state.threat.copy(D.pos);bot.state.key='';say('父親「見つけたぞ！」',2)}else say('父親「……誰もいないか」',1.5);return}
  const d=dadDoor();if(d){if(d.isOpen&&(doors.occupied(d,D.pos)||!S.hide&&doors.occupied(d,sPos()))){say('何かが挟まって閉まらない。',1.2);return}doors.set(d,!d.isOpen);netDoor(d)}}
function movePlayerDad(dt){
  D.fireCd-=dt;D.punch-=dt;D.rackT-=dt;D.kick=(D.kick||0)*Math.exp(-dt*9);
  if(D.reload){D.reload-=dt;if(D.reload<=0){const k=Math.min(2-D.ammo,D.reserve);D.ammo+=k;D.reserve-=k;D.reload=0;click(.4)}}
  D.speed=0;
  if(!D.onFloor){D.vy-=11*dt;D.jy+=D.vy*dt;if(D.jy<=0){D.jy=0;D.vy=0;D.onFloor=true;thud(.25)}}
  if(D.stun>0){D.crouch=false;D.stun-=dt;if(D.fall)D.dead=D.stun>.5?Math.min(1,D.dead+dt*4):Math.max(0,D.stun*2);if(D.stun<=0){D.dead=0;if(net&&D.hp<=0)D.hp=100}return}
  if(over){D.crouch=false;return}
  D.crouch=!!pk.KeyC&&D.onFloor;
  unstick(D.pos,D.pos.y);
  pyaw+=((pk.ArrowLeft?1:0)-(pk.ArrowRight?1:0))*dt*2;ppitch=clamp(ppitch+((pk.ArrowUp?1:0)-(pk.ArrowDown?1:0))*dt*1.6,-1.3,1.3);D.heading=pyaw+Math.PI;
  const f=(pk.KeyW?1:0)-(pk.KeyS?1:0),s=(pk.KeyD?1:0)-(pk.KeyA?1:0),n=Math.hypot(f,s);
  D.used+=dt;if(D.used>.6)D.stam=Math.min(100,D.stam+16*dt);if(D.tired&&D.stam>=25)D.tired=false;
  if(!n)return;
  const run=pk.ShiftLeft&&!D.tired&&!D.crouch;if(run){D.stam=Math.max(0,D.stam-13*dt);D.used=0;if(!D.stam)D.tired=true}
  const v=D.crouch?1.25:run?3.65:2.1,dx=(-Math.sin(pyaw)*f+Math.cos(pyaw)*s)/n*v*dt,dz=(-Math.cos(pyaw)*f-Math.sin(pyaw)*s)/n*v*dt,ox=D.pos.x,oz=D.pos.z;
  if(!blocked(D.pos.x+dx,D.pos.z,D.pos.y)){D.pos.x+=dx;D.pos.y=floorAt(D.pos.x,D.pos.z,D.pos.y)}if(!blocked(D.pos.x,D.pos.z+dz,D.pos.y)){D.pos.z+=dz;D.pos.y=floorAt(D.pos.x,D.pos.z,D.pos.y)}
  D.speed=Math.hypot(D.pos.x-ox,D.pos.z-oz)/Math.max(dt,1e-4);D.step+=dt*D.speed;if(D.step>.75){D.step=0;thud(run?.3:D.crouch?.08:.15)}}
/* loud things Santa does show up on the father's map for a moment */
function hearSanta(dt){pingT-=dt;if(S.heard>=5&&pingT<=0&&Math.hypot(pos.x-D.pos.x,pos.z-D.pos.z)<S.heard*2.2){map.ping(pos.x,pos.z,S.feet);pingT=1.6}S.heard=0}
function dadCamera(dt){const cp=Math.cos(ppitch),dir=V(-Math.sin(pyaw)*cp,Math.sin(ppitch),-Math.cos(pyaw)*cp),base=D.pos.y+(D.jy||0),eye=D.stun>0&&D.fall?.5:D.crouch?1.14:1.7;
  if(pview===1){camera.position.set(D.pos.x-Math.sin(pyaw)*.12,base+eye,D.pos.z-Math.cos(pyaw)*.12);camD=0}
  else{const tgt=V(D.pos.x,base+(D.crouch?1.08:1.55),D.pos.z),want=D.gun?1.8:2.3,side=D.gun?.5:.32,rx=Math.cos(pyaw),rz=-Math.sin(pyaw);let ok=0;
    for(let d=.1;d<=want;d+=.07){const sd=side*Math.min(1,d/.6);if(!camClear(tgt.x-dir.x*d+rx*sd,tgt.y-dir.y*d,tgt.z-dir.z*d+rz*sd,D.pos.y))break;ok=d}
    camD=ok<camD?ok:camD+(ok-camD)*(1-Math.exp(-dt*6));const sd=side*Math.min(1,camD/.6);camera.position.set(tgt.x-dir.x*camD+rx*sd,clamp(tgt.y-dir.y*camD,base+.3,base+3),tgt.z-dir.z*camD+rz*sd)}
  camera.rotation.set(ppitch,pyaw,0,'YXZ');dadM.setFirst(pview===1||camD<.45);
  if(shake>.001){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake*=Math.exp(-dt*9)}
  camera.updateMatrixWorld(true)}
function dadStart(){mission.endIntro();D.pos.set(-4,FL,-3.5);D.heading=Math.PI/2;pyaw=D.heading-Math.PI;ppitch=-.1;camD=2;say('父親「下で物音がした……。サンタを3回倒せ！」',5)}
function dadHud(dt){
  vig.style.opacity=0;peek.style.display='none';for(const d of[hpS.d,hpD.d,keyEl,senseEl])d.style.visibility='hidden';
  slots.style.visibility='';
  const cold=!over&&dadCold();coldEl.style.opacity=cold?1:0;
  if(cold&&!wasCold)say('父親「さ、寒い……！ 外では手がかじかんで攻撃できない！」',2.6);
  wasCold=cold;
  hpT.set(D.stam);hpT.d.querySelector('i').style.background=D.tired?'#d8803c':'#5fb0d8';
  gauge.style.display=shown&&!over?'block':'none';gauge.querySelector('i').style.width=clamp(S.hp,0,100)+'%';gauge.querySelector('span').textContent=Math.ceil(S.hp);
  {const hk='d'+S.hearts+':'+S.delivered;if(heartsEl.dataset.k!==hk){heartsEl.dataset.k=hk;heartsEl.innerHTML='<div style="font-size:12px;letter-spacing:0;text-align:right">サンタの残り　配達 '+S.delivered+'/4</div>'+[0,1,2].map(i=>`<span style="color:${i<S.hearts?'#e8463c':'#3a4152'}">♥</span>`).join('')}}
  const vt=(pview?'一人称':'三人称')+'　V：切り替え';if(viewEl.textContent!==vt)viewEl.textContent=vt;
  const at=cold?'寒くて攻撃できない（室内へ）':D.gun?(D.reload?'込めています…':D.ammo||D.reserve?`弾 ${D.ammo} / ${D.reserve}`:'弾切れ'):'素手（銃は書斎）';if(ammoEl.textContent!==at)ammoEl.textContent=at;
  cross.style.display=over||cold?'none':'';
  {const h='d'+D.bag.join()+D.sel;if(slots.dataset.k!==h){slots.dataset.k=h;slots.innerHTML=[0,1,2].map(i=>`<div style="width:84px;height:44px;border:${i===D.sel&&D.bag[i]?'2px solid #ffd860':'1px solid #ddd6'};background:#0009;border-radius:6px;font-size:11px;text-align:center;line-height:1.25;display:flex;flex-direction:column;justify-content:center"><b style="opacity:.6">${i+1}</b>${D.bag[i]?DAD_ITEMS[D.bag[i]][0]:''}</div>`).join('')}}
  {const dd=dadDoor(),flk=D.bag[D.sel]==='fakeletter'?mission.nearKidLetter(D.pos):-1,dp=over?'':power.off&&nearFuse(D.pos)?'E：ブレーカーを戻す':flk>=0?`T：${mission.kidName(flk)}の手紙を偽手紙にすり替える`:nearAmmo()?'E：弾薬を拾う（+4発）':dadRack()&&guns.some(g=>!g.owner)?'E：ショットガンを取る':dadCloset()?'E：クローゼットを開ける':dd?(dd.isOpen?'E：ドアを閉める':'E：ドアを開ける'):'';if(promptEl.textContent!==dp)promptEl.textContent=dp}
  map.draw(dt,{x:D.pos.x,z:D.pos.z,y:D.pos.y,heading:D.heading,kids:mission.test.KIDS.map(k=>({x:k.x,z:k.z,name:k.name,done:k.done,read:true}))})}
function setDad(v){dadMode=v;wasCold=false;coldEl.style.opacity=0;mission.quiet(v);gauge.style.display='none';muted=1;dadM.setFirst(false);
  if(!v){for(const d of[hpS.d,hpD.d,keyEl,slots,senseEl])d.style.visibility=''}}
/* ---------- hearts, safe respawn, checkpoint ---------- */
const RESPAWN=[[0,7.5,0],[-14,0,0],[-5,-13,0],[18,0,0],[13,3.5,0],[-8,-8,0],[14,-9,0],[-10,0,1],[13,0,1],[10.5,-8,1],[-8,-9,1]].map(([x,z,l])=>V(x,l*FL,z));
function hurt(n){if(S.inv>0||S.down>0||over)return;if(net&&dadMode){ev({e:'hurt',n});santa.hit();return}mission.cancelWrap();if(S.hide)leaveHide();S.hp=Math.max(0,S.hp-n);santa.hit();vigA=1;shake=Math.max(shake,.1);if(S.hp){S.boost=2;return}
  S.hearts--;if(dadMode){const m=muted;muted=1;say(`${pick(L.down)}（${3-S.hearts}/3）`,3);muted=m}S.hide=null;S.vault=null;S.jy=0;S.vy=0;S.onFloor=true;S.prone=false;S.rollT=S.slideT=null;S.reload=0;thud(1);
  if(S.hearts<=0){gameOver('caught');return}S.down=3.2;if(!dadMode)say(pick(L.santaDown),3)}
function respawn(){const eye=V(D.pos.x,D.pos.y+1.66,D.pos.z);let best=null,bs=-1e9;
  for(const p of RESPAWN){if(blocked(p.x,p.z,p.y))continue;const seen=canSee(eye,V(p.x,p.y+1.2,p.z)),score=Math.hypot(p.x-D.pos.x,p.z-D.pos.z)+Math.abs(p.y-D.pos.y)*3-(seen?1000:0);if(score>bs){bs=score;best=p}}
  pos.x=best.x;pos.z=best.z;S.feet=best.y;S.hp=100;S.stam=100;S.tired=false;S.dead=0;S.inv=3;S.down=0;S.boost=0;S.slow=0;S.trapT=0;camD=2.3;
  Object.assign(D,{open:null,busy:null,check:null,stun:0,dead:0,sus:0,path:[],sees:false,frac:0,aim:0,lost:0,wait:8,state:'patrol'});D.last.copy(D.pos);bot?.reset();
  if(!dadMode)say('復活した。3秒間は気づかれない（撃つと解除）。',4)}
const snapshot=()=>({spots:S.spots,clock:S.clock,delivered:S.delivered,key:S.key,keyAt:keyObj.position.toArray(),locked:S.locked,broken:S.broken,gun:S.gun?guns.indexOf(S.gun):-1,ammo:S.ammo,reserve:S.reserve,stock:S.stock,mission:mission.save(),bag:[...S.bag],loose:loose.map(o=>[o.type,...o.g.position.toArray()])});
function loadSave(){if(!save)return false;setDad(false);const d=save;reset(true);if(d.loose){spawnItems(d.loose);S.bag=[...d.bag]}mission.load(d.mission);
  S.clock=Math.min(d.clock+NIGHT/14,NIGHT-120);S.delivered=d.delivered;S.spots=d.spots||0;S.continued=true;S.key=d.key;keyObj.position.fromArray(d.keyAt);keyObj.visible=!d.key;keyLight.position.set(d.keyAt[0],d.keyAt[1]+.15,d.keyAt[2]);
  S.locked=d.locked;S.broken=d.broken;S.stock=d.stock;if(d.gun>=0){S.gun=guns[d.gun];S.gun.owner='santa';S.gun.onRack=false;S.ammo=d.ammo;S.reserve=d.reserve}
  pos.set(.2,1.62,7.6);yaw=Math.PI;pitch=-.12;S.heading=0;S.inv=3;S.wake=0;Object.assign(D,{wait:6});say('最後の配達時点から再開。時計が30分進んだ。',4);return true}
/* ---------- game over: tied up in Christmas lights ---------- */
const wraps=new THREE.Group();scene.add(wraps);wraps.visible=false;
{const cord=new THREE.MeshStandardMaterial({color:0x14351c,roughness:.6}),col=[0xff4040,0x40e070,0x50a0ff,0xffd040];for(let i=0;i<6;i++){const ring=new THREE.Group();ring.add(new THREE.Mesh(new THREE.TorusGeometry(1,.035,8,48),cord));
  for(let j=0;j<9;j++){const b=new THREE.Mesh(new THREE.SphereGeometry(.075,8,8),new THREE.MeshBasicMaterial({color:new THREE.Color(col[(i+j)%4]).multiplyScalar(2)}));const a=j/9*6.283+i;b.position.set(Math.cos(a)*1.04,Math.sin(a)*1.04,0);ring.add(b)}wraps.add(ring)}}
function gameOver(reason){netEnd(reason);leaveHide();D.busy=null;D.stun=0;over='lose';S.finale={t:0,reason,said:0,script:reason==='dawn'?[[.1,'チュンチュン……朝が来た。']]:[[.4,pick(L.caught1)],[2.3,pick(L.caughtSanta)],[4.2,pick(L.caught2)],[6.2,pick(L.caughtDeer)]]};S.down=0;mission.cancelWrap();document.exitPointerLock?.();
  let bestA=0,bestD=1.6,best=0;for(let a=0;a<6.28;a+=.4){let d=.6;while(d<2.6&&camClear(pos.x+Math.sin(a)*d,S.feet+1.5,pos.z+Math.cos(a)*d,S.feet))d+=.1;const seen=canSee(V(pos.x+Math.sin(a)*(d-.2),S.feet+1.55,pos.z+Math.cos(a)*(d-.2)),V(pos.x,S.feet+.45,pos.z));const sc=d+(seen?10:0);if(sc>best){best=sc;bestD=d;bestA=a}}
  S.finale.a=bestA;S.finale.d=Math.max(1,bestD-.2);
  if(reason!=='caught')return;
  /* the father and the reindeer stand on the far side of Santa from the camera */
  const spot=(want,avoid)=>{for(const da of[0,.35,-.35,.7,-.7,1.05,-1.05,1.6,-1.6])for(const d of[1.15,.9,1.5]){const a=bestA+want+da,x=pos.x+Math.sin(a)*d,z=pos.z+Math.cos(a)*d;if(!blocked(x,z,S.feet)&&!(avoid&&Math.hypot(x-avoid.x,z-avoid.z)<.8))return{x,z}}return{x:pos.x,z:pos.z}};
  const f=spot(2.35);D.pos.set(f.x,S.feet,f.z);D.heading=Math.atan2(pos.x-f.x,pos.z-f.z);D.hp=100;D.dead=0;D.path=[];
  const q=spot(-2.35,f);R.x=q.x;R.z=q.z;R.heading=Math.atan2(pos.x-q.x,pos.z-q.z)}
const elapsed=()=>net?S.clock:Math.max(S.clock,S.real);
const stats=()=>({net:!!net,time:elapsed(),continued:S.continued,clock:S.clock,night:NIGHT,delivered:S.delivered,hearts:S.hearts,spots:S.spots});
function finaleStep(dt){const f=S.finale;f.t+=dt;for(const [at,txt] of f.script)if(f.t>=at&&f.said<at){f.said=at;say(txt,2.2);click(.4)}
  if(f.t>(f.reason==='dawn'?1.6:8.4)&&!f.done){f.done=true;say('',0);onOver?.(f.reason,!!save,dadMode,stats())}}
function finaleView(){const f=S.finale,a=f.a+Math.sin(f.t*.3)*.25,d=f.d;
  camera.position.set(pos.x+Math.sin(a)*d,S.feet+(f.reason==='caught'?1.55:1.7),pos.z+Math.cos(a)*d);camera.lookAt(pos.x,S.feet+(f.reason==='caught'?.45:1),pos.z);
  if(f.reason==='caught'&&f.t>4){const k=Math.min(1,(f.t-4)/.5);camera.position.lerp(V(pos.x+Math.sin(a)*d*.75,S.feet+1.3,pos.z+Math.cos(a)*d*.75),k);camera.lookAt(V(pos.x,S.feet+.45,pos.z).lerp(V((pos.x+D.pos.x)/2,S.feet+1.15,(pos.z+D.pos.z)/2),k))}
  camera.updateMatrixWorld(true);
  if(f.reason!=='caught')return;wraps.visible=true;const bone=n=>santa.root.getObjectByName(n).getWorldPosition(V()),feet=bone('foot_l').add(bone('foot_r')).multiplyScalar(.5),knee=bone('calf_l').add(bone('calf_r')).multiplyScalar(.5),hip=bone('pelvis'),chest=bone('spine_03');
  const pts=[[feet,knee,.3,.17],[knee,hip,.1,.22],[knee,hip,.65,.27],[hip,chest,.1,.4],[hip,chest,.55,.42],[hip,chest,1,.38]];
  wraps.children.forEach((ring,i)=>{const [p,q,k,rad]=pts[i];ring.visible=f.t>.6+i*.45;ring.position.copy(p).lerp(q,k);ring.lookAt(ring.position.clone().add(q.clone().sub(p)));ring.scale.setScalar(rad)})}
function sense(dt){
  if(S.inv>0||S.down>0){D.sees=false;D.frac=0;S.heard=0;D.sus=0;return}
  D.senseT-=dt;D.openCd-=dt;const sp=sPos(),eye=V(D.pos.x,D.pos.y+1.66,D.pos.z),dist=eye.distanceTo(V(sp.x,sp.y+.8,sp.z));
  D.seenT=D.sees?0:D.seenT+dt;
  if(S.hide){D.sees=false;D.frac=0;S.heard=0;if(D.state!=='hunt'&&D.state!=='arm')D.sus=Math.max(0,D.sus-dt*.18);return}
  if(D.busy){if(dist<2.6&&Math.abs(wrap(Math.atan2(sp.x-D.pos.x,sp.z-D.pos.z)-D.heading))<1&&canSee(eye,V(sp.x,sp.y+(S.prone?.3:1),sp.z))){D.busy=null}else{D.sees=false;D.frac=0;S.heard=0;return}}
  if(D.senseT<=0){D.senseT=.1;let frac=0;const st=S.stance;
    const ang=Math.abs(wrap(Math.atan2(sp.x-D.pos.x,sp.z-D.pos.z)-D.heading)),half=D.state==='hunt'||D.state==='arm'?1.25:.96;
    if(ang<half&&dist<12&&(!power.off||dist<3||ang<.42&&dist<10)){const hs=st==='prone'?[.4,.3,.2]:st==='crouch'?[1.15,.8,.45]:st==='stand'?[1.65,1.15,.6]:[.8,.55,.3];
      for(const h of hs)if(canSee(eye,V(sp.x,sp.y+h,sp.z)))frac+=1/3}
    D.frac=frac}
  D.sees=D.frac>0;
  const mult={stand:S.speed>2.6?1.6:1,crouch:.45,prone:.22,roll:1.3,slide:1.3}[S.stance];
  const hunting=D.state==='hunt'||D.state==='arm';
  if(D.sees)D.sus+=dt*D.frac*mult*clamp(2.2-dist/4.5,.2,2)*(dist<1.5?2.5:1)*1.1;else if(!hunting)D.sus-=dt*.18;
  /* hearing */
  const hear=S.heard*((sp.y>FL/2)!==(D.pos.y>FL/2)?.6:1);S.heard=0;
  if(hear&&Math.hypot(sp.x-D.pos.x,sp.z-D.pos.z)<hear){
    if(hunting){D.last.copy(sp);if(!D.sees)D.lost=0}
    else if(D.state!=='look'||D.goal?.distanceTo(sp)>2){D.sus=Math.min(.75,D.sus+.3);if(D.state!=='look'){say(LINES.hmm);D.state='look'}D.last.copy(sp);goto(sp);D.wait=3}}
  D.sus=clamp(D.sus,0,1);
  if(D.sees&&hunting){D.last.copy(sp);D.lost=0}
  if(D.sus>=1&&!hunting){S.spots++;D.last.copy(sp);if(D.gun){D.state='hunt';say(LINES.see)}else{D.state='arm';say(LINES.see+' '+LINES.gun,3.5);const i=guns.findIndex(g=>!g.owner);D.target=i;goto(RACKPT)}D.lost=0}
}
function alarm(angryKid){const sp=sPos();if(net&&!dadMode){ev({e:'alarm',kid:angryKid||'',p:[r2(sp.x),r2(sp.y),r2(sp.z)]});return}if(dadMode){const m=muted;muted=1;say(angryKid?`父親「${angryKid}が怒っている！『サンタがここにいる』と言っているぞ！」`:'父親「子供の声だ！」',3);muted=m;map.ping(sp.x,sp.z,sp.y);return}D.last.copy(sp);if(D.hp<=0)return;if(angryKid){D.sus=1;if(D.state!=='arm')D.state=D.gun?'hunt':'arm';D.lost=0;goto(sp);say(`父親「${angryKid}の声だ！ そこにいるんだな！」`,3);return}if(D.state==='hunt'||D.state==='arm'){D.lost=0;return}D.sus=Math.max(D.sus,.75);D.state='look';goto(sp);D.wait=4;say('父親「子供の声だ！」',2)}
function peekInto(c){D.open={c,t:0};D.openCd=7;goto(c.front)}
function maybeOpen(chance){if(D.open||D.openCd>0||Math.random()>chance)return false;
  const c=closets.filter(c=>Math.abs(c.f-D.last.y)<.5&&c.front.distanceTo(D.last)<6).sort((a,b)=>a.front.distanceTo(D.last)-b.front.distanceTo(D.last))[0];
  if(!c){return false}peekInto(c);return true}
/* true while he is busy with a wardrobe */
function updateOpen(dt){const o=D.open;if(D.sees){D.open=null;return false}
  if(Math.hypot(D.pos.x-o.c.front.x,D.pos.z-o.c.front.z)>.5||Math.abs(D.pos.y-o.c.f)>.5){if(!D.path.length){goto(o.c.front);if(!D.path.length){D.open=null;return false}}follow(dt,2.4);return true}
  D.path=[];D.speed=0;turn(Math.atan2(o.c.x-D.pos.x,o.c.z-D.pos.z),dt,9);const b=o.t;o.t+=dt;
  if(!b){say(pick(L.open),1.6)}
  if(b<.5&&o.t>=.5){o.c.swing(1.4);noise(.4,600,.5,'bandpass',2)}
  if(o.t>=.9&&S.hide?.c===o.c){dragOut();return true}
  if(o.t>2){D.open=null;D.lost+=2;say(pick(L.empty),1.4)}
  return true}
function updateDad(dt){
  if(D.hp<=0){D.dead=Math.min(1,D.dead+dt*1.6);D.speed=0;if(D.gun){D.stock=D.ammo+D.reserve;D.gun.g.position.set(D.pos.x,D.pos.y+.05,D.pos.z);D.gun.g.rotation.set(0,D.heading,Math.PI/2);D.gun.owner=null;D.gun=null}
    D.down+=dt;if(D.down>30){D.hp=100;D.dead=0;D.down=0;D.state='patrol';D.sus=0;D.wait=2;D.path=[];say('父親「……いててて。まだ終わってないぞ」',3)}return}
  if(D.stun>0){D.stun-=dt;D.speed=0;D.sees=false;if(D.fall)D.dead=D.stun>.5?Math.min(1,D.dead+dt*4):Math.max(0,D.stun*2);
    if(D.stun<=0){D.dead=0;D.sus=Math.max(D.sus,.75);D.fireCd=Math.max(D.fireCd,.8);D.punch=.8;if(D.state==='patrol'){D.state='look';D.wait=3}}return}
  if(S.wake>0&&!over){S.wake-=dt;if(S.wake<=0&&D.state==='patrol'){D.state='look';D.last.set(.5,0,-1.2);goto(D.last);D.wait=4;say('父親「下を見てくるか……」',2.5)}}
  if(!over)sense(dt);D.speed=0;D.fireCd-=dt;D.punch-=dt;
  const sp=sPos(),dist=Math.hypot(sp.x-D.pos.x,sp.z-D.pos.z),same=Math.abs(sp.y-D.pos.y)<1.4;
  if(D.check&&!over){const p=D.check.p;if(Math.hypot(D.pos.x-p.x,D.pos.z-p.z)<.9&&Math.abs(D.pos.y-p.y)<.6){D.check=null;if(S.hide)dragOut();return}
    if(!D.path.length&&D.state!=='arm'){goto(p);if(!D.path.length)D.check=null}}
  if(over){D.aim=0;D.path=[]}
  else if(D.busy){updateBusy(dt);if(D.speed){D.step+=dt*D.speed;if(D.step>.75){D.step=0;thud(clamp(.55/(1+dist*dist*.06),0,.5)*(same?1:.45))}}return}
  else if(D.check&&D.state!=='arm')follow(dt,3.1);
  else if(D.open&&D.state!=='arm'&&updateOpen(dt)){if(D.speed){D.step+=dt*D.speed;if(D.step>.75){D.step=0;thud(clamp(.55/(1+dist*dist*.06),0,.5)*(same?1:.45))}}return}
  else if(power.off&&!(D.state==='hunt'&&D.sees)&&D.state!=='arm'&&updateFix(dt)){}
  else if(D.state==='patrol'){if(D.path.length)follow(dt,1.6);else{D.wait-=dt;D.look+=dt;turn(D.heading+Math.sin(D.look*1.4)*1.2,dt,1.6);if(D.wait<=0){goto(PATROL[Math.random()*PATROL.length|0]);D.wait=2+Math.random()*2.5}}}
  else if(D.state==='look'){if(D.path.length)follow(dt,2.4);else{if(D.wait>2.9&&maybeOpen(.35))D.wait=2.5;D.wait-=dt;D.look+=dt;turn(D.heading+Math.sin(D.look*2.2)*1.6,dt,2);if(D.wait<=0){D.state='patrol';D.wait=1;say(LINES.calm)}}}
  else if(D.state==='arm'){
    if(D.gun){D.state='hunt'}
    else if(follow(dt,3.4)){let i=guns.findIndex(g=>!g.owner&&g.g.position.distanceTo(D.pos.clone().add(V(0,1,0)))<2);
      if(i>=0&&guns[i].onRack&&S.locked&&D.bash<6){const b=D.bash;D.bash+=dt;turn(Math.PI,dt,8);if(!b)say('父親「鍵はどこだ……これか？ いや違う」',3);if((b|0)!==(D.bash|0)){click(.6);map.ping(D.pos.x,D.pos.z,D.pos.y)}}
      else if(i>=0){if(guns[i].onRack&&S.locked){D.bash=0;click(.9);say('父親はラックに鍵をかけ直した。',1.8)}D.gun=guns[i];D.gun.owner='dad';guns[i].onRack=false;if(D.stock===undefined){D.ammo=2;D.reserve=10}else{D.ammo=Math.min(2,D.stock);D.reserve=D.stock-D.ammo}D.state='hunt';D.fireCd=1;say(LINES.armed);click(.5);goto(D.last)}
      else{const g=guns.find(g=>!g.owner);if(g){const p=g.g.position;goto(p.y<FL/2&&p.distanceTo(V(-9.9,1.5,-.82))<.8?RACKPT:V(p.x,p.y>FL/2?FL:0,p.z))}else D.state='hunt'}}}
  else if(D.state==='hunt'){
    const canShoot=!dadCold()&&D.gun&&(D.ammo>0||D.reserve>0)&&D.sees&&dist<9;
    if(canShoot&&dist<6){D.path=[];turn(Math.atan2(sp.x-D.pos.x,sp.z-D.pos.z),dt,6)}
    else{D.repath-=dt;if(D.repath<=0){D.repath=.6;goto(D.last)}follow(dt,3.1)}
    if(!D.sees){D.lost+=dt;D.aim=0;
      if(!D.path.length&&D.pos.distanceTo(D.last)<1){D.search-=dt;D.look+=dt;turn(D.heading+Math.sin(D.look*2.5)*1.8,dt,2);if(D.search<=0){D.search=1.6;if(maybeOpen(.7))return;const a=Math.random()*6.28;D.last.set(clamp(D.last.x+Math.cos(a)*4,-17,20),D.last.y,clamp(D.last.z+Math.sin(a)*4,-15,13));say(LINES.lost,1.6)}}
      if(D.lost>22){D.state='patrol';D.sus=0;D.wait=1;say(LINES.calm)}}}
  /* shooting */
  if(!over&&!dadCold()&&D.gun&&D.state==='hunt'&&(D.ammo>0||D.reserve>0||D.reload)){
    if(D.reload){D.reload-=dt;if(D.reload<=0){const k=Math.min(2-D.ammo,D.reserve);D.ammo+=k;D.reserve-=k;D.reload=0;click(.3)}}
    else if(D.sees&&dist<9){D.aim+=dt;if(D.aim>.75&&D.fireCd<=0){D.fireCd=1.5;D.aim=.35;D.ammo--;if(!D.ammo&&D.reserve>0)D.reload=2.2;
        const muz=D.gun.g.localToWorld(V(0,.035,.72));const h={prone:.2,crouch:.55,stand:1.05}[S.stance]??.4;
        const dir=V(sp.x,sp.y+h,sp.z).sub(muz).normalize();muzzle(muz,dir);boom(clamp(1.4/(1+dist*.15),.2,1));
        const spread=.075+(S.stance==='roll'||S.stance==='slide'?.14:S.speed>2.6?.06:0);
        const dmg=shoot(muz,dir,spread,5,{p:sp,st:S.stance==='slide'?'roll':S.stance,h:S.heading});D.kick=1;
        if(dmg)hurt(dmg);map.ping(D.pos.x,D.pos.z,D.pos.y)}}
    else D.aim=Math.max(0,D.aim-dt)}
  else if(!over&&!dadCold()&&(!D.gun||!(D.ammo||D.reserve||D.reload))&&D.sees&&dist<1.15&&same&&D.punch<=0){D.punch=1.1;thud(.8);hurt(9)}
  if(D.speed){D.step+=dt*D.speed;if(D.step>.75){D.step=0;thud(clamp(.55/(1+dist*dist*.06),0,.5)*(same?1:.45))}}
}
function finish(r){netEnd(r);over=r;if(r==='win')store(null);mission.cancelWrap();S.prone=false;S.rollT=S.slideT=null;say('',0);document.exitPointerLock?.();onOver?.(r,!!save,dadMode,stats())}

/* ================= two players over the network =================
   The Santa player owns Santa (position, health, presents, the clock and the outcome).
   The father player owns the father. Everything else is sent as small events. */
const r2=v=>Math.round(v*100)/100,num=(v,d=0)=>Number.isFinite(v)?v:d;
const ev=o=>net?.send({k:'ev',...o});
const netDoor=d=>{if(net)ev({e:'door',i:doors.list.indexOf(d),v:d.isOpen})};
let trapId=0;
function netTrap(q){if(!net)return;q.id=++trapId;ev({e:'trap',id:q.id,type:q.type,p:[r2(q.p.x),r2(q.p.y),r2(q.p.z)],yaw:r2(q.yaw||0)})}
/* on Santa's side only the bell runs out by itself; the rest wait to be stepped on */
function netTraps(dt){for(let i=traps.length-1;i>=0;i--){const q=traps[i];if(q.type!=='bell')continue;q.t-=dt;q.ring-=dt;if(q.ring<=0){q.ring=.45;for(const f of[2100,2640])noise(.3,f,.2,'bandpass',5)}q.g.rotation.z=Math.sin(q.t*30)*.3;if(q.t<=0){itemRoot.remove(q.g);traps.splice(i,1)}}}
function startNet(role,send){net={role,send,t:0,w:0,rem:null,applying:false};setDad(role==='dad');reset();mission.endIntro();if(role==='santa'){S.wake=0;say('相手は人間の父親。静かに配ろう。',4)}else say('サンタ（相手プレイヤー）を3回倒せ！',5)}
function stopNet(){net=null}
function netEnd(r){if(!net||over||dadMode)return;net.send(santaState());net.send({k:'end',r,st:{clock:r2(S.clock),delivered:S.delivered,hearts:S.hearts,spots:0}})}
const gunIndex=g=>g?guns.indexOf(g):-1;
function santaState(){const h=S.hide,m={k:'s',p:[r2(pos.x),r2(S.feet),r2(S.jy),r2(pos.z)],h:r2(S.heading),a:r2(yaw),sp:r2(S.speed),st:S.stance,ro:S.rollT==null?null:r2(S.rollT),
  hd:!h?-1:h.type==='bed'?-2:closets.indexOf(h.c),hp:Math.round(S.hp),he:S.hearts,inv:r2(Math.max(0,S.inv)),dn:r2(Math.max(0,S.down)),de:r2(S.dead||0),dl:S.delivered,ck:r2(S.clock),g:gunIndex(S.gun),lk:S.locked,hr:r2(S.heard),ho:S.vault?.hop?r2(S.vault.t):null};S.heard=0;return m}
const dadState=()=>({k:'s',p:[r2(D.pos.x),r2(D.pos.y),r2(D.pos.z)],h:r2(D.heading),sp:r2(D.speed),g:gunIndex(D.gun),de:r2(D.dead),hp:Math.round(D.hp),cr:D.crouch?1:0,jy:r2(D.jy||0)});
function netTick(dt){net.t-=dt;net.w-=dt;if(net.t<=0){net.t=1/15;net.send(dadMode?dadState():santaState())}
  if(!dadMode&&net.w<=0){net.w=.3;net.send({k:'w',m:mission.netState(),loose:loose.map(o=>[o.type,r2(o.g.position.x),r2(o.g.position.y),r2(o.g.position.z)]),key:keyObj.visible?keyObj.position.toArray().map(r2):null})}}
const ease=(dt)=>1-Math.exp(-dt*14);
function holdGun(who,i){const cur=who==='santa'?S.gun:D.gun,next=i===0||i===1?guns[i]:null;if(cur===next)return;
  if(cur){cur.owner=null;const i2=guns.indexOf(cur);rackGun(i2)}
  if(next){next.owner=who;next.onRack=false}if(who==='santa')S.gun=next;else D.gun=next}
function remoteSanta(dt){const m=net.rem;if(!m)return;const k=ease(dt);
  const [x,feet,jy,z]=m.p;if(Math.hypot(x-pos.x,z-pos.z)>2||Math.abs(feet-S.feet)>1){pos.x=x;pos.z=z;S.feet=feet}else{pos.x+=(x-pos.x)*k;pos.z+=(z-pos.z)*k;S.feet+=(feet-S.feet)*k}
  S.jy=num(jy);S.onFloor=S.jy<=0;S.heading=num(m.h);yaw=num(m.a);pitch=0;S.speed=num(m.sp);S.stance=['stand','crouch','prone','roll','slide'].includes(m.st)?m.st:'stand';S.rollT=m.ro;
  S.hp=num(m.hp,100);S.hearts=num(m.he,3);S.inv=num(m.inv);S.down=num(m.dn);S.dead=num(m.de);S.delivered=num(m.dl);S.clock=num(m.ck);S.locked=!!m.lk;
  S.hide=m.hd===-2?{type:'bed'}:closets[m.hd]?{type:'closet',c:closets[m.hd]}:null;S.vault=m.ho!=null?{hop:1,t:m.ho}:null;botKeys.ShiftLeft=S.speed>2.5;holdGun('santa',m.g);
  if(m.hr){S.heard=Math.max(S.heard,m.hr);m.hr=0}}
function remoteDad(dt){const m=net.rem;if(!m)return;const k=ease(dt),[x,y,z]=m.p;
  if(Math.hypot(x-D.pos.x,z-D.pos.z)>2||Math.abs(y-D.pos.y)>1)D.pos.set(x,y,z);else D.pos.set(D.pos.x+(x-D.pos.x)*k,D.pos.y+(y-D.pos.y)*k,D.pos.z+(z-D.pos.z)*k);
  turn(num(m.h),dt,14);D.speed=num(m.sp);D.dead=num(m.de);D.hp=num(m.hp,100);D.crouch=!!m.cr;D.jy=num(m.jy);D.onFloor=D.jy<=0;holdGun('dad',m.g)}
function netReceive(m){if(!net||!m||typeof m!=='object')return;
  if(m.k==='s'){if(Array.isArray(m.p)&&m.p.every(Number.isFinite)){const hr=net.rem?.hr||0;net.rem=m;if(dadMode)m.hr=Math.max(hr,num(m.hr))}return}
  if(over)return;
  if(m.k==='w'&&dadMode){mission.netApply(m.m||{});
    if(Array.isArray(m.loose)&&m.loose.length<20&&JSON.stringify(m.loose)!==JSON.stringify(loose.map(o=>[o.type,r2(o.g.position.x),r2(o.g.position.y),r2(o.g.position.z)]))&&m.loose.every(o=>ITEMS[o[0]])){for(const o of loose)itemRoot.remove(o.g);loose=[];for(const [t,x,y,z] of m.loose)drop(t,x,y,z)}
    keyObj.visible=!!m.key;if(m.key){keyObj.position.fromArray(m.key);keyLight.position.set(m.key[0],m.key[1]+.15,m.key[2])}return}
  if(m.k==='end'&&dadMode){Object.assign(S,{clock:num(m.st?.clock),delivered:num(m.st?.delivered),hearts:num(m.st?.hearts,3)});
    if(m.r==='win')finish('win');else if(m.r==='caught'||m.r==='dawn')gameOver(m.r);return}
  if(m.k!=='ev')return;
  if(m.e==='door'){const d=doors.list[m.i];if(d)doors.set(d,!!m.v)}
  else if(m.e==='power'){net.applying=true;setPower(!!m.off);net.applying=false;if(m.off)say('停電だ！',2.5)}
  else if(!dadMode){
    if(m.e==='hurt')hurt(clamp(num(m.n),0,60));
    else if(m.e==='closet'){const c=closets[m.i];if(!c)return;c.swing(1.5);noise(.4,600,.4,'bandpass',2);if(S.hide?.c===c){leaveHide();thud(1);shake=.12;say('父親「見つけたぞ！」',2)}}
    else if(m.e==='gone'){const i=traps.findIndex(q=>q.id===m.id);if(i>=0){itemRoot.remove(traps[i].g);traps.splice(i,1)}}
    else if(m.e==='dtrap'&&m.type==='fakeletter'&&Number.isInteger(m.kid)){mission.swapLetter(m.kid)}
    else if(m.e==='dtrap'&&DAD_ITEMS[m.type]&&Array.isArray(m.p)&&m.p.length===3&&m.p.every(Number.isFinite)){const g=dadItemModel(m.type),p=V(...m.p);g.position.copy(p);g.rotation.y=num(m.yaw);dtrapRoot.add(g);dtraps.push({id:m.id,type:m.type,g,p,yaw:num(m.yaw)})}}
  else{
    if(m.e==='shot'&&D.hp>0){D.hp=Math.max(0,D.hp-clamp(num(m.n),0,60));dadM.hit();vigA=1;shake=.1;if(!D.hp){stun(8,true);say('撃たれて倒れた！ 8秒で起き上がる。',3)}}
    else if(m.e==='stun'){stun(clamp(num(m.t),0,4),false);dadM.hit();say('父親「うおっ！？」',2)}
    else if(m.e==='alarm'){const p=Array.isArray(m.p)&&m.p.length>=3?m.p:[pos.x,S.feet,pos.z];say(m.kid?`父親「${m.kid}が怒っている！『サンタがここにいる』と言っているぞ！」`:'父親「子供の声だ！」',3);map.ping(num(p[0]),num(p[2]),num(p[1]))}
    else if(m.e==='trap'&&ITEMS[m.type]&&Array.isArray(m.p)){const g=itemModel(m.type,m.type!=='bell'),p=V(...m.p);g.position.copy(p);if(m.type==='wire')g.rotation.y=num(m.yaw);itemRoot.add(g);traps.push({id:m.id,type:m.type,g,p,yaw:num(m.yaw),t:7,ring:0})}
    else if(m.e==='dgone'){const i=dtraps.findIndex(q=>q.id===m.id);if(i>=0){dtrapRoot.remove(dtraps[i].g);dtraps.splice(i,1)}
      if(Array.isArray(m.p)&&m.p.length>=3)map.ping(num(m.p[0]),num(m.p[2]),num(m.p[1]));
      noise(.25,1800,.5,'bandpass',2);
      const msg=m.type==='caltrop'?'サンタがまきびしを踏んだ！':m.type==='fakeletter'?'偽手紙が発動した！ サンタの位置が分かった！':'サンタが足止めトラップにかかった！';
      say(msg,2.6)}}}

/* ================= camera, poses, HUD ================= */
const crosses=(ax,az,bx,bz,w)=>{let t0=0,t1=1;for(const [p,q,lo,hi] of[[ax,bx,w[0],w[1]],[az,bz,w[2],w[3]]]){const d=q-p;if(Math.abs(d)<1e-6){if(p<=lo||p>=hi)return false;continue}let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>=t1)return false}return true};
/* lines from the camera to points around the father, wider than his body and gun; one free line is enough */
function dadInSight(){const cx=camera.position.x,cz=camera.position.z,dx=D.pos.x-cx,dz=D.pos.z-cz,l=Math.hypot(dx,dz);if(l<2.5)return true;const base=S.feet,nx=-dz/l,nz=dx/l;
  for(let o=-1.2;o<=1.21;o+=.3)if(!WALLS.some(w=>base+.3>w[4]&&base+1<w[5]&&crosses(cx,cz,D.pos.x+nx*o,D.pos.z+nz*o,w)))return true;return false}
const camClear=(x,y,z,base)=>y>base+.1&&y<base+3&&!WALLS.some(([a,b,c,d,e,f])=>base>e&&base<f&&x>a-.14&&x<b+.14&&z>c-.14&&z<d+.14);
const EYE={stand:1.66,crouch:1.14,prone:.42,roll:.8,slide:.8};let eyeH=1.66,fpFwd=.13,fpLift=0;
const grip=[V(),V()];
function placeGun(gun,who,aimDir,kick,pov){const g=gun.g;let base;
  if(pov){const r=V(1,0,0).applyQuaternion(camera.quaternion),u=V(0,1,0).applyQuaternion(camera.quaternion);base=camera.position.clone().addScaledVector(aimDir,.4-kick*.07).addScaledVector(r,.14).addScaledVector(u,-.19+kick*.03)}
  else{const c=who.root.getObjectByName('spine_03').getWorldPosition(V()),r=V().crossVectors(aimDir,V(0,1,0)).normalize();base=c.addScaledVector(aimDir,.3-kick*.07).addScaledVector(r,.13);base.y-=.07-kick*.03}
  g.position.copy(base);g.lookAt(base.clone().add(aimDir));if(kick>.02)g.rotateX(-kick*.22);g.updateMatrixWorld(true);
  g.localToWorld(grip[0].set(0,-.05,-.05));g.localToWorld(grip[1].set(-.01,-.035,.24));who.hold(grip)}
function update(t,dt){
  const run=isRunning()||force||!!net;
  const inIntro=mission.intro;hideHud(inIntro);
  if(inIntro){if(run){mission.introStep(dt,camera);updateFx(dt);if(shake>.001){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake*=Math.exp(-dt*4);camera.updateMatrixWorld(true)}}
    const idle={speed:0,running:false,crouch:false,prone:false,roll:null,slide:false,airborne:false,vy:0,look:0,dead:0};
    dadM.update(dt,{...idle,x:D.pos.x,y:D.pos.y,z:D.pos.z,heading:D.heading});deerM.update(dt,{...idle,x:R.x,y:0,z:R.z,heading:R.heading,block:0});
    mission.update(dt,false,keys);subT-=dt;if(subT<=0)sub.textContent='';return}
  if(run){doors?.update(dt);for(const c of closets)c.tick(dt);updatePower(dt)}
  const now=performance.now();if(run&&!over&&!net)S.real+=Math.min(.25,(now-lastNow)/1000);lastNow=now;
  if(run){time+=dt;
    if(!over){S.clock+=dt;if(S.inv>0)S.inv-=dt;
      if(S.down>0&&!(net&&dadMode)){S.down-=dt;S.dead=Math.min(1,S.dead+dt*2.2);if(S.down<=0)respawn()}
      if(S.clock>=NIGHT){S.clock=NIGHT;if(!(net&&dadMode))gameOver('dawn')}}
    else if(S.finale)finaleStep(dt);
    if(net&&dadMode){if(!over){remoteSanta(dt);movePlayerDad(dt);hearSanta(dt);updateTraps(dt);netTick(dt)}}
    else if(net){moveSanta(dt);updateHide();if(!over){remoteDad(dt);netTraps(dt);updateDadTraps(dt);netTick(dt)}}
    else if(dadMode){asSanta(()=>{if(!over)bot.update(dt);moveSanta(dt)});updateHide();if(!over){movePlayerDad(dt);hearSanta(dt);updateTraps(dt);updateDadTraps(dt)}}
    else{moveSanta(dt);updateHide();updateDad(dt);if(!over){updateTraps(dt);updateDadTraps(dt)}}updateFx(dt);}
  if(over==='lose'&&S.finale?.reason==='caught')S.dead=Math.min(1,S.dead+dt*1.6);
  santa.root.visible=!S.hide&&!(S.inv>0&&!over&&(time*9|0)%2===0);
  const st=S.stance;eyeH+=(EYE[st]-eyeH)*(1-Math.exp(-dt*10));
  const armed=!!S.gun&&!S.carry,face=!dadMode&&view===1||armed&&st!=='roll'&&st!=='slide'?yaw+Math.PI:S.speed<.1?S.heading:S.heading;
  santa.update(dt,{x:pos.x,y:S.feet+S.jy,z:pos.z,heading:face,speed:S.speed,running:!!(dadMode?botKeys:keys).ShiftLeft&&st==='stand',crouch:st==='crouch',prone:st==='prone',roll:S.rollT,slide:st==='slide',airborne:!S.onFloor||!!S.vault,vy:S.vy,look:!dadMode&&view===1?pitch:0,dead:S.dead,hop:S.vault?.hop?S.vault.t:null});
  const cp=Math.cos(pitch),dir=V(-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp),base=S.feet+S.jy;
  if(dadMode){santa.setFirst(false);dadCamera(dt)}
  else{if(view===1&&!over){const w=santa.sway;fpFwd+=((st==='prone'?.5:.13)-fpFwd)*(1-Math.exp(-dt*9));const want=fpFwd+Math.max(0,-pitch-.5)*.07;let fw=0;for(let d=0;d<=want+.001;d+=.03){if(!camClear(pos.x-Math.sin(yaw)*d,base+eyeH,pos.z-Math.cos(yaw)*d,S.feet))break;fw=d}
    const low=st==='prone'?Math.max(0,santa.neckY()+.13-base-eyeH):0;fpLift+=(low-fpLift)*(1-Math.exp(-dt*10));
    const rx=Math.cos(yaw),rz=-Math.sin(yaw),sx=w.x*.009;camera.position.set(pos.x-Math.sin(yaw)*fw+rx*sx,base+eyeH+fpLift-w.y*.009-w.land*.07,pos.z-Math.cos(yaw)*fw+rz*sx);camera.rotation.set(pitch,yaw,-w.x*.0035,'YXZ');
    camera.updateMatrixWorld(true);if(st!=='roll')santa.under(camera.position,yaw,st==='prone'?.1:.17,st==='prone'?.13:.17)}
  else{const tgt=V(pos.x,base+Math.max(.4,eyeH-.11),pos.z),back=view!==2,sg=back?-1:1,want=over?2.6:view===2?2:armed?1.8:2.3,side=view===2?0:armed?.5:.32,rx=Math.cos(yaw),rz=-Math.sin(yaw);
    let ok=S.vault?want:0;for(let d=.1;d<=want&&!S.vault;d+=.07){const sd=side*Math.min(1,d/.6);if(!camClear(tgt.x+dir.x*sg*d+rx*sd,tgt.y+(back?dir.y*sg*d:0),tgt.z+dir.z*sg*d+rz*sd,S.feet))break;ok=d}
    camD=ok<camD?ok:camD+(ok-camD)*(1-Math.exp(-dt*6));const sd=side*Math.min(1,camD/.6);
    camera.position.set(tgt.x+dir.x*sg*camD+rx*sd,clamp(tgt.y+(back?dir.y*sg*camD:.05)+(st==='prone'?.25:0),base+.2,base+3),tgt.z+dir.z*sg*camD+rz*sd);
    camera.rotation.set(back?pitch-(st==='prone'?.12:0):-.06,back?yaw:yaw+Math.PI,0,'YXZ')}
  santa.setFirst(!over&&(view===1||camD<.45));if(view===1&&!over&&st==='roll')santa.root.visible=false;
  if(S.hide){const h=S.hide;if(h.type==='closet')camera.position.copy(h.c.eye);else camera.position.set(pos.x,S.feet+.17,pos.z);camera.rotation.set(h.type==='bed'?clamp(pitch,-.15,.12):pitch,yaw,0,'YXZ')}
  peek.style.display=S.hide&&!over?'block':'none';if(S.hide)peek.style.background=PEEK[S.hide.type];
  if(S.gun)S.gun.g.visible=!S.hide;
  if(shake>.001){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake*=Math.exp(-dt*9)}
  camera.updateMatrixWorld(true);
  }
  if(S.finale){santa.setFirst(false);dadM.setFirst(false);finaleView()}
  if(S.gun&&S.carry){const c=santa.root.getObjectByName('spine_03').getWorldPosition(V()),f=fwdOf(face);const g=S.gun.g;g.position.copy(c).addScaledVector(f,-.27);g.position.y-=.25;g.lookAt(g.position.clone().add(V(f.z*.45,1,-f.x*.45)))}
  else if(S.gun){const a=view===2?fwdOf(yaw+Math.PI):dir.clone();if(st==='roll'||over){const h=santa.root.getObjectByName('hand_r').getWorldPosition(V());S.gun.g.position.copy(h);S.gun.g.rotation.set(0,face,0)}else placeGun(S.gun,santa,a,S.kick,view===1)}
  mission.hands(camera,face,!dadMode&&view===1&&!over,st==='roll');if(dadMode)asSanta(()=>mission.update(dt,run,botKeys));else mission.update(dt,run,keys);
  /* father */
  const aiming=D.gun&&(dadMode||D.state==='hunt'&&D.sees);
  dadM.update(dt,{x:D.pos.x,y:D.pos.y+(D.jy||0),z:D.pos.z,heading:D.heading,speed:D.speed,running:D.speed>2&&!D.crouch,crouch:!!D.crouch,prone:false,roll:null,slide:false,airborne:!D.onFloor,vy:D.vy||0,look:0,dead:D.dead});
  if(dadMode&&pview===1&&!over&&!(D.stun>0)&&!D.dead)dadM.under(camera.position,pyaw,.16,.17);
  if(D.gun){const a=dadMode?camera.getWorldDirection(V()):aiming?sPos().add(V(0,{prone:.3,crouch:.7}[S.stance]??1.1,0)).sub(V(D.pos.x,D.pos.y+1.3,D.pos.z)).normalize():fwdOf(D.heading).setY(-.35).normalize();if(!dadMode)D.kick=(D.kick||0)*Math.exp(-dt*9);placeGun(D.gun,dadM,a,D.kick,false)}
  /* reindeer: waits between the shafts, steps in the way when Santa tries to leave */
  {R.t-=run?dt:0;const near=Math.hypot(pos.x-SLEIGH.x,pos.z-SLEIGH.z)<6,away=V(pos.x-SLEIGH.x,0,pos.z-SLEIGH.z).normalize();
    const tied=S.finale?.reason==='caught',goal=tied?V(R.x,0,R.z):R.t>0?V(SLEIGH.x+away.x*1.7+away.z*.7,0,SLEIGH.z+away.z*1.15-away.x*.7):V(SLEIGH.x+2.55,0,SLEIGH.z),d=V(goal.x-R.x,0,goal.z-R.z),l=d.length(),step=Math.min(l,(run?dt:0)*4.5);
    if(l>.02){R.x+=d.x/l*step;R.z+=d.z/l*step}const moving=l>.08;
    R.heading+=wrap((moving?Math.atan2(d.x,d.z):near?Math.atan2(pos.x-R.x,pos.z-R.z):Math.PI/2)-R.heading)*(1-Math.exp(-dt*7));
    deerM.update(dt,{x:R.x,y:tied?S.feet:0,z:R.z,heading:R.heading,speed:moving?3:0,running:moving,crouch:false,prone:false,roll:null,slide:false,airborne:false,vy:0,look:0,dead:0,block:R.t>0&&!moving?1:0})}
  if(run&&!over&&S.feet<1){const dx=pos.x-R.x,dz=pos.z-R.z,l=Math.hypot(dx,dz);if(l<.55&&l>.01){const x=R.x+dx/l*.55,z=R.z+dz/l*.55;if(!blocked(x,z,0)){pos.x=x;pos.z=z}}}
  door.rotation.y=S.locked&&!(D.bash>5.2)&&!(D.rackT>0)?0:-2.95;
  if(keyObj.visible){keyObj.rotation.y=t*1.5}keyLight.intensity=keyObj.visible?.35:0;
  hpT.set(S.stam);hpT.d.querySelector('i').style.background=S.boost>0?'#7cffb2':S.tired?'#d8803c':'#5fb0d8';const kt=S.key?'ラックの鍵':'';if(keyEl.textContent!==kt)keyEl.textContent=kt;
  const nvgOn=nvg&&power.off&&!dadMode&&!over&&!S.finale;
  nvgEl.style.display=nvgOn?'block':'none';
  nvgBadge.style.display=power.off&&!dadMode&&!over&&!S.finale?'block':'none';
  const nb=nvgOn?'暗視ゴーグル ON（N：解除）':'N：暗視ゴーグル';if(nvgBadge.textContent!==nb)nvgBadge.textContent=nb;
  /* HUD */
  hideHud(!!S.finale);
  {const m=Math.min(420,Math.floor(S.clock/NIGHT*420)),elS=Math.floor(elapsed()),ck=m+':'+elS;
    if(clockEl.dataset.k!==ck){clockEl.dataset.k=ck;if(!clockEl._t){clockEl.textContent='';clockEl._t=document.createElement('div');clockEl._s=document.createElement('div');clockEl._s.style.cssText='font-size:14px;letter-spacing:.1em;color:#c9d2e8';clockEl.append(clockEl._t,clockEl._s)}
      clockEl._t.textContent=`AM ${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;clockEl._s.textContent=`タイム ${Math.floor(elS/60)}:${String(elS%60).padStart(2,'0')}`;clockEl.style.color=m>=360?'#ff8a70':'#eee9dd'}}
  if(!dadMode){const hk='s'+S.hearts;if(heartsEl.dataset.k!==hk){heartsEl.dataset.k=hk;heartsEl.innerHTML=[0,1,2].map(i=>`<span style="color:${i<S.hearts?'#e8463c':'#3a4152'}">♥</span>`).join('')}}
  lockHint.style.display=isRunning()&&!over&&!inIntro&&!isLocked()?'block':'none';
  senseEl.style.display=net?'none':'';
  if(!dadMode&&(run||force))map.draw(dt,{x:pos.x,z:pos.z,y:S.feet,heading:face,kids:mission.test.KIDS});
  hpS.set(S.hp);hpD.set(D.hp);hpD.d.style.display=D.hp<100||D.sees||D.state==='hunt'?'':'none';
  const vt=VIEWS[view]+'　V：切り替え';if(viewEl.textContent!==vt)viewEl.textContent=vt;
  const at=S.gun?(S.reload?'込めています…':`弾 ${S.ammo} / ${S.reserve}`):'';if(ammoEl.textContent!==at)ammoEl.textContent=at;
  cross.style.display=S.gun&&!S.carry&&view!==2&&!over?'':'none';hitmark.style.opacity=Math.max(0,hitmark.style.opacity-dt*4);
  cross.style.display=S.hide?'none':cross.style.display;
  if(!dadMode){const h=S.bag.join()+S.sel;if(slots.dataset.k!==h){slots.dataset.k=h;slots.innerHTML=[0,1,2].map(i=>`<div style="width:84px;height:44px;border:${i===S.sel&&S.bag[i]?'2px solid #ffd860':'1px solid #ddd6'};background:#0009;border-radius:6px;font-size:11px;text-align:center;line-height:1.25;display:flex;flex-direction:column;justify-content:center"><b style="opacity:.6">${i+1}</b>${S.bag[i]?ITEMS[S.bag[i]][0]:''}</div>`).join('')}}
  if(!dadMode){const nl=!(over||S.vault||S.hide)&&nearLoose(),nd=!(over||S.vault||S.hide||nl)&&nearDoor(),nw=!(over||S.vault||S.hide)&&nearWindow();
    const pr=over||S.vault?'':S.hide?(S.hide.type==='closet'?'E：出る':''):!power.off&&power.cd<=0&&nearFuse(sPos())?'E：ブレーカーを落とす':nearKey()?'E：鍵を拾う':nl?`E：${ITEMS[nl.type][0]}を拾う`:nd?(nd.isOpen?'E：ドアを閉める':'E：ドアを開ける'):nearCloset()?'E：クローゼットに隠れる':nearFakeLetter()?'E：手紙を読む':mission.prompt()||(!S.gun&&nearGun()?'E：ショットガンを取る':atRack()&&S.key&&!S.broken?(S.locked?'E／G：鍵を開ける':'G：ラックに鍵をかける'):atRack()&&S.locked?'鍵がかかっている':nearLadder()?'E：はしごを登って2階へ入る':nw?(nw.f>0?'E：窓から飛び降りる':'E：窓を乗り越える'):nearSleigh()?'E：ソリに乗って帰る':'');
    if(promptEl.textContent!==pr)promptEl.textContent=pr}
  const alert=D.state==='hunt'||D.state==='arm';
  const snt=D.hp<=0?'':alert?(D.sees?'！ 見られている':'！ 追われている'):D.sus>.02||D.state==='look'?'？ 怪しんでいる':'気づかれていない';if(senseEl.children[0].textContent!==snt)senseEl.children[0].textContent=snt;
  const i=senseEl.querySelector('i');i.style.width=(alert?1:D.sus)*100+'%';i.style.background=alert?'#e0443a':'#e0b43a';
  vigA*=Math.exp(-dt*2.5);vig.style.opacity=Math.max(vigA,S.hp<35&&!over?.3:0);
  if(dadMode){if(!S.finale)dadHud(run||force?dt:0);else{gauge.style.display='none';coldEl.style.opacity=0}viewPos.set(D.pos.x,D.pos.y,D.pos.z)}else{coldEl.style.opacity=0;viewPos.set(pos.x,S.feet,pos.z)}
  subT-=dt;if(subT<=0&&lastSay){lastSay='';sub.textContent=''}
}
const HUD=()=>[hpS.d,hpD.d,hpT.d,slots,keyEl,viewEl,ammoEl,promptEl,cross,senseEl,clockEl,heartsEl,map.el,nvgEl,nvgBadge,coldEl];let hidden=false;
function hideHud(v){if(v===hidden)return;hidden=v;for(const d of HUD())d.style.visibility=v?'hidden':''}
function init(tops){keySpots=keySpots.concat([['table',5.2,-7.6],['console',5.35,2.95],['side',-1.65,1.55],['uc',2,-2.75],['d1',-2.4,3.6],['d2',-1,4.4],['d3',-3,-9.9]].filter(q=>tops[q[0]]!=null).map(([k,x,z])=>[x,tops[k]+.03,z]));WALLS=solids.filter(([a,b,c,d])=>Math.min(b-a,d-c)<=.16);collectOccluders();closets=placeClosets({scene,solids,FL,WALLS,HOLES,occ,blocked,floorAt});collectOccluders();nav=buildNav();doors=createDoors({scene,solids,FL,HOLES,occ,noise,thud,clearHoles:b=>{const e=b.clone().expandByScalar(.05);for(let i=holes.length-1;i>=0;i--)if(e.containsPoint(holes[i].position)){scene.remove(holes[i]);holes[i].geometry.dispose();holes.splice(i,1)}}});buildOccGrid(new Set(doors.list.map(d=>d.q)));mission.init(tops);bot=createBot({power,flipBreaker,BOX,S,D,pos,FL,keys:botKeys,mission,sPos,findPath,blocked,wallBetween,canSee,useItem,takeItem,nearLoose,enterCloset,leaveHide,tryLeave,nearSleigh:()=>nearSleigh(),closets:()=>closets,doors:()=>doors,nav:()=>nav,nx:nx_,nz:nz_,over:()=>over,yaw:v=>yaw=v,jump(){if(S.onFloor&&!S.prone){S.vy=3.7;S.onFloor=false}}});reset()}
const map=createMap({FL,getWalls:()=>WALLS});
const mission=createMission({checkpoint:()=>store(snapshot()),scene,FL,S,pos,santa,say,noise,click,thud,blocked,wallBetween,sPos,alarm,nearSleigh:()=>nearSleigh(),nearWindow:()=>nearWindow(),shake:v=>shake=v,puff,
  reachable:p=>{if(blocked(p.x,p.z,p.y))return false;const c=nearest(p);return Math.hypot(nx_(c)-p.x,nz_(c)-p.z)<.3&&Math.abs(nav.Y[c]-p.y)<.3},
  afterIntro(){yaw=0;S.heading=Math.PI;pitch=-.15;camD=1.6;S.wake=10;say('手紙を読んで、散らばったプレゼントを子供たちに届けよう。',5)}});
occSkip.add(mission.root);hideHud(true);
reset();
return{requestLock,setTorchShadow(v){torch.castShadow=!!v;torch.shadow.autoUpdate=power.off&&!!v;if(v)torch.shadow.needsUpdate=true},setLowLights(v){rackLight.visible=!v;keyLight.visible=!v},setPerf(v){perfMode=!!v;flashL.visible=!perfMode;if(perfMode)flashL.intensity=0;santa.setSimple(perfMode);dadM.setSimple(perfMode);deerM.setSimple(perfMode)},get nvg(){return nvg&&power.off&&!dadMode},startNet,stopNet,netReceive,get net(){return net},santa,dad:dadM,deer:deerM,movers:[santa.root,dadM.root,deerM.root],get dadPos(){return D.pos},get torchOn(){return torch.visible&&torch.castShadow},
  get doors(){return doors},get beds(){return mission.beds},get closets(){return closets},get closetParts(){return closets.flatMap(c=>c.parts)},get shadowMove(){return !!doors?.moving||closets.some(c=>c.moving)},
  /* the father is not drawn while walls or a floor are fully in the way */
  cullDad(on,otherFloor){let see=true;if(on&&!S.finale&&!dadMode&&!mission.intro){see=!otherFloor&&dadInSight()||floorAt(D.pos.x,D.pos.z,D.pos.y)!==0&&floorAt(D.pos.x,D.pos.z,D.pos.y)!==FL||D.pos.x>5&&D.pos.x<11.4&&D.pos.z>-5||D.pos.x<-11.9||D.pos.x>16.3||D.pos.z<-10.5||D.pos.z>4.9}
    dadM.root.visible=see;if(D.gun)D.gun.g.visible=see},loadSave,viewPos,get sens(){return sens},set sens(v){sens=v;try{localStorage.setItem('sn_sens',v)}catch{}},get dadMode(){return dadMode},get blackout(){return power.off},setMode(v){setDad(v)},get hasSave(){return!!save},get dimFire(){return mission.dimFire},update,init,reset,get feet(){return S.feet},
  /* hooks for automated tests */
  test:{power,flipBreaker,setPower,torch,maybeOpen,peekInto,get view(){return dadMode?[pyaw,ppitch]:[yaw,pitch]},dadFire,dadUse,dadUseItem,spawnAmmo,get ammoBoxes(){return ammoBoxes},get dtraps(){return dtraps},pk,botKeys,get bot(){return bot},setLook(y,p){pyaw=y;ppitch=p},get shown(){return shown},get doors(){return doors},useDoor,useItem,findHop,enterCloset,leaveHide,spawnItems,bedAt,blocked,get closets(){return closets},get loose(){return loose},get traps(){return traps},solids,hurt,gameOver,snapshot,mission,alarm,toggleLock,R,door,keyObj,reset(){reset();mission.endIntro();S.wake=0;pos.set(1.6,1.62,-1.3);yaw=2.4;pitch=-.08;S.heading=yaw+Math.PI;camD=2.3;say('',0)},S,D,keys,guns,fire,interact,reload,startRoll,canSee,findPath,get nav(){return nav},get over(){return over},get occ(){return occ.length},
    look(y,p){yaw=y;pitch=p},setView(v){view=v},press(code){force=true;dispatchEvent(new KeyboardEvent('keydown',{code}));keys[code]=false;force=false},
    place(x,z,h=0){S.feet=h;pos.x=x;pos.z=z;camD=2.3},dadAt(x,z,h,head){D.pos.set(x,h,z);D.heading=head;D.path=[];D.wait=99;D.state='patrol';D.sus=0;D.look=0;D.senseT=0},
    step(n,dt=1/30){force=true;for(let i=0;i<n;i++)update(i*dt,dt);force=false}}};
}
