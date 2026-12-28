import * as T from './vendor/three.module.js';
import {SoftwareRenderer} from './software3d.js';
const U=36;
const mat=(color,roughness=.82)=>new T.MeshStandardMaterial({color,roughness});
const stone=mat(0x8297a3),stoneDark=mat(0x586c78),snow=mat(0xe8f3f8,.9),snowBlue=mat(0xcae1ec),wood=mat(0x775443),woodDark=mat(0x463327),woodLight=mat(0x9d7451),pine=mat(0x284f49),pineLight=mat(0x3e6253),trunk=mat(0x6e5140),glass=new T.MeshStandardMaterial({color:0xffce85,emissive:0xe7a63d,emissiveIntensity:.65,roughness:.35});
const sphere=new T.SphereGeometry(1,12,10),cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,12),cone=new T.ConeGeometry(1,1,12);
function box(parent,x,y,z,w,h,d,m,shadow=true){let o=new T.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
function ball(parent,x,y,z,rx,ry,rz,m){let o=new T.Mesh(sphere,m);o.position.set(x,y,z);o.scale.set(rx,ry,rz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function cyl(parent,x,y,z,rt,rb,h,m,n=12){let o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,n),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
const col=v=>new T.Color(v);
function group(parent,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function roof(g,w,d,h){
 const ridge=h+1.1,slope=Math.atan2(1.1,d/2+.25),len=Math.hypot(1.1,d/2+.25);
 for(const side of [-1,1]){let r=box(g,0,h+.55,side*(d/4+.12),w+.4,.16,len,woodDark);r.rotation.x=side*slope;let top=box(g,0,h+.67,side*(d/4+.12),w+.55,.19,len+.1,snow);top.rotation.x=side*slope;
  for(let i=0;i<8;i++){let dx=-w/2+i*w/7;let ic=cyl(g,dx,h-.11,side*(d/2+.25),.035,.011,.24,snowBlue,6);ic.rotation.z=.05;}
 }
 // triangular end gables
 const shape=new T.Shape();shape.moveTo(-d/2,h-.04);shape.lineTo(0,ridge);shape.lineTo(d/2,h-.04);shape.closePath();
 const gm=new T.ShapeGeometry(shape);
 for(const side of [-1,1]){const mesh=new T.Mesh(gm,wood);mesh.position.x=side*w/2;mesh.rotation.y=side*Math.PI/2;mesh.castShadow=true;g.add(mesh)}
 box(g,w*.24,ridge+.20,-d*.18,.42,.85,.48,stoneDark);box(g,w*.24,ridge+.67,-d*.18,.55,.12,.59,snow)
}
function house(scene,o){
 const w=o.w/U,d=o.d/U,h=2.65,g=group(scene,o.x/U,0,o.y/U);
 box(g,0,.16,0,w+.16,.32,d+.16,stone);box(g,0,1.54,0,w,h,d,wood);
 for(const side of [-1,1]){const z=side*(d/2+.035);
  for(let i=0;i<=8;i++)box(g,0,.32+i*.285,z,w,.033,.045,woodDark,false);
  for(const x of [-w/2+.12,-w/4,w/4,w/2-.12])box(g,x,1.52,z,.10,h,.09,woodDark,false);
  for(const x of [-w*.29,w*.29]){
   box(g,x,1.73,z+side*.04,.67,.91,.10,woodDark);box(g,x,1.73,z+side*.10,.52,.72,.05,glass,false);
   for(const dx of [-.15,0,.15])box(g,x+dx,1.73,z+side*.14,.038,.72,.04,woodDark,false);
   for(const dy of [-.18,0,.18])box(g,x,1.73+dy,z+side*.14,.52,.038,.04,woodDark,false);
   box(g,x,1.24,z+side*.13,.85,.13,.18,woodLight);box(g,x,1.32,z+side*.13,.87,.055,.19,snow,false)
  }
  box(g,0,.77,z+side*.06,.7,1.5,.12,woodDark);box(g,.18,.78,z+side*.14,.045,.05,.04,glass,false);box(g,0,.14,z+side*.25,1.0,.20,.50,stone)
 }
 for(const side of [-1,1]){const x=side*(w/2+.035);
  for(let i=0;i<=8;i++)box(g,x,.32+i*.285,0,.045,.033,d,woodDark,false);
  for(const z of [-d/3,0,d/3])box(g,x,1.52,z,.09,h,.10,woodDark,false);
  box(g,x+side*.04,1.72,0,.08,.83,.78,woodDark);box(g,x+side*.095,1.72,0,.05,.62,.58,glass,false);
  for(const v of [-.17,0,.17]){box(g,x+side*.14,1.72,v,.035,.66,.035,woodDark,false);box(g,x+side*.14,1.72+v,0,.035,.035,.62,woodDark,false)}
 }
 roof(g,w,d,h+.38);
 // snow drifts against walls
 for(let i=0;i<4;i++){ball(g,-w/2+i*w/3,.09,d/2+.18,.59,.14,.27,snow)}
}
function tree(scene,o){
 const g=group(scene,o.x/U,0,o.y/U),s=o.size/56;g.scale.setScalar(s);
 if(o.t==="chinar"){
  cyl(g,0,1.32,0,.105,.19,2.64,trunk,9);
  const branches=[[-.7,2.2,.15],[.78,2.55,-.15],[-.2,2.85,-.55],[.2,3.15,.40],[.49,1.95,.35]];
  for(const [x,y,z]of branches){const start=new T.Vector3(0,y-.75,0),end=new T.Vector3(x,y+.35,z),dir=end.clone().sub(start);let b=cyl(g,0,0,0,.045,.085,dir.length(),trunk,7);b.position.copy(start.clone().add(end).multiplyScalar(.5));b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());let dust=ball(g,x,y+.35,z,.12,.045,.11,snow);dust.castShadow=false}
 }else{
 cyl(g,0,.52,0,.125,.18,1.05,trunk,7);
 for(let i=0;i<5;i++){
  const y=.92+i*.49,rad=1.0-i*.15;
  let layer=new T.Mesh(new T.ConeGeometry(rad,1.37,10),i%2?pineLight:pine);layer.position.y=y+.49;layer.rotation.y=i*.48;layer.castShadow=true;layer.receiveShadow=true;g.add(layer);
  let cap=new T.Mesh(new T.ConeGeometry(rad*.85,1.2,10),i%2?snowBlue:snow);cap.position.y=y+.68;cap.rotation.y=i*.48;cap.castShadow=true;cap.receiveShadow=true;g.add(cap)
 }
 }
}
function wall(scene,o){const g=group(scene,o.x/U,0,o.y/U),w=o.w/U,d=o.d/U;box(g,0,.34,0,w,.68,d,stone);for(let i=0;i<Math.floor(w/.55);i++){box(g,-w/2+.26+i*.55,.34,d/2+.014,.49,.61,.035,stoneDark,false)}box(g,0,.71,0,w+.13,.12,d+.16,snow);for(let i=0;i<Math.floor(w/.7);i++){const x=-w/2+.3+i*.7;ball(g,x,.76,0,.45,.12,d/2+.08,snow)}}
function rock(scene,o){const g=group(scene,o.x/U,0,o.y/U);let a=ball(g,0,.07,0,o.w/U,.21,o.d/U,stone);a.rotation.y=o.x*.2;let b=ball(g,0,.19,0,o.w/U*.86,.15,o.d/U*.9,snow);b.rotation.y=o.x*.2}
function makeGround(){
 const c=document.createElement('canvas');c.width=2048;c.height=1536;const x=c.getContext('2d');x.fillStyle='#e6f0f4';x.fillRect(0,0,c.width,c.height);
 let r=1049,rand=()=>{r=(r*1664525+1013904223)>>>0;return r/4294967296};
 for(let i=0;i<310;i++){let px=rand()*c.width,py=rand()*c.height,rad=rand()*140+12;let g=x.createRadialGradient(px,py,0,px,py,rad);g.addColorStop(0,i%2?'#bad4e041':'#ffffff8a');g.addColorStop(1,'#e8f6ff00');x.fillStyle=g;x.fillRect(px-rad,py-rad,rad*2,rad*2)}
 x.lineCap='round';x.lineJoin='round';
 function path(coords){x.beginPath();x.moveTo(coords[0]*2048/1800,coords[1]*1536/1300);x.bezierCurveTo(coords[2]*2048/1800,coords[3]*1536/1300,coords[4]*2048/1800,coords[5]*1536/1300,coords[6]*2048/1800,coords[7]*1536/1300);x.strokeStyle='#b6c2ca88';x.lineWidth=73;x.stroke();x.strokeStyle='#cdd9dd';x.lineWidth=56;x.stroke();x.strokeStyle='#dbe6e8';x.lineWidth=44;x.stroke();}
 path([-50,650,520,575,1050,700,1830,590]);path([900,-30,820,400,965,820,890,1370]);
 for(let i=0;i<15000;i++){const px=rand()*2048,py=rand()*1536,size=rand()*2+.3;x.fillStyle=i%2?'#a3bbc640':'#ffffff80';x.fillRect(px,py,size,size*.65);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function person(scene,skin){
 const g=group(scene),c=mat(skin.coat),dark=mat(skin.dark),light=mat(skin.light),face=mat(skin.face,.64),cap=mat(skin.cap),scarf=mat(skin.scarf),pants=mat(0x29313d),boot=mat(0x44352e),eyes=mat(0x28252b,.35);
 const body=group(g,0,.19,0);cyl(body,0,.88,0,.34,.59,1.10,c,18);cyl(body,0,.37,0,.585,.59,.12,dark,18);
 for(let j=0;j<12;j++){let a=j*Math.PI/6;let dot=ball(body,.575*Math.cos(a),.43,.575*Math.sin(a),.043,.035,.043,scarf);dot.castShadow=false}
 let legL=group(g,-.20,.45,0),legR=group(g,.20,.45,0);
 for(const leg of [legL,legR]){cyl(leg,0,-.20,0,.12,.13,.36,pants);ball(leg,0,-.40,.09,.16,.105,.25,boot)}
 const arms=[];
 for(const side of [-1,1]){let arm=group(body,side*.37,1.33,0);arm.rotation.z=side*.14;let mesh=cyl(arm,0,-.32,0,.15,.13,.65,side<0?dark:light);cyl(arm,0,-.61,0,.137,.137,.13,scarf);ball(arm,0,-.76,0,.13,.15,.13,face);arms.push(arm)}
 let shoulder=ball(body,0,1.43,0,.40,.14,.29,scarf);box(body,.14,1.27,.32,.15,.36,.075,scarf);for(let i=0;i<4;i++)box(body,.095+i*.035,1.07,.32,.012,.065,.07,scarf,false);
 const head=group(body,0,1.67,0);ball(head,0,0,0,.285,.31,.26,face);ball(head,-.285,.01,0,.05,.085,.055,face);ball(head,.285,.01,0,.05,.085,.055,face);
 for(const side of [-1,1]){ball(head,side*.102,.035,.237,.038,.027,.019,eyes);box(head,side*.10,.108,.238,.09,.022,.02,eyes,false)}
 ball(head,0,-.026,.266,.04,.044,.043,face);ball(head,0,-.105,.242,.052,.013,.012,dark);ball(head,0,.20,0,.30,.22,.29,cap);cyl(head,0,.13,0,.30,.30,.105,scarf,18);ball(head,0,.41,0,.085,.085,.085,cap);
 for(let i=0;i<12;i++){let a=i*Math.PI/6;let stripe=ball(head,.299*Math.cos(a),.16,.29*Math.sin(a),.018,.04,.018,light);stripe.castShadow=false}
 const held=ball(arms[1],0,-.82,.05,.135,.135,.135,snow);held.visible=false;
 return{g,body,legL,legR,arms,held};
}
export function makeArena3D(canvas,W,H,houses,trees,rocks,walls,skins){
 let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"})}catch{console.info("Using CPU 3D renderer");renderer=new SoftwareRenderer(canvas)}renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();scene.background=new T.Color(0xb3d5e6);scene.fog=new T.FogExp2(0xb6d7e6,.018);
 const camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.1,170);
 const hemi=new T.HemisphereLight(0xe5f6ff,0x93b4c2,2.1);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffe0bc,3.1);sun.position.set(-8,24,12);sun.target.position.set(25,0,19);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-27;sun.shadow.camera.right=27;sun.shadow.camera.top=27;sun.shadow.camera.bottom=-27;sun.shadow.camera.far=100;sun.shadow.bias=-.00035;sun.shadow.normalBias=.022;scene.add(sun,sun.target);
 const rim=new T.DirectionalLight(0x8cbfff,.85);rim.position.set(10,8,-20);scene.add(rim);
 let farGround=new T.Mesh(new T.PlaneGeometry(230,230),snowBlue);farGround.rotation.x=-Math.PI/2;farGround.position.set(W/U/2,-.06,H/U/2);farGround.receiveShadow=true;scene.add(farGround);
 let terrain=new T.Mesh(new T.PlaneGeometry(W/U,H/U),new T.MeshStandardMaterial({map:makeGround(),roughness:.99}));terrain.rotation.x=-Math.PI/2;terrain.position.set(W/U/2,0,H/U/2);terrain.receiveShadow=true;scene.add(terrain);
 // Snowy mountain ranges beyond the village.
 const mountain=mat(0x8fafc2),peak=mat(0xd9e9f1);for(let i=0;i<18;i++){const x=-32+i*8.2,z=-50-(i%3)*10,h=12+(i*17%16),r=11+(i*7%7);let g=group(scene,x,-.4,z);let m=new T.Mesh(new T.ConeGeometry(r,h,7),mountain);m.position.y=h/2;m.rotation.y=i*.71;g.add(m);let cap=new T.Mesh(new T.ConeGeometry(r*.40,h*.43,7),peak);cap.position.y=h*.77;cap.rotation.y=m.rotation.y;g.add(cap)}
 houses.forEach(o=>house(scene,o));trees.forEach(o=>tree(scene,o));rocks.forEach(o=>rock(scene,o));walls.forEach(o=>wall(scene,o));
 // Snow-filled field edges, perimeter stones.
 for(let i=0;i<30;i++){let x=(i*7.13)%50,z=i%2?-.45:36.55;const b=ball(scene,x,.12,z,.55,.22,.25,snow);b.castShadow=false}
 const playerMeshes=new Map();const shotMeshes=[];const MAX_BALLS=64;
 for(let i=0;i<MAX_BALLS;i++){const b=ball(scene,0,0,0,.16,.16,.16,snow);b.visible=false;shotMeshes.push(b)}
 const snowCount=450,flakePos=new Float32Array(snowCount*3);for(let i=0;i<snowCount;i++){flakePos[3*i]=(Math.random()-.5)*35;flakePos[3*i+1]=Math.random()*14;flakePos[3*i+2]=(Math.random()-.5)*35}
 const snowG=new T.BufferGeometry();snowG.setAttribute('position',new T.BufferAttribute(flakePos,3));const snowP=new T.Points(snowG,new T.PointsMaterial({color:0xffffff,size:.048,transparent:true,opacity:.8,depthWrite:false}));scene.add(snowP);
 let vw=innerWidth,vh=innerHeight;const target=new T.Vector3(25,0,18),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),cursor=new T.Vector2();
 function resize(w,h){vw=w;vh=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
 function updateCamera(x,y){target.set(x/U,0,y/U);camera.position.set(x/U,10.9,y/U+14.0);camera.lookAt(x/U,.8,y/U-2.9);camera.updateMatrixWorld();sun.position.set(x/U-14,26,y/U+12);sun.target.position.set(x/U,0,y/U);sun.target.updateMatrixWorld()}
 resize(vw,vh);updateCamera(W/2,H/2);
 function project(x,y,z=0){let p=new T.Vector3(x/U,z/U,y/U).project(camera);return [(p.x+1)*vw/2,(1-p.y)*vh/2,p.z]}
 function unproject(x,y){cursor.set(x/vw*2-1,1-y/vh*2);ray.setFromCamera(cursor,camera);const p=new T.Vector3();if(ray.ray.intersectPlane(plane,p))return{x:p.x*U,y:p.z*U};return{x:target.x*U,y:target.z*U}}
 function draw(state){
 const {cameraX,cameraY,players,balls}=state;updateCamera(cameraX,cameraY);
 const seen=new Set();
 for(const p of players){seen.add(p.id);let ch=playerMeshes.get(p.id);if(!ch||ch.skin!==p.skin){if(ch)scene.remove(ch.model.g);ch={skin:p.skin,model:person(scene,skins[p.skin]||skins[0])};playerMeshes.set(p.id,ch)}const b=ch.model;b.g.position.set(p.x/U,.04,p.y/U);b.g.rotation.y=Math.PI/2-p.angle;const step=p.walk?Math.sin(p.walk)*.5:0;b.legL.rotation.x=step;b.legR.rotation.x=-step;b.arms[0].rotation.x=-step*.55;b.arms[1].rotation.x=p.throwUntil>performance.now()?-1.5:step*.55;b.held.visible=p.local&&!(p.throwUntil>performance.now());b.body.position.y=.19+Math.abs(step)*.025;
 }
 for(const [id,ch] of playerMeshes)if(!seen.has(id)){scene.remove(ch.model.g);playerMeshes.delete(id)}
 for(let i=0;i<MAX_BALLS;i++){const m=shotMeshes[i],p=balls[i];m.visible=!!p;if(p)m.position.set(p.x/U,p.z/U+.2,p.y/U)}
 snowP.position.set(cameraX/U,0,cameraY/U);for(let i=0;i<snowCount;i++){flakePos[i*3]+=.004;flakePos[i*3+1]-=.024+(i%4)*.003;if(flakePos[i*3+1]<.1)flakePos[i*3+1]=14;if(flakePos[i*3]>17.5)flakePos[i*3]=-17.5}snowG.attributes.position.needsUpdate=true;
 renderer.render(scene,camera);
 }
 return{resize,project,unproject,draw,updateCamera,dispose(){renderer.dispose()}};
}
