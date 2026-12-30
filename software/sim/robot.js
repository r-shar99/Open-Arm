// SPDX-License-Identifier: Apache-2.0
// The hand's shape and joints, from hardware/split/source. Lengths are in millimetres until the palm's matrix scales them.
import * as THREE from "three";
const M=()=>new THREE.Matrix4(),V=(x,y,z)=>new THREE.Vector3(x,y,z);
const move=(x,y,z)=>M().makeTranslation(x,y,z),rad=THREE.MathUtils.degToRad;
const place=(o,z,x)=>{const Z=V(...z),X=V(...x);return M().makeBasis(X,V().crossVectors(Z,X),Z).setPosition(...o)};
const HINGE=place([0,0,0],[1,0,0],[0,0,1]).invert();
const THUMB_AXLE=place([16.2812,-13.6182,21.449],[-.646349,.257687,-.718213],[.263478,-.807984,-.527011]);
const THUMB_HINGE=place([0,0,0],[0,0,-1],[1,0,0]).invert();
const THUMB_TOP=place([40.0256,0,24.7978],[.798135,-.457138,-.392435],[.57401,.379116,.725798]).multiply(HINGE);
const pads=zs=>zs.map(z=>[0,-5,z,9]);
// Springs bend as far at each end. "ratio" is how far, for each degree of curl.
const finger=(name,x,z,a,b,shape)=>({name,root:move(x,2.6,z),swing:false,
  joints:[{free:8.5,ratio:1},{free:10,ratio:1},{free:10,ratio:.7}],length:[a,b],
  links:[1,2,3].map(n=>shape+n),pads:[pads([5,a/2,a-4]),pads([4,b-4]),pads([4,12])]});
const DIGITS=[finger("index",30,86,32,19,"index"),finger("middle",10,90,35,20,"middle"),
  finger("ring",-10,86,32,19,"index"),finger("little",-30,76,26,18,"little"),
  {name:"thumb",swing:true,joints:[{free:8.5,ratio:1},{free:10,ratio:.59}],length:[31],
   links:["thumb0","thumb1","thumb2"],pads:[[[20,0,12,10],[35,0,21,10]],pads([5,15,27]),pads([4,13])]}];
const PALM_PADS=[45,66].flatMap(z=>[-28,-9,10,28].map(x=>[x,-6,z,11])).concat([[-20,-6,20,11],[0,-6,20,11]]);

// For keeping the thumb and fingers out of each other, each link is a bundle of six rods that fills its squarish shape.
const RODS=[-3,3].flatMap(x=>[-8.7,-3.2,2.3].map(y=>[x,y])),TIP={little:14.3,thumb:18.3};
const rods=d=>d.links.map((l,i)=>l==="thumb0"?[[V(8,0,3),V(38,0,22),10]]:
  RODS.map(([x,y])=>[V(x,y,.6),V(x,y,i===d.links.length-1?TIP[d.name]||16.3:d.length[i-(d.swing?1:0)]-.6),5.5]));
const PALM_RODS=[[V(-28,-6,45),V(28,-6,45),11],[V(-28,-6,66),V(28,-6,66),11]];
// Shortest distance between two line segments.
const u=V(0,0,0),v=V(0,0,0),w=V(0,0,0);
function between(a,b,c,d){
  u.subVectors(b,a);v.subVectors(d,c);w.subVectors(a,c);
  const uu=u.dot(u),vv=v.dot(v),uv=u.dot(v),uw=u.dot(w),vw=v.dot(w),k=uu*vv-uv*uv,cl=x=>x<0?0:x>1?1:x;
  let s=k>1e-6?cl((uv*vw-uw*vv)/k):0,t=(uv*s+vw)/vv;
  if(t<0||t>1){t=cl(t);s=cl((uv*t-uw)/uu)}
  return w.addScaledVector(u,s).addScaledVector(v,-t).length();
}

export async function loadRobot(scene){
  const at=f=>new URL(f,import.meta.url),get=async f=>{const r=await fetch(at(f));if(!r.ok)throw Error("Couldn't load "+f);return r};
  const[table,blob]=await Promise.all([get("model.json").then(r=>r.json()),get("model.bin").then(r=>r.arrayBuffer())]);
  const paint=[new THREE.MeshStandardMaterial({color:"#e9e2d2",roughness:.75}),new THREE.MeshStandardMaterial({color:"#c4122f",roughness:.95})];
  const shapes={};
  for(const link in table)shapes[link]=table[link].map(p=>{
    let g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.BufferAttribute(Float32Array.from(new Int16Array(blob,p.points[0],p.points[1]*3),v=>v/50),3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(blob,p.faces[0],p.faces[1]*3),1));
    g.computeVertexNormals();return[g,paint[p.colour]];
  });
  const add=parts=>{const o=new THREE.Group();o.matrixAutoUpdate=false;for(const[g,m]of parts){const k=new THREE.Mesh(g,m);k.castShadow=k.receiveShadow=true;k.frustumCulled=false;o.add(k)}scene.add(o);return o};
  return new Robot(shapes,add,paint[1]);
}

class Robot{
  constructor(shapes,add,red){
    this.palm=add(shapes.palm);this.ring=add(shapes.ring);this.forearm=add(shapes.forearm);
    this.digits=DIGITS.map(d=>({...d,q:Array(d.joints.length+(d.swing?1:0)).fill(0),squeeze:false,
      bodies:d.links.map(l=>add(shapes[l])),
      springs:d.joints.map(j=>{const g=new THREE.BoxGeometry(11,2.3,j.free+3);g.translate(-.3,0,j.free/2);return add([[g,red]])})}));
    this.parts=[this.palm,this.ring,this.forearm,...this.digits.flatMap(d=>[...d.bodies,...d.springs])];
    this.palmPads=PALM_PADS;
    for(const d of this.digits)d.rods=rods(d);
    this.thumb=this.digits.find(d=>d.swing);
  }
  set visible(v){for(const p of this.parts)p.visible=v}
  // Where each link sits in the palm. q: swing first for the thumb, then each spring's bend, in degrees.
  chain(d,q=d.q){
    const links=[],springs=[];let m;
    if(d.swing){m=THUMB_AXLE.clone().multiply(M().makeRotationZ(rad(q[0]))).multiply(THUMB_HINGE);links.push(m);m=m.clone().multiply(THUMB_TOP)}
    else m=d.root.clone();
    d.joints.forEach((j,i)=>{
      const half=M().makeRotationX(rad(q[i+(d.swing?1:0)]));
      m=m.clone().multiply(half);springs.push(m);
      m=m.clone().multiply(move(0,0,j.free)).multiply(half);links.push(m);
      if(i<d.length.length)m=m.clone().multiply(move(0,0,d.length[i]));
    });
    return{links,springs};
  }
  rodsOf(d,q){const{links}=this.chain(d,q);return d.rods.map((rs,i)=>rs.map(([a,b,r])=>[a.clone().applyMatrix4(links[i]),b.clone().applyMatrix4(links[i]),r]))}
  // How deep each link of a digit is in the links it could hit, in millimetres.
  // The fingers are side by side and can't reach each other, so it's always the thumb against a finger or the palm.
  clash(d,q){
    const mine=this.rodsOf(d,q),out=[];
    const pair=(a,b)=>{
      let deep=-99;const p=a[0][0],q=b[0][0];
      if(p.distanceTo(q)<80)for(const[p,q,r]of a)for(const[s,t,k]of b)deep=Math.max(deep,r+k-between(p,q,s,t));
      out.push(deep);
    };
    for(const o of d.swing?this.digits.filter(o=>o!==d):[this.thumb]){const theirs=this.rodsOf(o,o.q);for(const a of mine)for(const b of theirs)pair(a,b)}
    if(d.swing)for(const a of mine.slice(1))pair(a,PALM_RODS);
    return out;
  }
  // World-space contact spheres of a digit, from link "from" up.
  spheres(d,q,from=0){
    const{links}=this.chain(d,q),out=[],k=this.scale;
    for(let i=from;i<links.length;i++){const m=this.palm.matrix.clone().multiply(links[i]);for(const[x,y,z,r]of d.pads[i])out.push({p:V(x,y,z).applyMatrix4(m),r:r*k,link:i})}
    return out;
  }
  // Where the thumb's tip meets the first two fingertips, in the palm's own millimetres.
  meeting(at){
    const tip=(name,q)=>{const d=this.digits.find(d=>d.name===name);return V(0,-10,12).applyMatrix4(this.chain(d,q).links.at(-1))};
    const f=j=>tip(j,[at[j],at[j],at[j]*.7]);
    return f("index").add(f("middle")).multiplyScalar(.5).add(tip("thumb",[at.swing,at.bend,at.bend*.59])).multiplyScalar(.5);
  }
  // The pointing fingertip's pad when it's straight, in the palm's own millimetres.
  reach(name){const d=this.digits.find(d=>d.name===name);return V(0,-5,20).applyMatrix4(this.chain(d,[0,0,0]).links.at(-1))}
  tip(name){const d=this.digits.find(d=>d.name===name),k=d.links.length-1;return this.spheres(d,d.q,k).at(-1)}
  palmSpheres(){return this.palmPads.map(([x,y,z,r])=>({p:V(x,y,z).applyMatrix4(this.palm.matrix),r:r*this.scale}))}
  // x points to the thumb, y out of the back of the hand, z along the fingers.
  setPalm(x,y,z,knuckle,scale=.001){
    this.scale=scale;const m=M().makeBasis(x,y,z).scale(V(scale,scale,scale));
    m.setPosition(knuckle.clone().sub(V(10,0,90).applyMatrix4(m)));this.palm.matrix.copy(m);
  }
  lift(h){this.palm.matrix.elements[13]+=h}
  draw(nod,tilt){
    const P=this.palm.matrix;
    this.ring.matrix.copy(P).multiply(M().multiplyMatrices(M().makeRotationY(rad(tilt)),move(0,4,14)).invert());
    this.forearm.matrix.copy(this.ring.matrix).multiply(M().multiplyMatrices(move(0,-4,235),M().makeRotationX(rad(nod))).invert());
    for(const d of this.digits){const c=this.chain(d);c.links.forEach((m,i)=>d.bodies[i].matrix.multiplyMatrices(P,m));c.springs.forEach((m,i)=>d.springs[i].matrix.multiplyMatrices(P,m))}
    for(const p of this.parts)p.matrixWorldNeedsUpdate=true;
  }
}
