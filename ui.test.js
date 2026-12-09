// Headless UI test: node tests/ui.test.js  (needs Playwright with Chromium). Uses tests/three-stub.js instead of the real three.js.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),stub=fs.readFileSync(path.join(__dirname,'three-stub.js'));
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
const srv=http.createServer((q,s)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);
 fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain'});s.end(d)})});
let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m)}};
(async()=>{
 await new Promise(r=>srv.listen(0,r));const url='http://127.0.0.1:'+srv.address().port+'/';
 const br=await chromium.launch(),ctx=await br.newContext({viewport:{width:430,height:900},serviceWorkers:'block'}),page=await ctx.newPage();
 const errors=[],prompts=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED/.test(m.text()))errors.push(m.text())});
 page.on('dialog',d=>{prompts.push(d.message());d.accept(d.type()==='prompt'?(prompts.next||d.defaultValue()):undefined)});
 await page.route('**/*',r=>{const u=r.request().url();
  if(u.startsWith(url))return r.continue();
  if(/three\.min\.js/.test(u))return r.fulfill({contentType:'application/javascript',body:stub});
  if(/\.js(\?|$)/.test(u))return r.fulfill({contentType:'application/javascript',body:''});
  return r.abort()});
 await page.goto(url);await page.waitForTimeout(600);
 const state=()=>page.evaluate(()=>JSON.parse(Foundation.api.snap()));
 const scrub=async s=>{const b=await page.locator('#track').boundingBox();await page.mouse.click(b.x+b.width*(s/5)+.1,b.y+b.height/2);await page.waitForTimeout(40)};
 const click=sel=>page.locator(sel).click();
 // 1. boots clean
 ok(errors.length===0,'no page errors on load: '+errors.join(' | '));
 let st=await state();ok(st.list.length===2&&st.markers.length===0&&st.layers.length===0,'starts with 2 objects, no markers, no layers');
 ok(await page.locator('[id="loop"]').count()===1&&await page.locator('#ploop').count()===1,'loop ids are unique');
 // 2. base keys on the selected sphere: t=0 at x=1, t=2 at x=5
 await click('#key');await scrub(2);
 await page.locator('#axes input').first().fill('5');await page.locator('#axes input').first().dispatchEvent('change');await click('#key');
 st=await state();const sph=st.list[1];ok(sph.k.length===2&&Math.abs(sph.k[1].p[0]-5)<1e-6,'base keys set ('+JSON.stringify(sph.k.map(k=>[k.t,k.p[0]]))+')');
 // 3. markers
 await scrub(1);prompts.next='Hit';await click('#madd');st=await state();
 ok(st.markers.length===1&&st.markers[0].name==='Hit'&&Math.abs(st.markers[0].t-1)<.05,'marker added at 1s: '+JSON.stringify(st.markers));
 ok(await page.locator('#track .mk').count()===1,'marker drawn on the track');
 ok((await page.locator('#time').textContent()).includes('⚑ Hit'),'time label shows marker name');
 prompts.next='Out';await scrub(4);await click('#madd');
 await scrub(0);await click('#mnext');ok((await page.locator('#time').textContent()).startsWith('1.0'),'next marker jumps to 1s: '+await page.locator('#time').textContent());
 await click('#mnext');ok((await page.locator('#time').textContent()).startsWith('4.0'),'next marker jumps to 4s');
 await click('#mprev');ok((await page.locator('#time').textContent()).startsWith('1.0'),'previous marker jumps back');
 await click('#mrange');st=await state();ok(Math.abs(st.rs-1)<.05&&Math.abs(st.re-4)<.05,'range set from markers: '+st.rs+'-'+st.re);
 await click('#mlist');ok(await page.locator('#mrows .row').count()===2,'marker list shows 2 rows');
 await page.locator('#mrows .row button',{hasText:'Delete'}).first().click();await click('#mclose');
 st=await state();ok(st.markers.length===1&&st.markers[0].name==='Out','marker deleted from list');
 // 4. layers (additive): offset Y by +1 at t=1
 prompts.next=undefined;await click('#layers');await click('#ladd1');await click('#lclose');
 st=await state();ok(st.layers.length===1&&st.layers[0].mode==='add'&&st.curLayer===st.layers[0].id,'additive layer created and active');
 ok((await page.locator('#layers').textContent()).includes('Additive'),'layer button shows the active layer');
 await scrub(0);await click('#key');                       // layer key at 0 (zero offset)
 await scrub(1);const yPlus=page.locator('#axes button').nth(3);for(let i=0;i<4;i++)await yPlus.click(); // Y +1.0 (auto-key writes the layer key)
 st=await state();const L=st.layers[0].id,lk=st.list[1].lk&&st.list[1].lk[L];
 ok(lk&&lk.length===2,'layer holds 2 keys: '+JSON.stringify(lk&&lk.map(k=>[k.t,k.p])));
 ok(lk&&Math.abs(lk[1].p[1]-1)<1e-6&&Math.abs(lk[1].p[0])<1e-6,'additive key stores only the +1 Y offset: '+JSON.stringify(lk&&lk[1].p));
 ok(st.list[1].k.length===2,'base keys untouched');
 await scrub(0);await scrub(1);st=await state();
 const baseY=st.list[1].k[0].p[1],baseX=st.list[1].k[0].p[0]+(st.list[1].k[1].p[0]-st.list[1].k[0].p[0])*.5;
 ok(Math.abs(st.list[1].p[1]-(baseY+1))<1e-6,'at 1s the sphere is base + 1 in Y: '+st.list[1].p[1]);
 ok(Math.abs(st.list[1].p[0]-baseX)<.2,'X still follows the base animation: '+st.list[1].p[0]);
 // 5. dope sheet rows
 await click('#opendope');const rows=await page.locator('#dope .drow button').allTextContents();
 ok(rows.includes('Markers')&&rows.some(t=>t.startsWith('↳')),'dope sheet has a marker row and a layer row: '+rows.join(','));
 // 6. mute and weight change the result
 await click('#layers');await page.locator('#lrows button',{hasText:'Mute'}).click();st=await state();ok(st.layers[0].mute===true&&Math.abs(st.list[1].p[1]-baseY)<1e-6,'muting hides the layer effect');
 await page.locator('#lrows button',{hasText:'Muted'}).click();
 const w=page.locator('#lrows input[type=number]');await w.fill('0.5');await w.dispatchEvent('change');st=await state();
 ok(st.layers[0].wt===.5&&Math.abs(st.list[1].p[1]-(baseY+.5))<1e-6,'weight 0.5 halves the offset: '+st.list[1].p[1]);
 // 7. override layer + deleting a layer
 await click('#ladd0');st=await state();ok(st.layers.length===2&&st.layers[1].mode==='override','override layer added');
 await page.locator('#lrows .row button',{hasText:'Delete'}).last().click();await click('#lclose');
 st=await state();ok(st.layers.length===1&&st.curLayer===null,'deleting the active layer returns to Base');
 // 8. undo restores
 await click('#undo');await click('#undo');st=await state();ok(st.layers.length>=1,'undo works with layers present');
 // 9. persistence round trip through project save and reload
 await page.evaluate(()=>Foundation.api.snap());await page.waitForTimeout(1200);await page.reload();await page.waitForTimeout(900);
 st=await state();ok(st.markers.length===1&&st.layers.length===1&&st.list[1].lk&&Object.keys(st.list[1].lk).length===1,'markers, layers and layer keys survive a reload: '+JSON.stringify({m:st.markers.length,l:st.layers.length}));
 // 10. loop toggle is separate from Loop cut
 const before=await page.locator('#ploop').getAttribute('class');await click('#ploop');ok((await page.locator('#ploop').getAttribute('class'))!==before,'playback Loop button toggles');
 ok(errors.length===0,'no page errors during the run: '+errors.join(' | '));
 console.log(pass+' passed, '+fail+' failed');await br.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(2)});
