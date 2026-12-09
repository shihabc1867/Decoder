// Presses every button once in the original and the updated app and compares page errors. node tests/regression.test.js <folder>
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),stub=fs.readFileSync(path.join(__dirname,'three-stub.js'));
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
const srv=http.createServer((q,s)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'Content-Type':types[path.extname(f)]||'text/plain'});s.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const url='http://127.0.0.1:'+srv.address().port+'/';
 const br=await chromium.launch(),ctx=await br.newContext({viewport:{width:430,height:900},serviceWorkers:'block'}),page=await ctx.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept(d.type()==='prompt'?d.defaultValue():undefined));
 await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(url))return r.continue();if(/three\.min\.js/.test(u))return r.fulfill({contentType:'application/javascript',body:stub});if(/\.js(\?|$)/.test(u))return r.fulfill({contentType:'application/javascript',body:''});return r.abort()});
 page.on('filechooser',()=>{});await page.goto(url);await page.waitForTimeout(600);
 const n=await page.evaluate(async()=>{const ids=[...document.querySelectorAll('button')].map(b=>b);let c=0;
  for(const b of ids){if(['pclose','mclose','lclose','clear','pnew'].includes(b.id))continue;try{b.click()}catch(e){}c++;await new Promise(r=>setTimeout(r,15));
   document.querySelectorAll('dialog[open]').forEach(d=>d.close())}return c});
 await page.waitForTimeout(300);
 console.log(JSON.stringify({buttonsPressed:n,errors:[...new Set(errors)].sort()}));await br.close();srv.close()})().catch(e=>{console.error(e);process.exit(2)});
