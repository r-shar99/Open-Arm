// SPDX-License-Identifier: Apache-2.0
// The table, the objects, and what happens when the hand touches them.
import * as THREE from "three";
import * as CANNON from "cannon-es";
export const TABLE=.75;                            // height of the table top, in metres
const HAND=1,THING=2,FIXED=4,MARGIN=.0015,TOP={x:.42,z:.26};
const TRAY={x:-.25,z:-.05,w:.19,d:.24,h:.025,t:.006};
const THINGS=[
  {name:"ball",r:.031,at:[.02,-.02],colour:"#e0a21b",mass:.05},
  {name:"box",half:[.021,.021,.021],at:[.17,-.09],colour:"#2f6db5",mass:.06},
  {name:"can",r:.027,h:.1,at:[.13,.09],colour:"#2c8a63",mass:.1},
  {name:"box",half:[.016,.03,.016],at:[.27,.03],colour:"#7a4fa0",mass:.05}];
const tmp=new THREE.Vector3();

export class World{
  constructor(scene){
    const w=this.world=new CANNON.World({gravity:new CANNON.Vec3(0,-9.8,0)});
    w.allowSleep=false;w.solver.iterations=20;w.defaultContactMaterial.friction=.5;w.defaultContactMaterial.restitution=.05;
    this.fixed(scene,[TOP.x,.02,TOP.z],[0,TABLE-.02,0],"#8d9a94");
    const{x,z,w:W,d,h,t}=TRAY,c="#55615c";
    this.fixed(scene,[W/2,.002,d/2],[x,TABLE+.002,z],c);
    for(const s of[-1,1]){this.fixed(scene,[t/2,h/2,d/2],[x+s*W/2,TABLE+h/2,z],c);this.fixed(scene,[W/2,h/2,t/2],[x,TABLE+h/2,z+s*d/2],c)}
    this.things=THINGS.map(t=>{
      const g=t.name==="ball"?new THREE.SphereGeometry(t.r,32,20):t.name==="can"?new THREE.CylinderGeometry(t.r,t.r,t.h,32):new THREE.BoxGeometry(...t.half.map(v=>v*2));
      const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:t.colour,roughness:.6}));mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);
      const shape=t.name==="ball"?new CANNON.Sphere(t.r):t.name==="can"?new CANNON.Cylinder(t.r,t.r,t.h,20):new CANNON.Box(new CANNON.Vec3(...t.half));
      const body=new CANNON.Body({mass:t.mass,shape,collisionFilterGroup:THING,collisionFilterMask:HAND|THING|FIXED,linearDamping:.05,angularDamping:t.name==="ball"?.6:.2});
      w.addBody(body);return{...t,mesh,body,free:0};
    });
    this.hand=[];this.held=null;this.reset();
  }
  fixed(scene,half,at,colour){
    const m=new THREE.Mesh(new THREE.BoxGeometry(...half.map(v=>v*2)),new THREE.MeshStandardMaterial({color:colour,roughness:.9}));
    m.position.set(...at);m.receiveShadow=true;scene.add(m);
    const b=new CANNON.Body({mass:0,shape:new CANNON.Box(new CANNON.Vec3(...half)),collisionFilterGroup:FIXED,collisionFilterMask:THING});b.position.set(...at);this.world.addBody(b);
  }
  reset(){this.held=null;for(const t of this.things)this.put(t)}
  put(t){
    const b=t.body,high=t.name==="ball"?t.r:t.h?t.h/2:t.half[1];
    b.type=CANNON.Body.DYNAMIC;b.collisionFilterMask=HAND|THING|FIXED;b.position.set(t.at[0],TABLE+high+.002,t.at[1]);b.quaternion.set(0,0,0,1);b.velocity.setZero();b.angularVelocity.setZero();t.free=0;
  }
  inTray(t){const p=t.body.position;return t!==this.held&&Math.abs(p.x-TRAY.x)<TRAY.w/2&&Math.abs(p.z-TRAY.z)<TRAY.d/2&&p.y<TABLE+.12}
  get count(){return this.things.filter(t=>this.inTray(t)).length}
  // Distance from a point to a thing's surface, and which way is out.
  near(t,p){
    const q=new THREE.Quaternion().copy(t.body.quaternion),l=tmp.copy(p).sub(t.body.position).applyQuaternion(q.clone().invert()),n=new THREE.Vector3();let d;
    if(t.name==="ball"){d=l.length()-t.r;n.copy(l)}
    else if(t.name==="can"){
      const side=Math.hypot(l.x,l.z),a=side-t.r,b=Math.abs(l.y)-t.h/2;
      if(a>0&&b>0){d=Math.hypot(a,b);n.set(l.x/side*a,Math.sign(l.y)*b,l.z/side*a)}
      else if(a>b){d=a;n.set(l.x,0,l.z)}else{d=b;n.set(0,Math.sign(l.y),0)}
    }else{
      const s=["x","y","z"].map((k,i)=>Math.abs(l[k])-t.half[i]);
      if(Math.max(...s)>0){n.set(...["x","y","z"].map((k,i)=>Math.sign(l[k])*Math.max(s[i],0)));d=n.length()}
      else{const i=s.indexOf(Math.max(...s)),k="xyz"[i];d=s[i];n[k]=Math.sign(l[k])}
    }
    return{d,n:n.normalize().applyQuaternion(q)};
  }
  depths(spheres){return spheres.map(s=>Math.max(...this.things.map(t=>s.r-this.near(t,s.p).d)))}
  // Bend a digit toward where its servos have pulled it. A joint stops when what's beyond it would press into something.
  // The joints past that point carry on, which is how one line wraps a finger round an object.
  close(robot,digit,target,dt){
    digit.squeeze=false;
    // Friction: a joint stays put while anything beyond it is on the object being held.
    let stuck=-1;
    if(this.held)for(const s of robot.spheres(digit,digit.q))if(this.near(this.held,s.p).d<s.r+.0005)stuck=Math.max(stuck,s.link);
    for(let i=0;i<digit.q.length;i++){
      const now=digit.q[i];
      if(now>=target[i]){digit.q[i]=target[i];continue}
      if(i<=stuck){digit.squeeze=true;continue}
      const before=this.depths(robot.spheres(digit,digit.q,i));
      let step=Math.min(target[i]-now,150*dt);
      for(let tries=0;tries<5;tries++,step/=2){     // close the last gap in smaller and smaller steps
        digit.q[i]=now+step;
        const after=this.depths(robot.spheres(digit,digit.q,i));
        if(!after.some((d,k)=>d>.0005&&d>before[k]))break;
        digit.q[i]=now;digit.squeeze=true;
      }
    }
  }
  // Keep the hand, and what it holds, above the table.
  clearance(robot){
    let low=1;const over=p=>Math.abs(p.x)<TOP.x+.02&&Math.abs(p.z)<TOP.z+.02;
    for(const d of robot.digits)for(const s of robot.spheres(d,d.q))if(over(s.p))low=Math.min(low,s.p.y-s.r-TABLE);
    for(const s of robot.palmSpheres())if(over(s.p))low=Math.min(low,s.p.y-s.r-TABLE);
    if(this.held&&over(this.held.mesh.position)){
      const t=this.held,m=robot.palm.matrix.clone().multiply(this.grip),e=m.elements,y=e[13];
      const drop=t.name==="ball"?t.r:t.name==="can"?Math.abs(e[5])*t.h/2+Math.hypot(e[1],e[9])*t.r:Math.abs(e[1])*t.half[0]+Math.abs(e[5])*t.half[1]+Math.abs(e[9])*t.half[2];
      low=Math.min(low,y-drop-TABLE);
    }
    return Math.max(0,-low);
  }
  // Two contacts on opposite sides, with at least one digit still pulling, count as a grip.
  // Real soft fingertips would also turn a box to fit, so being either side of its middle is enough.
  gripping(t,contacts){
    const c=contacts.filter(c=>c.t===t);
    return c.some(a=>c.some(b=>a.who!==b.who&&(a.squeeze||b.squeeze)&&(a.n.dot(b.n)<-.4||a.from.dot(b.from)<-.6)));
  }
  // What's held moves with the palm.
  carry(robot){
    if(!this.held)return;
    const b=this.held.body,p=new THREE.Vector3(),q=new THREE.Quaternion();
    robot.palm.matrix.clone().multiply(this.grip).decompose(p,q,new THREE.Vector3());
    b.position.copy(p);b.quaternion.copy(q);b.velocity.setZero();b.angularVelocity.setZero();
  }
  update(robot,dt){
    const spheres=[];
    for(const d of robot.digits)for(const s of robot.spheres(d,d.q))spheres.push({...s,who:d.name,squeeze:d.squeeze});
    for(const s of robot.palmSpheres())spheres.push({...s,who:"palm",squeeze:false});
    const contacts=[];
    for(const s of spheres)for(const t of this.things){const{d,n}=this.near(t,s.p);if(d-s.r<(t===this.held?.004:MARGIN))contacts.push({t,n,from:s.p.clone().sub(t.body.position).normalize(),who:s.who,squeeze:s.squeeze})}
    if(this.held){
      const t=this.held;this.carry(robot);
      const p=new THREE.Vector3().copy(t.body.position);
      this.throw.lerp(p.clone().sub(this.was).divideScalar(dt).clampLength(0,3),.3);this.was=p;
      this.slack=this.gripping(t,contacts)?0:this.slack+dt;
      if(this.slack>.1){t.body.type=CANNON.Body.DYNAMIC;t.body.velocity.copy(this.throw);t.free=.4;this.held=null}
    }else for(const t of this.things)if(!t.free&&this.gripping(t,contacts)){
      this.held=t;this.slack=0;this.throw=new THREE.Vector3();this.was=new THREE.Vector3().copy(t.body.position);
      const m=new THREE.Matrix4().compose(new THREE.Vector3().copy(t.body.position),new THREE.Quaternion().copy(t.body.quaternion),new THREE.Vector3(1,1,1));
      this.grip=robot.palm.matrix.clone().invert().multiply(m);
      t.body.type=CANNON.Body.KINEMATIC;t.body.collisionFilterMask=THING;break;
    }
    // Everything the hand is touching but not holding gets pushed.
    spheres.forEach((s,i)=>{
      let b=this.hand[i];
      if(!b){b=this.hand[i]=new CANNON.Body({mass:0,type:CANNON.Body.KINEMATIC,shape:new CANNON.Sphere(s.r),collisionFilterGroup:HAND,collisionFilterMask:THING});b.position.copy(s.p);this.world.addBody(b)}
      const v=s.p.clone().sub(b.position).divideScalar(dt).clampLength(0,2);b.velocity.copy(v);b.position.copy(s.p).vsub(new CANNON.Vec3(v.x*dt,v.y*dt,v.z*dt),b.position);
    });
    this.world.step(1/120,dt,6);
    for(const t of this.things){
      if(t.free){t.free=Math.max(0,t.free-dt);t.body.collisionFilterMask=t.free?THING|FIXED:HAND|THING|FIXED}
      if(t.body.position.y<TABLE-.3)this.put(t);
      t.mesh.position.copy(t.body.position);t.mesh.quaternion.copy(t.body.quaternion);
    }
  }
}
