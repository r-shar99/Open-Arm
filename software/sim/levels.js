// SPDX-License-Identifier: Apache-2.0
// What each level sets out, and how it knows you've done it. Sizes are in metres, with [0, 0] in the middle of the table.
// setup() lays the table. score() returns how many parts of the job are done. step() runs anything that moves by itself.
import * as THREE from "three";
import {TABLE} from "./world.js";
const YELLOW="#e0a21b",BLUE="#2f6db5",GREEN="#2c8a63",PURPLE="#7a4fa0",DARK="#55615c";
const count=(list,test)=>list.filter(test).length;
const mark=(w,x,z,r,colour)=>w.show(new THREE.CylinderGeometry(r,r,.001,40),colour,[x,TABLE+.001,z]);
const cube=(size,at,colour,more)=>({name:"box",half:[size/2,size/2,size/2],at,colour,...more});
const home={x:-.27,z:-.04,w:.2,d:.26};

export const LEVELS=[
  {name:"Clear the table",goal:"Put everything in the tray",total:4,
    setup(w){
      w.tray(home);
      w.add({name:"ball",r:.031,at:[.02,-.02],colour:YELLOW});w.add(cube(.042,[.17,-.09],BLUE));
      w.add({name:"can",r:.027,h:.1,at:[.13,.09],colour:GREEN,mass:.1});w.add({name:"box",half:[.016,.03,.016],at:[.27,.03],colour:PURPLE});
    },
    score:w=>count(w.things,t=>w.within(t,home))},

  {name:"Sort by colour",goal:"Put each thing in the tray of its colour",total:4,
    trays:[{x:-.3,z:-.06,w:.17,d:.24,colour:BLUE},{x:.3,z:-.06,w:.17,d:.24,colour:YELLOW}],
    setup(w){
      for(const t of this.trays)w.tray(t);
      w.add({name:"ball",r:.028,at:[-.1,-.12],colour:YELLOW});w.add(cube(.04,[.1,-.12],BLUE));
      w.add({name:"box",half:[.016,.032,.016],at:[-.09,.08],colour:YELLOW});w.add({name:"can",r:.025,h:.08,at:[.09,.08],colour:BLUE});
    },
    score(w){return count(w.things,t=>this.trays.some(y=>y.colour===t.colour&&w.within(t,y)))}},

  {name:"Build a tower",goal:"Stack the three blocks",total:3,
    setup(w){for(const[x,z,c]of[[-.16,.02,BLUE],[.02,-.1,YELLOW],[.18,.03,PURPLE]])w.add(cube(.045,[x,z],c))},
    score(w){
      const on=(a,b)=>{const p=a.body.position,q=b.body.position;return Math.abs(p.y-q.y-.045)<.008&&Math.hypot(p.x-q.x,p.z-q.z)<.03};
      const tall=a=>w.settled(a)?1+Math.max(0,...w.things.filter(b=>b!==a&&on(b,a)).map(tall)):0;
      return Math.max(...w.things.map(tall));
    }},

  {name:"Stand them up",goal:"Stand each can on a mark",total:3,front:true,
    marks:[[-.2,-.14],[0,-.14],[.2,-.14]],
    setup(w){for(const[x,z]of this.marks)mark(w,x,z,.045,"#f4f1ea");for(const[x,z,c]of[[-.2,.09,GREEN],[0,.09,BLUE],[.2,.09,YELLOW]])w.add({name:"can",r:.025,h:.125,at:[x,z],lying:true,turn:Math.PI/2-.15,colour:c,mass:.08})},
    score(w){
      const upright=t=>{const q=t.body.quaternion;return Math.abs(1-2*(q.x*q.x+q.z*q.z))>.97};
      return count(this.marks,([x,z])=>w.things.some(t=>w.settled(t)&&upright(t)&&Math.hypot(t.body.position.x-x,t.body.position.z-z)<.04));
    }},

  {name:"Fill the cup",goal:"Drop the balls in the cup",total:3,cup:{x:-.24,z:-.03,r:.05,h:.09,colour:DARK},
    setup(w){w.cup(this.cup);for(const[x,z,c]of[[.02,-.1,YELLOW],[.13,.03,BLUE],[.24,-.08,PURPLE]])w.add({name:"ball",r:.022,at:[x,z],colour:c,mass:.03})},
    score(w){const{x,z,r}=this.cup;return count(w.things,t=>w.within(t,{x,z,w:r*2,d:r*2}))}},

  {name:"Press the lights",goal:"Point, and press the lit button with your index finger",total:8,point:true,
    order:[2,0,4,1,3,0,3,2],
    setup(w){
      this.next=0;this.away=true;
      this.pads=[-.22,-.11,0,.11,.22].map((x,i)=>{const z=-.02-.09*Math.cos(x*5);return{x,z,mesh:w.show(new THREE.CylinderGeometry(.028,.032,.016,40),DARK,[x,TABLE+.008,z])}});
    },
    step(w,dt,robot){
      const tip=robot.tip("index"),lit=this.pads[this.order[this.next]];
      this.pads.forEach(p=>{p.mesh.material.color.set(p===lit?YELLOW:DARK);p.mesh.material.emissive.set(p===lit?"#7a5200":"#000")});
      const down=p=>Math.hypot(tip.p.x-p.x,tip.p.z-p.z)<.03&&tip.p.y-tip.r<TABLE+.019;
      if(lit&&this.away&&down(lit)){this.next++;this.away=false}
      if(!this.pads.some(down))this.away=true;
    },
    score(){return this.next}},

  {name:"Catch the belt",goal:"Grab things off the moving belt, and fill the tray",total:4,
    belt:{x:0,z:-.15,w:.8,d:.13},tray:{x:-.22,z:.1,w:.24,d:.2},
    setup(w){
      const b=this.belt;w.tray(this.tray);w.show(new THREE.BoxGeometry(b.w,.002,b.d),"#2d3634",[b.x,TABLE+.001,b.z]);
      this.lines=[0,1,2,3,4,5,6,7].map(i=>Object.assign(w.show(new THREE.BoxGeometry(.006,.001,b.d),"#7c8783",[0,TABLE+.0025,b.z]),{start:i*.1}));this.moved=0;
      w.add({name:"ball",r:.027,at:[-.33,b.z],colour:YELLOW});w.add(cube(.04,[-.14,b.z],BLUE));
      w.add({name:"can",r:.025,h:.08,at:[.05,b.z],colour:GREEN});w.add({name:"box",half:[.016,.03,.016],at:[.24,b.z],colour:PURPLE});
    },
    step(w,dt){
      const b=this.belt,speed=.05;this.moved=(this.moved+speed*dt)%.8;
      for(const l of this.lines)l.position.x=(l.start+this.moved)%.8-.4;
      for(const t of w.things){
        const p=t.body.position;if(!w.within(t,b)||p.y-w.reach(t,t.body.quaternion)>TABLE+.006)continue;
        if(p.x<.36){t.body.velocity.x=speed;if(t.name==="ball")t.body.angularVelocity.setZero()}
        else if(!w.things.some(o=>o!==t&&Math.abs(o.body.position.x+.35)<.08&&Math.abs(o.body.position.z-b.z)<.08)){t.at=[-.35,b.z];w.put(t)}
      }
    },
    score(w){return count(w.things,t=>w.within(t,this.tray))}},
];

// Runs one level at a time, keeps the clock, and moves on when it's done.
export class Game{
  constructor(world,best={}){this.world=world;this.best=best;this.start(0)}
  get level(){return LEVELS[this.index]}
  start(i){
    this.index=(i+LEVELS.length)%LEVELS.length;this.time=0;this.running=false;this.done=0;this.won=0;this.n=0;
    this.world.clear();this.level.setup(this.world);
  }
  update(robot,dt){
    const l=this.level;l.step?.(this.world,dt,robot);
    if(this.won){this.won+=dt;if(this.won>4)this.start(this.index+1);return}
    this.running||=!!this.world.held||l.point&&l.score(this.world)>0;
    if(this.running)this.time+=dt;
    this.n=l.score(this.world);this.done=this.n>=l.total?this.done+dt:0;
    if(this.done>.8){
      this.won=.001;this.time-=.8;const b=this.best[l.name];this.record=!b||this.time<b;
      if(this.record)this.best[l.name]=Math.round(this.time*10)/10;this.onwin?.();
    }
  }
}
