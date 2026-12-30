// SPDX-License-Identifier: Apache-2.0
// The live-following part of board/hand.py, so the simulated hand is as quick, and as slow, as the real one.
// Positions are how far each servo's spool has turned, in degrees.
export const CLOSED={index:165,middle:165,ring:165,little:165,swing:100,bend:95};
const FINGERS=["index","middle","ring","little"],THUMB=["swing","bend"];
const JOINTS=["ring","middle","swing","little","index","bend","nod","tilt"];
const WRIST={nod:[40,85],tilt:[20,60]};           // hand degrees, spool degrees
const MAX_RATE=120,MAX_MOVING=4,LAG=15;
export class Motion{
  constructor(){this.pos=Object.fromEntries(JOINTS.map(j=>[j,0]));this.goal={...this.pos}}
  follow(share){
    for(const j in CLOSED)this.goal[j]=(share[j]||0)*CLOSED[j];
    for(const j in WRIST){const[hand,spool]=WRIST[j];this.goal[j]=Math.max(-1,Math.min(1,(share[j]||0)/hand))*spool}
  }
  wrist(j){return this.pos[j]*WRIST[j][0]/WRIST[j][1]}
  tick(dt){
    const goal={...this.goal},pos=this.pos,gap=j=>goal[j]-pos[j];
    if(FINGERS.some(f=>gap(f)>LAG)){              // fingers close first
      for(const j of THUMB)goal[j]=Math.min(goal[j],pos[j]);
    }else if(THUMB.some(j=>gap(j)<-LAG)){         // and open last
      for(const f of FINGERS)goal[f]=Math.max(goal[f],pos[f]);
    }
    for(const j in CLOSED)if(Math.abs(gap(j))<1.5)goal[j]=pos[j];
    const reach=MAX_RATE*dt;
    JOINTS.filter(j=>gap(j)!==0).sort((a,b)=>Math.abs(gap(b))-Math.abs(gap(a))).slice(0,MAX_MOVING)
      .forEach(j=>{pos[j]=Math.abs(gap(j))<=reach?goal[j]:pos[j]+Math.sign(gap(j))*reach});
  }
}
