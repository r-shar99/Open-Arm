// SPDX-License-Identifier: Apache-2.0
// Turns a hand tracked by WebXR into how far each of the robot's joints should close, from 0 to 1.
"use strict";
const FINGERS={index:"index-finger",middle:"middle-finger",ring:"ring-finger",little:"pinky-finger"};
const PARTS=["metacarpal","phalanx-proximal","phalanx-intermediate","phalanx-distal","tip"];
const THUMB=["metacarpal","phalanx-proximal","phalanx-distal","tip"];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mul=(a,k)=>a.map(v=>v*k),len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1));
const deg=r=>r*180/Math.PI,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const between=(a,b)=>deg(Math.acos(clamp(dot(unit(a),unit(b)),-1,1)));
// Total bend along a chain of joints, in degrees.
function bend(p,names){let s=0;for(let i=2;i<names.length;i++)s+=between(sub(p[names[i-1]],p[names[i-2]]),sub(p[names[i]],p[names[i-1]]));return s}
// Below "from" counts as open, so a relaxed hand lets the arm rest.
const share=(v,from,to)=>clamp((v-from)/(to-from),0,1);
function readHand(frame,source,space){
  const p={};
  for(const[name,joint]of source.hand){
    const pose=frame.getJointPose(joint,space);
    if(!pose)return null;                         // part of the hand is out of sight
    const t=pose.transform.position;p[name]=[t.x,t.y,t.z];
  }
  const out={};
  for(const f in FINGERS)out[f]=share(bend(p,PARTS.map(x=>FINGERS[f]+"-"+x)),35,216);
  const t=THUMB.map(x=>"thumb-"+x);
  out.bend=share(bend(p,t),30,127);
  // The palm's own axes: along the fingers, toward the little finger, out of the palm.
  const fwd=unit(sub(p["middle-finger-phalanx-proximal"],p.wrist));
  let across=sub(p["pinky-finger-phalanx-proximal"],p["index-finger-phalanx-proximal"]);
  across=unit(sub(across,mul(fwd,dot(across,fwd))));
  const palm=mul(cross(across,fwd),source.handedness==="right"?-1:1);
  const thumb=sub(p[t[3]],p[t[0]]);
  out.swing=share(deg(Math.atan2(dot(thumb,palm),-dot(thumb,across))),25,125);
  const reach=f=>len(sub(p["thumb-tip"],p[FINGERS[f]+"-tip"]));
  meet(out,reach);
  return{share:out,axes:{fwd,across,palm},gap:reach("index"),points:p};
}

// The robot's thumb isn't shaped like yours, so copying each joint's bend would make a
// pinch miss. As your fingertips meet, ease into the pose where the robot's meet too.
const PINCHES={index:{index:.475,swing:.8,bend:.25},middle:{middle:.475,swing:1,bend:.03}};
function meet(out,reach){
  const f=reach("index")<=reach("middle")?"index":"middle";
  if(out[f]>.75)return;                           // a fist, not a pinch
  const near=1-share(reach(f),.02,.05);
  for(const j in PINCHES[f])out[j]+=(PINCHES[f][j]-out[j])*near;
}
