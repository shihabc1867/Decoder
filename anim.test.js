// Node tests for anim.js: run with  node tests/anim.test.js
const A=require('../anim.js');let pass=0,fail=0;
const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
const near=(a,b,m,e=1e-9)=>ok(Math.abs(a-b)<e,m+' ('+a+' vs '+b+')');
const nearA=(a,b,m)=>a.forEach((v,i)=>near(v,b[i],m+'['+i+']'));
const key=(t,x,y,extra)=>Object.assign({t,p:[x,y,0],r:[0,0,0],s:[1,1,1],c:'#ff0000',o:1,ro:.5},extra||{});

// --- sampling and curves
const base=[key(0,0,0),key(2,10,0)];
nearA(A.blend(base,1).p,[5,0,0],'smooth midpoint');
nearA(A.blend(base,-1).p,[0,0,0],'before first key');nearA(A.blend(base,9).p,[10,0,0],'after last key');
base[0].e='linear';nearA(A.blend(base,.5).p,[2.5,0,0],'linear');
base[0].e='step';nearA(A.blend(base,1.9).p,[0,0,0],'step holds');
base[0].e='bezier';base[0].bz=[.4,0,.2,1];const bz=A.blend(base,1).p[0];ok(bz>5&&bz<10,'bezier ease-out shape '+bz);
base[0].e='in';near(A.blend(base,1).p[0],2.5,'ease in');
base[0].e='out';near(A.blend(base,1).p[0],7.5,'ease out');
delete base[0].e;delete base[0].bz;

// --- colour and numeric channels
const c1=[key(0,0,0,{c:'#000000',o:0}),key(1,0,0,{c:'#ffffff',o:1})];
const bl=A.blend(c1,.5);ok(bl.c==='#808080'||bl.c==='#7f7f7f','colour lerp '+bl.c);near(bl.o,.5,'opacity lerp');
ok(A.blend([key(0,0,0,{c:'red'}),key(1,0,0,{c:'blue'})],.2).c==='red','non-hex colour does not crash');

// --- layers: override
const lk={L1:[key(0,0,5),key(2,10,5)]};
const L1={id:'L1',name:'O',wt:.5,mode:'override',mute:false};
nearA(A.compose(base,[L1],lk,1).p,[5,2.5,0],'override half weight');
L1.wt=1;nearA(A.compose(base,[L1],lk,1).p,[5,5,0],'override full weight');
L1.mute=true;nearA(A.compose(base,[L1],lk,1).p,[5,0,0],'muted layer ignored');
L1.mute=false;L1.wt=0;nearA(A.compose(base,[L1],lk,1).p,[5,0,0],'weight 0 ignored');
// --- layers: additive
const lkA={L2:[key(0,0,0),key(2,0,4)]};const L2={id:'L2',name:'A',wt:.5,mode:'add',mute:false};
nearA(A.compose(base,[L2],lkA,1).p,[5,1,0],'additive half weight');
L2.wt=2;nearA(A.compose(base,[L2],lkA,2).p,[10,8,0],'additive weight 2');
L2.wt=.5;
// --- stack order and upTo
const stack=[L1,L2],both={L1:lk.L1,L2:lkA.L2};L1.wt=1;
nearA(A.compose(base,stack,both,1).p,[5,5+1,0],'override then add');
nearA(A.compose(base,stack,both,1,0).p,[5,5,0],'upTo first layer');
nearA(A.compose(base,stack,both,1,-1).p,[5,0,0],'upTo base only');
ok(A.compose(base,[],{},1).p[0]===5,'no layers');
ok(A.compose(base,[L1],undefined,1).p[0]===5,'missing lk');

// --- keying on a layer reproduces what the user posed (round trip), any weight, any layer position
function roundTrip(layers,lkm,idx,t,userDelta){
 const B=base,L=layers[idx];
 const below=A.compose(B,layers,lkm,t,idx-1),through=A.compose(B,layers,lkm,t,idx),full=A.compose(B,layers,lkm,t);
 const disp=JSON.parse(JSON.stringify(full));disp.p=disp.p.map((v,i)=>v+userDelta[i]);disp.c='#00ff00';
 const kk=A.solveKey(below,A.retarget(through,full,disp),L);
 lkm[L.id]=(lkm[L.id]||[]);A.setKey(lkm[L.id],t,kk,24);
 return{after:A.compose(B,layers,lkm,t),disp}}
for(const mode of['override','add'])for(const wt of[.25,.5,1,1.5]){
 if(mode==='override'&&wt>1)continue;
 const Ls=[{id:'LA',name:'x',wt:1,mode:'add',mute:false},{id:'LB',name:'y',wt:wt,mode,mute:false},{id:'LC',name:'z',wt:1,mode:'add',mute:false}];
 const m={LA:[key(0,1,1),key(2,2,0)],LC:[key(0,0,0),key(2,3,3)]};
 const r=roundTrip(Ls,m,1,1,[2,-1,.5]);
 nearA(r.after.p,r.disp.p,mode+' round trip wt '+wt+' position');
 if(mode==='override')ok(m.LB[0].c==='#00ff00','override layer stores colour');
}
// re-keying the same time replaces, not duplicates; keeps curve type
const ks=[key(0,0,0)];ks[0].e='linear';A.setKey(ks,0,key(0,3,3),24);ok(ks.length===1&&ks[0].p[0]===3&&ks[0].e==='linear','setKey replaces and keeps curve');
A.setKey(ks,1,key(1,1,1),24);A.setKey(ks,.5,key(.5,1,1),24);ok(ks.map(k=>k.t).join()==='0,0.5,1','keys stay sorted');
ok(A.delKey(ks,.5,24)&&ks.length===2&&!A.delKey(ks,.7,24),'delKey');

// --- light power and material channels pass through layers
const lp=[key(0,0,0,{w:1}),key(1,0,0,{w:3})];near(A.compose(lp,[],{},.5).w,2,'light power lerp');
const lpa={L:[key(0,0,0,{w:0,o:0}),key(1,0,0,{w:2,o:0})]};
near(A.compose(lp,[{id:'L',wt:1,mode:'add',mute:false}],lpa,1).w,5,'additive light power');

// --- markers
const ms=[{t:1,name:'a'},{t:2,name:'b'},{t:4,name:'c'}],e=.5/24;
ok(A.nextMarker(ms,0,e).name==='a'&&A.nextMarker(ms,1,e).name==='b'&&A.nextMarker(ms,4,e)===undefined,'next marker');
ok(A.prevMarker(ms,4,e).name==='b'&&A.prevMarker(ms,1,e)===undefined&&A.prevMarker(ms,5,e).name==='c','prev marker');
ok(JSON.stringify(A.rangeAround(ms,3,e))==='[2,4]','range between markers');
ok(JSON.stringify(A.rangeAround(ms,2,e))==='[2,4]','range when on a marker');
ok(A.rangeAround(ms,.5,e)===null&&A.rangeAround(ms,4.5,e)===null,'range needs both sides');
console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0);
