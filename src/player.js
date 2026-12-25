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
    const m=new THREE.SkinnedMesh(g,MATS[name]());m.castShadow=m.receiveShadow=true;m.frustumCulled=true;m.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.9,0),2.4);root.add(m);m.bind(skeleton,new THREE.Matrix4());meshes[name]=m;
    if(HEAD.includes(name)&&name!=='skin')headMats.push(m.material);
  }
  /* fur and coat also contain the hat: split those triangles by head weight so first person can hide them */
  for(const name of deer?[]:['coat','fur','skin']){if(!meshes[name])continue;const m=meshes[name],g=m.geometry,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,ix=g.index.array;
    const hs=['head','neck_01','hat1','hat2'].map(n=>D.bones.findIndex(b=>b.n===n));
    const isHead=v=>{let w=0;for(let k=0;k<4;k++)if(hs.includes(si.getComponent(v,k)))w+=sw.getComponent(v,k);return w>.22};
    const body=[],head=[];for(let i=0;i<ix.length;i+=3)(isHead(ix[i])||isHead(ix[i+1])||isHead(ix[i+2])?head:body).push(ix[i],ix[i+1],ix[i+2]);
    g.setIndex(body.concat(head));g.addGroup(0,body.length,0);g.addGroup(body.length,head.length,1);
    const hm=m.material.clone();headMats.push(hm);m.material=[m.material,hm]}

  root.userData.char=true;
  const meshEntries=Object.entries(meshes);
  const lambertOf=m=>{const c=m.map?new THREE.Color(dad?0x27405c:0xffffff):m.color.clone();
    return new THREE.MeshLambertMaterial({color:c,vertexColors:!!m.vertexColors,side:m.side,colorWrite:m.colorWrite,depthWrite:m.depthWrite})};
  const origMats=meshEntries.map(([,m])=>m.material);
  const simpMats=origMats.map(m=>Array.isArray(m)?m.map(lambertOf):lambertOf(m));
  const simpHeadMats=[];
  meshEntries.forEach(([name],i)=>{if(HEAD.includes(name)&&!Array.isArray(simpMats[i]))simpHeadMats.push(simpMats[i]);else if(Array.isArray(simpMats[i]))simpHeadMats.push(simpMats[i][1])});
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
  /* how each one moves: st = stoop, sw = sideways roll, arm = arm swing, up = knee lift, bob = spring */
  const M=deer?{st:-.02,sw:.05,arm:.8,up:1.5,bob:1.6,gaze:.55}:dad?{st:.07,sw:.022,arm:1,up:1,bob:1,gaze:.5}:{st:.0,sw:.07,arm:.85,up:1.05,bob:1.15,gaze:.3};
  const REST=Object.fromEntries(['l','r'].map(k=>[k,{hip:V3(D.bones.find(b=>b.n==='thigh_'+k).h),knee:B['calf_'+k].position.clone(),ank:B['foot_'+k].position.clone(),foot:V3(D.bones.find(b=>b.n==='foot_'+k).h)}]));
  const LT=REST.l.knee.length(),LS=REST.l.ank.length(),pel0=B.pelvis.userData.rest;
  const clamp=THREE.MathUtils.clamp,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  let cyc=Math.random(),px=null,pz=0,mx=0,mz=1,turnR=0,accel=0,acc0=0,shift=Math.random()*9,gz={y:0,x:0,ty:0,tx:0,t:1},land=0,wasAir=false,legW=1;
  const qi=new THREE.Quaternion(),qw=new THREE.Quaternion(),qd=new THREE.Quaternion(),vA=new THREE.Vector3(),vB=new THREE.Vector3(),vC=new THREE.Vector3(),vP=new THREE.Vector3(),vK=new THREE.Vector3();
  /* one leg's foot at phase p (0 = heel strike): along-track position, ankle height, pitch (+ = toes down) */
  const foot={z:0,y:0,a:0,s:0};
  function step(p,duty,travel,lift,w){
    if(p<duty){const k=p/duty,off=sm(.62,1,k);foot.z=travel*(.5-k);foot.a=-.32*(1-sm(0,.16,k))*w*(1-run*.7)+off*(.62+.25*run)*w;foot.y=.14*Math.sin(Math.max(0,foot.a));foot.z+=.14*(1-Math.cos(foot.a))*(foot.a>0?1:0);foot.s=1}
    else{const k=(p-duty)/(1-duty),e2=k-Math.sin(k*6.2832)/6.2832*.75,a0=(.62+.25*run)*w;foot.z=travel*(-.5+e2);foot.a=a0*(1-sm(0,.55,k))+(-.32*(1-run*.7)*w)*sm(.45,1,k)+Math.sin(k*Math.PI)*.25*run*w;foot.y=.14*Math.sin(Math.max(0,a0))*(1-sm(0,.5,k))+lift*Math.sin(Math.PI*Math.pow(k,.8));foot.s=0}
    return foot}
  /* turn a leg so that its ankle reaches the target (character space, y up, z forward) */
  function legIK(side,k2,tx,ty,tz,pitch,w){
    const th=B['thigh_'+side],ca=B['calf_'+side],fo=B['foot_'+side];
    root.getWorldQuaternion(qw);
    th.getWorldPosition(vA);vB.set(tx,ty,tz).applyQuaternion(qw).multiplyScalar(root.scale.x).add(root.position);
    vC.subVectors(vB,vA);const sc=root.scale.x,a=LT*sc,b=LS*sc,len=clamp(vC.length(),.25*sc,(a+b)*.996);vC.normalize();
    vP.set(k2*.22,0,1).applyQuaternion(qw);vP.addScaledVector(vC,-vP.dot(vC)).normalize();
    const c=clamp((a*a+len*len-b*b)/(2*a*len),-1,1);vK.copy(vC).multiplyScalar(a*c).addScaledVector(vP,a*Math.sqrt(1-c*c));
    const swing=(bone,rest,dir)=>{bone.parent.getWorldQuaternion(qi).invert();qi.multiply(qw);qd.copy(qw).invert();vP.copy(dir).applyQuaternion(qd).normalize();qd.setFromUnitVectors(tmp2.copy(rest).normalize(),vP);qi.multiply(qd);bone.quaternion.slerp(qi,w);bone.updateWorldMatrix(false,false)};
    swing(th,REST[side].knee,vK);vK.copy(vC).multiplyScalar(len).add(vA);ca.getWorldPosition(vA);vK.sub(vA);swing(ca,REST[side].ank,vK);
    ca.getWorldQuaternion(qi).invert();qi.multiply(qw).multiply(qd.setFromAxisAngle(X,pitch));fo.quaternion.slerp(qi,w)}

  /* seen through his own eyes the coat would be hollow at the neck: close it with cloth, only in first person */
  let cap=null;
  if(!deer){const g=new THREE.SphereGeometry(1,28,14),h=D.bones.find(b=>b.n==='spine_03').h,cm=meshes.coat.material;g.scale(dad?.15:.185,.075,dad?.115:.15);
    cap=new THREE.Mesh(g,(Array.isArray(cm)?cm[0]:cm).clone());if(cap.material.map){cap.material.map=cap.material.map.clone();cap.material.map.repeat.set(4,2)}cap.position.set(0,1.455-h[1],.015-h[2]);cap.visible=false;cap.receiveShadow=true;B.spine_03.add(cap)}
  /* the reindeer's winter coat: a thick ruff that closes the neck, a scarf, a tail and a warm nose */
  const swayers=[];
  if(deer){
    const on=(bone,g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;const h=D.bones.find(b=>b.n===bone).h;g.translate(-h[0],-h[1],-h[2]);B[bone].add(o);return o};
    const rr=(()=>{let v=11;return()=>(v=v*16807%2147483647)/2147483647})();
    const tufts=(rows,col)=>{const P=[],C=[],c=new THREE.Color(),o=new THREE.Object3D(),v=new THREE.Vector3();
      for(const [y,rx,rz,cz,n,len,wd] of rows)for(let i=0;i<n;i++){const a=(i+rr()*.7)/n*6.2832,front=Math.max(0,Math.cos(a)),L=len*(.75+rr()*.5)*(1+front*.55),x=Math.sin(a)*rx,z=cz+Math.cos(a)*rz;
        o.position.set(x,y+(rr()-.5)*.02,z);o.lookAt(x+Math.sin(a)*.42,y-1,z+Math.cos(a)*.42);o.updateMatrix();c.set(col[rr()<.5?0:1]).lerp(new THREE.Color(0xf4e6cf),front*.65);
        const w=wd*(.8+rr()*.5),q3=[[-w,0,0],[w,0,0],[w*.75,w*.35,L*.5],[-w*.75,w*.35,L*.5],[0,.004,L]];
        for(const k of[0,1,2,0,2,3,3,2,4]){v.set(...q3[k]).applyMatrix4(o.matrix);P.push(v.x,v.y,v.z);const sh=k<2?.62:k===4?1.08:.88;C.push(c.r*sh,c.g*sh,c.b*sh)}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.computeVertexNormals();return g};
    const furM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}),knit=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#a5161c';g.fillRect(0,0,64,64);for(let y=0;y<64;y+=8)for(let x=0;x<64;x+=8){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x,y,1.5,8);g.fillStyle='rgba(255,190,170,.18)';g.fillRect(x+3,y+1,2,5)}g.fillStyle='#efe3cc';g.fillRect(0,0,14,64);
      const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(9,2);return tx})();
    const knitM=new THREE.MeshStandardMaterial({map:knit,roughness:1,side:THREE.DoubleSide});
    on('spine_03',tufts([[1.39,.185,.135,.02,54,.12,.022],[1.44,.165,.13,.022,50,.12,.022],[1.49,.12,.115,.022,40,.12,.02]],[0xb98a58,0xa87848]),furM);
    const ring=new THREE.TorusGeometry(.092,.036,12,36);ring.rotateX(Math.PI/2);ring.scale(1.02,1.15,1.05);ring.translate(0,1.53,.018);on('neck_01',ring,knitM);
    const ring2=new THREE.TorusGeometry(.104,.032,12,36);ring2.rotateX(Math.PI/2+.14);ring2.translate(0,1.487,.02);on('spine_03',ring2,knitM);
    for(const [x,len,ry] of[[.045,.3,.12],[-.02,.22,-.2]]){const h=new THREE.Group(),h0=D.bones.find(b=>b.n==='spine_03').h;h.position.set(x-h0[0],1.47-h0[1],.135-h0[2]);h.rotation.y=ry;B.spine_03.add(h);
      const g=new THREE.BoxGeometry(.085,len,.018,4,8,1);{const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(1-u.getY(i))*.36,u.getX(i)*.7)}g.translate(0,-len/2,0);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+Math.sin(p.getY(i)*14)*.008+.085*Math.min(1,-p.getY(i)*7));g.computeVertexNormals();const o=new THREE.Mesh(g,knitM);o.castShadow=true;h.add(o);swayers.push(h)}
    {const h=new THREE.Group(),h0=D.bones.find(b=>b.n==='pelvis').h;h.position.set(0,1.02-h0[1],-.115-h0[2]);B.pelvis.add(h);const g=tufts([[0,.02,.02,0,16,.13,.022],[.02,.03,.025,0,16,.1,.02]],[0xf2e4cc,0xd9bd94]);g.rotateX(.75);const o=new THREE.Mesh(g,furM);o.castShadow=true;h.add(o);h.userData.tail=true;swayers.push(h)}
    meshes.nose.material.color.set(0xb01712);meshes.nose.material.emissive=new THREE.Color(0xff2a14);meshes.nose.material.emissiveIntensity=.12;
  }
  return {
    root,eye:D.eye,phase:()=>phase,hit(){flinch=1},
    setFirst(v){if(v===first)return;first=v;if(cap)cap.visible=v;for(const m of headMats){m.colorWrite=!v;m.depthWrite=!v}for(const m of simpHeadMats){m.colorWrite=!v;m.depthWrite=!v}},
    setSimple(v){if(!!v===simple)return;simple=!!v;meshEntries.forEach(([,m],i)=>{m.material=simple?simpMats[i]:origMats[i]})},
    /* s = {x,y,z,heading,speed,running,crouch,airborne,vy,look} */
    update(dt,s){
      t+=dt;const k=1-Math.exp(-dt*12);
      amt+=(Math.min(1,s.speed/1.6)-amt)*k;run+=((s.running&&s.speed>.5?1:0)-run)*k;cr+=((s.crouch?1:0)-cr)*k;pr+=((s.prone?1:0)-pr)*(1-Math.exp(-dt*7));sl+=((s.slide?1:0)-sl)*(1-Math.exp(-dt*16));flinch*=Math.exp(-dt*6);air+=((s.airborne?1:0)-air)*(1-Math.exp(-dt*18));
      let d=s.heading-face;d=Math.atan2(Math.sin(d),Math.cos(d));face+=d*(first?1:1-Math.exp(-dt*11));
      /* real direction of travel in the character's own frame, so that side and back steps go the right way */
      const dtS=Math.max(dt,.001);if(px!==null){const vx=(s.x-px)/dtS,vz=(s.z-pz)/dtS,v=Math.hypot(vx,vz),kk=1-Math.exp(-dt*12);
        let lx=0,lz=1;if(v>.25&&v<12){const c=Math.cos(face),n=Math.sin(face);lx=(vx*c-vz*n)/v;lz=(vx*n+vz*c)/v}
        mx+=(lx-mx)*kk;mz+=(lz-mz)*kk}px=s.x;pz=s.z;
      turnR+=(clamp(d/dtS*(1-Math.exp(-dt*11)),-7,7)-turnR)*(1-Math.exp(-dt*9));accel+=(clamp((s.speed-acc0)/dtS,-14,14)-accel)*(1-Math.exp(-dt*7));acc0=s.speed;
      if(wasAir&&!s.airborne)land=1;wasAir=!!s.airborne;land*=Math.exp(-dt*7);
      /* gait: stride grows with speed; a foot on the ground travels back exactly as fast as the body goes forward */
      const spin=s.speed<.15?clamp(Math.abs(turnR)*.45,0,1):0,stepAmt=Math.max(amt,spin),stride=(.55+.5*s.speed)*(1-.12*cr),duty=clamp(.78/stride,.3,.64);
      cyc=(cyc+dt*(s.speed>.1?s.speed/stride:spin>.05?1.5:0))%1;
      phase=cyc*Math.PI*2+Math.PI*.5;
      const rolling=s.roll!=null,tuck=rolling?Math.min(1,Math.min(s.roll,1-s.roll)*6):0;
      const sn=Math.sin(phase),cs=Math.cos(phase),g=(1-air)*(1-pr)*(1-sl)*(1-tuck);
      const leg=(.55+.35*run-.2*cr)*amt*g;
      for(const [side,k2] of[['l',1],['r',-1]]){
        const sw=sn*k2,lift=Math.max(0,cs*k2);
        const thigh=-sw*leg-cr*.95-air*(.75+.25*k2),knee=lift*(1.0+.7*run)*amt*g+cr*1.65+air*1.35+.04;
        rot('thigh_'+side,thigh,0,k2*.045);rot('calf_'+side,knee);rot('foot_'+side,-(thigh+knee)*(1-air*.6)*.92);
        /* arms: swing opposite to the legs, flail when jumping */
        const swing=(sw*(.4+.22*run)*M.arm+run*.16)*amt*g*clamp(mz*1.4,-.6,1)-cr*.3-(land*.25);
        q.setFromEuler(e.set(swing,0,k2*(air*(.75+Math.sin(t*9)*.12)+run*.07+.03+(dad||deer?0:.07)),'ZXY'));
        B['upperarm_'+side].quaternion.copy(q).multiply(down[side]);
        const bend=-(-.42+(1-amt)*.14+run*1.25+cr*.75+Math.max(0,-sw)*(.4+.1*run)*amt+air*.5);
        tmp.copy(X).applyQuaternion(inv[side]);B['lowerarm_'+side].quaternion.setFromAxisAngle(tmp,bend);
        if(!simple)for(const f of['index','middle','ring','pinky'])for(const j of['01','02','03']){const b=B[`${f}_${j}_${side}`];if(b){tmp.copy(Z).applyQuaternion(inv[side]);b.quaternion.setFromAxisAngle(tmp,-k2*.22)}}
      }
      const L=(n,x,y,z,w)=>{if(w<.001)return;q2.setFromEuler(e.set(x,y,z,'YXZ'));B[n].quaternion.slerp(q2,w)};
      const arm=(side,x,z,bend,w)=>{if(w<.001)return;q.setFromEuler(e.set(x,0,z,'ZXY'));q.multiply(down[side]);B['upperarm_'+side].quaternion.slerp(q,w);tmp.copy(X).applyQuaternion(inv[side]);q2.setFromAxisAngle(tmp,bend);B['lowerarm_'+side].quaternion.slerp(q2,w)};
      const crawl=Math.sin(phase)*Math.min(1,s.speed*1.6);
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
      const puffed=Math.max(run,0),breathe=simple?0:Math.sin(t*(1.7+puffed*2.2))*(.016+.014*puffed);
      const lean=(amt*(.035+.2*run)*clamp(mz*1.3,-.4,1)+cr*.42-air*.06+M.st+clamp(accel*.012,-.13,.13)+land*.22)*(1-pr)*(1-sl);
      const bank=clamp(-turnR*s.speed*.012,-.16,.16)*g,idle=(1-Math.max(amt,spin))*(1-cr*.6)*g;
      /* standing still: weight goes from one leg to the other, eyes wander */
      shift+=dt;const rest1=Math.tanh(Math.sin(shift*.42)*2.6)*idle;
      gz.t-=dt;if(gz.t<=0){gz.t=(s.search?.7:1.6)+Math.random()*(s.search?.8:3.2);const wide=s.search?1.5:1;gz.ty=(Math.random()*2-1)*M.gaze*wide;gz.tx=(Math.random()-.6)*.22}
      {const kk=1-Math.exp(-dt*(s.search?6:3.5)),on=first||s.block>0?0:Math.max(idle,s.search?.8:amt*.15);gz.y+=(gz.ty*on-gz.y)*kk;gz.x+=(gz.tx*on-gz.x)*kk}
      /* silly waddle */
      const waddle=simple?0:cs*M.sw*amt*g*(1-run*.35)*-1;
      const tw=sn*amt*g*(1-cr*.4);
      rot('pelvis',lean*.3,tw*(.09+.06*run)*-1,waddle+bank*.5+rest1*.05);
      rot('spine_01',lean*.3+breathe,tw*(.07+.05*run),-waddle*.7+bank*.25-rest1*.035);
      rot('spine_02',lean*.25+breathe,tw*(.08+.06*run)+gz.y*.12,-waddle*.45+bank*.25-rest1*.03);
      rot('spine_03',lean*.2-breathe*.6,tw*(.07+.05*run)+gz.y*.18,0);
      const look=THREE.MathUtils.clamp(-s.look,-.6,.6)-flinch*.5;
      const still=tw*(.13+.1*run),nod=deer?Math.sin(phase*2)*.07*amt:Math.sin(phase*2)*.018*amt;
      rot('neck_01',look*.35-lean*.45+gz.x*.4+nod,-still*.5+gz.y*.3,-bank*.4);rot('head',look*.55-lean*.5+gz.x*.6-nod*.5+(deer?Math.sin(t*.9)*.03*idle:0),-still*.5+gz.y*.4,-waddle*.4-bank*.5+(deer?gz.y*.18:0));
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
        hat.vx+=(-hat.x*70-hat.vx*5+acc*-.9+(s.airborne?s.vy*9:0)+Math.sin(phase*2)*amt*6)*dt;hat.x+=hat.vx*dt;
        hat.vz+=(-hat.z*55-hat.vz*4+d*-22+sn*amt*5)*dt;hat.z+=hat.vz*dt;
        const hx=THREE.MathUtils.clamp(hat.x,-.7,.7),hz=THREE.MathUtils.clamp(hat.z,-.7,.7);
        rot('hat1',hx*.5,0,hz*.5);rot('hat2',hx*.8,0,hz*.8);
      }
      for(const h of swayers){if(h.userData.tail){h.rotation.z=Math.sin(t*(s.block>0?16:7))*(.18+.25*Math.max(0,Math.sin(t*.8)))}else{h.rotation.x=-(amt*.35+run*.5)+Math.sin(phase*2+h.position.x*20)*.1*amt+Math.sin(t*1.3+h.position.x*30)*.025;h.rotation.z=clamp(turnR*.06,-.4,.4)}}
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
        else{B.pelvis.position.y-=low}
        root.updateMatrixWorld(true)}
      const lw=s.airborne||dead||rolling||s.hop!=null?0:clamp(g,0,1);legW+=(lw-legW)*(lw<legW?1-Math.exp(-dt*22):1-Math.exp(-dt*14));
      const wl=Math.min(legW,1-clamp(pr+sl,0,1));if(wl>.01&&!dead&&s.hop==null){
        /* body height: lowest just after the foot lands, highest over the straight leg when walking; the other way round when running */
        const w=stepAmt,trav=s.speed>.1?stride*duty*amt:0,b2=Math.cos((cyc*2-duty*.5)*Math.PI*2),bob=(b2*(-.017*(1-run)+.0*run)-run*.045*Math.cos((cyc*2-duty)*Math.PI*2))*amt*M.bob;
        const drop=.022+.028*amt+.03*run+cr*.41+land*.13+Math.abs(rest1)*.012,sx=(-cs*-.0+Math.sin(cyc*6.2832)*(.028+.0*run)*amt*(1-run*.6)+rest1*.045);
        vK.set(pel0.x+sx,pel0.y-drop+bob,pel0.z-cr*.12);B.pelvis.position.lerp(vK,wl);B.pelvis.updateWorldMatrix(false,true);
        const lift=(.07+.17*run+(deer?.09:0))*M.up*amt+spin*.07;
        for(const [side,k2,o] of[['l',1,0],['r',-1,.5]]){const R0=REST[side].foot,f=step((cyc+o)%1,duty,trav,lift,amt*clamp(mz*1.4,-.4,1));
          let tap=0;if(deer&&side==='r'&&idle>.8){const q3=(t%6.5)/.42;if(q3<3)tap=Math.abs(Math.sin(q3*Math.PI))*.09}
          const narrow=1-.45*amt*Math.abs(mz)-.15*run*amt,cz=cr*(k2>0?.13:-.13)*(1-amt);
          legIK(side,k2,R0.x*narrow+f.z*mx,R0.y+f.y+tap,R0.z+f.z*mz+cz+run*.03*amt,f.a*.95+tap*2,wl)}
        root.updateMatrixWorld(true)}
      /* lying down: the hands reach out over the floor in turn and pull */
      if(pr>.55&&!dead){B.neck_01.getWorldPosition(vA);const fx=Math.sin(face),fz=Math.cos(face),W=[];
        for(const [k2,o] of[[-1,-1],[1,1]]){const c2=crawl*o,ah=.3+c2*.15,sd=.19*k2;W.push(new THREE.Vector3(vA.x+fx*ah+fz*sd,s.y+.085+Math.max(0,c2)*.05,vA.z+fz*ah-fx*sd))}
        this.hold(W,1)}
    },
    /* two-bone IK so that both hands stay on the gun */
    hold(targets,flat=0){
      for(const [side,T,k2] of[['r',targets[0],-1],['l',targets[1],1]]){
        const up=B['upperarm_'+side],lo=B['lowerarm_'+side],ha=B['hand_'+side];
        const S=up.getWorldPosition(tmp),a=lo.position.length(),b=ha.position.length()+.05;
        const d=T.clone().sub(S);let len=d.length();d.normalize();len=Math.min(len,a+b-.01);
        const pole=(flat?new THREE.Vector3(k2,.25,-.5):new THREE.Vector3(k2*.7,-1,-.2)).applyQuaternion(root.quaternion);pole.addScaledVector(d,-pole.dot(d)).normalize();
        const c=THREE.MathUtils.clamp((a*a+len*len-b*b)/(2*a*len),-1,1),E=S.clone().addScaledVector(d,a*c).addScaledVector(pole,a*Math.sqrt(1-c*c));
        const aim=(bone,child,dir)=>{bone.parent.getWorldQuaternion(q2).invert();q.setFromUnitVectors(child.position.clone().normalize(),dir.normalize());bone.quaternion.copy(q2).multiply(q);bone.updateMatrixWorld(true)};
        aim(up,lo,E.clone().sub(S));aim(lo,ha,T.clone().sub(E));
      }
    },
    /* put the body under a first-person camera: neck just behind and below the eyes, whatever the pose */
    under(cam,yaw,back,drop){B.neck_01.getWorldPosition(tmp);root.position.x+=cam.x+Math.sin(yaw)*back-tmp.x;root.position.z+=cam.z+Math.cos(yaw)*back-tmp.z;if(pr<.4)root.position.y+=Math.min(0,cam.y-drop-tmp.y);root.updateMatrixWorld(true)},
    neckY(){return B.neck_01.getWorldPosition(tmp).y},
    get sway(){return{x:Math.sin(cyc*6.2832)*amt*(1-cr*.4),y:Math.cos((cyc*2-.3)*6.2832)*amt*(1+run*.9)*(1-cr*.4),land}},
    eyeWorld(out){B.head.getWorldPosition(out);const h=V3(D.bones.find(b=>b.n==='head').h);
      tmp.set(0,D.eye[0]-h.y,D.eye[1]-h.z+.015).applyQuaternion(B.head.getWorldQuaternion(q2));return out.add(tmp)},
  };
}
