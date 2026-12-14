import {SLEIGH,BOUNDS} from './yard.js';

/* bottom-left floor map: walls of the current storey, Santa, and the rooms whose letters were read */
export function createMap({FL,getWalls}){
const W=210,H=157,k=W/(BOUNDS.x1-BOUNDS.x0),X=x=>(x-BOUNDS.x0)*k,Y=z=>(z-BOUNDS.z0)*k;
const box=document.createElement('div');box.style.cssText='position:fixed;left:14px;bottom:14px;pointer-events:none;border:1px solid #c9a86a77;border-radius:6px;background:#060b16d0;overflow:hidden';
const c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.style.cssText=`width:${W}px;height:${H}px;display:block`;box.appendChild(c);(document.getElementById('hud')||document.body).appendChild(box);
const g=c.getContext('2d'),layer={};
function walls(floor){if(layer[floor])return layer[floor];const l=document.createElement('canvas');l.width=W*2;l.height=H*2;const q=l.getContext('2d');q.scale(2,2);
  q.fillStyle='#1a2233';q.fillRect(X(-12),Y(-10.6),28.4*k,15.6*k);
  const base=floor*FL;q.fillStyle='#aeb8cc';for(const [a,b,cz,d,e,f] of getWalls())if(base+1>e&&base+1<f)q.fillRect(X(a),Y(cz),Math.max(1,(b-a)*k),Math.max(1,(d-cz)*k));
  q.strokeStyle='#c9a86a';q.lineWidth=1;for(let z=-2.6;z<2.7;z+=.55){q.beginPath();q.moveTo(X(8.2),Y(z));q.lineTo(X(9.6),Y(z));q.stroke()}
  return layer[floor]=l}
let ping=null,T=0;
return{el:box,ping(x,z,y){ping={x,z,f:y>FL/2?1:0,t:1.6}},
  draw(dt,{x,z,y,heading,kids}){T+=dt;const floor=y>FL/2?1:0;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W*2,H*2);g.drawImage(walls(floor),0,0);g.setTransform(2,0,0,2,0,0);
    g.textAlign='center';g.textBaseline='middle';
    if(!floor){g.fillStyle='#d8483c';g.fillRect(X(SLEIGH.x)-7,Y(SLEIGH.z)-3,14,6);g.fillStyle='#f0d9a0';g.font='9px serif';g.fillText('ソリ',X(SLEIGH.x),Y(SLEIGH.z)+9);g.fillStyle='#ffd23a';g.font='11px serif';g.fillText('⚡',X(10.15),Y(1.2))}
    else for(const kid of kids)if(kid.read){const px=X(kid.x),pz=Y(kid.z);g.fillStyle=kid.done?'#4fae6a':'#e0b43a';g.beginPath();g.arc(px,pz,7,0,7);g.fill();g.fillStyle='#10131c';g.font='bold 9px serif';g.fillText(kid.done?'✔':kid.name[0],px,pz+.5)}
    if(ping){ping.t-=dt;if(ping.t>0&&ping.f===floor){g.strokeStyle=`rgba(255,90,70,${Math.min(1,ping.t)})`;g.lineWidth=2;g.beginPath();g.arc(X(ping.x),Y(ping.z),4+(1.6-ping.t)*9%12,0,7);g.stroke()}if(ping.t<=0)ping=null}
    g.save();g.translate(X(x),Y(z));g.rotate(-heading);g.fillStyle='#fff';g.strokeStyle='#d8201c';g.lineWidth=1.5;g.beginPath();g.moveTo(0,7);g.lineTo(4.5,-4);g.lineTo(0,-1.5);g.lineTo(-4.5,-4);g.closePath();g.fill();g.stroke();g.restore();
    g.fillStyle='#f0d9a0';g.font='bold 11px serif';g.textAlign='left';g.fillText(floor?'2F':'1F',6,11)}};
}
