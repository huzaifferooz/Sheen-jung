const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const clamp=(n:unknown,min:number,max:number,fallback:number)=> typeof n==="number"&&Number.isFinite(n)?Math.max(min,Math.min(max,n)):fallback;
const safeName=(v:unknown)=>typeof v==="string"?v.trim().replace(/[\x00-\x1f]/g,"").slice(0,22)||"Snowfighter":"Snowfighter";
const cover=[{x:260,y:245,w:160,d:115},{x:705,y:220,w:178,d:110},{x:1255,y:240,w:170,d:110},{x:1510,y:490,w:160,d:108},{x:360,y:1000,w:180,d:122},{x:975,y:1040,w:165,d:116},{x:1500,y:1000,w:178,d:113},{x:550,y:555,w:160,d:24},{x:1185,y:770,w:170,d:24},{x:865,y:390,w:110,d:22},{x:730,y:845,w:114,d:22}];
const blocked=(x:number,y:number)=>cover.some(o=>Math.abs(x-o.x)<o.w/2+20&&Math.abs(y-o.y)<o.d/2+20);
const spawn=()=>{for(let i=0;i<50;i++){const x=620+Math.random()*490,y=470+Math.random()*340;if(!blocked(x,y))return{x,y}}return{x:900,y:650}};
const clearLine=(x:number,y:number,a:number,d:number)=>{for(let t=30;t<d;t+=12)if(blocked(x+Math.cos(a)*t,y+Math.sin(a)*t))return false;return true};
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n%32]).join("");
export async function arena(request:Request,db:D1Database|undefined){
 if(!db)return json({error:"Multiplayer storage unavailable."},503);
 if(request.method!=="POST")return json({error:"POST required"},405);
 let b:any;try{b=await request.json()}catch{return json({error:"Invalid request"},400)}
 if(!b||typeof b!=="object")return json({error:"Invalid request"},400);
 const op=b.op,now=Date.now(); let code=String(b.code||"").toUpperCase(),id=String(b.id||"");
 try{
 if(op==="create"||op==="join"){
  if(op==="create"){
   code=newCode();id=crypto.randomUUID();
   await db.prepare("INSERT INTO rooms (code,host,created) VALUES(?,?,?)").bind(code,id,now).run();
  }else{
   if(!/^[A-Z2-9]{6}$/.test(code))return json({error:"Enter a valid six-character room code."},400);
   const room:any=await db.prepare("SELECT * FROM rooms WHERE code=?").bind(code).first();
   if(!room||room.created<now-86400000)return json({error:"Room not found or expired."},404);
   const count:any=await db.prepare("SELECT COUNT(*) AS n FROM players WHERE room=? AND seen>?").bind(code,now-15000).first();
   if(count.n>=8)return json({error:"This room is full (8 players)."},409);
   id=crypto.randomUUID();
  }
  const token=crypto.randomUUID()+crypto.randomUUID(),p=spawn();
  await db.prepare("INSERT INTO players (room,id,token,name,skin,x,y,seen) VALUES(?,?,?,?,?,?,?,?)").bind(code,id,token,safeName(b.name),Math.round(clamp(b.skin,0,3,0)),p.x,p.y,now).run();
  return json({code,id,token,x:p.x,y:p.y});
 }
 if(!/^[A-Z2-9]{6}$/.test(code)||id.length!==36||typeof b.token!=="string")return json({error:"Join a room first."},401);
 const me:any=await db.prepare("SELECT * FROM players WHERE room=? AND id=? AND token=?").bind(code,id,b.token).first();
 if(!me)return json({error:"Session expired. Rejoin the room."},401);
 const room:any=await db.prepare("SELECT * FROM rooms WHERE code=?").bind(code).first();
 if(!room)return json({error:"Room expired."},404);
 if(op==="leave"){await db.prepare("DELETE FROM players WHERE room=? AND id=?").bind(code,id).run();return json({ok:true})}
 if(op==="start"){
  if(room.host!==id)return json({error:"Only the host can start a match."},403);
  if(room.started&&now<room.started+room.duration)return json({error:"Match already active."},409);
  await db.batch([db.prepare("UPDATE rooms SET started=? WHERE code=?").bind(now,code),db.prepare("UPDATE players SET hp=100,score=0,hits=0,shot=0 WHERE room=?").bind(code)]);
  return json({ok:true});
 }
 if(op==="signal"){
  const to=String(b.to||"");const data=JSON.stringify(b.data);
  if(to===id||data.length>24000)return json({error:"Invalid signal"},400);
  const target=await db.prepare("SELECT id FROM players WHERE room=? AND id=? AND seen>?").bind(code,to,now-15000).first();
  if(!target)return json({error:"Player went offline."},404);
  await db.prepare("INSERT INTO signals (room,sender,receiver,data,created) VALUES(?,?,?,?,?)").bind(code,id,to,data,now).run();
  return json({ok:true});
 }
 if(op!=="sync")return json({error:"Unknown operation"},400);
 const playing=room.started>0 && now<room.started+room.duration;
 let x=clamp(b.x,40,1760,me.x),y=clamp(b.y,40,1260,me.y),angle=clamp(b.angle,-Math.PI*4,Math.PI*4,me.angle);
 // Bound movement when online; clients reconcile with the authoritative state.
 const allowance=40+Math.min(2000,Math.max(0,now-me.seen))*0.42;
 if(me.hp===100&&typeof b.hp==="number"&&b.hp<=25){x=me.x;y=me.y} const distance=Math.hypot(x-me.x,y-me.y);if(distance>allowance){x=me.x+(x-me.x)*allowance/distance;y=me.y+(y-me.y)*allowance/distance}
 await db.prepare("UPDATE players SET x=?,y=?,angle=?,seen=?,voice=? WHERE room=? AND id=?").bind(x,y,angle,now,b.voice===true?1:0,code,id).run();
 if(playing&&b.fire&&now-me.shot>=500){
  const shotAngle=clamp(b.fire.angle,-Math.PI*4,Math.PI*4,angle);
  const shot=await db.prepare("UPDATE players SET shot=?,shot_angle=? WHERE room=? AND id=? AND shot<=?").bind(now,shotAngle,code,id,now-500).run();
  if(shot.meta.changes){
   const list:any=await db.prepare("SELECT * FROM players WHERE room=? AND id<>? AND seen>? AND hp>0").bind(code,id,now-15000).all();
   const hit=list.results.map((p:any)=>{const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy),along=dx*Math.cos(shotAngle)+dy*Math.sin(shotAngle),miss=Math.abs(dx*Math.sin(shotAngle)-dy*Math.cos(shotAngle));return {p,d,along,miss}}).filter((p:any)=>p.along>0&&p.d<470&&p.miss<32&&clearLine(x,y,shotAngle,p.along)).sort((a:any,b:any)=>a.d-b.d)[0];
   if(hit){
    const target=hit.p;
    // Apply a hit; defeated players respawn at a safe, random location.
    const respawn=spawn();
    const update=await db.prepare("UPDATE players SET hp=CASE WHEN hp<=25 THEN 100 ELSE hp-25 END,x=CASE WHEN hp<=25 THEN ? ELSE x END,y=CASE WHEN hp<=25 THEN ? ELSE y END WHERE room=? AND id=? AND hp=?").bind(respawn.x,respawn.y,code,target.id,target.hp).run();
    if(update.meta.changes)await db.prepare("UPDATE players SET hits=hits+1, score=score+? WHERE room=? AND id=?").bind(target.hp<=25?1:0,code,id).run();
   }
  }
 }
 const ps:any=await db.prepare("SELECT id,name,skin,x,y,angle,hp,score,shot,shot_angle,voice,hits FROM players WHERE room=? AND seen>? ORDER BY score DESC,seen DESC LIMIT 8").bind(code,now-15000).all();
 const from=clamp(b.since,0,Number.MAX_SAFE_INTEGER,0);
 const sig:any=await db.prepare("SELECT id,sender,data FROM signals WHERE room=? AND receiver=? AND id>? AND created>? ORDER BY id LIMIT 60").bind(code,id,from,now-90000).all();
 // Keep signal traffic bounded, no audio is stored.
 if(Math.random()<.025)await db.prepare("DELETE FROM signals WHERE created<?").bind(now-90000).run();
 let host=room.host;
 if(!ps.results.some((p:any)=>p.id===host)&&ps.results.length){host=ps.results[0].id;await db.prepare("UPDATE rooms SET host=? WHERE code=?").bind(host,code).run()}
 return json({players:ps.results,host,started:room.started,ends:room.started?room.started+room.duration:0,now,signals:sig.results});
 }catch(e){console.error("Arena request",e);return json({error:"Arena server is temporarily unavailable. Please retry."},500)}
}
