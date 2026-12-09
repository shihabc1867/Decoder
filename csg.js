/* BSP constructive solid geometry, after the MIT-licensed csg.js by Evan Wallace */
(function(g){
'use strict';
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)};
function poly(v){const n=unit(cross(sub(v[1],v[0]),sub(v[2],v[0])));return{v,n,w:dot(n,v[0])}}
const flip=p=>({v:p.v.slice().reverse(),n:p.n.map(x=>-x),w:-p.w});
function split(pl,p,cf,cb,front,back){
 const t=p.v.map(v=>{const d=dot(pl.n,v)-pl.w;return d<-1e-5?2:d>1e-5?1:0}),type=t.reduce((a,b)=>a|b,0);
 if(type===0)(dot(pl.n,p.n)>0?cf:cb).push(p);else if(type===1)front.push(p);else if(type===2)back.push(p);
 else{const f=[],b=[];
  p.v.forEach((a,i)=>{const j=(i+1)%p.v.length,c=p.v[j];if(t[i]!==2)f.push(a);if(t[i]!==1)b.push(a);
   if((t[i]|t[j])===3){const s=(pl.w-dot(pl.n,a))/dot(pl.n,sub(c,a)),x=a.map((q,k)=>q+(c[k]-q)*s);f.push(x);b.push(x)}});
  if(f.length>2)front.push({v:f,n:p.n,w:p.w});if(b.length>2)back.push({v:b,n:p.n,w:p.w})}}
class Node{
 constructor(list){this.polys=[];if(list)this.build(list)}
 build(list){if(!list.length)return;if(!this.plane)this.plane=list[0];const f=[],b=[];
  list.forEach(p=>split(this.plane,p,this.polys,this.polys,f,b));
  if(f.length)(this.front=this.front||new Node()).build(f);if(b.length)(this.back=this.back||new Node()).build(b)}
 invert(){this.polys=this.polys.map(flip);if(this.plane)this.plane=flip(this.plane);if(this.front)this.front.invert();if(this.back)this.back.invert();[this.front,this.back]=[this.back,this.front]}
 clip(list){if(!this.plane)return list.slice();let f=[],b=[];list.forEach(p=>split(this.plane,p,f,b,f,b));
  if(this.front)f=this.front.clip(f);b=this.back?this.back.clip(b):[];return f.concat(b)}
 clipTo(o){this.polys=o.clip(this.polys);if(this.front)this.front.clipTo(o);if(this.back)this.back.clipTo(o)}
 all(){return this.polys.concat(this.front?this.front.all():[],this.back?this.back.all():[])}}
const polys=m=>{const out=[];for(let i=0;i<m.f.length;i+=3)out.push(poly(m.f.slice(i,i+3).map(a=>m.v.slice(a*3,a*3+3))));return out};
function boolean(A,B,op){
 if(A.f.length>6000||B.f.length>6000)return null;
 const a=new Node(polys(A)),b=new Node(polys(B));
 if(op!=='union')a.invert();
 if(op==='intersect'){b.clipTo(a);b.invert();a.clipTo(b);b.clipTo(a);a.build(b.all())}
 else{a.clipTo(b);b.clipTo(a);b.invert();b.clipTo(a);b.invert();a.build(b.all())}
 if(op!=='union')a.invert();
 const pos=[];a.all().forEach(p=>{for(let i=1;i<p.v.length-1;i++)pos.push(...p.v[0],...p.v[i],...p.v[i+1])});
 return pos.length?g.MeshTools.weld(pos):null}
function bevelEdge(m,ids,width){
 if(ids.length!==2)return null;
 const faces=polys(m).filter((p,i)=>ids.every(a=>m.f.slice(i*3,i*3+3).includes(a)));
 if(faces.length!==2||dot(faces[0].n,faces[1].n)>.99)return null;
 const[p,q]=ids.map(a=>m.v.slice(a*3,a*3+3)),mid=p.map((x,i)=>(x+q[i])/2),u=unit(sub(q,p)),n=unit(faces[0].n.map((x,i)=>x+faces[1].n[i])),s=cross(u,n);
 const half=Math.hypot(...sub(q,p))/2+width,at=(i,j,k)=>mid.map((x,c)=>x+u[c]*i*half+s[c]*j*width*3+n[c]*(k>0?width:-width));
 const c=[];for(const i of[-1,1])for(const j of[-1,1])for(const k of[-1,1])c.push(...at(i,j,k));
 const f=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]].flatMap(([a,b,d,e])=>[a,b,d,a,d,e]);
 const box={v:c,f};
 let vol=0;polys(box).forEach(t=>vol+=dot(t.v[0],cross(t.v[1],t.v[2])));
 if(vol<0)for(let i=0;i<f.length;i+=3)[f[i+1],f[i+2]]=[f[i+2],f[i+1]];
 return boolean(m,box,'subtract')}
function toFBX(list){
 let objects='',links='';
 list.forEach((o,k)=>{const m=o.mesh,gid=1000+k*2,mid=gid+1,name=o.name.replace(/[^\w ]/g,'_')+'_'+k;
  const idx=m.f.map((a,i)=>i%3===2?-a-1:a);
  objects+=`\tGeometry: ${gid}, "Geometry::${name}", "Mesh" {\n\t\tVertices: *${m.v.length} {\n\t\t\ta: ${m.v.join(',')}\n\t\t}\n\t\tPolygonVertexIndex: *${idx.length} {\n\t\t\ta: ${idx.join(',')}\n\t\t}\n\t\tGeometryVersion: 124\n\t}\n\tModel: ${mid}, "Model::${name}", "Mesh" {\n\t\tVersion: 232\n\t}\n`;
  links+=`\tC: "OO",${gid},${mid}\n\tC: "OO",${mid},0\n`});
 return `; FBX 7.4.0 project file\nFBXHeaderExtension:  {\n\tFBXHeaderVersion: 1003\n\tFBXVersion: 7400\n}\nObjects:  {\n${objects}}\nConnections:  {\n${links}}\n`}
g.SolidTools={boolean,bevelEdge,toFBX};
})(typeof window==='undefined'?globalThis:window);
