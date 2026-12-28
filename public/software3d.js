import * as T from './vendor/three.module.js';
// A CPU perspective rasterizer for browsers that cannot create a WebGL context.
// Draws front-facing triangles from the real three-dimensional scene with depth ordering and lighting.
export class SoftwareRenderer {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext("2d",{alpha:false});this.shadowMap={};this.pr=1;this.width=innerWidth;this.height=innerHeight;this.vp=new T.Matrix4();this.frustum=new T.Frustum();this.matrix=new T.Matrix4();this.normalMatrix=new T.Matrix3();this.lastRender=0;
 }
 setPixelRatio(v){this.pr=Math.min(1,v)}
 setSize(w,h){this.width=w;this.height=h;this.canvas.width=Math.floor(w*this.pr);this.canvas.height=Math.floor(h*this.pr)}
 dispose(){}
 render(scene,camera){
 const now=performance.now();if(now-this.lastRender<33)return;this.lastRender=now;
 const w=this.width,h=this.height,c=this.ctx;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);this.frustum.setFromProjectionMatrix(this.vp);
 const faces=[];const pr=this.pr;c.setTransform(pr,0,0,pr,0,0);let sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#b4d5e8");sky.addColorStop(.30,"#d8e9ef");sky.addColorStop(.64,"#e0edf2");sky.addColorStop(1,"#c0d8e4");c.fillStyle=sky;c.fillRect(0,0,w,h);
 const pos=new T.Vector3(),sphere=new T.Sphere(),light=new T.Vector3(-.45,.85,.32).normalize(),normal=new T.Vector3(),pt=new T.Vector3();const e=this.vp.elements;
 function screenPoint(v){const X=v.x,Y=v.y,Z=v.z,den=e[3]*X+e[7]*Y+e[11]*Z+e[15];if(den<=.025)return null;return [(e[0]*X+e[4]*Y+e[8]*Z+e[12])/den*w/2+w/2,h/2-(e[1]*X+e[5]*Y+e[9]*Z+e[13])/den*h/2,den]}
 // The actual textured ground is projected as a subdivided mesh, with snow banks and the trail.
 function drawGround(){
  const tiles=[];const step=3;for(let z=-30;z<70;z+=step)for(let x=-40;x<90;x+=step){const pts=[new T.Vector3(x,0,z),new T.Vector3(x+step,0,z),new T.Vector3(x+step,0,z+step),new T.Vector3(x,0,z+step)].map(screenPoint);if(pts.some(p=>!p))continue;const minx=Math.min(...pts.map(p=>p[0])),maxx=Math.max(...pts.map(p=>p[0])),miny=Math.min(...pts.map(p=>p[1])),maxy=Math.max(...pts.map(p=>p[1]));if(maxx<0||minx>w||maxy<0||miny>h)continue;
   const pathDist=Math.min(Math.abs(z+1.5-(17.6+Math.sin((x+1.5)*.15)*1.2)),Math.abs(x+1.5-(24.5+Math.sin((z+2)*.25)*1.3)));
   const onMap=x>=-1&&x<51&&z>-1&&z<37,drift=Math.sin(x*.54+z*.72)*2+Math.cos(z*.9)*1.4;
   const t=onMap?[224+drift*.38,237+drift*.38,243+drift*.38]:[217+drift*.24,233+drift*.24,241+drift*.24];
   tiles.push({pts,d:pts.reduce((a,p)=>a+p[2],0)/4,fill:"rgb("+t.map(Math.round).join(",")+")"})
  }tiles.sort((a,b)=>b.d-a.d);for(const v of tiles){c.fillStyle=v.fill;c.strokeStyle=v.fill;c.lineWidth=.7;c.beginPath();c.moveTo(v.pts[0][0],v.pts[0][1]);for(let i=1;i<4;i++)c.lineTo(v.pts[i][0],v.pts[i][1]);c.closePath();c.fill();c.stroke()}
 }
 drawGround();
 // Continuous packed-snow trails, projected from actual curved world coordinates.
 function ribbon(axis,thickness,color){
   for(let u=-2;u<52;u+=.65){
    const make=(v,side)=>axis?new T.Vector3(24.6+Math.sin(v*.25)*1.2+side*thickness,0.012,v):new T.Vector3(v,.012,17.6+Math.sin(v*.15)*1.2+side*thickness);
    const pts=[make(u,-1),make(u+.67,-1),make(u+.67,1),make(u,1)].map(screenPoint);
    if(pts.some(v=>!v))continue;c.fillStyle=color;c.strokeStyle=color;c.lineWidth=.9;c.beginPath();for(let j=0;j<4;j++)j?c.lineTo(pts[j][0],pts[j][1]):c.moveTo(pts[j][0],pts[j][1]);c.closePath();c.fill();c.stroke();
   }
 }
 ribbon(false,1.0,"#b5cbd4");ribbon(false,.83,"#cbdce2");ribbon(true,.75,"#bacfd8");ribbon(true,.61,"#cedfe4");
 scene.traverseVisible(o=>{
 if(!o.isMesh||o.geometry?.type==="PlaneGeometry"||!o.material?.color)return;
 const geo=o.geometry;if(!geo.boundingSphere)geo.computeBoundingSphere();sphere.copy(geo.boundingSphere).applyMatrix4(o.matrixWorld);if(!this.frustum.intersectsSphere(sphere))return;
 const attr=geo.attributes.position,nattr=geo.attributes.normal,idx=geo.index,verts=attr.count;
 this.matrix.multiplyMatrices(this.vp,o.matrixWorld);const a=this.matrix.elements, normalMat=this.normalMatrix.getNormalMatrix(o.matrixWorld);
 const px=new Float32Array(verts),py=new Float32Array(verts),pd=new Float32Array(verts);
 for(let j=0;j<verts;j++){let x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j),d=a[3]*x+a[7]*y+a[11]*z+a[15];pd[j]=d;if(d>.025){px[j]=(a[0]*x+a[4]*y+a[8]*z+a[12])/d*w/2+w/2;py[j]=h/2-(a[1]*x+a[5]*y+a[9]*z+a[13])/d*h/2}}
 const color=o.material.color,emissive=o.material.emissive,triCount=idx?idx.count:verts,dist=sphere.center.distanceTo(camera.position);
 let stride=1;if(geo.type==="SphereGeometry"&&dist>32)stride=2;
 for(let n=0;n<triCount;n+=3*stride){const i=idx?idx.getX(n):n,j=idx?idx.getX(n+1):n+1,k=idx?idx.getX(n+2):n+2;if(pd[i]<.06||pd[j]<.06||pd[k]<.06)continue;
 const x0=px[i],y0=py[i],x1=px[j],y1=py[j],x2=px[k],y2=py[k],cross=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);if(cross>=-.08||Math.max(x0,x1,x2)<0||Math.min(x0,x1,x2)>w||Math.max(y0,y1,y2)<0||Math.min(y0,y1,y2)>h)continue;
 let shade=1;if(nattr){normal.set(nattr.getX(i)+nattr.getX(j)+nattr.getX(k),nattr.getY(i)+nattr.getY(j)+nattr.getY(k),nattr.getZ(i)+nattr.getZ(j)+nattr.getZ(k)).applyMatrix3(normalMat).normalize();shade=.65+Math.max(0,normal.dot(light))*.46+Math.max(0,normal.y)*.13}
 let f=(pd[i]+pd[j]+pd[k])/3,fog=Math.min(.65,Math.max(0,(f-22)/85));
 const linear=(v)=>Math.max(0,Math.min(255,Math.round(255*Math.pow(Math.max(0,v),1/2.2))));let er=emissive?.r||0,eg=emissive?.g||0,eb=emissive?.b||0;
 const fill="rgb("+linear((color.r*shade+er*.4)*(1-fog)+.48*fog)+","+linear((color.g*shade+eg*.4)*(1-fog)+.68*fog)+","+linear((color.b*shade+eb*.4)*(1-fog)+.78*fog)+")";
 faces.push({x0,y0,x1,y1,x2,y2,d:f,fill})
 }
 });
 // Soft projected ground shadows under houses, trees, and fighters rendered before triangle surfaces.
 for(const o of scene.children){if(o.isGroup&&o.position.y<.2){const v=screenPoint(o.position);if(!v||v[0]<-200||v[0]>w+200||v[1]<-100||v[1]>h+100)continue;const r=Math.min(55,250/v[2]);c.fillStyle="#7398ab35";c.beginPath();c.ellipse(v[0]+4,v[1]+5,r,r*.38,0,0,Math.PI*2);c.fill()}}
 faces.sort((a,b)=>b.d-a.d);
 c.lineWidth=.45;
 for(const v of faces){c.fillStyle=v.fill;c.strokeStyle=v.fill;c.beginPath();c.moveTo(v.x0,v.y0);c.lineTo(v.x1,v.y1);c.lineTo(v.x2,v.y2);c.closePath();c.fill();c.stroke()}
 // Flakes in screen space, with the depth of the world visible behind.
 for(let i=0;i<65;i++){let x=((i*173.23+now*.015)%w),y=((i*99.13+now*.032*(1+(i%4)*.2))%h);c.fillStyle="rgba(255,255,255,"+(.35+(i%4)*.14)+")";c.beginPath();c.arc(x,y,1+(i%3)*.6,0,Math.PI*2);c.fill()}
 }
}
