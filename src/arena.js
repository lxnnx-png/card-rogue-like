import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { fighters, random } from './data';
import { asset } from './assets';

const cube = new T.BoxGeometry(1,1,1);
const circle = new T.CircleGeometry(1,24);
const ring = new T.RingGeometry(.85,1,24);
const lambertCache = new Map();
const basicCache = new Map();
const figures=new Map();
const loader=new T.TextureLoader();
const poseHeights=[1, .98, .99, 1, .99, .70, .99, .67];
const poseCenters=[.51,.52,.36,.36,.49,.50,.48,.54];

function figure(name) {
  if(!figures.has(name)) {
    const map=loader.load(asset(`${name}.webp`),()=>{
      mirror.image=map.image;
      mirror.needsUpdate=true;
    });
    map.colorSpace=T.SRGBColorSpace;
    map.magFilter=T.NearestFilter;
    map.minFilter=T.NearestFilter;
    map.generateMipmaps=false;
    const mirror=map.clone();
    mirror.repeat.x=-1;
    mirror.offset.x=1;
    figures.set(name,{map,mirror});
  }
  return figures.get(name);
}
const solid = color => {
  if (!lambertCache.has(color)) lambertCache.set(color,new T.MeshLambertMaterial({color}));
  return lambertCache.get(color);
};
const plain = color => {
  if (!basicCache.has(color)) basicCache.set(color,new T.MeshBasicMaterial({color}));
  return basicCache.get(color);
};

function mesh(parent, geometry, material, x,y,z) {
  const obj=new T.Mesh(geometry,material);
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}

function box(parent, w,h,d,x,y,z, material) {
  const obj=mesh(parent,cube,typeof material==='string'?solid(material):material,x,y,z);
  obj.scale.set(w,h,d);
  return obj;
}

function texture(width,height,paint) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  paint(canvas.getContext('2d'),width,height);
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.magFilter=T.NearestFilter;
  tex.minFilter=T.NearestMipmapLinearFilter;
  return tex;
}

const shadowMaterial=new T.MeshBasicMaterial({color:'#030008',transparent:true,opacity:.54,depthWrite:false});
const glowTexture=texture(64,64,(ctx,w,h)=>{
  const radial=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  radial.addColorStop(0,'#ffffffbb');
  radial.addColorStop(.28,'#ffffff38');
  radial.addColorStop(1,'#ffffff00');
  ctx.fillStyle=radial;
  ctx.fillRect(0,0,w,h);
});
glowTexture.magFilter=T.LinearFilter;

const floorTexture=texture(512,320,(ctx,w,h)=>{
  ctx.fillStyle='#1b151f';
  ctx.fillRect(0,0,w,h);
  for(let z=0;z<10;z++) for(let x=0;x<16;x++) {
    const base=(x+z)%2===0?37:27;
    const light=base+Math.floor(random(-6,7));
    ctx.fillStyle=`rgb(${light+7},${light-4},${light+5})`;
    ctx.fillRect(x*32+1,z*32+1,30,30);
    ctx.fillStyle='#60414a44';
    ctx.fillRect(x*32+2,z*32+2,27,1);
    for(let i=0;i<12;i++){
      ctx.fillStyle=i%3===0?'#8d62764d':'#0f0a1255';
      ctx.fillRect(x*32+random(3,27),z*32+random(3,27),random(1,4),1);
    }
  }
});
const wallTexture=texture(256,64,(ctx,w,h)=>{
  ctx.fillStyle='#191019';
  ctx.fillRect(0,0,w,h);
  for(let y=0;y<8;y++) for(let x=-1;x<16;x++) {
    const light=Math.floor(random(26,49));
    ctx.fillStyle=`rgb(${light+12},${light-8},${light-1})`;
    ctx.fillRect(x*16+(y%2)*8+1,y*8+1,15,7);
    ctx.fillStyle='#a6505430';
    ctx.fillRect(x*16+(y%2)*8+2,y*8+1,13,1);
  }
});

export class Arena {
  constructor(holder, fx) {
    this.holder=holder;
    this.fx=fx;
    this.scene=new T.Scene();
    this.scene.background=new T.Color('#0a0711');
    this.camera=new T.OrthographicCamera(-10,10,5,-5,.1,90);
    this.renderer=new T.WebGLRenderer({antialias:false, powerPreference:'high-performance'});
    this.renderer.setPixelRatio(1);
    this.renderer.toneMapping=T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.2;
    this.renderer.domElement.setAttribute('aria-label','Dreidimensionale Kampfarena');
    holder.prepend(this.renderer.domElement);
    this.composer=new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene,this.camera));
    this.bloom=new UnrealBloomPass(new T.Vector2(600,340),.62,.34,.72);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.parts=[];
    this.tags=[];
    this.obstacles=[];
    this.bounds={x:8.8,z:4.4};
    this.pixelWidth=720;
    this.viewTarget=new T.Vector3();
    this.look=new T.Vector3();
    this.motion=matchMedia('(prefers-reduced-motion: reduce)').matches?0:1;
    for(let i=0;i<fighters.length;i++) figure(`body-${i}`);
    for(let i=0;i<poseHeights.length;i++) figure(`poses-${i}`);
    this.resize();
    new ResizeObserver(()=>this.resize()).observe(holder);
  }

  resize() {
    const w=this.holder.clientWidth;
    const h=this.holder.clientHeight;
    if (!w || !h) return;
    const aspect=w/h;
    const width=Math.min(this.pixelWidth,w);
    this.renderer.setSize(width,Math.round(width/aspect),false);
    this.composer.setSize(width,Math.round(width/aspect));
    const halfW=Math.max(9.8,5.6*aspect);
    const halfH=halfW/aspect;
    this.camera.left=-halfW;
    this.camera.right=halfW;
    this.camera.top=halfH;
    this.camera.bottom=-halfH;
    this.camera.updateProjectionMatrix();
  }

  neon(parent,color,intensity=3) {
    const mat=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity)});
    parent.push(mat);
    return mat;
  }

  makeRoom(venue, room, venueIndex) {
    for (const part of this.parts) part.object.material.dispose();
    this.parts=[];
    this.tags.forEach(tag=>tag.element.remove());
    this.tags=[];
    this.scene.clear();
    for (const obj of this.dynamic || []) obj.dispose();
    this.dynamic=[];
    this.obstacles=[];
    const scene=this.scene;
    const bx=room===1?8.1:room===5?8.35:8.8;
    const bz=room===3?5.05:4.4;
    this.bounds={x:bx,z:bz};
    this.viewTarget.set(0,0,-.36);
    scene.add(new T.HemisphereLight('#c7c3ff','#3c1934',2.2));
    const lamp=new T.DirectionalLight('#ffd4a3',1.25);
    lamp.position.set(2,7,4);
    scene.add(lamp);
    const tube=this.neon(this.dynamic,venue.neon,2.8);
    const accent=this.neon(this.dynamic,venue.fill,3.6);
    const floorMat=new T.MeshLambertMaterial({map:floorTexture,color:'#e3c8db'});
    const backMat=new T.MeshLambertMaterial({map:wallTexture});
    this.dynamic.push(floorMat,backMat);
    const floor=box(scene,bx*2+.8,.1,bz*2+.9,0,-.12,0,floorMat);
    const floorGeo=new T.PlaneGeometry(bx*2+.55,bz*2+.75);
    this.dynamic.push(floorGeo);
    const top=mesh(scene,floorGeo,floorMat,0,-.055,0);
    top.rotation.x=-Math.PI/2;
    floor.material=solid('#1b121c');
    const backGeo=new T.PlaneGeometry(bx*2+.7,2.5);
    this.dynamic.push(backGeo);
    mesh(scene,backGeo,backMat,0,1.25,-bz-.29);
    box(scene,bx*2+.8,.23,.34,0,2.51,-bz-.38,'#291925');
    box(scene,bx*2+.7,.046,.12,0,2.31,-bz-.25,tube);
    box(scene,bx*2+.67,.07,.14,0,.15,-bz-.22,accent);
    for(const side of [-1,1]) {
      box(scene,.32,1.05,bz*2+.6,side*(bx+.3),.52,0,'#34202c');
      box(scene,.06,.06,bz*2+.4,side*(bx+.12),1.07,0,tube);
      for(let i=0;i<6;i++) box(scene,.1,.75,.06,side*(bx+.12),.53,-bz+i*1.6,'#1e1220');
    }
    for(const [x,c] of [[-6,venue.fill],[6,venue.neon]]) {
      const light=new T.PointLight(c,53,15,1.7);
      light.position.set(x,2.5,-bz+1);
      scene.add(light);
      const glow=new T.SpriteMaterial({map:glowTexture,color:c,opacity:.72,blending:T.AdditiveBlending,depthWrite:false});
      this.dynamic.push(glow);
      const glare=new T.Sprite(glow);
      glare.scale.set(6,3,1);
      glare.position.set(x,2.12,-bz+.03);
      scene.add(glare);
    }
    const label=venue.rooms[room];
    const sign=texture(256,48,(ctx,w,h)=>{
      ctx.fillStyle='#100c17';
      ctx.fillRect(0,0,w,h);
      ctx.strokeStyle=venue.color;
      ctx.strokeRect(2,2,w-4,h-4);
      ctx.fillStyle='#fff0d4';
      ctx.font='bold 20px monospace';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.fillText(label.toUpperCase(),w/2,h/2+1,w-14);
    });
    const signMat=new T.MeshBasicMaterial({map:sign,color:0xeed5da});
    this.dynamic.push(sign,signMat);
    box(scene,4.6,.78,.09,0,1.78,-bz-.21,signMat);

    const table=(x,z)=>this.addProp('table',x,z,venue,tube,accent);
    const cabinet=(x,z)=>this.addProp('arcade',x,z,venue,tube,accent);
    const counter=(x,z)=>this.addProp('bar',x,z,venue,tube,accent);
    const crate=(x,z)=>this.addProp('crate',x,z,venue,tube,accent);
    const pool=(x,z)=>this.addProp('pool',x,z,venue,tube,accent);
    const plant=(x,z)=>this.addProp('plant',x,z,venue,tube,accent);
    if(room===0) { counter(4,-bz+.67);cabinet(-6.8,-bz+.6);cabinet(-5.5,-bz+.6);table(-5.6,1.4);plant(7.1,2.7); }
    if(room===1) { pool(-3.7,-1.2);pool(4.2,.8);table(6.2,-3);plant(-6.9,2.4);cabinet(2,-bz+.65); }
    if(room===2) { table(-5.4,-2.4);table(5.4,-2.4);counter(3,-bz+.57);crate(-7,.5);crate(7,2.2);plant(-3,-3.2); }
    if(room===3) {
      for(let z=0;z<4;z++) for(let x=0;x<8;x++){
        const tile=box(scene,.92,.02,.92,x-3.5,-.027,z-1.5,(x+z)%2===0?'#4c233f':'#302946');
        if((x+z)%3===0) tile.material=(x%2===0?tube:accent);
      }
      cabinet(-7.4,-2.9);cabinet(7.4,-2.9);cabinet(-7.4,1.35);table(6.9,2.7);
    }
    if(room===4) { counter(-4.9,-2.7);counter(5,-2.7);crate(-4.8,.4);crate(4.7,1.5);crate(7.25,3.2); }
    if(room===5) { crate(-6.8,-3.3);crate(-5.6,-3.35);crate(5.4,-3.25);crate(6.5,-3.3);table(-3.9,-.6);crate(4.8,.55);crate(-6.4,2.6); }
    if(room===6) { counter(-4.9,-bz+.66);counter(4.9,-bz+.66);plant(-7.7,.2);plant(7.7,.2); }
    if(venueIndex===1) {
      if(room===1 || room===5) { plant(0,-2.9);plant(0,2.72);table(-6.1,3.08); }
      for(const side of [-1,1]) {
        plant(side*(bx-.55),3.3);
        for(let i=0;i<4;i++) box(scene,.12,.05,.63,side*(bx-.28),.02,i*1.7-2.5,accent);
      }
    }
    if(venueIndex===2) {
      for(const side of [-1,1]) {
        cabinet(side*2.8,-bz+.58);
        if(room===3 || room===6) cabinet(side*4.05,-bz+.58);
        box(scene,1.83,.06,.06,side*4.45,-.016,bz+.10,accent);
      }
      if(room===1 || room===2) for(let i=0;i<5;i++) box(scene,1.15,1.28,.06,(i-2)*2.6,1.37,-bz-.21,solid('#42386a'));
    }
    if(venueIndex===3) {
      if(room===3 || room===6) {
        for(const dir of [-1,1]){
          const x=dir*4.05;
          const z=dir*2.82;
          box(scene,.14,.92,.14,x,.46,-2.82,tube);
          box(scene,.14,.92,.14,x,.46,2.82,tube);
          for(const y of [.31,.57,.81]){
            box(scene,.055,.043,5.64,x,y,0,'#bc583a');
            box(scene,8.09,.043,.055,0,y,z,'#bc583a');
          }
        }
      } else { crate(-7.2,-.2);plant(7.35,2.9); }
    }

    // Thin lines of light reflected by the worn tile.
    for(let i=0;i<38;i++) {
      const m=box(scene,random(.07,.64),.012,random(.035,.23),random(-bx,bx),-.035,random(-bz,bz),i%2?'#64334c':'#3c305d');
      m.rotation.y=random(-.08,.08);
    }
    this.batchRoomGeometry();
  }

  batchRoomGeometry() {
    const groups=new Map();
    this.scene.updateMatrixWorld(true);
    this.scene.traverse(obj=>{
      if(!obj.isMesh || obj.geometry!==cube) return;
      const boxes=groups.get(obj.material) || [];
      boxes.push(obj);
      groups.set(obj.material,boxes);
    });
    for(const [material,boxes] of groups) {
      if(boxes.length<3) continue;
      const batch=new T.InstancedMesh(cube,material,boxes.length);
      boxes.forEach((obj,i)=>{
        batch.setMatrixAt(i,obj.matrixWorld);
        obj.removeFromParent();
      });
      batch.computeBoundingSphere();
      this.scene.add(batch);
      this.dynamic.push(batch);
    }
  }

  addProp(type,x,z,venue,tube,accent) {
    const g=new T.Group();
    this.scene.add(g);
    g.position.set(x,0,z);
    let w,h;
    if(type==='table' || type==='pool') {
      w=type==='pool'?2.82:1.65;
      h=type==='pool'?1.45:1.38;
      box(g,w,.18,h,0,.8,0,'#623a36');
      box(g,w-.19,.04,h-.19,0,.91,0,type==='pool'?'#197259':'#442735');
      for(const a of [-1,1]) for(const b of [-1,1]) box(g,.13,.71,.13,a*(w/2-.17),.35,b*(h/2-.17),'#34222e');
      for(let i=0;i<5;i++) box(g,.09,.09,.09,random(-.4,.4),.99,random(-.32,.32),['#ffd26b','#bd3c59','#ddd5b1','#197ced','#f87a2e'][i]);
    }
    if(type==='arcade') {
      w=1.05;h=.74;
      box(g,w,1.8,h,0,.9,0,'#281d34');
      box(g,.86,.48,.025,0,1.18,.383,accent);
      box(g,.88,.22,.04,0,1.67,.39,tube);
      box(g,.82,.13,.28,0,.79,.39,'#765478');
      box(g,.07,.12,.07,-.2,.91,.51,'#ed504c');
    }
    if(type==='bar') {
      w=5.35;h=.88;
      box(g,w,1.02,h,0,.51,0,'#542c31');
      box(g,w+.14,.14,h+.16,0,1.07,0,'#a15c4e');
      box(g,w,.041,.07,0,.92,.47,tube);
      for(let i=0;i<10;i++) {
        const px=(i-4.5)*.48;
        const ht=random(.17,.42);
        box(g,.16,ht,.14,px,1.14+ht/2,-.14,['#a55720','#b23a5a','#447e69','#7159b4'][i%4]);
        box(g,.065,.091,.07,px,1.16+ht,-.14,'#d29668');
      }
      for(let i of [-1,0,1]){
        box(g,.54,.12,.49,i*1.56,.46,.86,'#9a3150');
        box(g,.09,.43,.09,i*1.56,.22,.86,'#574151');
      }
    }
    if(type==='crate') {
      w=.89;h=.82;
      box(g,w,.7,h,0,.35,0,'#715044');
      for(let i=-1;i<=1;i++) box(g,.07,.71,.025,i*.31,.36,.419,'#32262c');
      box(g,w,.08,h+.03,0,.16,0,'#a36e53');
    }
    if(type==='plant') {
      w=.65;h=.63;
      box(g,w,.37,h,0,.185,0,'#8a4936');
      for(let i=0;i<5;i++){
        const leaf=box(g,.2,random(.43,.83),.21,random(-.2,.2),.68,random(-.2,.2),i%2?'#299574':'#426948');
        leaf.rotation.z=random(-.7,.7);
      }
    }
    this.obstacles.push({x,z,w,h});
  }

  createFighter(index,boss=false) {
    const data=fighters[index];
    const size=(data.size || 1)*(boss?1.10:1);
    const root=new T.Group();
    this.scene.add(root);
    const shadow=mesh(root,circle,shadowMaterial,0,.003,0);
    shadow.rotation.x=-Math.PI/2;
    shadow.scale.set(.56*size,.43*size,1);
    const model=new T.Group();
    model.scale.setScalar(size);
    root.add(model);
    const skin=data.skin || '#de9d7d';
    const hair=data.hair || '#1c1720';
    const jacket=data.color;
    const trim=data.trim;
    const legs=[];
    for (const dir of [-1,1]) {
      const limb=new T.Group();
      limb.position.set(dir*.165,.60,0);
      model.add(limb);
      box(limb,.26,.46,.27,0,-.22,0,'#312c48');
      box(limb,.265,.145,.4,0,-.5,.068,'#211829');
      box(limb,.26,.045,.38,0,-.555,.065,'#aa7c7b');
      legs.push(limb);
    }
    const upper=new T.Group();
    upper.position.y=.63;
    model.add(upper);
    box(upper,.65,.57,.38,0,.33,0,jacket);
    box(upper,.14,.49,.022,0,.30,.202,'#f3c8a7');
    box(upper,.63,.09,.395,0,.074,0,'#2b1e31');
    box(upper,.495,.175,.40,0,.63,-.01,jacket);
    box(upper,.34,.39,.315,0,.84,.012,skin);
    box(upper,.386,.145,.355,0,1.012,.003,hair);
    box(upper,.35,.085,.055,0,.95,.165,hair);
    box(upper,.066,.034,.028,-.087,.845,.175,'#271925');
    box(upper,.066,.034,.028,.087,.845,.175,'#271925');
    box(upper,.12,.028,.023,0,.735,.174,'#804857');
    if(index===1) box(upper,.095,.14,.31,0,1.11,0,hair);
    if(index===4 || index===10) box(upper,.352,.078,.039,0,.845,.178,'#0e0b19');
    if(index===3) box(upper,.31,.1,.07,0,.716,.161,hair);
    const arms=[];
    for(const dir of [-1,1]){
      const arm=new T.Group();
      arm.position.set(dir*.379,.54,.016);
      arm.rotation.z=dir*.09;
      upper.add(arm);
      box(arm,.232,.36,.24,0,-.12,0,jacket);
      box(arm,.226,.084,.241,0,-.29,0,trim);
      box(arm,.199,.215,.24,0,-.40,0,skin);
      box(arm,.218,.123,.25,0,-.484,.008,index===0?'#e6c6a7':trim);
      arms.push(arm);
    }
    const outline=mesh(root,ring,plain(index===0?'#fdbb73':boss?'#ffb945':'#9b263f'),0,.012,0);
    outline.rotation.x=-Math.PI/2;
    outline.scale.setScalar(size*.49);
    const alert=mesh(root,ring,plain('#ff513b'),0,.016,0);
    alert.rotation.x=-Math.PI/2;
    alert.visible=false;
    let health,healthBack;
    if (index!==0) {
      healthBack=box(root,.89,.075,.045,0,size*2.68,0,plain('#241523'));
      health=box(root,.87,.044,.046,0,size*2.68,.009,plain(boss?'#ffb853':'#ff6550'));
    }
    const spriteMaterial=new T.SpriteMaterial({transparent:true,alphaTest:.45,depthWrite:false});
    this.dynamic.push(spriteMaterial);
    const sprite=new T.Sprite(spriteMaterial);
    sprite.visible=false;
    sprite.center.set(.5,.035);
    sprite.position.y=.04;
    root.add(sprite);
    return {root,model,upper,legs,arms,outline,alert,health,healthBack,size,sprite};
  }

  pose(unit, time) {
    const s=unit.visual;
    s.root.position.set(unit.x,0,unit.z);
    s.model.rotation.y=Math.atan2(unit.dx,unit.dz);
    const pace=unit.moving?Math.sin(time*17+unit.phase):0;
    const dodge=unit.dodge>0;
    const attack=unit.action;
    const wind=unit.wind>0 && !unit.isPlayer;
    const punch=attack?Math.sin(Math.PI*Math.min(1,attack.t/attack.end)):0;
    let frame=0;
    if(unit.dead) frame=7;
    else if(unit.stun>0) frame=6;
    else if(dodge) frame=5;
    else if(unit.guard) frame=4;
    else if(attack && attack.t>attack.hit*.68 && attack.t<attack.hit+.19) frame=attack.heavy?3:2;
    else if(unit.moving && Math.sin(time*16)>-.1) frame=1;
    const {map,mirror}=figure(unit.isPlayer?`poses-${frame}`:`body-${unit.id}`);
    const sprite=s.sprite;
    if(Math.abs(unit.dx)>.08) unit.facingLeft=unit.dx<0;
    sprite.visible=Boolean(map.image);
    s.model.visible=!sprite.visible;
    if(sprite.visible) {
      const tex=unit.facingLeft?mirror:map;
      if(sprite.material.map!==tex) {
        sprite.material.map=tex;
        sprite.material.needsUpdate=true;
      }
      const aspect=map.image.width/map.image.height;
      const height=2.0*s.size*(unit.isPlayer?poseHeights[frame]:1);
      const stance=unit.isPlayer?poseCenters[frame]:.5;
      sprite.center.x=unit.facingLeft?1-stance:stance;
      const bounce=(unit.moving?Math.abs(pace)*.075:Math.sin(time*5+unit.phase)*.025)*this.motion;
      const recoil=unit.stun>0?1.15:1;
      const fallen=unit.dead && !unit.isPlayer;
      sprite.scale.set(height*aspect*(attack && !unit.isPlayer?1+punch*.27:recoil),height*(fallen?.9:wind?.95:1),1);
      sprite.position.y=fallen?.04+Math.min(.7,unit.deadAge*3):.03+bounce;
      sprite.position.x=wind?-unit.dx*.12:attack?unit.dx*punch*.08:0;
      sprite.position.z=wind?-unit.dz*.12:0;
      const lean=fallen?Math.min(1.48,unit.deadAge*5):wind?.15:unit.stun>0?.21:attack?-punch*.12:0;
      sprite.material.rotation=lean*(unit.facingLeft?-1:1);
      sprite.material.color.setScalar(unit.stun>.17?1.55:wind?1.12:1);
    }
    s.legs[0].rotation.x=pace*.57;
    s.legs[1].rotation.x=-pace*.57;
    s.upper.position.y=.63+Math.abs(pace)*.035+Math.sin(time*4+unit.phase)*.02;
    s.upper.rotation.y=attack ? (unit.hand?1:-1)*punch*.55 : wind ? -.30 : 0;
    s.upper.rotation.x=unit.stun>0 ? -.26 : dodge ? .29 : wind ? -.15 : punch*.19;
    s.model.position.y=dodge?-.28:Math.max(0,unit.air||0);
    s.model.rotation.z=unit.dead?Math.min(1,unit.deadAge*5)*1.45:0;
    s.arms[0].rotation.x=-.56+pace*.16;
    s.arms[1].rotation.x=-.66-pace*.16;
    if(unit.guard || wind) {
      s.arms[0].rotation.x=wind?-.87:-1.63;
      s.arms[1].rotation.x=wind?.28:-1.71;
    }
    if(attack) s.arms[unit.hand?1:0].rotation.x=-.8-punch*(attack.heavy?1.56:1.35);
    s.alert.visible=wind && !unit.dead;
    const flare=.58+Math.sin(unit.wind*18)*.07+Math.max(0,1-unit.wind)*.32;
    s.alert.scale.setScalar(flare*s.size);
    s.outline.visible=!unit.dead;
    if(s.health){
      const pct=Math.max(0,unit.hp/unit.maxHp);
      s.health.scale.x=.87*pct;
      s.health.position.x=-(1-pct)*.435;
      s.health.visible=s.healthBack.visible=!unit.dead;
    }
  }

  particle(x,y,z,color,count,force) {
    for(let i=0;i<count;i++){
      const material=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(random(1.2,2.9)),transparent:true});
      const p=mesh(this.scene,cube,material,x,y,z);
      p.scale.setScalar(random(.045,.144));
      this.parts.push({object:p,dx:random(-force,force),dy:random(1,force),dz:random(-force,force),life:random(.16,.48),kind:'spark'});
    }
  }

  impactRing(x,z,color,scale=.9) {
    const material=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(2),transparent:true,side:T.DoubleSide,depthWrite:false});
    const p=mesh(this.scene,ring,material,x,.035,z);
    p.rotation.x=-Math.PI/2;
    p.scale.setScalar(.18);
    this.parts.push({object:p,life:.33,kind:'ring',scale});
  }

  tag(x,y,z,label,color='#fff1c8') {
    const element=document.createElement('span');
    element.className='impact-text';
    element.style.color=color;
    element.textContent=label;
    this.fx.append(element);
    this.tags.push({element,point:new T.Vector3(x,y,z),life:.64});
  }

  pickup(x,z,type) {
    const colors={health:'#ff587b',energy:'#69ffe0',score:'#ffd56e'};
    const mat=this.neon(this.dynamic,colors[type]);
    const item=box(this.scene,.26,.32,.26,x,.29,z,mat);
    return item;
  }

  draw(dt, time, shake, target) {
    const mag=shake*.16*this.motion;
    this.viewTarget.x=T.MathUtils.lerp(this.viewTarget.x,target?.x*.10 || 0,dt*3);
    this.viewTarget.z=T.MathUtils.lerp(this.viewTarget.z,-.36+(target?.z || 0)*.09,dt*3);
    this.camera.position.set(this.viewTarget.x+random(-mag,mag),13.6+random(-mag,mag),this.viewTarget.z+16.4);
    this.camera.lookAt(this.viewTarget.x,0,this.viewTarget.z);
    this.camera.updateMatrixWorld();
    for(let i=this.parts.length-1;i>=0;i--){
      const p=this.parts[i];
      p.life-=dt;
      if (p.life<=0) {
        p.object.removeFromParent();
        p.object.material.dispose();
        this.parts.splice(i,1);
        continue;
      }
      if(p.kind==='ring') {
        p.object.scale.setScalar(.22+(1-p.life/.33)*p.scale);
        p.object.material.opacity=p.life/.33;
      } else {
        p.object.position.x+=p.dx*dt;
        p.object.position.y+=p.dy*dt;
        p.object.position.z+=p.dz*dt;
        p.dy-=16*dt;
        p.object.rotation.z+=dt*6;
        p.object.material.opacity=Math.min(1,p.life*4);
      }
    }
    for(let i=this.tags.length-1;i>=0;i--){
      const tag=this.tags[i];
      tag.life-=dt;
      if(tag.life<=0) {
        tag.element.remove();
        this.tags.splice(i,1);
        continue;
      }
      tag.point.y+=dt*1.7;
      const p=this.look.copy(tag.point).project(this.camera);
      tag.element.style.left=`${(p.x+1)*50}%`;
      tag.element.style.top=`${(1-p.y)*50}%`;
      tag.element.style.opacity=Math.min(1,tag.life*4);
    }
    this.composer.render(dt);
  }
}
