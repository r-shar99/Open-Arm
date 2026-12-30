// SPDX-License-Identifier: Apache-2.0
import * as THREE from "three";
import {Motion,CLOSED} from "./motion.js";
import {loadRobot} from "./robot.js";
import {World,TABLE} from "./world.js";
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
  if(said===text+small)return;said=text+small;$("msg").textContent=text;
  const g=board.getContext("2d");g.fillStyle="#1d2624";g.fillRect(0,0,1024,256);g.textAlign="center";
  g.fillStyle="#fff";g.font="600 52px system-ui,sans-serif";g.fillText(text,512,118);
  g.fillStyle="#b9c4bf";g.font="40px system-ui,sans-serif";g.fillText(small,512,190);sign.material.map.needsUpdate=true;
}

const world=new World(scene),motion=new Motion();
let robot=null,arranged=false,done=0;
try{$("side").value=localStorage.side||"right"}catch{/* private browsing */}
$("side").onchange=()=>{try{localStorage.side=$("side").value}catch{/* private browsing */}};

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

// Without a headset: move with the pointer, click to grab, click again to let go.
const mouse={x:.02,z:-.02,shut:false,since:9};
const ray=new THREE.Raycaster(),plane=new THREE.Plane(V(0,1,0),-(TABLE+.03));
renderer.domElement.addEventListener("pointermove",e=>{
  ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);
  const p=ray.ray.intersectPlane(plane,V(0,0,0));if(p&&(mouse.since>2.6||!mouse.shut)){mouse.x=THREE.MathUtils.clamp(p.x,-.4,.4);mouse.z=THREE.MathUtils.clamp(p.z,-.24,.24)}
});
renderer.domElement.addEventListener("pointerup",()=>{mouse.shut=!mouse.shut;mouse.since=0});
let hover=null,aim=null;
const READY={swing:.85},GRAB={index:.75,middle:.75,ring:.75,little:.75,swing:.85,bend:.6};
function fromPointer(dt){
  mouse.since+=dt;const t=mouse.since,down=mouse.shut&&t<2.2;
  if(!mouse.shut||!t)mouse.low=Math.max(.018,...world.things.filter(o=>Math.hypot(o.body.position.x-mouse.x,o.body.position.z-mouse.z)<.05).map(o=>(o.body.position.y-TABLE)*.9));
  const to=V(mouse.x,TABLE+(down?mouse.low:.17),mouse.z);hover=hover?hover.lerp(to,1-Math.exp(-dt*9)):to;
  // Fingers pointing down over the pointer, reaching in from the right.
  const z=V(-.6,-.75,-.25).normalize(),x=V(.15,-.1,1).cross(z).cross(z).negate().normalize(),y=V().crossVectors(z,x);
  // Line up the spot where the fingertips and thumb meet, not the knuckles.
  aim??=robot.meeting({index:19,middle:19,swing:85,bend:12});
  const knuckle=hover.clone().addScaledVector(x,(10-aim.x)/1000).addScaledVector(y,-aim.y/1000).addScaledVector(z,(90-aim.z)/1000);
  return{x,y,z,knuckle,share:mouse.shut&&t>.8?GRAB:READY};
}

const clock=new THREE.Clock();
function tick(_,frame){
  const dt=Math.min(clock.getDelta(),.05)||.001,inXR=renderer.xr.isPresenting;
  if(inXR&&!arranged)arrange(frame);
  if(robot){
    const visible=!inXR||frame.session.visibilityState==="visible";
    const you=inXR?visible&&arranged&&fromHeadset(frame):fromPointer(dt);
    if(you){robot.setPalm(you.x,you.y,you.z,you.knuckle);motion.follow(you.share);robot.visible=true}
    if(you||robot.scale){
      if(you)motion.tick(dt);                      // if tracking drops out, the hand holds still
      world.carry(robot);
      const p=motion.pos,curl=j=>40*p[j]/CLOSED[j];
      for(const d of robot.digits)world.close(robot,d,d.swing?[p.swing,curl("bend"),curl("bend")*.59]:d.joints.map(j=>curl(d.name)*j.ratio),dt);
      if(you)robot.lift(world.clearance(robot));
      world.update(robot,dt);robot.draw(motion.wrist("nod"),motion.wrist("tilt"));
    }
    const n=world.count,all=world.things.length;
    done=n===all?done+dt:0;if(done>3){world.reset();done=0}
    const small=done?"Starting again":n+" of "+all+" in the tray";
    if(inXR)say(!you?"Show your "+$("side").value+" hand":done?"All in the tray":world.held?"Holding. Open your hand to let go":"Close your hand around something",small);
    else say(world.held?"Holding it. Click again to let go.":"Move the hand with your mouse, and click to grab.",small);
  }
  renderer.render(scene,camera);
}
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
    arranged=false;scene.background=mode==="immersive-ar"?null:room;sign.visible=true;world.reset();
    session.addEventListener("end",()=>{scene.background=room;sign.visible=false;hover=null;fit()});
    await renderer.xr.setSession(session);
  }catch(e){say("Couldn't start: "+e.message,"")}
};
try{
  robot=await loadRobot(scene);robot.scale=0;
  const ok=navigator.xr&&(await navigator.xr.isSessionSupported("immersive-vr")||await navigator.xr.isSessionSupported("immersive-ar"));
  $("enter").disabled=!ok;if(!ok)$("enter").textContent="Open this page on your Quest";
}catch(e){say(e.message,"")}
export const debug={world,motion,get robot(){return robot},mouse};
