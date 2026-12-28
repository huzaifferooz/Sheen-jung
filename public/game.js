window.initSheen = function(){
 if(window.__sheenRunning)return;window.__sheenRunning=true;
 const $=id=>document.getElementById(id), show=id=>$(id).classList.remove("hidden"),hide=id=>$(id).classList.add("hidden");
 const canvas=$("world"),ctx=canvas.getContext("2d"),map=$("map").getContext("2d");
 const skinNames=["Zain","Mehraj","Aaliya","Rumi"],skins=[
 {coat:"#803d47",light:"#af5b63",dark:"#4e2838",cap:"#b8a7a1",scarf:"#e0bc89",face:"#c58768"},
 {coat:"#2c6871",light:"#4b8f95",dark:"#163e49",cap:"#ddcdae",scarf:"#eab85e",face:"#bd866a"},
 {coat:"#9c654d",light:"#c88b66",dark:"#603f3c",cap:"#ddc6b0",scarf:"#a4d3d2",face:"#c48c73"},
 {coat:"#616694",light:"#8184b8",dark:"#373951",cap:"#adc6d1",scarf:"#d0a77d",face:"#ac775c"}];
 const W=1800,H=1300;let arena3d=null;let vw=innerWidth,vh=innerHeight,dpr=1,scale=1,camera={x:900,y:650};
 let screen="lobby",mode="solo",char=0,me=null,players=[],bots=[],projectiles=[],particles=[],footprints=[],lastFire=0,matchEnd=0,matchStart=0,frame=0,previous=performance.now(),room=null,serverData=null,selected=0,pendingFire=null,onlineBusy=false,lastSync=0,signalSince=0,scoreCount=0,hits=0,ended=false,paused=false,micOn=false,media=null,peers=new Map(),memeLast=0,toastTimer=0,lastStep=0,muted=localStorage.getItem("sg_muted")==="true",mouse={x:vw/2,y:vh/2},joy={x:0,y:0},keys=new Set(),touch=matchMedia("(any-pointer:coarse)").matches||navigator.maxTouchPoints>0,audio=null;
 let manualAim=false,manualAngle=0,aimDistance=155,aimPointerId=null,aimFinger=null,assistTarget=null,holdThrow=false,aimAssist=localStorage.getItem("sg_aim_assist")!=="false";
 const random=(()=>{let n=19199;return()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296}})();
 const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 const obstacles=[];const trees=[];const rocks=[];const flecks=[];const snowflakes=[];
 // A small mountain village, composed deterministically on every device.
 const houses=[{x:260,y:245,w:160,d:115,h:105},{x:705,y:220,w:178,d:110,h:107},{x:1255,y:240,w:170,d:110,h:100},{x:1510,y:490,w:160,d:108,h:104},{x:360,y:1000,w:180,d:122,h:105},{x:975,y:1040,w:165,d:116,h:105},{x:1500,y:1000,w:178,d:113,h:105}];
 const lowWalls=[{x:550,y:555,w:160,d:24},{x:1185,y:770,w:170,d:24},{x:865,y:390,w:110,d:22},{x:730,y:845,w:114,d:22}];
 houses.forEach(h=>obstacles.push({x:h.x,y:h.y,w:h.w,d:h.d}));
 lowWalls.forEach(h=>obstacles.push(h));
 for(let i=0;i<66;i++){let x=65+random()*1670,y=60+random()*1180;if(houses.some(h=>Math.hypot(h.x-x,h.y-y)<140)||lowWalls.some(h=>Math.hypot(h.x-x,h.y-y)<110)||(x>550&&x<1250&&y>430&&y<830))continue;let size=43+random()*44;trees.push({x,y,size,t:random()>.85?"chinar":"pine"});if(random()>.55)obstacles.push({x,y,w:20,d:20})}
 for(let i=0;i<36;i++){let x=80+random()*1640,y=80+random()*1140;rocks.push({x,y,w:8+random()*15,d:6+random()*10})}
 for(let i=0;i<1200;i++)flecks.push({x:random()*W,y:random()*H,r:random()*2.3+.45,a:random()*.22});
 for(let i=0;i<100;i++)snowflakes.push({x:random()*1.2,y:random(),r:random()*2.3+.6,s:random()*0.025+.012,a:random()*.6+.2});
 function resize(){vw=innerWidth;vh=innerHeight;dpr=Math.min(2,devicePixelRatio||1);canvas.width=vw*dpr;canvas.height=vh*dpr;scale=clamp(Math.min(vw/1080,vh/700),.72,1.35);arena3d?.resize(vw,vh)}
 window.addEventListener("resize",resize);resize();
 import("/arena3d.js").then(mod=>{try{arena3d=mod.makeArena3D($("three-world"),W,H,houses,trees,rocks,lowWalls,skins);if(screen!=="lobby")show("three-world")}catch(e){console.warn("3D unavailable, using classic renderer",e)}}).catch(e=>console.warn("3D unavailable",e));
 function ellipse(c,x,y,rx,ry,fill){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill()}
 function poly(c,points,fill,stroke){c.beginPath();c.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)c.lineTo(points[i][0],points[i][1]);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}
 function round(c,x,y,w,h,r,fill){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()}
 function character(c,x,y,s,skin,angle=0,walking=0,local=false,health=100,name="",voice=false,throwing=false){
  const p=skins[skin]||skins[0];c.save();c.translate(x,y);c.scale(s,s);
  ellipse(c,3,4,25,9,"#385a713a");if(local){c.strokeStyle="#43c5ec";c.lineWidth=2;c.beginPath();c.ellipse(0,1,26,11,0,0,Math.PI*2);c.stroke()}
  const leg=Math.sin(walking)*6,dir=Math.cos(angle)>0?1:-1,front=Math.sin(angle)>-.45;
  round(c,-13,-15+leg,11,17,4,"#243344");round(c,2,-15-leg,11,17,4,"#273344");
  round(c,-15,-4+leg,14,6,3,"#563e32");round(c,1,-4-leg,14,6,3,"#563e32");
  // Pheran, wool texture, contrasting cuffs and scarf.
  let g=c.createLinearGradient(-21,-40,22,-20);g.addColorStop(0,p.light);g.addColorStop(.55,p.coat);g.addColorStop(1,p.dark);
  poly(c,[[-14,-51],[14,-51],[22,-17],[19,-10],[-19,-10],[-22,-17]],g,p.dark);
  c.strokeStyle="#ffffff20";c.lineWidth=.8;for(let i=-15;i<=15;i+=5){c.beginPath();c.moveTo(i*.65,-46);c.lineTo(i,-13);c.stroke()}
  round(c,-20,-16,40,5,2,p.dark);for(let i=-16;i<18;i+=6){poly(c,[[i,-13],[i+2,-16],[i+4,-13],[i+2,-10]],p.scarf)}
  c.save();c.translate(-15,-43);c.rotate(throwing?-.8:Math.sin(walking)*.2-.15);round(c,-6,0,10,25,5,p.dark);round(c,-6,18,10,6,2,p.scarf);ellipse(c,-1,27,5,5,p.face);c.restore();
  c.save();c.translate(15,-43);c.rotate(throwing?(dir>0?-1.6:1.6):.16-Math.sin(walking)*.2);round(c,-4,0,10,25,5,p.light);round(c,-4,18,10,5,2,p.scarf);ellipse(c,1,26,5,5,p.face);if(throwing||local)ellipse(c,2,29,6.2,5.7,"#f3faff");c.restore();
  ellipse(c,0,-51,16,7,p.scarf);round(c,7,-53,8,21,3,p.scarf);c.strokeStyle="#ffffff65";c.lineWidth=1;c.beginPath();c.moveTo(10,-51);c.lineTo(10,-35);c.stroke();
  ellipse(c,0,-61,13,14,p.face);ellipse(c,-12,-60,3,4,p.face);ellipse(c,12,-60,3,4,p.face);
  if(front){ellipse(c,-4+dir*2,-60,1.5,2,"#272536");ellipse(c,4+dir*2,-60,1.5,2,"#272536");c.strokeStyle="#6c4037";c.lineWidth=1.2;c.beginPath();c.arc(dir*2,-55,3,0,Math.PI);c.stroke();ellipse(c,dir*3,-57,1.3,1.4,"#9a624e")}
  else round(c,-9,-71,18,15,6,"#382b29");
  // wool cap and beanie pompom
  if(skin===2){poly(c,[[-15,-74],[-10,-86],[6,-84],[15,-72],[12,-54],[6,-47],[9,-72],[-9,-71],[-7,-45],[-15,-52]],p.cap);round(c,-15,-74,30,7,3,p.scarf)}
  else{ellipse(c,0,-73,14,12,p.cap);round(c,-14,-74,28,7,3,p.scarf);ellipse(c,0,-85,5,5,p.cap);c.strokeStyle="#ffffff40";c.lineWidth=1;for(let i=-9;i<10;i+=4){c.beginPath();c.moveTo(i,-80);c.lineTo(i,-70);c.stroke()}}
  if(name){c.font="bold 11px Arial";c.textAlign="center";const width=c.measureText(name).width+14;round(c,-width/2,-111,width,17,5,"#102b3ddd");c.fillStyle=local?"#c3f5ff":"#fff";c.fillText(name+(voice?" 🎙":""),0,-99);round(c,-17,-92,34,4,2,"#0c2b40b0");round(c,-17,-92,34*clamp(health/100,0,1),4,2,local?"#6fe5da":"#ffbf80")}
  c.restore();
 }
 document.querySelectorAll(".fighter").forEach(btn=>{const c=btn.querySelector("canvas").getContext("2d");character(c,42,79,.83,Number(btn.dataset.skin),1.2,0,false);btn.onclick=()=>{char=Number(btn.dataset.skin);document.querySelectorAll(".fighter").forEach(b=>b.classList.toggle("active",b===btn));$("selected-name").textContent=skinNames[char].toUpperCase();localStorage.setItem("sg_skin",String(char))}});
 const savedSkin=Number(localStorage.getItem("sg_skin")||0);document.querySelector('.fighter[data-skin="'+clamp(savedSkin,0,3)+'"]')?.click();
 const savedName=localStorage.getItem("sg_name");if(savedName)$("nickname").value=savedName;
 function name(){let val=$("nickname").value.trim().slice(0,22)||"Snowfighter";localStorage.setItem("sg_name",val);return val}
 function toast(s){$("toast").textContent=s;show("toast");clearTimeout(toastTimer);toastTimer=setTimeout(()=>hide("toast"),3800)}
 function feed(s){let el=document.createElement("div");el.className="feed-item";el.textContent=s;$("feed").prepend(el);while($("feed").children.length>4)$("feed").lastChild.remove();setTimeout(()=>el.remove(),4000)}
 function soundUI(){$("sound").textContent=muted?"♪ ×":"♪";$("game-sound").textContent=muted?"♪ ×":"♪";$("sound").title=muted?"Unmute sound":"Mute sound"}
 function toggleSound(){muted=!muted;localStorage.setItem("sg_muted",String(muted));soundUI();if(!muted)fx("select")}
 function fx(kind){if(muted)return;try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();if(audio.state==="suspended")audio.resume();let t=audio.currentTime,duration=kind==="hit"?.16:kind==="throw"?.13:.1,n=audio.createBuffer(1,Math.floor(audio.sampleRate*duration),audio.sampleRate),data=n.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,2);let src=audio.createBufferSource(),gain=audio.createGain(),filter=audio.createBiquadFilter();src.buffer=n;filter.type="lowpass";filter.frequency.value=kind==="hit"?420:kind==="throw"?1800:900;gain.gain.value=kind==="hit"?.16:.065;src.connect(filter);filter.connect(gain);gain.connect(audio.destination);src.start(t)}catch{}}
 const memes=["Wai Khudaya!","Sheen chhu pavan!","Hata, wuchh!","Wah, wah!"];
 function meme(n){if(Date.now()-memeLast<2200)return;memeLast=Date.now();const i=typeof n==="number"?n:Math.floor(Math.random()*memes.length);feed(memes[i]);if(!muted){const a=new Audio("/meme-"+i+".mp3");a.volume=.8;a.play().catch(()=>{});}}
 $("meme").onclick=()=>meme();$("sound").onclick=toggleSound;$("game-sound").onclick=toggleSound;soundUI();
 $("help").onclick=$("game-help").onclick=()=>show("help-modal");$("multi").onclick=()=>{fx("select");$("room-status").textContent="";show("room-modal")};document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>hide(b.dataset.close));
 function spawn(){for(let i=0;i<50;i++){let x=rand(180,1620),y=rand(150,1140);if(!blocked(x,y))return{x,y}}return{x:900,y:650}}
 function blocked(x,y){return obstacles.some(o=>Math.abs(x-o.x)<o.w/2+18&&Math.abs(y-o.y)<o.d/2+18)}
 function move(p,dx,dy){const x=clamp(p.x+dx,35,W-35),y=clamp(p.y+dy,35,H-35);if(!blocked(x,p.y))p.x=x;if(!blocked(p.x,y))p.y=y}
 function resetLocal(){manualAim=false;manualAngle=0;aimDistance=155;assistTarget=null;aimFinger=null;aimPointerId=null;releaseThrow();const pos=spawn();me={id:"local",name:name(),skin:char,...pos,hp:100,score:0,hits:0,angle:0,walk:0};camera={...pos};scoreCount=hits=0;bots=[];players=[];particles=[];projectiles=[];footprints=[];lastFire=0;ended=false;paused=false;pendingFire=null;$("feed").replaceChildren()}
 function game(modeValue){if(arena3d)show("three-world");mode=modeValue;hide("lobby");hide("room-modal");hide("results");hide("waiting");show("game-ui");screen="game";$("mode-label").textContent=mode==="solo"?"SOLO PRACTICE":"MULTIPLAYER";$("room-label").textContent=mode==="solo"?"WINTER VILLAGE":"ROOM "+room.code;$("hud-name").textContent=me.name;mode==="multi"?show("mic"):hide("mic");}
 function solo(){resetLocal();for(let i=0;i<7;i++){let p=spawn();bots.push({id:"bot"+i,name:["Gula","Rashid","Shazia","Faiz","Sameer","Zoya","Bashir"][i],skin:i%4,...p,hp:100,score:0,angle:rand(0,6.28),walk:0,fire:Date.now()+rand(700,2400),ai:rand(0,10),phase:rand(0,Math.PI*2)})}matchStart=Date.now();matchEnd=matchStart+120000;game("solo");fx("select");feed("Snow fight begins!");}
 $("solo").onclick=solo;
 async function api(op,data={}){const body={op,...(room||{}),...data};const res=await fetch("/api/arena",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const obj=await res.json().catch(()=>({error:"Server response unavailable."}));if(!res.ok)throw new Error(obj.error||"Connection failed");return obj}
 async function enterRoom(create){const b=create?$("create-room"):$("join-room");b.disabled=true;$("room-status").textContent="Connecting…";try{resetLocal();const result=await api(create?"create":"join",{name:name(),skin:char,code:$("room-code").value.toUpperCase().trim()});room={code:result.code,id:result.id,token:result.token};me.id=room.id;me.x=result.x;me.y=result.y;camera={x:me.x,y:me.y};mode="multi";signalSince=0;serverData=null;screen="waiting";if(arena3d)show("three-world");hide("room-modal");hide("lobby");show("waiting");$("display-code").textContent=room.code;$("waiting-status").textContent="Connecting to room…";$("start-match").disabled=true;await sync();}catch(e){$("room-status").textContent=e.message;if(screen==="waiting"){hide("waiting");show("lobby");show("room-modal");screen="lobby";room=null}}finally{b.disabled=false}}
 $("create-room").onclick=()=>enterRoom(true);$("join-room").onclick=()=>enterRoom(false);$("room-code").oninput=e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,6);$("room-code").onkeydown=e=>{if(e.key==="Enter")enterRoom(false)};
 $("copy-code").onclick=async()=>{try{await navigator.clipboard.writeText(room.code);toast("Room code copied: "+room.code)}catch{toast("Room code: "+room.code)}};
 function roster(container,arr,host,results=false){container.replaceChildren();arr.forEach((p,i)=>{const row=document.createElement("div");row.className="roster-row";const avatar=document.createElement("span");avatar.className="avatar";avatar.style.background=skins[p.skin]?.coat||"#2e5c7c";avatar.textContent=results?String(i+1):p.name.slice(0,1).toUpperCase();const n=document.createElement("span");n.textContent=p.name+(p.id===me?.id?" (you)":"");const detail=document.createElement("small");detail.textContent=results?p.score+" KO":p.id===host?"HOST":p.voice?"MIC ON":"READY";row.append(avatar,n,detail);container.append(row)})}
 $("start-match").onclick=async()=>{try{$("start-match").disabled=true;await api("start");await sync()}catch(e){$("waiting-status").textContent=e.message;$("start-match").disabled=false}};
 $("leave-room").onclick=()=>home();$("exit").onclick=()=>show("exit-modal");$("confirm-exit").onclick=()=>{hide("exit-modal");home()};$("back-home").onclick=()=>home();
 $("again").onclick=()=>{if(mode==="solo")solo();else{screen="waiting";hide("results");hide("game-ui");show("waiting");ended=false;$("waiting-status").textContent="Waiting for host to start a new match.";sync()}};
 async function home(){releaseThrow();aimPointerId=null;aimFinger=null;hide("three-world");screen="lobby";const old=room;room=null;if(old)fetch("/api/arena",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({op:"leave",...old})}).catch(()=>{});stopMic();for(const p of peers.values()){p.pc.close();p.remote.remove()}peers.clear();hide("waiting");hide("game-ui");hide("results");hide("exit-modal");show("lobby");ended=false;me=null;players=[];bots=[];projectiles=[];keys.clear();joy={x:0,y:0};}
 async function sync(){
  if(!room||onlineBusy||!me)return;onlineBusy=true;const old=room;const fire=pendingFire;pendingFire=null;try{
   const data=await api("sync",{x:me.x,y:me.y,angle:me.angle,hp:me.hp,fire,voice:micOn,since:signalSince});
   if(room!==old)return;serverData=data;let serverMe=data.players.find(p=>p.id===room.id);
   if(serverMe){if(me.hp>serverMe.hp){fx("hit");burst(me.x,me.y,"#dceeff",13);feed("Snowball hit!")}if(serverMe.score>me.score){feed("Knockout!");meme(3)}else if(serverMe.hits>me.hits)feed("Direct hit!");if((me.hp<=25&&serverMe.hp===100)||Math.hypot(serverMe.x-me.x,serverMe.y-me.y)>130){me.x=serverMe.x;me.y=serverMe.y}me.hp=serverMe.hp;me.score=serverMe.score;me.hits=serverMe.hits}
   const previousPlayers=new Map(players.map(p=>[p.id,p]));players=data.players.filter(p=>p.id!==room.id).map(p=>{const prev=previousPlayers.get(p.id);if(prev&&p.shot>prev.shot&&Date.now()-p.shot<2200)addBall({...p,x:prev.x,y:prev.y},p.shot_angle,false);return {...p,tx:p.x,ty:p.y,x:prev?.x??p.x,y:prev?.y??p.y,walk:prev?.walk||0}});
   if(screen==="waiting"){
    roster($("roster"),data.players,data.host);$("start-match").disabled=data.host!==room.id||data.players.length<2||!!(data.started&&data.now<data.ends);$("waiting-status").textContent=data.host===room.id?(data.players.length<2?"Waiting for another player to join…":"You're the host. Start when everyone is ready."):"Waiting for the host to start the match…";
    if(data.started&&data.now<data.ends){matchStart=data.started;matchEnd=Date.now()+data.ends-data.now;ended=false;game("multi");feed("Match started!")}
   }else if(screen==="game"){matchEnd=Date.now()+Math.max(0,data.ends-data.now);}
   for(const sig of data.signals){signalSince=Math.max(signalSince,sig.id);try{await handleSignal(sig.sender,JSON.parse(sig.data))}catch{}}
   maintainPeers(data.players);
  }catch(e){if(room===old){if(fire)pendingFire=fire;if(screen==="waiting")$("waiting-status").textContent=e.message;else if(screen==="game"&&Date.now()-lastSync>3000)toast("Reconnecting to room…")}}finally{onlineBusy=false}
 }
 // WebRTC voice uses the same private room signaling channel; audio never goes through D1.
 async function sendSignal(to,data){if(!room)return;try{await api("signal",{to,data})}catch{}}
 function makePeer(id){
  if(peers.has(id))return peers.get(id);
  const pc=new RTCPeerConnection({iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun.cloudflare.com:3478"}]});
  const remote=document.createElement("audio");remote.autoplay=true;remote.playsInline=true;remote.style.display="none";document.body.append(remote);
  const peer={pc,remote,candidates:[],transceiver:pc.addTransceiver("audio",{direction:"sendrecv"}),offered:false};peers.set(id,peer);
  if(media)peer.transceiver.sender.replaceTrack(media.getAudioTracks()[0]).catch(()=>{});
  pc.onicecandidate=e=>{if(e.candidate)sendSignal(id,{candidate:e.candidate.toJSON()})};
  pc.ontrack=e=>{remote.srcObject=e.streams[0]||new MediaStream([e.track]);remote.play().catch(()=>{})};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==="failed"){toast("Voice link could not connect on this network.");}};
  return peer;
 }
 async function offer(id){const p=makePeer(id);if(p.offered||p.pc.signalingState!=="stable")return;p.offered=true;try{await p.pc.setLocalDescription(await p.pc.createOffer());await sendSignal(id,{description:p.pc.localDescription.toJSON()})}catch{p.offered=false}}
 async function handleSignal(id,msg){if(!window.RTCPeerConnection)return;const p=makePeer(id);if(msg.description){if(msg.description.type==="offer"&&p.pc.signalingState!=="stable")return;await p.pc.setRemoteDescription(msg.description);for(const c of p.candidates.splice(0))await p.pc.addIceCandidate(c).catch(()=>{});if(msg.description.type==="offer"){await p.pc.setLocalDescription(await p.pc.createAnswer());await sendSignal(id,{description:p.pc.localDescription.toJSON()})}}else if(msg.candidate){if(p.pc.remoteDescription)await p.pc.addIceCandidate(msg.candidate);else p.candidates.push(msg.candidate)}}
 function maintainPeers(all){if(!window.RTCPeerConnection||!room)return;const others=all.filter(p=>p.id!==room.id);for(const p of others){if((micOn||p.voice)&&room.id<p.id)offer(p.id)}for(const [id,p]of peers)if(!others.some(o=>o.id===id)){p.pc.close();p.remote.remove();peers.delete(id)}}
 async function toggleMic(){if(micOn){stopMic();return}if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){toast("Microphone is unavailable in this browser.");return}try{media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});micOn=true;$("mic").textContent="🎙 ON";$("mic").style.background="#176554";for(const p of peers.values())await p.transceiver.sender.replaceTrack(media.getAudioTracks()[0]);toast("Microphone on. Other room players can hear you.");sync()}catch{toast("Microphone access denied or not available.")}}
 function stopMic(){micOn=false;media?.getTracks().forEach(t=>t.stop());media=null;for(const p of peers.values())p.transceiver.sender.replaceTrack(null).catch(()=>{});$("mic").textContent="🎙 OFF";$("mic").style.background="";if(room)sync()}
 $("mic").onclick=toggleMic;
 function P(x,y,z=0){if(arena3d)return arena3d.project(x,y,z);return [vw/2+(x-camera.x)*scale,vh/2+(y-camera.y)*scale*.72-z*scale]}
 function inverse(x,y){if(arena3d)return arena3d.unproject(x,y);return {x:camera.x+(x-vw/2)/scale,y:camera.y+(y-vh/2)/(scale*.72)}}
 function aimPoint(x,y){
  const candidates=mode==="solo"?bots:players;let best=null,bestScreen=Infinity;
  for(const p of candidates){
   const feet=P(p.x,p.y,0),head=P(p.x,p.y,80);
   if((feet[2]!==undefined&&(feet[2]<-1||feet[2]>1))||feet[0]<-30||feet[0]>vw+30)continue;
   const width=Math.max(touch?23:18,Math.abs(feet[1]-head[1])*.34);
   const center=(feet[1]+head[1])/2;
   if(Math.abs(x-feet[0])<width&&y>=head[1]-10&&y<=feet[1]+12){const distance=Math.hypot(x-feet[0],(y-center)*.6);if(distance<bestScreen){best=p;bestScreen=distance}}
  }
  return best?{x:best.x,y:best.y}:inverse(x,y)
 }
 function angleDelta(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
 function clearAimLine(x,y,angle,distance){for(let along=32;along<distance-18;along+=16)if(blocked(x+Math.cos(angle)*along,y+Math.sin(angle)*along))return false;return true}
 // Soft mobile assistance nudges only within a narrow cone toward visible, in-range targets.
 // It never fires by itself and leaves the same range, cover, damage, and cooldown rules intact.
 function applyMobileAim(){
  if(!me)return;
  assistTarget=null;let angle=manualAngle;
  if(aimAssist&&manualAim){
   const foes=mode==="solo"?bots:players;let best=null,bestDiff=.13;
   for(const p of foes){const dx=p.x-me.x,dy=p.y-me.y,d=Math.hypot(dx,dy);if(d<32||d>440)continue;
    const screenPos=P(p.x,p.y,40);if(screenPos[0]<0||screenPos[0]>vw||screenPos[1]<0||screenPos[1]>vh||(screenPos[2]!==undefined&&(screenPos[2]<-1||screenPos[2]>1)))continue;
    const targetAngle=Math.atan2(dy,dx),delta=Math.abs(angleDelta(targetAngle,angle));
    if(delta<bestDiff&&clearAimLine(me.x,me.y,targetAngle,d)){best={p,targetAngle,d};bestDiff=delta}
   }
   if(best){angle+=angleDelta(best.targetAngle,angle)*.78;assistTarget={id:best.p.id,distance:best.d}}
  }
  me.angle=angle;
 }
 function updateTouchAim(x,y){
   if(!me||screen!=="game")return;
   const p=aimPoint(x,y),dx=p.x-me.x,dy=p.y-me.y,d=Math.hypot(dx,dy);
   if(!Number.isFinite(d)||d<15)return;
   manualAim=true;manualAngle=Math.atan2(dy,dx);aimDistance=clamp(d,95,445);applyMobileAim();
 }
 function drawAim(z){
  if(!me||screen!=="game")return;
  let aim;
  if(touch){
   const d=assistTarget?assistTarget.distance:aimDistance;
   aim=P(me.x+Math.cos(me.angle)*d,me.y+Math.sin(me.angle)*d,25);
  }else aim=[mouse.x,mouse.y];
  const start=P(me.x,me.y,z),ax=aim[0],ay=aim[1];
  if(!Number.isFinite(ax+ay)||(aim[2]!==undefined&&(aim[2]<-1||aim[2]>1)))return;
  const locked=touch&&!!assistTarget,ready=Date.now()-lastFire>=570,color=locked?"#fff3a6":ready?"#eaffff":"#a2c4d4";
  ctx.save();ctx.strokeStyle=locked?"#f4d77db0":"#62acc690";ctx.lineWidth=1.4;ctx.setLineDash([3,7]);ctx.beginPath();ctx.moveTo(start[0],start[1]);ctx.lineTo(ax,ay);ctx.stroke();ctx.setLineDash([]);
  ctx.shadowColor="#102b40";ctx.shadowBlur=4;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();
  const r=locked?12:9;ctx.arc(ax,ay,r,0,Math.PI*2);
  ctx.moveTo(ax-r-6,ay);ctx.lineTo(ax-r+1,ay);ctx.moveTo(ax+r-1,ay);ctx.lineTo(ax+r+6,ay);
  ctx.moveTo(ax,ay-r-6);ctx.lineTo(ax,ay-r+1);ctx.moveTo(ax,ay+r-1);ctx.lineTo(ax,ay+r+6);ctx.stroke();
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(ax,ay,2,0,Math.PI*2);ctx.fill();
  if(!ready){ctx.shadowBlur=0;ctx.strokeStyle="#80ddf2";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(ax,ay,r+4,-Math.PI/2,-Math.PI/2+Math.PI*2*clamp((Date.now()-lastFire)/570,0,1));ctx.stroke()}
  ctx.restore()
 }
 function shape(points,color,stroke){poly(ctx,points.map(p=>P(...p)),color,stroke)}
 function terrain(){
  let grd=ctx.createLinearGradient(0,0,vw,vh);grd.addColorStop(0,"#c1d8e6");grd.addColorStop(.48,"#e2edf2");grd.addColorStop(1,"#b8d1e0");ctx.fillStyle=grd;ctx.fillRect(0,0,vw,vh);
  // Snowbanks, winding cobble tracks and distant pine shadowing.
  const [x0,y0]=P(0,0),[x1,y1]=P(W,H);ctx.fillStyle="#a4c5d6";ctx.fillRect(x0-20,y0-20,x1-x0+40,y1-y0+40);ctx.fillStyle="#e0edf2";ctx.fillRect(x0,y0,x1-x0,y1-y0);
  for(let i=0;i<19;i++){let x=(i*317)%W,y=(i*233)%H;const [sx,sy]=P(x,y);let g=ctx.createRadialGradient(sx,sy,0,sx,sy,165*scale);g.addColorStop(0,i%2?"#f4f9fc88":"#9cbdcb44");g.addColorStop(1,"#e6f2f200");ctx.fillStyle=g;ctx.fillRect(sx-166*scale,sy-166*scale,332*scale,332*scale)}
  ctx.lineCap="round";ctx.lineJoin="round";ctx.beginPath();let a=P(-50,650),b=P(520,575),c=P(1050,700),d=P(1830,590);ctx.moveTo(...a);ctx.bezierCurveTo(...b,...c,...d);ctx.strokeStyle="#c0cdd3";ctx.lineWidth=66*scale;ctx.stroke();ctx.strokeStyle="#d4dce0";ctx.lineWidth=50*scale;ctx.stroke();ctx.beginPath();a=P(900,-30);b=P(820,400);c=P(965,820);d=P(890,1370);ctx.moveTo(...a);ctx.bezierCurveTo(...b,...c,...d);ctx.strokeStyle="#c0cdd3";ctx.lineWidth=52*scale;ctx.stroke();ctx.strokeStyle="#d7e1e3";ctx.lineWidth=39*scale;ctx.stroke();
  for(const f of flecks){const [x,y]=P(f.x,f.y);if(x>-5&&y>-5&&x<vw+5&&y<vh+5)ellipse(ctx,x,y,f.r*scale,f.r*.44*scale,"rgba(101,150,177,"+f.a+")")}
  for(const f of footprints){const [x,y]=P(f.x,f.y);ctx.save();ctx.translate(x,y);ctx.rotate(f.angle);ellipse(ctx,0,0,5*scale,2.6*scale,"rgba(91,139,162,"+f.a+")");ctx.restore()}
  const border=P(0,0);ctx.strokeStyle="#7ca3b6";ctx.lineWidth=3;ctx.strokeRect(border[0],border[1],W*scale,H*.72*scale)
 }
 function shadow(x,y,w,d){const [sx,sy]=P(x+18,y+13);ellipse(ctx,sx,sy,w*scale,d*.72*scale,"#43667b35")}
 function house(o){
  let {x,y,w,d,h}=o;const l=x-w/2,r=x+w/2,f=y+d/2,b=y-d/2;shadow(x,y,w*.73,d*.65);
  shape([[l,b,0],[l,f,0],[l,f,h],[l,b,h]],"#766b61","#58616b");
  shape([[l,f,0],[r,f,0],[r,f,h],[l,f,h]],"#83634d","#5e5047");
  shape([[r,b,0],[r,f,0],[r,f,h],[r,b,h]],"#5f5d57","#4c5152");
  // Timber bands, brick texture and traditional wood lattice windows.
  for(let k=0;k<h;k+=14)shape([[l,f,k],[r,f,k],[r,f,k+1.5],[l,f,k+1.5]],"#4d413d66");
  for(let xx=l+10;xx<r;xx+=38)shape([[xx,f,4],[xx+4,f,4],[xx+4,f,h],[xx,f,h]],"#4e3c32");
  for(const xx of [l+24,r-47]){
   shape([[xx,f+.5,48],[xx+23,f+.5,48],[xx+23,f+.5,80],[xx,f+.5,80]],"#453a33");
   shape([[xx+3,f+1,51],[xx+20,f+1,51],[xx+20,f+1,77],[xx+3,f+1,77]],"#ffc77f");
   for(let k=0;k<3;k++){shape([[xx+4+k*6,f+2,51],[xx+5+k*6,f+2,51],[xx+5+k*6,f+2,77],[xx+4+k*6,f+2,77]],"#6d533e");shape([[xx+3,f+2,57+k*8],[xx+20,f+2,57+k*8],[xx+20,f+2,59+k*8],[xx+3,f+2,59+k*8]],"#6d533e")}
   shape([[xx-3,f+3,45],[xx+26,f+3,45],[xx+26,f+3,50],[xx-3,f+3,50]],"#edf5f9");
  }
  shape([[x-13,f+1,0],[x+15,f+1,0],[x+15,f+1,39],[x-13,f+1,39]],"#3e3937");shape([[x+8,f+2,15],[x+10,f+2,15],[x+10,f+2,18],[x+8,f+2,18]],"#e2c68b");
  const peak=h+42;shape([[l-10,b-10,h],[l-10,y,peak],[r+10,y,peak],[r+10,b-10,h]],"#bed5e0","#9fb9c7");
  shape([[l-10,y,peak],[r+10,y,peak],[r+10,f+10,h],[l-10,f+10,h]],"#f0f9fc","#a9c1cc");
  shape([[r+11,b-10,h],[r+11,y,peak],[r+11,f+10,h]],"#8b7b70");
  shape([[l-10,f+10,h-4],[r+10,f+10,h-4],[r+10,f+10,h+3],[l-10,f+10,h+3]],"#e8f4f8");
  for(let i=0;i<5;i++){let xx=l+13+i*w/5;shape([[xx,f+10,h],[xx+3,f+10,h],[xx+1,f+10,h-10]],"#b9dcea")}
  shape([[x+35,y-10,peak-9],[x+52,y-10,peak-9],[x+52,y-10,peak+19],[x+35,y-10,peak+19]],"#74655d");shape([[x+32,y-15,peak+19],[x+55,y-15,peak+19],[x+55,y+0,peak+19],[x+32,y+0,peak+19]],"#edf6fa")
 }
 function pine(o){const [x,y]=P(o.x,o.y);let s=o.size/50*scale;shadow(o.x,o.y,30*o.size/50,15*o.size/50);ctx.save();ctx.translate(x,y);ctx.scale(s,s);round(ctx,-5,-18,10,24,3,"#654c42");
  if(o.t==="chinar"){
   ctx.strokeStyle="#725b4a";ctx.lineWidth=5;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,-62);ctx.moveTo(0,-37);ctx.lineTo(-21,-65);ctx.lineTo(-29,-70);ctx.moveTo(0,-40);ctx.lineTo(22,-66);ctx.lineTo(30,-73);ctx.moveTo(0,-61);ctx.lineTo(6,-83);ctx.stroke();ctx.strokeStyle="#e2f1f7";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-2,-35);ctx.lineTo(-23,-66);ctx.moveTo(1,-41);ctx.lineTo(23,-68);ctx.moveTo(0,-61);ctx.lineTo(5,-82);ctx.stroke();
  }else{for(let i=0;i<4;i++){let top=-91+i*20,ww=12+i*7;poly(ctx,[[0,top],[-ww-6,top+35],[0,top+28],[ww+5,top+35]],i%2?"#345b58":"#254a4b");poly(ctx,[[0,top],[-ww,top+30],[-ww*.3,top+22],[0,top+27],[ww*.5,top+25],[ww,top+30]],i===0?"#f1f8fc":"#daeaf2");poly(ctx,[[0,top],[ww,top+30],[0,top+25]],"#b0cbd5a5")}}
  ctx.restore()
 }
 function wall(o){let {x,y,w,d}=o,l=x-w/2,r=x+w/2,b=y-d/2,f=y+d/2;shadow(x,y,w*.6,d*.7);shape([[l,f,0],[r,f,0],[r,f,27],[l,f,27]],"#7895a3");shape([[r,b,0],[r,f,0],[r,f,27],[r,b,27]],"#608697");shape([[l,b,27],[r,b,27],[r,f,27],[l,f,27]],"#f4fbff");for(let xx=l+18;xx<r;xx+=25)shape([[xx,f+.5,1],[xx+2,f+.5,1],[xx+2,f+.5,26],[xx,f+.5,26]],"#587d91")}
 function rock(o){let [x,y]=P(o.x,o.y);ellipse(ctx,x+2,y+2,o.w*scale,o.d*.75*scale,"#7698aa44");ellipse(ctx,x,y,o.w*scale,o.d*.95*scale,"#99b4c3");ellipse(ctx,x-1,y-2*scale,o.w*.9*scale,o.d*.67*scale,"#f0f7fa")}
 function addBall(p,angle,damage=true){projectiles.push({x:p.x+Math.cos(angle)*24,y:p.y+Math.sin(angle)*24,z:35,vx:Math.cos(angle)*650,vy:Math.sin(angle)*650,life:.72,max:.72,from:p.id,damage,trail:[]});p.throwUntil=performance.now()+230}
 function burst(x,y,color,count=14){for(let i=0;i<count;i++){let a=rand(0,6.28),s=rand(30,175);particles.push({x,y,z:rand(12,45),vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rand(45,140),life:rand(.25,.65),size:rand(2,5),color})}}
 function fire(){if(screen!=="game"||ended||paused||!me||Date.now()-lastFire<570||(!$("exit-modal").classList.contains("hidden"))||(!$("help-modal").classList.contains("hidden")))return;if(touch)applyMobileAim();lastFire=Date.now();addBall(me,me.angle,mode==="solo");fx("throw");if(mode==="multi")pendingFire={angle:me.angle};}
 function hit(target,source){target.hp-=25;burst(target.x,target.y,"#eafbff",13);if(target===me){fx("hit");feed("You got hit!");if(Math.random()<.3)meme(0)}
  if(source===me){me.hits++;feed("Direct hit!");fx("hit")}
  if(target.hp<=0){source.score++;target.hp=100;Object.assign(target,spawn());if(target===me){feed(source.name+" knocked you out — respawned");camera={x:me.x,y:me.y}}if(source===me){feed("Knocked out "+target.name+"!");meme(3)}}
 }
 function simulate(dt){
  if(screen!=="game"||ended)return;
  if(!touch){assistTarget=null;const p=aimPoint(mouse.x,mouse.y);if(Math.hypot(p.x-me.x,p.y-me.y)>2)me.angle=Math.atan2(p.y-me.y,p.x-me.x)}
  const mx=(keys.has("d")||keys.has("arrowright")?1:0)-(keys.has("a")||keys.has("arrowleft")?1:0)+joy.x,my=(keys.has("s")||keys.has("arrowdown")?1:0)-(keys.has("w")||keys.has("arrowup")?1:0)+joy.y;
  const len=Math.hypot(mx,my);if(len>.05&&!paused){const speed=keys.has("shift")?295:215;move(me,mx/Math.max(1,len)*speed*dt,my/Math.max(1,len)*speed*dt);me.walk+=dt*(keys.has("shift")?18:12);if(touch&&!manualAim)manualAngle=Math.atan2(my,mx);if(Date.now()-lastStep>130){lastStep=Date.now();footprints.push({x:me.x+Math.sin(me.walk)*7,y:me.y,angle:Math.atan2(my,mx),a:.28});if(footprints.length>160)footprints.shift();if(Math.random()<.35)fx("step")}}
  else me.walk=0;
  if(touch){if(aimFinger)updateTouchAim(aimFinger.x,aimFinger.y);else applyMobileAim();if(holdThrow)fire()}
  const t=Date.now();
  if(mode==="solo"){for(const bot of bots){const foes=[me,...bots.filter(b=>b.id!==bot.id)];const target=foes.reduce((a,b)=>Math.hypot(a.x-bot.x,a.y-bot.y)<Math.hypot(b.x-bot.x,b.y-bot.y)?a:b);const dx=target.x-bot.x,dy=target.y-bot.y,d=Math.hypot(dx,dy);bot.ai+=dt;let angle=Math.atan2(dy,dx);const shouldChase=d>290;bot.angle=angle;let sidestep=Math.sin(bot.ai*1.4+bot.phase)*1.2;let direction=shouldChase?angle+sidestep*.45:d<130?angle+Math.PI+sidestep:angle+Math.PI/2+sidestep;let speed=d<75?110:120;let oldX=bot.x,oldY=bot.y;move(bot,Math.cos(direction)*speed*dt,Math.sin(direction)*speed*dt);if(Math.hypot(bot.x-oldX,bot.y-oldY)<.4){move(bot,Math.cos(direction+Math.PI/2)*speed*dt,Math.sin(direction+Math.PI/2)*speed*dt)}bot.walk+=dt*8;
   if(t>bot.fire&&d<420&&d>70){bot.fire=t+rand(1050,2500);addBall(bot,angle+rand(-.20,.20));}
  }}else{for(const p of players){const dx=p.tx-p.x,dy=p.ty-p.y;if(Math.hypot(dx,dy)>200){p.x=p.tx;p.y=p.ty}else{p.x+=dx*Math.min(1,dt*12);p.y+=dy*Math.min(1,dt*12)}p.walk=Math.hypot(dx,dy)>4?p.walk+dt*11:0}}
  for(const q of projectiles){if(q.life<=0)continue;q.life-=dt;q.trail.push([q.x,q.y,q.z]);if(q.trail.length>5)q.trail.shift();q.x+=q.vx*dt;q.y+=q.vy*dt;q.z=26+Math.sin((1-q.life/q.max)*Math.PI)*45;if(blocked(q.x,q.y)){q.life=0;burst(q.x,q.y,"#eaf8ff",7);continue}if(q.damage&&mode==="solo"){const all=[me,...bots];const target=all.find(p=>p.id!==q.from&&Math.hypot(p.x-q.x,p.y-q.y)<29);if(target){const source=all.find(p=>p.id===q.from);if(source)hit(target,source);q.life=0}}else if(mode==="multi"){const target=[me,...players].find(p=>p.id!==q.from&&Math.hypot(p.x-q.x,p.y-q.y)<28);if(target){burst(q.x,q.y,"#eaf8ff",8);q.life=0}}}
  projectiles=projectiles.filter(q=>q.life>0);
  for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=400*dt}particles=particles.filter(p=>p.life>0&&p.z>-5);
  camera.x+=(me.x-camera.x)*Math.min(1,dt*7);camera.y+=(me.y-camera.y)*Math.min(1,dt*7);
  if(t>=matchEnd&&matchEnd>0){finish();return}
  const remaining=Math.max(0,Math.ceil((matchEnd-t)/1000));$("timer").textContent=String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0");$("hpbar").style.width=me.hp+"%";$("hptext").textContent=me.hp+" / 100 HP";$("score").textContent=String(me.score);$("hits").textContent=me.hits+" hits";$("reload-text").textContent=t-lastFire<570?"PACKING…":"READY";
 }
 function finish(){if(ended)return;releaseThrow();aimPointerId=null;aimFinger=null;ended=true;screen="results";const list=[me,...(mode==="solo"?bots:players)].sort((a,b)=>b.score-a.score);const winner=list[0];$("result-title").textContent=winner.id===me.id?"Victory in the snow!":winner.name+" wins!";$("result-copy").textContent="You scored "+me.score+" knockout"+(me.score===1?"":"s")+" and landed "+me.hits+" hits.";roster($("leaderboard"),list,null,true);show("results");if(winner.id===me.id)meme(3)}
 function render3D(){
  const people=me?[...(mode==="solo"?bots:players),me]:[];
  arena3d.draw({cameraX:camera.x,cameraY:camera.y,players:people.map(p=>({...p,local:p===me})),balls:projectiles});
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,vw,vh);
  for(const p of people){const [x,y,z]=P(p.x,p.y,96);if(z< -1||z>1||x<0||x>vw||y<0||y>vh)continue;ctx.font="bold 12px Arial";ctx.textAlign="center";const name=p.name+(p.voice?" 🎙":"");const width=ctx.measureText(name).width+16;round(ctx,x-width/2,y-18,width,20,5,p===me?"#103f58e8":"#132f46d9");ctx.fillStyle=p===me?"#d7f7ff":"#fff";ctx.fillText(name,x,y-4);round(ctx,x-22,y+6,44,4,2,"#143749a0");round(ctx,x-22,y+6,44*clamp(p.hp/100,0,1),4,2,p===me?"#7de2ce":"#f1bb80");
   if(p===me){const ground=P(p.x,p.y,1),right=P(p.x+20,p.y,1),far=P(p.x,p.y+20,1);ctx.strokeStyle="#4de2ff";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(ground[0],ground[1],Math.max(6,Math.abs(right[0]-ground[0])),Math.max(4,Math.abs(far[1]-ground[1])),0,0,Math.PI*2);ctx.stroke()}
  }
  for(const q of projectiles){for(let i=0;i<q.trail.length;i++){const [x,y,z]=P(...q.trail[i]);if(z>-1&&z<1)ellipse(ctx,x,y,2+i*.5,2+i*.5,"rgba(255,255,255,"+(i*.13)+")")}}
  for(const p of particles){const [x,y,z]=P(p.x,p.y,p.z);if(z>-1&&z<1){ctx.globalAlpha=clamp(p.life*3,0,1);ellipse(ctx,x,y,p.size*.7,p.size*.7,p.color)}}ctx.globalAlpha=1;
  drawAim(31);
  let vign=ctx.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.31,vw/2,vh/2,Math.max(vw,vh)*.67);vign.addColorStop(0,"#16496e00");vign.addColorStop(1,"#143d5b44");ctx.fillStyle=vign;ctx.fillRect(0,0,vw,vh);drawMinimap();
 }
 function drawMinimap(){if(me&&frame%12===0){map.fillStyle="#c5dfeb";map.fillRect(0,0,180,126);map.fillStyle="#789cad";houses.forEach(h=>map.fillRect((h.x-h.w/2)/10,(h.y-h.d/2)/H*126,h.w/10,h.d/H*126));map.fillStyle="#719c9c";trees.forEach(t=>ellipse(map,t.x/10,t.y/H*126,1.8,1.8,"#719c9c"));for(const p of (mode==="solo"?bots:players))ellipse(map,p.x/10,p.y/H*126,3,3,"#b1684b");ellipse(map,me.x/10,me.y/H*126,4,4,"#096883");map.strokeStyle="#fff";map.lineWidth=1.5;map.beginPath();map.arc(me.x/10,me.y/H*126,6,0,Math.PI*2);map.stroke()}}
 function render(){if(arena3d){render3D();return}
  ctx.setTransform(dpr,0,0,dpr,0,0);terrain();
  const visible=(o,pad=160)=>{const [x,y]=P(o.x,o.y);return x>-pad&&x<vw+pad&&y>-pad&&y<vh+pad};
  const entities=[...houses.map(o=>({o,d:()=>house(o)})),...trees.map(o=>({o,d:()=>pine(o)})),...lowWalls.map(o=>({o,d:()=>wall(o)})),...rocks.map(o=>({o,d:()=>rock(o)}))];
  if(me){const others=mode==="solo"?bots:players;for(const p of [...others,me])entities.push({o:p,d:()=>{const [x,y]=P(p.x,p.y);character(ctx,x,y,.88*scale,p.skin,p.angle,p.walk,p===me,p.hp,p.name,!!p.voice,p.throwUntil>performance.now())}})}
  entities.filter(e=>visible(e.o)).sort((a,b)=>(a.o.y+(a.o.d||0)/2)-(b.o.y+(b.o.d||0)/2)).forEach(e=>e.d());
  for(const q of projectiles){let [x,y]=P(q.x,q.y,q.z),[sx,sy]=P(q.x,q.y);ellipse(ctx,sx,sy,8*scale,3*scale,"#4a758b35");q.trail.forEach((t,i)=>{let [tx,ty]=P(...t);ellipse(ctx,tx,ty,(2+i*.6)*scale,(2+i*.6)*scale,"rgba(255,255,255,"+(i*.12)+")")});let g=ctx.createRadialGradient(x-2*scale,y-3*scale,0,x,y,9*scale);g.addColorStop(0,"#fff");g.addColorStop(.65,"#f2faff");g.addColorStop(1,"#b4d6e7");ellipse(ctx,x,y,9*scale,9*scale,g)}
  for(const p of particles){const [x,y]=P(p.x,p.y,p.z);ctx.globalAlpha=clamp(p.life*3,0,1);ellipse(ctx,x,y,p.size*scale,p.size*scale,p.color)}ctx.globalAlpha=1;
  // Crosshair and throw direction. Camera vignette and drifting snow.
  drawAim(24);
  let vign=ctx.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.3,vw/2,vh/2,Math.max(vw,vh)*.64);vign.addColorStop(0,"#16496e00");vign.addColorStop(1,"#173f5d48");ctx.fillStyle=vign;ctx.fillRect(0,0,vw,vh);
  for(const f of snowflakes){f.y+=f.s*.009;f.x+=.00019;if(f.y>1)f.y-=1;if(f.x>1.2)f.x-=1.2;ellipse(ctx,f.x*vw,f.y*vh,f.r,f.r, "rgba(255,255,255,"+f.a+")")}
  if(me&&frame%12===0){map.fillStyle="#c5dfeb";map.fillRect(0,0,180,126);map.fillStyle="#789cad";houses.forEach(h=>map.fillRect((h.x-h.w/2)/10,(h.y-h.d/2)/H*126,h.w/10,h.d/H*126));map.fillStyle="#719c9c";trees.forEach(t=>ellipse(map,t.x/10,t.y/H*126,1.8,1.8,"#719c9c"));for(const p of (mode==="solo"?bots:players))ellipse(map,p.x/10,p.y/H*126,3,3,"#b1684b");ellipse(map,me.x/10,me.y/H*126,4,4,"#096883");map.strokeStyle="#fff";map.lineWidth=1.5;map.beginPath();map.arc(me.x/10,me.y/H*126,6,0,Math.PI*2);map.stroke()}
 }
 // Independent touch pointers: one thumb can move, another can aim or hold throw.
 canvas.addEventListener("pointermove",e=>{
  if(e.pointerType==="mouse"){if(aimPointerId===null){touch=false;mouse={x:e.clientX,y:e.clientY}}}
  else if(e.pointerId===aimPointerId){e.preventDefault();aimFinger={x:e.clientX,y:e.clientY};updateTouchAim(aimFinger.x,aimFinger.y)}
 });
 canvas.addEventListener("pointerdown",e=>{
  if(screen!=="game"||!me)return;
  if(e.pointerType==="touch"||e.pointerType==="pen"){
   if(aimPointerId!==null)return;e.preventDefault();touch=true;aimPointerId=e.pointerId;aimFinger={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);updateTouchAim(aimFinger.x,aimFinger.y);
  }else if(e.button===0){
   touch=false;mouse={x:e.clientX,y:e.clientY};const point=aimPoint(mouse.x,mouse.y);me.angle=Math.atan2(point.y-me.y,point.x-me.x);fire()
  }
 });
 function endAim(e){if(e.pointerId===aimPointerId){if(e.type==="pointerup")updateTouchAim(e.clientX,e.clientY);aimPointerId=null;aimFinger=null}}
 canvas.addEventListener("pointerup",endAim);canvas.addEventListener("pointercancel",endAim);canvas.addEventListener("lostpointercapture",endAim);
 const joypad=$("joystick"),knob=joypad.querySelector("i");let joyId=null;
 function moveJoy(e){const r=joypad.getBoundingClientRect(),radius=Math.max(18,r.width*.325),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,d=Math.max(1,Math.hypot(dx,dy)),f=Math.min(1,radius/d);joy={x:dx*f/radius,y:dy*f/radius};knob.style.transform="translate("+dx*f+"px,"+dy*f+"px)"}
 joypad.onpointerdown=e=>{if(joyId!==null)return;e.preventDefault();touch=true;joyId=e.pointerId;joypad.setPointerCapture(joyId);moveJoy(e)};
 joypad.onpointermove=e=>{if(e.pointerId===joyId)moveJoy(e)};
 function releaseJoy(e){if(e&&e.pointerId!==joyId)return;joyId=null;joy={x:0,y:0};knob.style.transform=""}
 joypad.onpointerup=joypad.onpointercancel=joypad.onlostpointercapture=releaseJoy;
 const throwButton=$("throw");let throwPointerId=null;
 function releaseThrow(e){if(e&&e.pointerId!==throwPointerId)return;holdThrow=false;throwPointerId=null;throwButton?.classList.remove("is-held")}
 throwButton.onpointerdown=e=>{if(throwPointerId!==null)return;e.preventDefault();touch=true;throwPointerId=e.pointerId;throwButton.setPointerCapture(e.pointerId);holdThrow=true;throwButton.classList.add("is-held");fire()};
 throwButton.onpointerup=throwButton.onpointercancel=throwButton.onlostpointercapture=releaseThrow;
 $("aim-assist").setAttribute("aria-pressed",String(aimAssist));
 $("aim-assist").textContent=aimAssist?"AIM+":"AIM OFF";
 $("aim-assist").onclick=()=>{aimAssist=!aimAssist;localStorage.setItem("sg_aim_assist",String(aimAssist));$("aim-assist").setAttribute("aria-pressed",String(aimAssist));$("aim-assist").textContent=aimAssist?"AIM+":"AIM OFF";if(!aimAssist)assistTarget=null;toast(aimAssist?"Gentle aim assistance on":"Aim assistance off")};
 function clearTouchInput(){releaseJoy();releaseThrow();aimPointerId=null;aimFinger=null}
 window.addEventListener("orientationchange",clearTouchInput);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)clearTouchInput()});
 function handleKey(e){if(e.target instanceof HTMLInputElement)return;const key=e.key.toLowerCase();if([" ","arrowup","arrowdown","arrowleft","arrowright"].includes(key)&&screen==="game")e.preventDefault();keys.add(key);if(screen==="game"){if(key===" "&&!e.repeat)fire();if(key==="m"&&!e.repeat)meme();if(key==="escape")show("exit-modal")}}
 function keyUp(e){keys.delete(e.key.toLowerCase())}
 window.addEventListener("keydown",handleKey);window.addEventListener("keyup",keyUp);window.addEventListener("blur",()=>{keys.clear();clearTouchInput();});
 function tick(now){if(!window.__sheenRunning)return;let dt=Math.min(.04,Math.max(0,(now-previous)/1000));previous=now;frame++;if(screen==="game")simulate(dt);if(screen!=="lobby")render();requestAnimationFrame(tick)}
 requestAnimationFrame(tick);
 const netTimer=setInterval(()=>{if(room&&Date.now()-lastSync>(screen==="game"?270:850)){lastSync=Date.now();sync()}},280);
 window.destroySheen=()=>{window.__sheenRunning=false;clearInterval(netTimer);arena3d?.dispose();window.removeEventListener("resize",resize);window.removeEventListener("keydown",handleKey);window.removeEventListener("keyup",keyUp);stopMic();for(const p of peers.values()){p.pc.close();p.remote.remove()}};
};
