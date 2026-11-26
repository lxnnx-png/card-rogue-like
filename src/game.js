import { Arena } from './arena';
import { fighters, venues, nextRooms, pickupNames, upgrades, shuffle, random } from './data';
import { sound } from './audio';

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const movement={KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0],KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1]};
const actions={KeyJ:'light',KeyK:'heavy',KeyL:'dodge',ShiftLeft:'dodge',ShiftRight:'dodge'};
const arenaKeys=new Set([...Object.keys(movement),...Object.keys(actions),'Space']);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const recordKey='lastcall-best';

function readRecord() {
  try {
    return Math.max(0,Number(localStorage.getItem(recordKey))||0);
  } catch {
    return 0;
  }
}

function saveRecord(score) {
  try {
    localStorage.setItem(recordKey,String(score));
  } catch {
    // Keep the current session's record when browser storage is unavailable.
  }
}

function unit(id,x,z,visual) {
  return {id,x,z,dx:0,dz:-1,vx:0,vz:0,visual,phase:random(0,6),stun:0,cooldown:0,wind:0,guard:false,dodge:0,hand:0,dead:false,deadAge:0,action:null};
}

function newPlayer() {
  return {isPlayer:true,hp:120,maxHp:120,stamina:100,maxStamina:100,regen:28,power:1,speed:1,heavy:1,jab:0,shock:0,ghost:0,leech:0,revives:0,stun:0,stunBonus:0,range:0,armor:1,parryRegen:0,rage:0,wave:0,first:0,dodgeCost:24,combo:0,comboTime:0,guardAge:0,stamp:0,charge:false};
}

export class Game {
  constructor(holder,fx,update) {
    this.holder=holder;
    this.fx=fx;
    this.update=update;
    this.state='title';
    this.chapter=0;
    this.room=0;
    this.visited=[];
    this.player=newPlayer();
    this.deck=[];
    this.score=0;
    this.best=readRecord();
    this.kos=0;
    this.keys=new Set();
    this.queued='';
    this.delay=0;
    this.freeze=0;
    this.shake=0;
    this.clock=0;
    this.ticker=0;
    this.enemies=[];
    this.drops=[];
    this.flash=holder.querySelector('.hit-flash');
    this.listen();
  }

  render() {
    this.update(this);
  }

  listen() {
    window.addEventListener('keydown',event=>{
      if (event.altKey || event.metaKey || event.ctrlKey || event.target.matches('input,select,textarea')) return;
      const key=event.code;
      if(key==='Escape' && ['fight','paused'].includes(this.state)) {
        if(!event.repeat) this.pause();
        event.preventDefault();
        return;
      }
      if(this.state!=='fight' || !arenaKeys.has(key)) return;
      event.preventDefault();
      this.press(key,event.repeat);
    });
    window.addEventListener('keyup',event=>this.release(event.code));
    window.addEventListener('blur',()=>{
      this.keys.clear();
      if(this.state==='fight') this.pause();
    });
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden && this.state==='fight') this.pause();
    });
    this.holder.addEventListener('pointerdown',event=>{
      if(this.state!=='fight' || event.target.closest('button') || event.pointerType==='touch') return;
      if(event.button!==0 && event.button!==2) return;
      const rect=this.holder.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width*2-1;
      const y=1-(event.clientY-rect.top)/rect.height*2;
      const point=this.arena.look.set(x,y,0).unproject(this.arena.camera);
      const ray=this.arena.camera.getWorldDirection(this.arena.aimDirection ||= point.clone());
      const t=(.65-point.y)/ray.y;
      this.aim={x:point.x+ray.x*t,z:point.z+ray.z*t};
      this.queued=event.button===2?'heavy':'light';
    });
    this.holder.addEventListener('contextmenu',event=>event.preventDefault());
  }

  press(key,repeat=false) {
    if(this.state!=='fight') return;
    this.keys.add(key);
    if(!repeat && actions[key]) {
      this.queued=actions[key];
      this.aim=null;
    }
  }
  release(key) { this.keys.delete(key); }

  start() {
    try {
      this.arena ||= new Arena(this.holder,this.fx);
    } catch (error) {
      console.error(error);
      this.state='error';
      this.render();
      return;
    }
    this.player=newPlayer();
    this.chapter=0;
    this.room=0;
    this.score=0;
    this.kos=0;
    this.deck=[];
    this.visited=[];
    this.enter(0);
    if(!this.animating) {
      this.animating=true;
      let previous=performance.now();
      const frame=now=>{
        const dt=Math.min(.048,(now-previous)/1000);
        previous=now;
        if(['fight','route','reward','dead','won'].includes(this.state)) this.step(dt);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
  }

  home() {
    this.state='title';
    this.keys.clear();
    this.chapter=0;
    this.room=0;
    this.visited=[];
    this.player=newPlayer();
    this.deck=[];
    this.kos=0;
    this.score=0;
    this.render();
  }

  pause() {
    this.keys.clear();
    this.queued='';
    this.state=this.state==='paused'?'fight':'paused';
    this.render();
  }

  enter(room) {
    this.room=room;
    this.visited.push(room);
    const venue=venues[this.chapter];
    this.arena.makeRoom(venue,room,this.chapter);
    const p=this.player;
    const visual=this.arena.createFighter(0);
    Object.assign(p,{...unit(0,0,2.68,visual),stamina:p.maxStamina,combo:0,comboTime:0,guardAge:0,charge:false,firstHit:true,slip:false});
    this.enemies=[];
    this.drops=[];
    this.healthDropped=false;
    if(room===6) {
      this.spawn(venue.boss,0,-1.9,true);
      this.spawn(venue.roster[0],-4,-.2);
      if(this.chapter>0) this.spawn(venue.roster[1],4,-.2);
      if(this.chapter===venues.length-1) this.spawn(venue.roster[2],0,-3.1);
    } else {
      const spots=shuffle([[-4,-1.5],[3.3,-1.55],[-5.8,.75],[5.3,0],[0,-2.5],[4.7,2.7],[-4.3,2.7]]);
      const count=(room===0?3:room===3?5:4)+Math.floor((this.chapter+1)/2);
      const pool=this.chapter===0 && room===0?[1,2,8]:venue.roster;
      const lineup=shuffle(pool);
      for(let i=0;i<count;i++) this.spawn(lineup[i%lineup.length],...spots[i]);
    }
    this.state='fight';
    this.delay=.62;
    this.dialogue=room===0?4.6:0;
    this.settle=0;
    this.shake=0;
    this.freeze=0;
    this.keys.clear();
    this.queued='';
    this.aim=null;
    this.render();
  }

  spawn(id,x,z,boss=false) {
    const f=fighters[id];
    const visual=this.arena.createFighter(id,boss);
    const maxHp=Math.round(f.hp*(1.18+this.chapter*.22)*(boss?1.27:1));
    const enemy={...unit(id,x,z,visual),boss,maxHp,hp:maxHp,cooldown:random(.25,.85),orbit:Math.random()>.5?1:-1,guardBreak:0,attackCount:0};
    this.move(enemy,0,0,.42);
    this.enemies.push(enemy);
  }

  move(u,dx,dz,radius=.38) {
    const {bounds,obstacles}=this.arena;
    let x=clamp(u.x+dx,-bounds.x+radius,bounds.x-radius);
    let z=clamp(u.z+dz,-bounds.z+radius,bounds.z-radius);
    for(const prop of obstacles) {
      const lowX=prop.x-prop.w/2-radius;
      const highX=prop.x+prop.w/2+radius;
      const lowZ=prop.z-prop.h/2-radius;
      const highZ=prop.z+prop.h/2+radius;
      if(x<=lowX || x>=highX || z<=lowZ || z>=highZ) continue;
      if (u.x<=lowX || u.x>=highX) x=clamp(u.x, -bounds.x+radius,bounds.x-radius);
      else if (u.z<=lowZ || u.z>=highZ) z=clamp(u.z,-bounds.z+radius,bounds.z-radius);
      else {
        const edges=[x-lowX,highX-x,z-lowZ,highZ-z];
        switch(edges.indexOf(Math.min(...edges))) {
          case 0: x=lowX;break;
          case 1: x=highX;break;
          case 2: z=lowZ;break;
          case 3: z=highZ;break;
        }
      }
    }
    u.x=x;
    u.z=z;
  }

  playerStep(dt) {
    const p=this.player;
    let dx=0,dz=0;
    for(const key of this.keys) {
      const direction=movement[key];
      if(direction) {
        dx+=direction[0];
        dz+=direction[1];
      }
    }
    const len=Math.hypot(dx,dz)||1;
    dx/=len;
    dz/=len;
    p.cooldown=Math.max(0,p.cooldown-dt);
    p.stun=Math.max(0,p.stun-dt);
    p.comboTime=Math.max(0,p.comboTime-dt);
    if(!p.comboTime) p.combo=0;
    p.stamp=Math.max(0,p.stamp-dt);
    p.guard=this.keys.has('Space') && !p.action && !p.dodge && !p.stun && p.stamina>6;
    p.guardAge=p.guard?p.guardAge+dt:0;
    p.stamina=clamp(p.stamina+(p.guard?-7:p.stamp?0:p.regen)*dt,0,p.maxStamina);
    p.moving=false;
    const nearest=this.closest(p);
    if(p.dodge>0) {
      p.dodge=Math.max(0,p.dodge-dt);
      this.move(p,p.rollX*dt*9.4,p.rollZ*dt*9.4);
    } else if(!p.stun) {
      if(this.queued && !p.cooldown && !p.action && !p.guard) {
        const command=this.queued;
        this.queued='';
        if(command==='dodge' && p.stamina>=p.dodgeCost) {
          p.rollX=dx || dz?dx:-p.dx;
          p.rollZ=dx || dz?dz:-p.dz;
          p.dodge=.29+Math.min(.12,p.ghost*.05);
          p.stamina-=p.dodgeCost;
          p.stamp=.24;
          p.slip=false;
          p.charge=p.ghost>0;
          this.arena.particle(p.x,.15,p.z,'#a783ff',8,2.5);
          sound('roll');
        }
        if(command!=='dodge') this.beginPlayerPunch(command==='heavy',nearest);
      }
      if(p.action) {
        const a=p.action;
        a.t+=dt;
        if(a.t>=a.hit && !a.hitDone) {
          a.hitDone=true;
          this.resolvePunch(a.heavy);
        }
        if (a.t>=a.end) p.action=null;
        else if(a.t<a.hit+.05) this.move(p,p.dx*dt*(a.heavy?2.9:1.62),p.dz*dt*(a.heavy?2.9:1.62));
      } else if(!p.dodge) {
        if((dx || dz) && !p.guard) this.face(p,dx,dz);
        if(p.guard && nearest) this.face(p,nearest.x-p.x,nearest.z-p.z);
        const speed=4.85*p.speed*(p.guard?.47:1);
        this.move(p,dx*speed*dt,dz*speed*dt);
        p.moving=Boolean(dx || dz);
      }
    }
    this.move(p,p.vx*dt,p.vz*dt);
    p.vx*=Math.pow(.005,dt);
    p.vz*=Math.pow(.005,dt);
  }

  closest(p) {
    return this.enemies.reduce((best,e)=>!e.dead && (!best || distance(p,e)<distance(p,best))?e:best,null);
  }

  face(unit,dx,dz) {
    const d=Math.hypot(dx,dz);
    if(d>.001) {
      unit.dx=dx/d;
      unit.dz=dz/d;
    }
  }

  approach(enemy,player,dx,dz) {
    for(const prop of this.arena.obstacles) {
      const length=distance(enemy,player);
      const halfWidth=prop.w/2+.57;
      const halfDepth=prop.h/2+.57;
      const inside=(x,z)=>Math.abs(x-prop.x)<halfWidth && Math.abs(z-prop.z)<halfDepth;
      if(![.19,.37,.56,.75].some(t=>inside(enemy.x+dx*length*t,enemy.z+dz*length*t))) continue;
      const options=[];
      for(const sideX of [-1,1]) for(const sideZ of [-1,1]) {
        const x=prop.x+sideX*(halfWidth+.23);
        const z=prop.z+sideZ*(halfDepth+.23);
        const bounds=this.arena.bounds;
        if(Math.abs(x)>bounds.x-.43 || Math.abs(z)>bounds.z-.43) continue;
        const deltaX=x-enemy.x,deltaZ=z-enemy.z;
        const near=Math.hypot(deltaX,deltaZ);
        if(near<.2 || [.22,.54,.78].some(t=>inside(enemy.x+deltaX*t,enemy.z+deltaZ*t))) continue;
        options.push({x:deltaX/near,z:deltaZ/near,cost:near+Math.hypot(x-player.x,z-player.z)});
      }
      const waypoint=options.sort((a,b)=>a.cost-b.cost)[0];
      if(waypoint) return [waypoint.x,waypoint.z];
    }
    return [dx,dz];
  }

  beginPlayerPunch(heavy,target) {
    const p=this.player;
    const cost=heavy?26:8;
    if(p.stamina<cost) {
      this.arena.tag(p.x,1.4,p.z,'AUSDAUER','#ffd26e');
      return;
    }
    if(this.aim) this.face(p,this.aim.x-p.x,this.aim.z-p.z);
    else if(target && distance(p,target)<4.2) this.face(p,target.x-p.x,target.z-p.z);
    p.stamina-=cost;
    p.stamp=heavy?.42:.27;
    const chained=!heavy && p.comboTime>0 && p.combo>0;
    p.hand=1-p.hand;
    p.action={t:0,hit:heavy?.285:chained?.092:.115,end:heavy?.60:chained?.25:.33,heavy};
  }

  resolvePunch(heavy) {
    const p=this.player;
    const reach=heavy?2.12+p.range:1.63;
    const targets=this.enemies.filter(e=>{
      const d=distance(p,e);
      return !e.dead && d<=reach && (d<.52 || ((e.x-p.x)*p.dx+(e.z-p.z)*p.dz)/d>(heavy?.32:.48));
    }).sort((a,b)=>distance(p,a)-distance(p,b)).slice(0,heavy?3:1);
    if(!targets.length) {
      sound('miss');
      return;
    }
    let nextShock=false;
    for(const e of targets) {
      const counter=e.wind>0 || e.action?.t<.18;
      const guarded=e.guard && !heavy && !counter;
      let amount=(heavy?35*p.heavy:16+p.jab)*p.power;
      if(p.hp/p.maxHp<.35) amount*=1+p.rage;
      if(guarded) amount*=.19;
      if(counter) amount*=1.28;
      if (p.charge || p.slip) amount*=p.charge?1.45:1.29;
      if (p.firstHit && p.first) amount*=2;
      if (!heavy && !guarded) {
        p.combo++;
        p.comboTime=1.45;
        nextShock=p.shock>0 && p.combo%3===0;
        if(p.combo%3===0) amount*=1.25;
      }
      this.hurtEnemy(e,amount,{heavy,counter,guarded});
      p.firstHit=false;
      p.charge=false;
      p.slip=false;
    }
    if(nextShock || (heavy && p.wave)) {
      const color=nextShock?'#b86cff':'#ffac4a';
      this.arena.impactRing(p.x,p.z,color,3.2);
      this.arena.particle(p.x,1,p.z,color,18,6.8);
      for (const e of this.enemies) {
        if(!e.dead && !targets.includes(e) && distance(p,e)<3.4) this.hurtEnemy(e,nextShock?14*p.shock:13*p.wave,{heavy:true});
      }
    }
  }

  hurtEnemy(e,amount,{heavy=false,counter=false,guarded=false}={}) {
    const p=this.player;
    const hit=Math.round(amount);
    e.hp-=hit;
    const color=guarded?'#a186ff':counter?'#ffdf91':heavy?'#ff7745':'#ffd0a3';
    this.arena.particle(e.x,1.05,e.z,color,guarded?8:heavy?27:15,heavy?6.6:3.5);
    this.arena.tag(e.x,1.95,e.z,guarded?'BLOCK':counter?`KONTER · ${hit}`:`${hit}`,color);
    if (heavy || counter) this.arena.impactRing(e.x,e.z,color,heavy?1.6:.97);
    if(!guarded) {
      e.stun=(heavy?.55:counter?.40:.25)+(counter?p.stunBonus:0);
      e.wind=0;
      e.action=null;
      e.guardBreak=heavy?.95:.32;
      const d=distance(e,p)||1;
      e.vx=(e.x-p.x)/d*(heavy?8.3:4.1);
      e.vz=(e.z-p.z)/d*(heavy?8.3:4.1);
      this.freeze=Math.max(this.freeze,heavy?.096:.051);
      this.shake=Math.max(this.shake,heavy?1:.42);
    }
    sound(guarded?'block':heavy?'heavy':'hit');
    if(e.hp<=0 && !e.dead) this.knockout(e);
  }

  knockout(e) {
    e.dead=true;
    e.action=null;
    e.wind=0;
    e.vx*=.6;
    e.vz*=.6;
    this.kos++;
    this.addScore((e.boss?900:150)+this.player.combo*18);
    this.player.hp=Math.min(this.player.maxHp,this.player.hp+this.player.leech);
    this.arena.tag(e.x,2.35,e.z,'K.O.','#ff754f');
    this.arena.particle(e.x,1.1,e.z,'#ff4b7e',22,5.4);
    const firstKnockout=this.enemies.every(other=>other===e || !other.dead);
    if(e.boss || firstKnockout || Math.random()<.70) this.dropItem(e);
  }

  dropItem({x,z}) {
    const p=this.player;
    const needsHealth=!this.healthDropped && p.hp/p.maxHp<.70;
    const type=needsHealth?'health':p.stamina<p.maxStamina*.65 || Math.random()<.55?'energy':'score';
    if(type==='health') this.healthDropped=true;
    this.drops.push({x,z,type,object:this.arena.pickup(x,z,type)});
  }

  enemyStep(e,dt) {
    const p=this.player;
    const f=fighters[e.id];
    e.moving=false;
    this.move(e,e.vx*dt,e.vz*dt,.43);
    e.vx*=Math.pow(.006,dt);
    e.vz*=Math.pow(.006,dt);
    if(e.dead) {
      e.deadAge+=dt;
      e.visual.root.visible=e.deadAge<2.5;
      return;
    }
    e.cooldown=Math.max(0,e.cooldown-dt);
    e.guardBreak=Math.max(0,e.guardBreak-dt);
    e.stun=Math.max(0,e.stun-dt);
    if(e.stun) return;
    const d=distance(e,p)||.001;
    const dx=(p.x-e.x)/d;
    const dz=(p.z-e.z)/d;
    if(e.action) {
      const a=e.action;
      a.t+=dt;
      if(a.t<.17) this.move(e,e.dx*dt*(f.dash?5.7:2.5),e.dz*dt*(f.dash?5.7:2.5),.43);
      if(a.t>=a.hit && !a.hitDone) {
        a.hitDone=true;
        this.enemyPunch(e);
      }
      if(a.t>=a.end) {
        e.action=null;
        if(f.dash) {
          e.vx=-e.dx*4.8;
          e.vz=-e.dz*4.8;
        }
        e.cooldown=f.combo && e.attackCount%3!==0?.09:random(.45,.90);
      }
      return;
    }
    this.face(e,dx,dz);
    if(e.wind>0) {
      e.wind-=dt;
      if(e.wind<=0) {
        e.wind=0;
        e.hand=1-e.hand;
        e.attackCount++;
        e.action={t:0,hit:.16,end:.42,heavy:f.damage>=16};
      }
      return;
    }
    const distanceToWind=f.reach+(f.dash?.63:.15);
    const threats=this.enemies.filter(o=>o!==e && !o.dead && (o.wind || o.action)).length;
    const maxPressure=this.chapter>=2?3:2;
    e.guard=f.guard && !e.guardBreak && d<2.55 && (e.cooldown>.05 || threats>=maxPressure);
    if(d<distanceToWind && !e.cooldown && threats<maxPressure) {
      e.guard=false;
      e.wind=f.wind*(e.boss && e.hp/e.maxHp<.45?.62:.90);
      return;
    }
    const [towardX,towardZ]=this.approach(e,p,dx,dz);
    let sx=d>distanceToWind*.91?towardX:-towardX*.24;
    let sz=d>distanceToWind*.91?towardZ:-towardZ*.24;
    const arc=towardX!==dx || towardZ!==dz?.02:d<3.2?.64:.20;
    sx+=-dz*e.orbit*arc;
    sz+=dx*e.orbit*arc;
    for(const o of this.enemies) {
      if(o===e || o.dead) continue;
      const gap=distance(e,o);
      if(gap>0 && gap<1.45) {
        sx+=(e.x-o.x)/gap*(1.45-gap)*1.8;
        sz+=(e.z-o.z)/gap*(1.45-gap)*1.8;
      }
    }
    const speed=f.speed*(e.guard?.69:1)*(1+this.chapter*.055);
    const oldX=e.x,oldZ=e.z;
    this.move(e,sx*dt*speed,sz*dt*speed,.43);
    e.moving=Math.hypot(e.x-oldX,e.z-oldZ)>.008;
    if(!e.moving && Math.random()<dt*2.5) e.orbit*=-1;
  }

  enemyPunch(e) {
    const p=this.player;
    const f=fighters[e.id];
    const d=distance(e,p);
    const dot=((p.x-e.x)*e.dx+(p.z-e.z)*e.dz)/Math.max(.1,d);
    if(d>f.reach+.24 || dot<.48) return;
    if(p.dodge>0) {
      if(!p.slip) this.arena.tag(p.x,1.65,p.z,'AUSGEWICHEN','#9ff6e1');
      p.slip=true;
      return;
    }
    const inFront=((e.x-p.x)*p.dx+(e.z-p.z)*p.dz)/Math.max(.1,d)>.18;
    const perfect=p.guard && p.guardAge<.19 && inFront;
    const block=p.guard && inFront && p.stamina>=15;
    if(perfect) {
      e.stun=.83+p.stunBonus;
      e.guardBreak=1.27;
      e.action=null;
      p.stamina=Math.min(p.maxStamina,p.stamina+12+p.parryRegen);
      p.slip=true;
      this.freeze=.12;
      this.arena.tag(p.x,1.8,p.z,'PERFEKTER BLOCK','#9ff6e1');
      this.arena.particle(p.x,1,p.z,'#76ffdf',19,4.7);
      this.arena.impactRing(p.x,p.z,'#76ffdf',1.4);
      sound('parry');
      return;
    }
    const hit=Math.max(1,Math.round(f.damage*(1.25+this.chapter*.17)*(e.boss?1.15:1)*p.armor*(block?.20:1)));
    p.hp=Math.max(0,p.hp-hit);
    if(block) {
      p.stamina-=15;
      p.stamp=.26;
    } else {
      p.action=null;
      p.stun=.32;
      p.combo=0;
      p.comboTime=0;
      p.vx=e.dx*6.0;
      p.vz=e.dz*6.0;
      this.pulse();
    }
    this.freeze=block?.033:.063;
    this.shake=block?.35:.85;
    this.arena.tag(p.x,1.8,p.z,block?'BLOCK':`−${hit}`,block?'#a3c9ff':'#ff684f');
    this.arena.particle(p.x,1.05,p.z,block?'#8ba2ff':'#ff4347',block?9:18,4.8);
    sound(block?'block':'hurt');
    if(!p.hp && p.revives>0) {
      p.revives--;
      p.hp=45;
      this.arena.tag(p.x,2.35,p.z,'SECOND WIND','#ffd08a');
      this.arena.impactRing(p.x,p.z,'#ffb974',2.7);
    }
    if(!p.hp) {
      p.dead=true;
      this.state='dead';
      this.keys.clear();
      sound('lose');
      this.render();
    }
  }

  pulse() {
    this.flash.animate([{opacity:.63},{opacity:0}],{duration:380,easing:'ease-out'});
  }

  collect(drop) {
    const p=this.player;
    if(drop.type==='health') p.hp=Math.min(p.maxHp,p.hp+16);
    if(drop.type==='energy') p.stamina=Math.min(p.maxStamina,p.stamina+37);
    if(drop.type==='score') this.addScore(120);
    this.arena.tag(drop.x,1,drop.z,pickupNames[drop.type],'#a9ffcc');
    drop.object.removeFromParent();
    sound('pick');
  }

  addScore(amount) {
    this.score+=amount;
    if(this.score>this.best) {
      this.best=this.score;
      saveRecord(this.best);
    }
  }

  step(dt) {
    const p=this.player;
    this.clock+=dt;
    this.shake=Math.max(0,this.shake-dt*4.9);
    this.delay=Math.max(0,this.delay-dt);
    this.dialogue=Math.max(0,this.dialogue-dt);
    this.freeze=Math.max(0,this.freeze-dt);
    if(this.state==='fight' && !this.delay && !this.freeze) {
      this.playerStep(dt);
      for(const e of this.enemies) {
        this.enemyStep(e,dt);
        if(this.state==='dead') break;
        const d=distance(e,p);
        if(!e.dead && d>0 && d<.73 && !p.dodge) this.move(e,(e.x-p.x)/d*(.73-d)*.6,(e.z-p.z)/d*(.73-d)*.6);
      }
      for(let i=this.drops.length-1;i>=0;i--){
        const drop=this.drops[i];
        drop.object.rotation.y+=dt*2.7;
        drop.object.position.y=.33+Math.sin(this.clock*5)*.12;
        if(distance(p,drop)<.78) {
          this.collect(drop);
          this.drops.splice(i,1);
        }
      }
      if(this.state==='fight' && this.enemies.every(e=>e.dead)) this.closeRoom(dt);
    }
    if(p.dead) p.deadAge+=dt;
    for(const e of this.enemies) this.arena.pose(e,this.clock);
    this.arena.pose(p,this.clock);
    this.arena.draw(dt,this.freeze?this.clock-this.freeze:this.clock,this.shake,p);
    this.ticker+=dt;
    if(this.ticker>.10) {
      this.ticker=0;
      this.render();
    }
  }

  closeRoom(dt) {
    this.settle+=dt;
    if(this.settle<1.02) return;
    for(const drop of this.drops) this.collect(drop);
    this.drops=[];
    this.player.hp=Math.min(this.player.maxHp,this.player.hp+(this.room===6?22:8));
    this.addScore(this.room===6?700:180);
    sound('win');
    this.keys.clear();
    this.queued='';
    if([0,3,6].includes(this.room)) {
      this.offers=this.rewardOffers();
      this.state='reward';
    } else {
      this.state='route';
    }
    this.render();
  }

  rewardOffers() {
    const pool=shuffle(upgrades.filter(u=>!this.deck.includes(u.id)));
    const drink=pool.find(u=>u.kind==='DRINK');
    const cards=pool.filter(u=>u.kind==='KARTE').slice(0,2);
    const offers=drink?[drink,...cards]:cards;
    return [...offers,...pool.filter(u=>!offers.includes(u))].slice(0,3);
  }

  chooseRoom(room) {
    if (this.state==='route' && nextRooms[this.room].includes(room)) this.enter(room);
  }

  chooseUpgrade(id) {
    if(this.state!=='reward') return;
    const offer=this.offers.find(o=>o.id===id);
    if(!offer) return;
    offer.apply(this.player);
    this.player.hp=Math.min(this.player.hp,this.player.maxHp);
    this.deck.push(id);
    sound('pick');
    if(this.room!==6) {
      this.state='route';
      this.render();
      return;
    }
    if(this.chapter===venues.length-1) {
      this.state='won';
      this.render();
      return;
    }
    this.chapter++;
    this.visited=[];
    this.enter(0);
  }
}
