import * as THREE from 'three';
import SANTA from './santa_data.js';
import DADD from './dad_data.js';
import DEERD from './deer_data.js';

const bin=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
function noiseTex(size,cell,rep){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');
  for(let y=0;y<size;y+=cell)for(let x=0;x<size;x+=cell){const v=Math.random()*255|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,cell,cell)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);return t}
const V3=(a)=>new THREE.Vector3(...a),X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0),Z=new THREE.Vector3(0,0,1);
const HEAD=['skin','eye','beard','hair'];
function plaidTex(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#27405c';g.fillRect(0,0,128,128);
  for(const [p,w,col] of[[8,26,'rgba(10,18,34,.55)'],[70,26,'rgba(10,18,34,.55)'],[48,5,'rgba(190,60,50,.75)'],[110,3,'rgba(220,214,190,.6)']]){g.fillStyle=col;g.fillRect(p,0,w,128);g.fillRect(0,p,128,w)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(16,16);return t}

export function createCharacter(scene,kind){
  const D=kind==='dad'?DADD:kind==='deer'?DEERD:SANTA,dad=kind==='dad',deer=kind==='deer';
  const bones=D.bones.map(b=>{const o=new THREE.Bone();o.name=b.n;return o});
  const B={};D.bones.forEach((b,i)=>{const o=bones[i];B[b.n]=o;const h=V3(b.h);if(b.p>=0){bones[b.p].add(o);h.sub(V3(D.bones[b.p].h))}o.position.copy(h);o.userData.rest=h.clone()});
  const root=new THREE.Group(),tumble=new THREE.Group(),inner=new THREE.Group();root.add(tumble);tumble.add(inner);inner.add(bones[0]);scene.add(root);root.updateMatrixWorld(true);
  const skeleton=new THREE.Skeleton(bones);
  const cloth=noiseTex(128,2,14),furN=noiseTex(128,3,10),grain=noiseTex(128,2,8);
  const vc={vertexColors:true};
  const MATS={
    skin:()=>new THREE.MeshPhysicalMaterial({...vc,roughness:.55,sheen:.25,sheenColor:0xff9a80}),
    coat:()=>new THREE.MeshPhysicalMaterial({color:0x8e0f14,roughness:.85,sheen:1,sheenColor:0xff5a48,sheenRoughness:.45,bumpMap:cloth,bumpScale:.6,side:THREE.DoubleSide}),
    pants:()=>new THREE.MeshPhysicalMaterial({color:0x700b10,roughness:.9,sheen:.8,sheenColor:0xe04438,sheenRoughness:.5,bumpMap:cloth,bumpScale:.6}),
    leather:()=>new THREE.MeshStandardMaterial({color:0x17110e,roughness:.42,metalness:.1,bumpMap:grain,bumpScale:.5,side:THREE.DoubleSide}),
    fur:()=>new THREE.MeshPhysicalMaterial({color:0xf1ece2,roughness:1,sheen:1,sheenColor:0xffffff,bumpMap:furN,bumpScale:1.1,side:THREE.DoubleSide}),
    beard:()=>new THREE.MeshPhysicalMaterial({color:0xe9e6de,roughness:.95,sheen:1,sheenColor:0xffffff,bumpMap:furN,bumpScale:1.2,side:THREE.DoubleSide}),
    gold:()=>new THREE.MeshStandardMaterial({color:0xd8a84a,metalness:.9,roughness:.3}),
    eye:()=>new THREE.MeshStandardMaterial({...vc,roughness:.18}),
  };
  if(dad)Object.assign(MATS,{
    coat:()=>new THREE.MeshPhysicalMaterial({map:plaidTex(),roughness:.9,sheen:.5,sheenColor:0x8aa0c0,bumpMap:cloth,bumpScale:.6,side:THREE.DoubleSide}),
    pants:()=>new THREE.MeshPhysicalMaterial({color:0x3b3f46,roughness:.92,sheen:.5,sheenColor:0x777f8a,bumpMap:cloth,bumpScale:.6}),
    leather:()=>new THREE.MeshStandardMaterial({color:0x5a3b25,roughness:.8,bumpMap:grain,bumpScale:.5,side:THREE.DoubleSide}),
    hair:()=>new THREE.MeshStandardMaterial({color:0x3a2314,roughness:.7,bumpMap:furN,bumpScale:2,side:THREE.DoubleSide})});
  if(deer)Object.assign(MATS,{
    coat:()=>new THREE.MeshPhysicalMaterial({...vc,roughness:.95,sheen:.6,sheenColor:0x9a6a40,bumpMap:furN,bumpScale:1.6,side:THREE.DoubleSide}),
    muzzle:()=>new THREE.MeshStandardMaterial({color:0x8a5a38,roughness:.95,bumpMap:furN,bumpScale:1.4,side:THREE.DoubleSide}),
    leather:()=>new THREE.MeshStandardMaterial({color:0x1b120d,roughness:.35,side:THREE.DoubleSide}),
    antler:()=>new THREE.MeshStandardMaterial({color:0xcbb491,roughness:.6,bumpMap:grain,bumpScale:1,side:THREE.DoubleSide}),
    nose:()=>new THREE.MeshStandardMaterial({color:0x120b09,roughness:.25,side:THREE.DoubleSide}),
    harness:()=>new THREE.MeshStandardMaterial({color:0x8e1418,roughness:.5,side:THREE.DoubleSide})});
  const headMats=[],meshes={};
  for(const [name,d] of Object.entries(D.parts)){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(bin(d.p,Float32Array),3));
    g.setAttribute('uv',new THREE.BufferAttribute(bin(d.uv,Float32Array),2));
    g.setAttribute('color',new THREE.BufferAttribute(bin(d.c,Float32Array),3));
    g.setAttribute('skinIndex',new THREE.BufferAttribute(bin(d.si,Uint16Array),4));
    g.setAttribute('skinWeight',new THREE.BufferAttribute(bin(d.sw,Float32Array),4));
    g.setIndex(new THREE.BufferAttribute(bin(d.f,Uint32Array),1));g.computeVertexNormals();
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),2.6);
    const m=new THREE.SkinnedMesh(g,MATS[name]());m.castShadow=m.receiveShadow=true;m.frustumCulled=true;root.add(m);m.bind(skeleton,new THREE.Matrix4());meshes[name]=m;
    if(HEAD.includes(name))headMats.push(m.material);
  }
  /* fur and coat also contain the hat: split those triangles by head weight so first person can hide them */
  for(const name of dad||deer?[]:['coat','fur']){const m=meshes[name],g=m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,ix=g.index.array;
    const hs=['head','hat1','hat2'].map(n=>D.bones.findIndex(b=>b.n===n));
    const isHead=v=>{let w=0;for(let k=0;k<4;k++)if(hs.includes(si.getComponent(v,k)))w+=sw.getComponent(v,k);return w>.5};
    const body=[],head=[];for(let i=0;i<ix.length;i+=3)(isHead(ix[i])?head:body).push(ix[i],ix[i+1],ix[i+2]);
    g.setIndex(body.concat(head));g.addGroup(0,body.length,0);g.addGroup(body.length,head.length,1);
    const hm=m.material.clone();headMats.push(hm);m.material=[m.material,hm]}

  root.userData.char=true;
  const meshEntries=Object.entries(meshes);
  const lambertOf=m=>{const c=m.map?new THREE.Color(dad?0x27405c:0xffffff):m.color.clone();
    return new THREE.MeshLambertMaterial({color:c,vertexColors:!!m.vertexColors,side:m.side,colorWrite:m.colorWrite,depthWrite:m.depthWrite})};
  const origMats=meshEntries.map(([,m])=>m.material);
  const simpMats=origMats.map(m=>Array.isArray(m)?m.map(lambertOf):lambertOf(m));
  const simpHeadMats=[];
  meshEntries.forEach(([name],i)=>{if(HEAD.includes(name))simpHeadMats.push(simpMats[i]);else if(Array.isArray(simpMats[i]))simpHeadMats.push(simpMats[i][1])});
  let simple=false;

  /* ----- rest pose: bring the arms down from the A-pose ----- */
  const down={},inv={};
  for(const [s,k] of[['l',1],['r',-1]]){
    const a=V3(D.bones.find(b=>b.n==='upperarm_'+s).h),b=V3(D.bones.find(b=>b.n==='lowerarm_'+s).h);
    const sign=Math.sign(b.x-a.x);
    down[s]=new THREE.Quaternion().setFromUnitVectors(b.sub(a).normalize(),new THREE.Vector3(sign*.3,-1,.03).normalize());
    inv[s]=down[s].clone().invert()}
  const q=new THREE.Quaternion(),q2=new THREE.Quaternion(),e=new THREE.Euler();
  const rot=(n,x=0,y=0,z=0)=>B[n].quaternion.setFromEuler(e.set(x,y,z,'YXZ'));
  const restFoot=(()=>{const v=new THREE.Vector3();B.foot_l.getWorldPosition(v);return v.y})();
  const tmp=new THREE.Vector3(),tmp2=new THREE.Vector3();
  let pr=0,sl=0,hold=0,flinch=0,t=0,phase=0,amt=0,run=0,cr=0,air=0,face=0,first=false,lastSpeed=0,belly=0,bellyV=0;
  const hat={x:0,z:0,vx:0,vz:0};

  return {
    root,eye:D.eye,phase:()=>phase,hit(){flinch=1},
    setFirst(v){if(v===first)return;first=v;for(const m of headMats){m.colorWrite=!v;m.depthWrite=!v}for(const m of simpHeadMats){m.colorWrite=!v;m.depthWrite=!v}},
    setSimple(v){if(!!v===simple)return;simple=!!v;meshEntries.forEach(([,m],i)=>{m.material=simple?simpMats[i]:origMats[i]})},
    /* s = {x,y,z,heading,speed,running,crouch,airborne,vy,look} */
    update(dt,s){
      t+=dt;const k=1-Math.exp(-dt*12);
      amt+=(Math.min(1,s.speed/1.6)-amt)*k;run+=((s.running&&s.speed>.5?1:0)-run)*k;cr+=((s.crouch?1:0)-cr)*k;pr+=((s.prone?1:0)-pr)*(1-Math.exp(-dt*7));sl+=((s.slide?1:0)-sl)*(1-Math.exp(-dt*16));flinch*=Math.exp(-dt*6);air+=((s.airborne?1:0)-air)*(1-Math.exp(-dt*18));
      let d=s.heading-face;d=Math.atan2(Math.sin(d),Math.cos(d));face+=d*(first?1:1-Math.exp(-dt*11));
      phase+=dt*(s.speed>.1?3.2+s.speed*2.1:0);
      const rolling=s.roll!=null,tuck=rolling?Math.min(1,Math.min(s.roll,1-s.roll)*6):0;
      const sn=Math.sin(phase),cs=Math.cos(phase),g=(1-air)*(1-pr)*(1-sl)*(1-tuck);
      const leg=(.55+.35*run-.2*cr)*amt*g;
      for(const [side,k2] of[['l',1],['r',-1]]){
        const sw=sn*k2,lift=Math.max(0,cs*k2);
        const thigh=-sw*leg-cr*.95-air*(.75+.25*k2),knee=lift*(1.0+.7*run)*amt*g+cr*1.65+air*1.35+.04;
        rot('thigh_'+side,thigh,0,k2*.045);rot('calf_'+side,knee);rot('foot_'+side,-(thigh+knee)*(1-air*.6)*.92);
        /* arms: swing opposite to the legs, flail when jumping */
        const swing=sw*(.5+.55*run)*amt*g-cr*.35;
        q.setFromEuler(e.set(swing,0,k2*(air*(1.9+Math.sin(t*22)*.25)+run*.12+.02),'ZXY'));
        B['upperarm_'+side].quaternion.copy(q).multiply(down[side]);
        const bend=-(.18+run*1.25+cr*.6+Math.max(0,-sw)*.4*amt+air*.3);
        tmp.copy(X).applyQuaternion(inv[side]);B['lowerarm_'+side].quaternion.setFromAxisAngle(tmp,bend);
        if(!simple)for(const f of['index','middle','ring','pinky'])for(const j of['01','02','03']){const b=B[`${f}_${j}_${side}`];if(b){tmp.copy(Z).applyQuaternion(inv[side]);b.quaternion.setFromAxisAngle(tmp,-k2*.22)}}
      }
      const L=(n,x,y,z,w)=>{if(w<.001)return;q2.setFromEuler(e.set(x,y,z,'YXZ'));B[n].quaternion.slerp(q2,w)};
      const arm=(side,x,z,bend,w)=>{if(w<.001)return;q.setFromEuler(e.set(x,0,z,'ZXY'));q.multiply(down[side]);B['upperarm_'+side].quaternion.slerp(q,w);tmp.copy(X).applyQuaternion(inv[side]);q2.setFromAxisAngle(tmp,bend);B['lowerarm_'+side].quaternion.slerp(q2,w)};
      const crawl=Math.sin(phase*1.1)*Math.min(1,s.speed*1.6);
      for(const [side,k2] of[['l',1],['r',-1]]){
        /* crawling: elbows and knees take turns */
        const c2=crawl*k2;
        L('thigh_'+side,-.05-Math.max(0,c2)*.75,0,k2*(.16+Math.max(0,c2)*.35),pr);L('calf_'+side,.1+Math.max(0,c2)*1.2,0,0,pr);L('foot_'+side,.9,0,0,pr);
        arm(side,-2.45-c2*.45,k2*.35,-1.25+c2*.5,pr);
        /* slide: one leg out in front, the other folded */
        L('thigh_'+side,k2>0?-.45:-1.05,0,k2*.08,sl);L('calf_'+side,k2>0?.1:1.9,0,0,sl);L('foot_'+side,.3,0,0,sl);arm(side,k2>0?.9:-.4,k2*.75,-.6,sl);
        /* roll: tuck into a ball */
        L('thigh_'+side,-2.1,0,k2*.1,tuck);L('calf_'+side,2.3,0,0,tuck);arm(side,-1.25,k2*.1,-1.7,tuck);
      }
      if(s.block>0){for(const [side,k2] of[['l',1],['r',-1]])arm(side,-.45,k2*1.15,-.35,s.block)}
      const breathe=simple?0:Math.sin(t*1.9)*.018*(1-amt);
      const lean=(amt*(.05+.2*run)+cr*.42-air*.1)*(1-pr)*(1-sl);
      /* silly waddle */
      const waddle=simple?0:sn*.075*amt*g*(1-run*.5);
      rot('pelvis',lean*.35,sn*.09*amt,waddle);
      rot('spine_01',lean*.25+breathe,-sn*.06*amt,-waddle*.6);
      rot('spine_02',lean*.2+breathe,-sn*.08*amt,-waddle*.4);
      rot('spine_03',lean*.2,-sn*.05*amt,0);
      const look=THREE.MathUtils.clamp(-s.look,-.6,.6)-flinch*.5;
      rot('neck_01',look*.35-lean*.4);rot('head',look*.55-lean*.45,0,-waddle*.5);
      /* gunfire reaction, roll curl, lifting the head while flat */
      B.spine_02.rotation.x-=flinch*.35;B.spine_01.rotation.x+=tuck*.6;B.spine_03.rotation.x+=tuck*.5+sl*.1;B.neck_01.rotation.x+=tuck*.5-pr*.55+sl*.3;B.head.rotation.x+=-pr*.55+sl*.3;
      if(s.block>0)B.head.rotation.y+=Math.sin(t*11)*.4*s.block;
      if(!simple){
        /* belly jiggle */
        bellyV+=(-belly*140-bellyV*9)*dt+(amt*Math.abs(cs)*.9+(s.airborne?Math.abs(s.vy)*.12:0))*dt*5*(Math.sin(phase*2)>0?1:-1);belly+=bellyV*dt;
        B.spine_01.scale.set(1+belly*.14,1-belly*.1,1+belly*.22);
        B.spine_02.scale.set(1/B.spine_01.scale.x,1/B.spine_01.scale.y,1/B.spine_01.scale.z);
        /* hat spring */
        const acc=(s.speed-lastSpeed)/Math.max(dt,.001);lastSpeed=s.speed;
        hat.vx+=(-hat.x*70-hat.vx*5+acc*-.9+(s.airborne?s.vy*9:0)+Math.sin(phase*2)*amt*9)*dt;hat.x+=hat.vx*dt;
        hat.vz+=(-hat.z*55-hat.vz*4+d*-22+sn*amt*5)*dt;hat.z+=hat.vz*dt;
        const hx=THREE.MathUtils.clamp(hat.x,-.7,.7),hz=THREE.MathUtils.clamp(hat.z,-.7,.7);
        rot('hat1',hx*.5,0,hz*.5);rot('hat2',hx*.8,0,hz*.8);
      }
      /* place the body: tumble pivot, then keep the lowest foot on the floor */
      const dead=s.dead||0,roll=rolling?s.roll*s.roll*(3-2*s.roll):0;
      let tilt=pr*1.47-sl*1.0,pivot=.95,lift=0;
      if(rolling){tilt=roll*Math.PI*2;pivot=.62}
      if(dead){tilt=-dead*dead*1.5;pivot=0;lift=dead*.2}
      root.position.set(s.x,s.y+lift,s.z);root.rotation.y=face;
      tumble.position.y=pivot;inner.position.y=-pivot;tumble.rotation.x=tilt;tumble.rotation.z=0;
      /* one-handed vault: body leans onto the planted left hand, both legs swing to the other side */
      if(s.hop!=null){const w=Math.min(1,Math.sin(Math.PI*s.hop)*1.5);tumble.rotation.z=w*.75;
        L('thigh_l',-1.25,0,.3,w);L('thigh_r',-1.05,0,.1,w);L('calf_l',1.2,0,0,w);L('calf_r',.7,0,0,w);arm('l',.1,.55,-.1,w);arm('r',-.5,-1.7,-.3,w)}
      B.pelvis.position.copy(B.pelvis.userData.rest);root.updateMatrixWorld(true);
      if(!s.airborne&&!dead){B.foot_l.getWorldPosition(tmp);B.foot_r.getWorldPosition(tmp2);
        const low=Math.min(tmp.y,tmp2.y)-s.y-restFoot;
        if(rolling)tumble.position.y-=tuck*.12;
        else if(pr>.02||sl>.02){B.pelvis.getWorldPosition(tmp);const want=s.y+THREE.MathUtils.lerp(tmp.y-s.y-low,pr>sl?.31:.33,Math.max(pr,sl));tumble.position.y+=want-tmp.y}
        else{B.pelvis.position.y-=low-run*Math.abs(cs)*.06*amt}
        root.updateMatrixWorld(true)}
    },
    /* two-bone IK so that both hands stay on the gun */
    hold(targets){
      for(const [side,T,k2] of[['r',targets[0],-1],['l',targets[1],1]]){
        const up=B['upperarm_'+side],lo=B['lowerarm_'+side],ha=B['hand_'+side];
        const S=up.getWorldPosition(tmp),a=lo.position.length(),b=ha.position.length()+.05;
        const d=T.clone().sub(S);let len=d.length();d.normalize();len=Math.min(len,a+b-.01);
        const pole=new THREE.Vector3(k2*.7,-1,-.2).applyQuaternion(root.quaternion);pole.addScaledVector(d,-pole.dot(d)).normalize();
        const c=THREE.MathUtils.clamp((a*a+len*len-b*b)/(2*a*len),-1,1),E=S.clone().addScaledVector(d,a*c).addScaledVector(pole,a*Math.sqrt(1-c*c));
        const aim=(bone,child,dir)=>{bone.parent.getWorldQuaternion(q2).invert();q.setFromUnitVectors(child.position.clone().normalize(),dir.normalize());bone.quaternion.copy(q2).multiply(q);bone.updateMatrixWorld(true)};
        aim(up,lo,E.clone().sub(S));aim(lo,ha,T.clone().sub(E));
      }
    },
    eyeWorld(out){B.head.getWorldPosition(out);const h=V3(D.bones.find(b=>b.n==='head').h);
      tmp.set(0,D.eye[0]-h.y,D.eye[1]-h.z+.015).applyQuaternion(B.head.getWorldQuaternion(q2));return out.add(tmp)},
  };
}
