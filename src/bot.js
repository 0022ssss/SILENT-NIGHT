import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

/* Santa played by the computer: it drives the same controls and rules as a human Santa */
export function createBot(C){
const {S,D,pos,FL,keys,mission}=C,MT=mission.test;
const B={};
const FLEE=[[0,7.5,0],[-14,0,0],[-5,-13,0],[18,0,0],[13,3.5,0],[-8,-8,0],[14,-9,0],[13,-4.6,0],[-8,2,0],[7,3,0],[-10,0,1],[13,0,1],[10.5,-8,1],[-8,-9,1],[-4,-3.5,1],[4,-3.5,1]].map(([x,z,l])=>V(x,l*FL,z));
const SLEIGHSIDE=V(1,0,8.6);
function reset(){Object.assign(B,{key:'',goal:null,path:[],flee:0,threat:V(),look:0,see:false,pause:0,read:0,known:new Set(),search:null,hide:0,hideCd:8,item:0,last:V(),stuck:0,check:0,lost:9,fleeT:0,scares:0,brave:0,done:0,flipped:false})}
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const face=p=>C.yaw(Math.atan2(pos.x-p.x,pos.z-p.z));
/* a standing place near a target, in the same room */
const standAt=(x,z,h,r)=>{let best=null,bd=r;for(const c of C.nav().cells){if(Math.abs(C.nav().Y[c]-h)>.3)continue;const px=C.nx(c),pz=C.nz(c),d=Math.hypot(px-x,pz-z);if(d<bd&&!C.wallBetween(px,pz,x,z,h)){bd=d;best=V(px,h,pz)}}return best};
function setGoal(key,p){if(B.key!==key){B.key=key;B.goal=p&&p.clone();B.path=B.goal?C.findPath(C.sPos(),B.goal):[]}}
/* walk the current path; true on arrival */
function walk(dt,run){
  if(!B.goal)return true;
  while(B.path.length&&dist2(B.path[0],pos)<.27)B.path.shift();
  if(!B.path.length){if(dist2(B.goal,pos)<.45&&Math.abs(B.goal.y-S.feet)<.5)return true;B.path=C.findPath(C.sPos(),B.goal);if(!B.path.length){B.key='';return false}}
  const t=B.path[0];
  const d=C.doors().inWay(C.sPos(),t);if(d){C.doors().set(d,true);B.pause=.45;return false}
  face(t);keys.KeyW=true;if(run)keys.ShiftLeft=true;
  B.stuck+=dt;if(B.stuck>1){B.stuck=0;if(B.last.distanceTo(C.sPos())<.25){const q=V(pos.x+(Math.random()-.5),S.feet,pos.z+(Math.random()-.5));B.path=C.blocked(q.x,q.z,q.y)?C.findPath(C.sPos(),B.goal):[q,...C.findPath(q,B.goal)];B.fails=(B.fails||0)+1;if(B.fails>3){B.fails=0;B.key='';B.search=null;C.jump()}}else B.fails=0;B.last.copy(C.sPos())}
  return false}
function seeDad(dt){B.check-=dt;if(B.check>0)return;B.check=.2;const sp=C.sPos(),d=dist2(sp,D.pos),same=Math.abs(sp.y-D.pos.y)<1.3;
  const dark=C.power.off&&d>4&&Math.abs(Math.atan2(Math.sin(Math.atan2(sp.x-D.pos.x,sp.z-D.pos.z)-D.heading),Math.cos(Math.atan2(sp.x-D.pos.x,sp.z-D.pos.z)-D.heading)))>.6;
  B.see=D.hp>0&&!(D.stun>0)&&!dark&&same&&(d<2.5&&!C.wallBetween(sp.x,sp.z,D.pos.x,D.pos.z,sp.y)||d<8.5&&C.canSee(V(sp.x,sp.y+1.45,sp.z),V(D.pos.x,D.pos.y+1.2,D.pos.z)))}
function fleeGoal(){let best=null,bs=-1e9;for(const p of FLEE){const path=C.findPath(C.sPos(),p);if(!path.length)continue;let near=9;for(const q of path.slice(0,5))if(Math.abs(q.y-B.threat.y)<1.3)near=Math.min(near,dist2(q,B.threat));
    const s=dist2(p,B.threat)+Math.abs(p.y-B.threat.y)*3-dist2(p,pos)*.35-(near<2.2?20:0)+Math.random()*2;if(s>bs){bs=s;best=p}}return best}
function useOne(){const d=dist2(pos,D.pos);for(let i=0;i<S.bag.length;i++){const t=S.bag[i];if(t==='cracker'&&d>2.9)continue;if(t!=='cracker'&&d>7)continue;S.sel=i;face(D.pos);if(t==='bell')C.yaw(Math.random()*6.28);C.useItem();B.item=6;return true}return false}
function update(dt){
  keys.KeyW=keys.ShiftLeft=keys.KeyE=false;
  if(S.down>0||C.over()||S.vault){B.key='';B.flee=0;return}
  seeDad(dt);B.item-=dt;B.hideCd-=dt;
  /* after being turned back three times it stops running away and makes a dash for it */
  const prog=S.delivered*2+(mission.test.carry?.wrapped?1:0);if(prog!==B.done){B.done=prog;B.scares=0;B.brave=0}
  B.brave-=dt;const scared=B.see&&(B.brave<=0||dist2(pos,D.pos)<2.2);if(B.brave>0&&B.see){keys.ShiftLeft=true;if(B.item<=0)useOne()}
  if(scared){B.threat.copy(D.pos);if(B.flee<=0){B.fleeT=0;if(++B.scares>=3){B.scares=0;B.brave=18}}B.flee=B.brave>0?0:4;B.lost=0}else B.lost+=dt;
  if(S.hide){B.hide-=dt;const d=dist2(pos,D.pos),far=Math.abs(S.feet-D.pos.y)>1.3||d>5;if(B.hide<=0&&(far||B.hide<-9)){C.leaveHide();B.hideCd=14;B.key='';B.flee=0}return}
  if(B.pause>0){B.pause-=dt;return}
  /* grab anything useful that is underfoot */
  {const o=C.nearLoose();if(o&&S.bag.length<3)C.takeItem(o)}
  if(B.flee>0){B.flee-=dt;mission.cancelWrap();
    if(B.see&&B.item<=0)useOne();
    if(B.brave>0){B.flee=0;B.key='';return}
    if(!B.see&&B.lost>.6&&B.hideCd<=0){const c=C.closets().find(c=>Math.abs(c.f-S.feet)<.3&&dist2(c.front,pos)<3.5&&dist2(c.front,D.pos)>3);
      if(c){setGoal('closet'+c.x,c.front);if(walk(dt,true)){C.enterCloset(c);B.hide=5+Math.random()*5;B.flee=0;B.key=''}return}}
    B.fleeT-=dt;if(B.fleeT<=0||!B.key.startsWith('flee')&&!B.key.startsWith('closet')){B.fleeT=2.5;const p=fleeGoal();if(p){B.key='';setGoal('flee',p)}}
    walk(dt,true);if(B.flee<=0)B.key='';return}
  const run=B.brave>0;
  /* ----- the job ----- */
  if(S.delivered>=4){setGoal('leave',SLEIGHSIDE);if(C.nearSleigh())C.tryLeave();else walk(dt,run);return}
  const carry=MT.carry,items=MT.items,KIDS=MT.KIDS;
  items.forEach((it,i)=>{if(it.gone||it===carry)return;const p=it.g.position;if(!B.known.has(i)&&Math.abs(p.y-S.feet)<1.6&&dist2(p,pos)<7&&C.canSee(V(pos.x,S.feet+1.5,pos.z),V(p.x,p.y+.25,p.z)))B.known.add(i)});
  /* once per game, after it has been hurt or has made a delivery, it goes to cut the power */
  if(!B.flipped&&!carry&&!C.power.off&&(S.hp<100||S.hearts<3||S.delivered>=1)&&S.feet<1){setGoal('fuse',C.BOX);if(walk(dt,run)){C.flipBreaker();B.flipped=true;B.key=''}return}
  if(carry){const kid=KIDS.find(k=>!k.done&&items[k.want]===carry);
    if(!kid){mission.interact();return}
    if(!carry.wrapped){setGoal('wrap',SLEIGHSIDE);if(mission.wrapping){keys.KeyE=true;return}if(C.nearSleigh()&&dist2(SLEIGHSIDE,pos)<.6){mission.interact();keys.KeyE=true}else walk(dt,run);return}
    setGoal('give'+kid.name,standAt(kid.x,kid.z,FL,1.45));if(walk(dt,run)){mission.interact();B.pause=1;B.key=''}return}
  const unread=KIDS.findIndex(k=>!k.read&&!k.done);
  if(unread>=0){const v=MT.letterAt[unread];setGoal('letter'+unread,standAt(v.x,v.z,FL,1.3));if(B.read>0){B.read-=dt;if(B.read<=0){mission.interact();B.key=''}return}
    if(walk(dt,run)){if(Math.hypot(v.x-pos.x,v.z-pos.z)<1.4){mission.interact();B.read=1.8}else B.key=''}return}
  const open=KIDS.filter(k=>!k.done).map(k=>k.want),have=open.filter(i=>B.known.has(i));
  if(have.length){const i=have.sort((a,b)=>items[a].g.position.distanceTo(pos)-items[b].g.position.distanceTo(pos))[0],p=items[i].g.position,h=p.y>FL/2?FL:0;
    setGoal('get'+i,standAt(p.x,p.z,h,1.15));if(walk(dt,run)){mission.interact();B.pause=.6;B.key='';if(MT.carry&&MT.carry!==items[i]){mission.interact()}if(MT.carry!==items[i]&&!B.goal)B.known.delete(i)}return}
  /* search: go and look where presents might be lying */
  if(B.search==null||B.known.has(B.search)){const unknown=items.map((_,i)=>i).filter(i=>!items[i].gone&&!B.known.has(i));B.search=unknown.sort((a,b)=>items[a].g.position.distanceTo(pos)-items[b].g.position.distanceTo(pos))[Math.random()<.65?0:Math.random()*unknown.length|0];if(B.search==null){B.known.clear();return}}
  {const p=items[B.search].g.position,h=p.y>FL/2?FL:0;setGoal('search'+B.search,standAt(p.x,p.z,h,2.2));if(walk(dt,run)){B.known.add(B.search);B.search=null;B.key=''}}}
reset();
return{update,reset,state:B}}
