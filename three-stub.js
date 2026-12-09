// Minimal stand-in for three.js so the app's UI logic can run headless. Poses and colours are real; drawing is not.
(function(){
const loose=cls=>new Proxy(cls,{construct(T,a){const o=new T(...a);return new Proxy(o,{get(t,p,r){if(p in t||typeof p==='symbol'||p==='then')return Reflect.get(t,p,r);return()=>undefined}})}});
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z}
 set(x,y,z){this.x=x;this.y=y;this.z=z;return this}copy(v){return this.set(v.x,v.y,v.z)}clone(){return new V3(this.x,this.y,this.z)}
 fromArray(a){return this.set(a[0],a[1],a[2])}toArray(){return[this.x,this.y,this.z]}
 add(v){return this.set(this.x+v.x,this.y+v.y,this.z+v.z)}sub(v){return this.set(this.x-v.x,this.y-v.y,this.z-v.z)}
 addScaledVector(v,s){return this.set(this.x+v.x*s,this.y+v.y*s,this.z+v.z*s)}multiplyScalar(s){return this.set(this.x*s,this.y*s,this.z*s)}
 getComponent(i){return[this.x,this.y,this.z][i]}setComponent(i,v){if(i===0)this.x=v;else if(i===1)this.y=v;else this.z=v;return this}
 length(){return Math.hypot(this.x,this.y,this.z)}distanceTo(v){return this.clone().sub(v).length()}}
class Euler{constructor(){this.x=this.y=this.z=0}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}}
class Color{constructor(c){this.r=this.g=this.b=1;if(c!==undefined)this.set(c)}
 set(c){if(typeof c==='number'){this.r=(c>>16&255)/255;this.g=(c>>8&255)/255;this.b=(c&255)/255}else if(/^#[0-9a-f]{6}$/i.test(c)){this.r=parseInt(c.slice(1,3),16)/255;this.g=parseInt(c.slice(3,5),16)/255;this.b=parseInt(c.slice(5,7),16)/255}return this}
 copy(c){this.r=c.r;this.g=c.g;this.b=c.b;return this}lerp(c,f){this.r+=(c.r-this.r)*f;this.g+=(c.g-this.g)*f;this.b+=(c.b-this.b)*f;return this}
 getHexString(){return[this.r,this.g,this.b].map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')}}
class O3{constructor(){this.position=new V3();this.rotation=new Euler();this.scale=new V3(1,1,1);this.children=[];this.parent=null;this.userData={};this.matrix={};this.visible=true}
 add(o){if(o.parent)o.parent.remove(o);o.parent=this;this.children.push(o);return this}
 remove(o){const i=this.children.indexOf(o);if(i>=0)this.children.splice(i,1);o.parent=null;return this}
 getWorldPosition(v){return v.copy(this.position)}worldToLocal(v){return v}lookAt(){}updateMatrixWorld(){}}
class Geo{dispose(){}rotateX(){return this}translate(){return this}setAttribute(){}computeVertexNormals(){}getAttribute(){return{count:0}}}
class Mat{constructor(o={}){this.color=new Color(o.color);this.opacity=1;this.roughness=o.roughness===undefined?1:o.roughness;this.transparent=false;this.visible=true}dispose(){}}
class Light extends O3{constructor(c,i){super();this.color=new Color(c);this.intensity=i===undefined?1:i;this.target=new O3()}}
class Mesh extends O3{constructor(g,m){super();this.geometry=g;this.material=m}}
class Cam extends O3{constructor(){super();this.aspect=1;this.projectionMatrix={}}updateProjectionMatrix(){}}
class Renderer{constructor(){this.domElement=document.createElement('canvas')}setSize(w,h){this.domElement.width=w;this.domElement.height=h}setPixelRatio(){}render(){}}
class Ray{constructor(){this.ray={intersectPlane:()=>null}}setFromCamera(){}intersectObjects(){return[]}}
window.THREE={Vector3:V3,Color:Color,Object3D:O3,Group:O3,Scene:class extends O3{},Mesh:Mesh,
 PerspectiveCamera:Cam,OrthographicCamera:Cam,WebGLRenderer:Renderer,Raycaster:Ray,
 MeshStandardMaterial:Mat,MeshBasicMaterial:Mat,PointsMaterial:Mat,LineBasicMaterial:Mat,DoubleSide:2,
 PointLight:Light,DirectionalLight:Light,HemisphereLight:Light};
for(const n of['BoxGeometry','SphereGeometry','CylinderGeometry','ConeGeometry','TorusGeometry','OctahedronGeometry','BufferGeometry','WireframeGeometry'])THREE[n]=Geo;
THREE.Float32BufferAttribute=class{};
for(const n of['TransformControls','GridHelper','AxesHelper','BoxHelper','Box3','Plane','Points','LineSegments','GLTFLoader','GLTFExporter','FBXLoader'])THREE[n]=class extends O3{};
for(const k of Object.keys(THREE))if(typeof THREE[k]==='function'&&/^[A-Z]/.test(k)&&!['Vector3','Color'].includes(k))THREE[k]=loose(THREE[k]);
})();
