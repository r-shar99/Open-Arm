// SPDX-License-Identifier: Apache-2.0
// The table, the things on it, and what happens when the hand touches them. levels.js says what goes where.
import * as THREE from "three";
import * as CANNON from "cannon-es";
export const TABLE=.75;                            // height of the table top, in metres
const HAND=1,THING=2,FIXED=4,MARGIN=.0015,TOP={x:.42,z:.26};
const tmp=new THREE.Vector3();

export class World{
  constructor(scene){
    const w=this.world=new CANNON.World({gravity:new CANNON.Vec3(0,-9.8,0)});
    w.allowSleep=false;w.solver.iterations=20;w.defaultContactMaterial.friction=.5;w.defaultContactMaterial.restitution=.05;
    this.scene=scene;this.extras=[];this.things=[];this.hand=[];this.held=null;
    this.block([TOP.x,.02,TOP.z],[0,TABLE-.02,0],"#8d9a94");this.extras=[];
  }
  // ---- setting out a level ----
  show(geometry,colour,at){
    const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:colour,roughness:.8}));
    m.position.set(...at);m.receiveShadow=true;this.scene.add(m);this.extras.push({mesh:m});return m;
  }
  block(half,at,colour,turn=0){
    const mesh=this.show(new THREE.BoxGeometry(...half.map(v=>v*2)),colour,at),body=new CANNON.Body({mass:0,shape:new CANNON.Box(new CANNON.Vec3(...half)),collisionFilterGroup:FIXED,collisionFilterMask:THING});
    body.position.set(...at);body.quaternion.setFromEuler(0,turn,0);mesh.rotation.y=turn;this.world.addBody(body);this.extras.at(-1).body=body;return mesh;
  }
  tray({x,z,w,d,colour="#55615c"},h=.025){
    const t=.006;this.block([w/2,.002,d/2],[x,TABLE+.002,z],colour);
    for(const s of[-1,1]){this.block([t/2,h/2,d/2],[x+s*w/2,TABLE+h/2,z],colour);this.block([w/2,h/2,t/2],[x,TABLE+h/2,z+s*d/2],colour)}
  }
  cup({x,z,r,h,colour}){
    for(let i=0;i<12;i++){const a=i*Math.PI/6;this.block([.003,h/2,r*.28],[x+Math.cos(a)*r,TABLE+h/2,z+Math.sin(a)*r],colour,-a)}
  }
  add(t){
    const g=t.name==="ball"?new THREE.SphereGeometry(t.r,32,20):t.name==="can"?new THREE.CylinderGeometry(t.r,t.r,t.h,32):new THREE.BoxGeometry(...t.half.map(v=>v*2));
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:t.colour,roughness:.6}));mesh.castShadow=mesh.receiveShadow=true;this.scene.add(mesh);
    const shape=t.name==="ball"?new CANNON.Sphere(t.r):t.name==="can"?new CANNON.Cylinder(t.r,t.r,t.h,20):new CANNON.Box(new CANNON.Vec3(...t.half));
    const body=new CANNON.Body({mass:t.mass||.06,shape,collisionFilterGroup:THING,collisionFilterMask:HAND|THING|FIXED,linearDamping:.05,angularDamping:t.name==="ball"?.7:.2});
    this.world.addBody(body);const thing={...t,mesh,body,free:0};this.things.push(thing);this.put(thing);return thing;
  }
  clear(){
    for(const o of[...this.extras,...this.things]){this.scene.remove(o.mesh);o.mesh.geometry.dispose();o.mesh.material.dispose();if(o.body)this.world.removeBody(o.body)}
    this.extras=[];this.things=[];this.held=null;
  }
  put(t){
    const b=t.body;
    b.type=CANNON.Body.DYNAMIC;b.collisionFilterMask=HAND|THING|FIXED;b.quaternion.setFromEuler(t.lying?Math.PI/2:0,t.turn||0,0,"YXZ");
    b.position.set(t.at[0],TABLE+(t.up||0)+this.reach(t,b.quaternion)+.001,t.at[1]);b.velocity.setZero();b.angularVelocity.setZero();t.free=0;
  }
  // How far a thing reaches below its middle.
  reach(t,q){
    if(t.name==="ball")return t.r;
    const up=new THREE.Vector3(0,1,0).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w).invert());
    return t.name==="can"?Math.abs(up.y)*t.h/2+Math.hypot(up.x,up.z)*t.r:Math.abs(up.x)*t.half[0]+Math.abs(up.y)*t.half[1]+Math.abs(up.z)*t.half[2];
  }
  // ---- questions a level asks ----
  settled(t){return t!==this.held&&!t.free&&t.body.velocity.length()<.05}
  within(t,{x,z,w,d}){const p=t.body.position;return t!==this.held&&Math.abs(p.x-x)<w/2&&Math.abs(p.z-z)<d/2&&p.y<TABLE+.12}
  // How high the surface under a thing is.
  under(t){
    const p=t.body.position;let top=Math.abs(p.x)<TOP.x&&Math.abs(p.z)<TOP.z?TABLE:0;
    for(const o of this.things)if(o!==t){const q=o.body.position,wide=x=>x.half?Math.min(x.half[0],x.half[2]):x.r;if(q.y<p.y&&Math.hypot(q.x-p.x,q.z-p.z)<(wide(o)+wide(t))*.8)top=Math.max(top,q.y+this.reach(o,o.body.quaternion))}
    return top;
  }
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
    let clash=robot.clash(digit,digit.q);
    // Friction: a joint stays put while anything beyond it is on the object being held.
    let stuck=-1;
    if(this.held)for(const s of robot.spheres(digit,digit.q))if(this.near(this.held,s.p).d<s.r+.0005)stuck=Math.max(stuck,s.link);
    for(let i=0;i<digit.q.length;i++){
      const now=digit.q[i];
      if(now===target[i])continue;
      const closing=target[i]>now;
      if(closing&&i<=stuck){digit.squeeze=true;continue}
      const before=closing&&this.depths(robot.spheres(digit,digit.q,i));
      let step=closing?Math.min(target[i]-now,150*dt):target[i]-now;
      for(let tries=0;tries<5;tries++,step/=2){     // close the last gap in smaller and smaller steps
        digit.q[i]=now+step;
        const pressed=closing&&this.depths(robot.spheres(digit,digit.q,i)).some((d,k)=>d>.0005&&d>before[k]);
        const hit=!pressed&&robot.clash(digit,digit.q),crossed=hit&&hit.some((d,k)=>d>.3&&d>clash[k]+1e-6);
        if(!pressed&&!crossed){clash=hit;break}
        digit.q[i]=now;digit.squeeze||=pressed;
      }
    }
  }
  // How far to lift the hand so that it, and what it holds, stay above the table and anything underneath.
  clearance(robot){
    let low=1;const over=p=>Math.abs(p.x)<TOP.x+.02&&Math.abs(p.z)<TOP.z+.02;
    for(const d of robot.digits)for(const s of robot.spheres(d,d.q))if(over(s.p))low=Math.min(low,s.p.y-s.r-TABLE);
    for(const s of robot.palmSpheres())if(over(s.p))low=Math.min(low,s.p.y-s.r-TABLE);
    if(this.held&&over(this.held.body.position)){
      const t=this.held;low=Math.min(low,t.body.position.y-this.reach(t,t.body.quaternion)-this.under(t));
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
    const contacts=[],beside=new Set();
    for(const s of spheres)for(const t of this.things){const{d,n}=this.near(t,s.p);if(d-s.r<.012)beside.add(t);if(d-s.r<(t===this.held?.004:MARGIN))contacts.push({t,n,from:s.p.clone().sub(t.body.position).normalize(),who:s.who,squeeze:s.squeeze})}
    if(this.held){
      const t=this.held;this.carry(robot);
      const p=new THREE.Vector3().copy(t.body.position);
      this.throw.lerp(p.clone().sub(this.was).divideScalar(dt).clampLength(0,3),.3);this.was=p;
      this.slack=this.gripping(t,contacts)?0:this.slack+dt;
      if(this.slack>.1){t.body.type=CANNON.Body.DYNAMIC;t.body.velocity.copy(this.throw);t.free=1e-6;this.held=null}
    }else for(const t of this.things)if((!t.free||t.free>.25)&&this.gripping(t,contacts)){
      this.held=t;this.slack=0;this.throw=new THREE.Vector3();this.was=new THREE.Vector3().copy(t.body.position);
      const m=new THREE.Matrix4().compose(new THREE.Vector3().copy(t.body.position),new THREE.Quaternion().copy(t.body.quaternion),new THREE.Vector3(1,1,1));
      this.grip=robot.palm.matrix.clone().invert().multiply(m);
      t.body.type=CANNON.Body.KINEMATIC;t.body.collisionFilterMask=THING;t.free=0;break;
    }
    // Everything the hand is touching but not holding gets pushed.
    spheres.forEach((s,i)=>{
      let b=this.hand[i];
      if(!b){b=this.hand[i]=new CANNON.Body({mass:0,type:CANNON.Body.KINEMATIC,shape:new CANNON.Sphere(s.r),collisionFilterGroup:HAND,collisionFilterMask:THING});b.position.copy(s.p);this.world.addBody(b)}
      const v=s.p.clone().sub(b.position).divideScalar(dt).clampLength(0,2);b.velocity.copy(v);b.position.copy(s.p).vsub(new CANNON.Vec3(v.x*dt,v.y*dt,v.z*dt),b.position);
    });
    this.world.step(1/120,dt,6);
    for(const t of this.things){
      // After letting go, the opening fingers don't push it until they're clear.
      if(t.free){t.free+=dt;if(t.free>.1&&!beside.has(t))t.free=0;t.body.collisionFilterMask=t.free?THING|FIXED:HAND|THING|FIXED}
      if(t.body.position.y<TABLE-.3)this.put(t);
      t.mesh.position.copy(t.body.position);t.mesh.quaternion.copy(t.body.quaternion);
    }
  }
}
