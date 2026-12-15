import * as THREE from 'three';

/* snowy garden, roof, fence and the sleigh */
export const BOUNDS={x0:-18,x1:21.5,z0:-16,z1:13.6};
export const SLEIGH={x:1,z:9.6};
export const CHIMNEY={x:0,z:-2.65};
export const LADDER={x:-12.45,z:2.0,inX:-11.15,inZ:2.0};
export const chimneyTop=FL=>FL+7.15;
export function createYard({scene,solids,FL,rnd,canvasTex,decor}){
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const D=decor||scene;
const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
const solid=(x0,x1,z0,z1)=>solids.push([x0,x1,z0,z1,-1,2.2]);
const add=(g,m,x,y,z,to=scene,cast=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;to.add(o);return o};
const box=(w,h,d,m,x,y,z,to,cast)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,to,cast);
const jitter=(g,a)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=Math.sin(p.getX(i)*91+p.getY(i)*57+p.getZ(i)*73);p.setXYZ(i,p.getX(i)*(1+k*a),p.getY(i)+k*a*.3,p.getZ(i)*(1+k*a))}g.computeVertexNormals();return g};
const snowM=std(0xdfe8fb,{roughness:.95}),woodM=std(0x3a281b),darkM=std(0x191210);

/* ---------- roof with snow ---------- */
const eave=FL+3.1,rise=3.2,zc=-2.8,half=8.4;
for(const s of[-1,1]){const len=Math.hypot(half,rise),a=Math.atan2(rise,half);const r=box(29.4,.16,len,snowM,2.2,eave+rise/2+.05,zc+s*half/2,scene,false);r.rotation.x=s*a}
const gable=new THREE.Shape([new THREE.Vector2(-7.9,0),new THREE.Vector2(7.9,0),new THREE.Vector2(0,3.0)]);
const gm=std(0x4c5666,{side:THREE.DoubleSide});
for(const x of[-12.02,16.42]){const g=add(new THREE.ShapeGeometry(gable),gm,x,eave,zc,scene,false);g.rotation.y=Math.PI/2}
{const top=chimneyTop(FL),brickM=canvasTex(128,128,g=>{g.fillStyle='#b8a89a';g.fillRect(0,0,128,128);for(let r=0;r<8;r++)for(let c=-1;c<4;c++){g.fillStyle=`hsl(${8+rnd()*10},${42+rnd()*14}%,${24+rnd()*12}%)`;g.fillRect(c*42+(r%2)*21+2,r*16+2,38,12)}},1,2),bm=std(0xffffff,{map:brickM});
  bm.userData.flatColor='#8a5547';
  for(const s of[-1,1]){box(.16,1.9,.92,bm,CHIMNEY.x+s*.38,top-.95,CHIMNEY.z,scene,false);box(.6,1.9,.16,bm,CHIMNEY.x,top-.95,CHIMNEY.z+s*.38,scene,false);
    box(.2,.09,1.02,snowM,CHIMNEY.x+s*.39,top+.02,CHIMNEY.z,D,false);box(.6,.09,.2,snowM,CHIMNEY.x,top+.02,CHIMNEY.z+s*.39,D,false)}
  box(.6,.05,.6,darkM,CHIMNEY.x,top-1.55,CHIMNEY.z,scene,false)}
/* band between the two storeys */
const band=std(0xc9c2b2);for(const z of[5.09,-10.69])box(28.6,.2,.04,band,2.2,3.17,z,D,false);for(const x of[-12.09,16.49])box(.04,.2,15.8,band,x,3.17,-2.8,D,false);

/* ---------- fence ---------- */
const {x0,x1,z0,z1}=BOUNDS;
function fence(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),n=Math.round(L/1.5),along=Math.abs(bx-ax)>0;
  for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;box(.13,1.25,.13,woodM,x,.6,z);box(.18,.07,.18,snowM,x,1.26,z,D,false)}
  for(const y of[.45,.92]){box(along?L:.07,.11,along?.07:L,woodM,(ax+bx)/2,y,(az+bz)/2);box(along?L:.08,.03,along?.08:L,snowM,(ax+bx)/2,y+.07,(az+bz)/2,D,false)}
  solid(Math.min(ax,bx)-.06,Math.max(ax,bx)+.06,Math.min(az,bz)-.06,Math.max(az,bz)+.06)}
fence(x0,z0,x1,z0);fence(x0,z1,x1,z1);fence(x0,z0,x0,z1);fence(x1,z0,x1,z1);

/* ---------- pines ---------- */
const needle=std(0x1d3a2a,{roughness:1,side:THREE.DoubleSide});
function pine(x,z,h){add(new THREE.CylinderGeometry(.1,.16,h*.3,10),woodM,x,h*.15,z);
  for(let i=0;i<6;i++){const t=i/6,r=h*.3*(1-t*.8),y=h*(.2+t*.72),th=h*.24;
    add(jitter(new THREE.ConeGeometry(r,th,40,3,true),.11),needle,x,y+th/2,z,i<2?scene:D);
    add(jitter(new THREE.ConeGeometry(r*.62,th*.55,32,2,true),.12),snowM,x,y+th*.77,z,D,false)}
  solid(x-.3,x+.3,z-.3,z+.3)}
for(const [x,z,h] of[[-16,-12,4],[-15,-6,3.2],[-16,7,4.6],[-14,11,3],[-9,12,3.8],[-4,12.4,2.8],[10,12,3.6],[15,11,4.4],[19.5,7,3.2],[19,-3,4],[19.5,-12,3.4],[11,-14,4.2],[3,-14.5,3],[-9,-14,3.6]])pine(x,z,h);

/* ---------- bits of the garden ---------- */
function snowman(x,z){for(const [r,y] of[[.45,.38],[.31,1.02],[.21,1.48]])add(jitter(new THREE.SphereGeometry(r,28,20),.012),snowM,x,y,z);
  for(const s of[-1,1]){add(new THREE.SphereGeometry(.028,10,8),darkM,x+s*.07,1.53,z-.19,D);const a=add(new THREE.CylinderGeometry(.015,.02,.6,8),woodM,x+s*.5,1.1,z,D);a.rotation.z=s*-1.1}
  const n=add(new THREE.ConeGeometry(.035,.2,10),std(0xe0701c),x,1.47,z-.28,D);n.rotation.x=-Math.PI/2;add(new THREE.CylinderGeometry(.13,.14,.2,16),darkM,x,1.74,z,D);add(new THREE.CylinderGeometry(.21,.21,.025,16),darkM,x,1.65,z,D);
  solid(x-.45,x+.45,z-.45,z+.45)}
snowman(-7,8.5);snowman(12.5,8);
for(const [x,z] of[[-10.5,6],[-3,6],[2.5,6],[13,6],[-13,-4],[17.5,1],[4,-11.8],[-2,-11.8]]){add(jitter(new THREE.SphereGeometry(.45,24,16),.14),needle,x,.3,z).scale.y=.8;add(jitter(new THREE.SphereGeometry(.34,20,12),.12),snowM,x,.52,z,D,false).scale.y=.5;solid(x-.35,x+.35,z-.35,z+.35)}
for(let i=0;i<9;i++)box(.7,.03,.42,std(0x5b6170),6.6-i*.42+Math.sin(i)*.1,0,5.7+i*.36,D,false);
box(.1,1,.1,woodM,8.6,.5,12);box(.5,.3,.3,std(0x8e1418),8.6,1.1,12);solid(8.4,8.8,11.85,12.15);solid(-15.1,-14.9,1.1,1.3);

/* ---------- the sleigh ---------- */
const s=new THREE.Group(),sd=new THREE.Group();s.position.set(SLEIGH.x,0,SLEIGH.z);sd.position.copy(s.position);scene.add(s);D.add(sd);
const lacquer=new THREE.MeshPhysicalMaterial({color:0x8d0f14,roughness:.22,clearcoat:1,clearcoatRoughness:.15}),gold=std(0xd6a54a,{metalness:.92,roughness:.28}),
  velvet=new THREE.MeshPhysicalMaterial({color:0x14402a,roughness:.9,sheen:1,sheenColor:0x3fa06a}),burlap=std(0x8a6a42,{roughness:1});
const tube=(pts,r,m,to=s,seg=90)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),seg,r,12,false),m,0,0,0,to);
for(const z of[-.56,.56]){
  tube([[-1.55,.3,z],[-1.3,.07,z],[-.4,.04,z],[.8,.04,z],[1.35,.1,z],[1.72,.38,z],[1.68,.68,z],[1.45,.72,z],[1.38,.58,z],[1.47,.52,z]],.042,gold);
  for(const x of[-.95,.15,1.05])tube([[x,.05,z],[x+.06,.26,z*.97],[x,.46,z*.92]],.026,gold,sd,16)}
const side=new THREE.Shape();side.moveTo(-1.25,.46);side.bezierCurveTo(-1.6,.6,-1.72,1.25,-1.45,1.46);side.bezierCurveTo(-1.2,1.62,-1.02,1.35,-1.12,1.22);side.bezierCurveTo(-.95,1.2,-.85,.92,-.5,.88);side.lineTo(.55,.85);side.bezierCurveTo(.9,.86,1,1.25,1.3,1.27);side.bezierCurveTo(1.52,1.26,1.5,1.04,1.34,1.05);side.bezierCurveTo(1.3,.8,1.25,.55,1.05,.46);side.lineTo(-1.25,.46);
const sg=new THREE.ExtrudeGeometry(side,{depth:.05,bevelEnabled:true,bevelSize:.018,bevelThickness:.016,bevelSegments:4,curveSegments:24});
const outline=side.getPoints(30).map(p=>[p.x,p.y,0]);
for(const z of[-.55,.5]){add(sg,lacquer,0,0,z,s);tube(outline,.022,gold,sd,220).position.z=z<0?z-.012:z+.062;
  const sw=[[-1.2,.7,0],[-.7,.56,0],[-.1,.7,0],[.5,.58,0],[1.05,.72,0],[.95,.84,0],[.86,.76,0]];tube(sw,.012,gold,sd,60).position.z=z<0?z-.022:z+.072}
box(2.3,.06,1.04,woodM,-.1,.47,0,s);box(.06,.82,1.05,lacquer,-1.36,.92,0,s).rotation.z=.16;box(.06,.55,1.05,lacquer,1.17,.74,0,s).rotation.z=-.2;
box(.48,.14,1,velvet,-.45,.74,0,s);box(.14,.56,1,velvet,-.72,1.04,0,s).rotation.z=.14;box(.46,.22,1,woodM,-.45,.57,0,s);
const sack=add(jitter(new THREE.SphereGeometry(.4,40,30),.07),burlap,-1.06,1.12,0,s);sack.scale.set(.75,1.15,1.15);
add(new THREE.TorusGeometry(.11,.025,8,24),gold,-1.06,1.56,0,sd).rotation.x=Math.PI/2;add(jitter(new THREE.ConeGeometry(.15,.2,20,1,true),.12),burlap,-1.06,1.66,0,sd).rotation.x=Math.PI;
for(const [x,y,z,w,c,rb] of[[.45,.62,-.25,.26,0x1f5fa8,0xe7d7a0],[.55,.6,.22,.22,0x2f8a4a,0xc02a2a],[.15,.58,.1,.18,0xc4408a,0xf0f0f0]]){box(w,w,w,std(c),x,y,z,sd);box(w+.008,w+.008,.04,std(rb),x,y,z,sd);box(.04,w+.008,w+.008,std(rb),x,y,z,sd)}
const glow=new THREE.MeshBasicMaterial({color:new THREE.Color(3,2,.9)});
for(const z of[-.6,.6]){box(.11,.15,.11,glow,1.3,1.42,z,sd,false);box(.15,.035,.15,gold,1.3,1.51,z,sd);box(.15,.03,.15,gold,1.3,1.33,z,sd);tube([[1.28,1.27,z*.93],[1.3,1.33,z]],.012,gold,sd,6)}
/* shafts that the reindeer holds */
for(const z of[-.4,.4])tube([[1.15,.6,z],[1.6,.78,z*1.05],[2.1,.92,z],[2.42,.95,z*.95]],.028,woodM,s,30);
solid(SLEIGH.x-1.6,SLEIGH.x+1.75,SLEIGH.z-.62,SLEIGH.z+.62);
const sleighL=new THREE.PointLight(0xffb060,2.2,4,2);sleighL.position.set(SLEIGH.x+1.3,1.7,SLEIGH.z-.8);scene.add(sleighL);
/* ---------- exterior ladder (west side, opposite stairs, up to 2F window) ---------- */
{const lh=FL+.92,tilt=.11,lg=new THREE.Group();lg.position.set(-12.34,lh/2,LADDER.z);lg.rotation.z=-tilt;scene.add(lg);
  const lm=std(0x7c5330,{roughness:.85});
  for(const sz of[-.24,.24])box(.06,lh,.06,lm,0,0,sz,lg);
  for(let i=0;i<13;i++){const ry=-lh/2+.25+i*(lh-.45)/12;box(.04,.04,.48,lm,0,ry,0,lg)}}
return {sleighL};
}
