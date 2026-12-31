// SPDX-License-Identifier: Apache-2.0
import * as THREE from "three";
import {Motion,CLOSED} from "./motion.js";
import {loadRobot} from "./robot.js";
import {World,TABLE} from "./world.js";
import {Game,LEVELS} from "./levels.js";
/* global readHand */
const $=id=>document.getElementById(id),V=(x,y,z)=>new THREE.Vector3(x,y,z),deg=THREE.MathUtils.radToDeg;
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType("local-floor");
renderer.shadowMap.enabled=true;document.body.prepend(renderer.domElement);
const scene=new THREE.Scene(),room=new THREE.Color("#d9dfdb");scene.background=room;
const camera=new THREE.PerspectiveCamera(42,1,.05,20);
scene.add(new THREE.HemisphereLight("#ffffff","#9a9488",1.7));
const sun=new THREE.DirectionalLight("#fff6e8",2.2);sun.position.set(.5,2.2,.7);sun.target.position.set(0,TABLE,0);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0005;sun.shadow.normalBias=.002;
Object.assign(sun.shadow.camera,{left:-.6,right:.6,top:.6,bottom:-.6,near:.5,far:3});scene.add(sun,sun.target);
function fit(){if(renderer.xr.isPresenting)return;const w=innerWidth,h=innerHeight,tall=w<h;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);camera.position.set(0,TABLE+(tall?.75:.5),tall?1.35:.95);camera.lookAt(tall?0:-.08,TABLE+.08,0)}
addEventListener("resize",fit);fit();

// A sign behind the table, so you can read what's happening in the headset.
const board=document.createElement("canvas");board.width=1024;board.height=256;
const sign=new THREE.Mesh(new THREE.PlaneGeometry(.6,.15),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(board)}));
sign.material.map.colorSpace=THREE.SRGBColorSpace;sign.position.set(0,TABLE+.3,-.36);sign.visible=false;scene.add(sign);
let said="";
function say(text,small){
  if(said===text+small)return;said=text+small;$("msg").textContent=text;$("small").textContent=small;
  const g=board.getContext("2d");g.fillStyle="#1d2624";g.fillRect(0,0,1024,256);g.textAlign="center";
  g.fillStyle="#fff";g.font="600 52px system-ui,sans-serif";for(let size=52;size>28&&g.measureText(text).width>970;size-=4)g.font=`600 ${size}px system-ui,sans-serif`;g.fillText(text,512,118);
  g.fillStyle="#b9c4bf";g.font="40px system-ui,sans-serif";g.fillText(small,512,190);sign.material.map.needsUpdate=true;
}

const store={get:(k,d)=>{try{return localStorage[k]??d}catch{return d}},set:(k,v)=>{try{localStorage[k]=v}catch{/* private browsing */}}};
let best={};try{best=JSON.parse(store.get("best","{}"))}catch{/* start afresh */}
const world=new World(scene),motion=new Motion(),game=new Game(world,best);
let robot=null,arranged=false;
function list(){$("level").replaceChildren(...LEVELS.map((l,i)=>new Option((i+1)+". "+l.name+(best[l.name]?" ("+best[l.name]+" s)":""),i,false,i===game.index)))}
list();$("level").onchange=()=>{game.start(+$("level").value);mouse.shut=mouse.lower=false};$("again").onclick=()=>game.start(game.index);
game.onwin=()=>{store.set("best",JSON.stringify(best));list()};
$("side").value=store.get("side","right");$("side").onchange=()=>store.set("side",$("side").value);

// Guess where your elbow is, because the headset only tracks your hand. It decides which way the forearm points.
function elbow(head,wrist,side){
  const yaw=new THREE.Euler().setFromQuaternion(head.quaternion,"YXZ").y,s=side==="right"?1:-1;
  const shoulder=V(.18*s,-.24,.03).applyAxisAngle(V(0,1,0),yaw).add(head.position);
  const reach=wrist.clone().sub(shoulder),d=Math.min(reach.length(),.56),u=reach.normalize();
  const along=(d*d+.3*.3-.27*.27)/(2*d),out=Math.sqrt(Math.max(0,.09-along*along));
  const hint=V(.4*s,-1,.1).applyAxisAngle(V(0,1,0),yaw);hint.addScaledVector(u,-hint.dot(u)).normalize();
  return shoulder.addScaledVector(u,along).addScaledVector(hint,out);
}
function fromHeadset(frame){
  const space=renderer.xr.getReferenceSpace(),side=$("side").value,pose=frame.getViewerPose(space);
  if(!pose)return null;
  let hand=null;
  for(const s of frame.session.inputSources)if(s.hand&&s.handedness===side)hand=readHand(frame,s,space);
  if(!hand)return null;
  const x=V(...hand.axes.across).negate(),y=V(...hand.axes.palm).negate(),z=V(...hand.axes.fwd);
  const wrist=V(...hand.points.wrist),head=pose.transform;
  const arm=wrist.clone().sub(elbow({position:V(head.position.x,head.position.y,head.position.z),quaternion:new THREE.Quaternion(head.orientation.x,head.orientation.y,head.orientation.z,head.orientation.w)},wrist,side)).normalize();
  // The wrist angles that would line the forearm up with yours.
  const nod=deg(Math.asin(THREE.MathUtils.clamp(arm.dot(y),-1,1))),tilt=deg(Math.atan2(-arm.dot(x),arm.dot(z)));
  return{x,y,z,knuckle:V(...hand.points["middle-finger-phalanx-proximal"]),share:{...hand.share,nod,tilt}};
}

// Without a headset: move with the pointer, click to grab, scroll to turn, click again to put down.
const mouse={x:.02,z:.05,turn:0,shut:false,lower:false,since:9};
const ray=new THREE.Raycaster(),plane=new THREE.Plane(V(0,1,0),-(TABLE+.03)),canvas=renderer.domElement;
canvas.addEventListener("pointermove",e=>{
  ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);
  const p=ray.ray.intersectPlane(plane,V(0,0,0));if(p&&!mouse.lower&&(mouse.shut?mouse.since>GRAB_S:!world.held)){mouse.x=THREE.MathUtils.clamp(p.x,-.4,.4);mouse.z=THREE.MathUtils.clamp(p.z,-.24,.24)}
});
canvas.addEventListener("wheel",e=>{mouse.turn=THREE.MathUtils.clamp(mouse.turn+e.deltaY*.003,0,Math.PI/2)},{passive:true});
canvas.addEventListener("pointerup",click);
function click(){
  if(mouse.shut&&world.held){if(!mouse.lower){mouse.lower=true;mouse.since=0}}       // put it down gently, then let go
  else if(!world.held){mouse.shut=!mouse.shut;mouse.since=0}
}
let hover=null,aim=null;const GRAB_S=2.4;
const READY={swing:.85},GRAB={index:.75,middle:.75,ring:.75,little:.75,swing:.85,bend:.6},POINT={middle:1,ring:1,little:1,swing:.45,bend:.7};
function fromPointer(dt){
  mouse.since+=dt;const t=mouse.since,point=game.level.point,down=mouse.shut&&t<(point?.9:GRAB_S);
  if(point&&mouse.shut&&!down)mouse.shut=false;
  if(!mouse.shut)mouse.low=Math.max(.016,...world.things.filter(o=>Math.hypot(o.body.position.x-mouse.x,o.body.position.z-mouse.z)<.05).map(o=>(o.body.position.y-TABLE)*.9));
  let high=point?(down?.012:.07):down?mouse.low:.26;
  if(mouse.lower){
    const o=world.held;high=o?hover.y-TABLE-.03:.1;
    if(!o||o.body.position.y-world.reach(o,o.body.quaternion)-world.under(o)<.004||t>2.2){mouse.lower=mouse.shut=false;mouse.since=0}
  }else if(!mouse.shut&&(world.held||t<.5)){high=hover?hover.y-TABLE:high;if(world.held)mouse.since=0}   // open before moving away
  const to=V(mouse.x,TABLE+high,mouse.z);hover=hover?hover.lerp(to,1-Math.exp(-dt*(mouse.lower?5:9))):to;
  // Fingers pointing down over the pointer, reaching in from the right, or from the front if the level needs it.
  const front=game.level.front,z=(front?V(0,-1,-.45*Math.cos(mouse.turn)):V(-.6,-.75,-.25)).normalize(),x=(front?V(-1,0,0):V(.15,-.1,1)).cross(z).cross(z).negate().normalize(),y=V().crossVectors(z,x);
  x.applyAxisAngle(y,mouse.turn);z.applyAxisAngle(y,mouse.turn);
  // Line up the spot where the fingertips and thumb meet, or the pointing fingertip.
  aim??=[robot.meeting({index:19,middle:19,swing:85,bend:12}),robot.reach("index")];
  const a=aim[point?1:0],knuckle=hover.clone().addScaledVector(x,(10-a.x)/1000).addScaledVector(y,-a.y/1000).addScaledVector(z,(90-a.z)/1000);
  return{x,y,z,knuckle,share:point?POINT:mouse.shut&&t>.8?GRAB:READY};
}

// Two pads beside the table, for changing level without taking the headset off. Hold a fingertip on one.
const PADS=[{text:"Again",z:-.02,act:()=>game.start(game.index)},{text:"Next level",z:.14,act:()=>game.start(game.index+1)}].map(p=>{
  const c=document.createElement("canvas");c.width=256;c.height=192;const g=c.getContext("2d");
  g.fillStyle="#c4122f";g.fillRect(0,0,256,192);g.fillStyle="#fff";g.font="600 46px system-ui,sans-serif";g.textAlign="center";g.fillText(p.text,128,112);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.12,.09),new THREE.MeshBasicMaterial({map}));mesh.rotation.x=-Math.PI/2+.35;mesh.visible=false;scene.add(mesh);return{...p,mesh,held:0};
});
const dot=new THREE.Mesh(new THREE.SphereGeometry(.007,16,12),new THREE.MeshBasicMaterial({color:"#fff"}));dot.visible=false;scene.add(dot);
function pads(frame,dt){
  // They sit on the side of your free hand.
  const side=$("side").value,free=side==="right"?"left":"right",tips=[robot.tip("index").p];dot.visible=false;
  for(const s of frame.session.inputSources)if(s.hand&&s.handedness===free){
    const j=frame.getJointPose(s.hand.get("index-finger-tip"),renderer.xr.getReferenceSpace());
    if(j){const p=j.transform.position;dot.position.set(p.x,p.y,p.z);dot.visible=true;tips.push(dot.position)}
  }
  for(const p of PADS){
    p.mesh.position.set(side==="right"?-.51:.51,TABLE+.02,p.z);
    const on=tips.some(t=>Math.abs(t.x-p.mesh.position.x)<.06&&Math.abs(t.z-p.z)<.045&&Math.abs(t.y-p.mesh.position.y)<.03);
    p.held=on?p.held+dt:0;p.mesh.scale.setScalar(1-.2*Math.min(1,Math.max(0,p.held)/.5));
    if(p.held>.5){p.held=-1e9;p.act()}              // once per touch
  }
}

const clock=new THREE.Clock();
function advance(dt,you){
  if(you){robot.setPalm(you.x,you.y,you.z,you.knuckle);motion.follow(you.share);robot.visible=true;motion.tick(dt)}
  if(!robot.scale)return;                          // if tracking drops out, the hand holds still
  world.carry(robot);
  const p=motion.pos,curl=j=>40*p[j]/CLOSED[j];
  for(const d of robot.digits)world.close(robot,d,d.swing?[p.swing,curl("bend"),curl("bend")*.59]:d.joints.map(j=>curl(d.name)*j.ratio),dt);
  if(you){robot.lift(world.clearance(robot));world.carry(robot)}
  world.update(robot,dt);game.update(robot,dt);
}
function tick(_,frame){
  const dt=Math.min(clock.getDelta(),.05)||.001,inXR=renderer.xr.isPresenting;
  if(inXR&&!arranged)arrange(frame);
  if(robot&&!debug.paused){
    const you=inXR?frame.session.visibilityState==="visible"&&arranged&&fromHeadset(frame):fromPointer(dt),was=game.index;
    advance(dt,you);if(robot.scale)robot.draw(motion.wrist("nod"),motion.wrist("tilt"));
    if(inXR&&robot.scale)pads(frame,dt);
    if(game.index!==was)list();
    const l=game.level,s=Math.floor(game.time)+" s",small="Level "+(game.index+1)+" of "+LEVELS.length+", "+game.n+" of "+l.total+" done"+(game.running?", "+s:"");
    if(game.won)say("Done in "+game.time.toFixed(1)+" s"+(game.record?", your best":""),game.index+1<LEVELS.length?"Next: "+LEVELS[game.index+1].name:"That's every level. Starting again");
    else if(inXR&&!you)say("Show your "+$("side").value+" hand",small);
    else say(l.goal,small);
  }
  renderer.render(scene,camera);
}
// For tests: runs the simulation without waiting for the screen.
export const debug={world,dot,motion,game,mouse,click,get robot(){return robot},paused:false,run(s,each){for(let t=0;t<s;t+=1/72){advance(1/72,fromPointer(1/72));each?.()}}};
renderer.setAnimationLoop(tick);

// Put the table in front of you, at a comfortable height whether you sit or stand.
function arrange(frame){
  const base=renderer.xr.getReferenceSpace(),pose=base&&frame.getViewerPose(base);if(!pose)return;
  const{position:p,orientation:o}=pose.transform,yaw=new THREE.Euler().setFromQuaternion(new THREE.Quaternion(o.x,o.y,o.z,o.w),"YXZ").y;
  const f=V(0,0,-.5).applyAxisAngle(V(0,1,0),yaw);
  renderer.xr.setReferenceSpace(base.getOffsetReferenceSpace(new XRRigidTransform({x:p.x+f.x,y:p.y-(TABLE+.45),z:p.z+f.z},{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)})));
  arranged=true;robot.visible=false;robot.scale=0;
}
$("enter").onclick=async()=>{
  try{
    // Passthrough if there is any, so you can see the room and don't bump into it.
    const mode=await navigator.xr.isSessionSupported("immersive-ar")?"immersive-ar":"immersive-vr";
    const session=await navigator.xr.requestSession(mode,{requiredFeatures:["local-floor"],optionalFeatures:["hand-tracking"]});
    arranged=false;for(const p of PADS)p.mesh.visible=true;scene.background=mode==="immersive-ar"?null:room;sign.visible=true;game.start(game.index);
    session.addEventListener("end",()=>{scene.background=room;sign.visible=dot.visible=false;for(const p of PADS)p.mesh.visible=false;hover=null;fit()});
    await renderer.xr.setSession(session);
  }catch(e){say("Couldn't start: "+e.message,"")}
};
try{
  robot=await loadRobot(scene);robot.scale=0;
  const ok=navigator.xr&&(await navigator.xr.isSessionSupported("immersive-vr")||await navigator.xr.isSessionSupported("immersive-ar"));
  $("enter").disabled=!ok;if(!ok)$("enter").textContent="Open this page on your Quest";
}catch(e){say(e.message,"")}
