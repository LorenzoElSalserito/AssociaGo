require('./lib/virtual-display.cjs').moveToVirtualDisplay();
const { _electron: electron, expect } = require('@playwright/test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const dataPath = process.env.ASSOCIAGO_STARTUP_DATA_PATH || fs.mkdtempSync(path.join(os.tmpdir(), 'associago-startup-'));
const plainFetch = require('./lib/api-token.cjs').installApiTokenFetch(dataPath);
const { signIn } = require('./lib/api-token.cjs');
const assert=require('node:assert/strict');
assert.ok(path.resolve(dataPath).startsWith(path.join(os.tmpdir(),'associago-')),'Startup tests require an isolated AssociaGo temporary folder');
let app;
(async () => {
  if(process.env.ASSOCIAGO_E2E_DB_CONFIG) fs.copyFileSync(process.env.ASSOCIAGO_E2E_DB_CONFIG,path.join(dataPath,'config.json'));
  app = await electron.launch({ args: ['--no-sandbox', path.join(__dirname, '..')], env: {...process.env, ASSOCIAGO_DATA_PATH: dataPath, ASSOCIAGO_MANAGED_BACKEND:'1'}, timeout: 90000 });
  await expect.poll(async () => {
    // The splash window closes while the main one appears: a window can vanish mid-query.
    for (const window of app.windows()) if (await window.locator('.ag-login').count().catch(() => 0)) return true;
    return false;
  }, {timeout:90000}).toBe(true);
  const renderer=app.windows().find(window=>!window.url().includes('splash'));
  await renderer.evaluate(()=>localStorage.setItem('associago_zoom','150'));
  await renderer.reload();
  await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(window=>!window.webContents.getURL().includes('splash')).webContents.getZoomFactor())).toBeCloseTo(1.5,5);
  const invalidZoom=await renderer.evaluate(async()=>{try {await window.api.setZoom(225);return false;} catch {return true;}});
  assert.equal(invalidZoom,true);
  const exposure=await renderer.evaluate(()=>({electron:typeof window.electron,ipc:typeof window.ipcRenderer,require:typeof window.require,process:typeof window.process,version:window.appRuntime?.versions?.electron}));
  assert.deepEqual({electron:exposure.electron,ipc:exposure.ipc,require:exposure.require,process:exposure.process},{electron:'undefined',ipc:'undefined',require:'undefined',process:'undefined'},'Renderer must not reach Node or raw IPC');
  assert.ok(exposure.version,'Runtime versions must be exposed for the About panel');
  const sandboxed=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().every(window=>window.webContents.getLastWebPreferences().sandbox===true));
  assert.equal(sandboxed,true,'Every window must run sandboxed');
  await renderer.evaluate(async()=>{localStorage.setItem('associago_zoom','100');await window.api.setZoom(100);});
  const config = JSON.parse(fs.readFileSync(path.join(dataPath,'config/connection.json')));
  const response = await fetch(config.healthUrl);
  if (!response.ok) throw new Error('Spawned backend is unhealthy');
  // ADR-014: the API refuses callers without the per-launch token; the token file is owner-only.
  assert.ok(config.apiToken && config.apiToken.length >= 43, 'connection.json must carry the per-launch API token');
  assert.equal((await plainFetch(`${config.apiBaseUrl}/associations`)).status, 401, 'API without token must be refused');
  assert.equal((await plainFetch(`${config.apiBaseUrl}/associations`, { headers: { 'X-AssociaGo-Token': 'wrong' } })).status, 401);
  if (process.platform !== 'win32') assert.equal(fs.statSync(path.join(dataPath,'config/connection.json')).mode & 0o077, 0, 'connection.json must be readable by its owner only');
  const rendererToken = await renderer.evaluate(async()=>Boolean((await window.api.getBackendInfo())?.apiToken));
  assert.equal(rendererToken, true, 'The app pages receive the token through the trusted IPC channel');
  if(process.env.ASSOCIAGO_STARTUP_DATA_PATH) {
    const associations=await (await fetch(`${config.apiBaseUrl}/auth/associations`)).json();
    const assoc=associations.find(row=>row.name==='Fondazione Aurora E2E');
    // Named accounts: the administrator signs in by name, in the app and for the direct API checks.
    if(assoc) await signIn(config.apiBaseUrl,assoc.id,'admin','E2e-Only-Password42!');
    await renderer.getByText('Fondazione Aurora E2E',{exact:true}).click();
    await renderer.locator('#login-username').fill('admin');
    await renderer.locator('input[type=password]').fill('E2e-Only-Password42!');await renderer.locator('button[type=submit]').click();
    await expect(renderer.locator('.jl-sidebar')).toBeVisible();
    await renderer.locator('[data-nav-id=settings]').click();await renderer.locator('.nav-link').filter({hasText:'Generale'}).click();
    await renderer.locator('#interface-zoom').selectOption('200');
    await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].webContents.getZoomFactor())).toBeCloseTo(2,5);
    assert.ok(await renderer.locator('.jl-main').evaluate(el=>el.getBoundingClientRect().right<=innerWidth+1));
    const capture=await app.evaluate(async({BrowserWindow})=>(await BrowserWindow.getAllWindows()[0].capturePage()).toPNG().toString('base64'));
    fs.writeFileSync(path.join(dataPath,'zoom-200-native.png'),Buffer.from(capture,'base64'));
    await renderer.locator('#interface-zoom').selectOption('100');

    assert.ok(assoc,'Data was not preserved across restart');
    const members=await (await fetch(`${config.apiBaseUrl}/v1/memberships/association/${assoc.id}`)).json();
    assert.equal(members.length,3);
    const request=async (endpoint,body,method=body?'POST':'GET')=>{
      const res=await fetch(config.apiBaseUrl+endpoint,{method,headers:{'Content-Type':'application/json','X-Association-Id':String(assoc.id)},body:body?JSON.stringify(body):undefined});
      assert.ok(res.ok,`${method} ${endpoint}: ${res.status} ${await res.clone().text()}`);
      const text=await res.text();return text?JSON.parse(text):null;
    };
    const bytes=fs.readFileSync(path.join(__dirname,'../src/renderer/src/assets/brand-mark.png'));
    const upload=async endpoint=>{const form=new FormData();form.append('file',new Blob([bytes],{type:'image/png'}),'brand.png');const res=await fetch(config.apiBaseUrl+endpoint,{method:'POST',body:form});assert.ok(res.ok,await res.text());};
    await upload(`/associations/${assoc.id}/logo`);
    assert.deepEqual(Buffer.from(await (await fetch(`${config.apiBaseUrl}/associations/${assoc.id}/logo`)).arrayBuffer()),bytes);
    const signature=await request('/v1/signatures',{associationId:assoc.id,signerRole:'PRESIDENT',signerName:'Èlisa D’Amico',signerTitle:'Presidente'});
    await upload(`/v1/signatures/${signature.id}/image`);
    assert.deepEqual(Buffer.from(await (await fetch(`${config.apiBaseUrl}/v1/signatures/${signature.id}/image`)).arrayBuffer()),bytes);
    const exportedMembers=await request(`/v1/data/members/export?associationId=${assoc.id}&format=json`);
    fs.writeFileSync(path.join(dataPath,'verified-members.json'),JSON.stringify(exportedMembers,null,2));
    for(const transaction of await request('/v1/finance/transactions')) if(transaction.description==='Precisione decimale') await request(`/v1/finance/transactions/${transaction.id}`,null,'DELETE');
    const first=await request('/v1/finance/transactions',{associationId:assoc.id,type:'INCOME',date:'2026-10-16',amount:'0.10',description:'Precisione decimale'});
    const second=await request('/v1/finance/transactions',{associationId:assoc.id,type:'INCOME',date:'2026-10-16',amount:'0.20',description:'Precisione decimale'});
    const dashboard=await request('/v1/dashboard/stats');assert.equal(dashboard.treasury.balance,0.30);
    await request(`/v1/finance/transactions/${first.id}`,null,'DELETE');await request(`/v1/finance/transactions/${second.id}`,null,'DELETE');
    // A create never overwrites: an id in the body of a POST is ignored, so an existing record cannot be taken over.
    const stamp=Date.now();
    const original=await request('/v1/coupons',{associationId:assoc.id,code:`ORIG${stamp}`,discountType:'FIXED_AMOUNT',discountValue:'1.00'});
    const attempt=await request('/v1/coupons',{id:original.id,associationId:assoc.id,code:`TAKE${stamp}`,discountType:'FIXED_AMOUNT',discountValue:'9.00'});
    assert.notEqual(attempt.id,original.id,'A POST with an existing id overwrote that record');
    assert.equal((await request(`/v1/coupons/${original.id}`)).code,`ORIG${stamp}`);
    await request(`/v1/coupons/${original.id}`,null,'DELETE');await request(`/v1/coupons/${attempt.id}`,null,'DELETE');
    await request(`/v1/fiscal/invoice-check?associationId=${assoc.id}&year=2026&userId=${members[0].user.id}`,{});
    if(process.env.ASSOCIAGO_CROSS_DB_JSON) {
      const source=JSON.parse(fs.readFileSync(process.env.ASSOCIAGO_CROSS_DB_JSON));
      const target=await request('/associations/setup',{name:'Interoperabilità',slug:'cross-'+Date.now(),email:'cross@example.invalid',password:'E2e-Cross42!',type:'APS',adminName:'Interoperabilità',adminUsername:'admin'});
      await signIn(config.apiBaseUrl,target.id,'admin','E2e-Cross42!');
      const form=new FormData();form.append('file',new Blob([JSON.stringify(source)],{type:'application/json'}),'cross.json');
      const response=await fetch(`${config.apiBaseUrl}/v1/data/members/import?associationId=${target.id}`,{method:'POST',body:form,headers:{'X-Association-Id':String(target.id)}});assert.ok(response.ok,await response.clone().text());assert.equal((await response.json()).importedRows,3);
      const exported=await request(`/v1/data/members/export?associationId=${target.id}&format=json`);
      const sort=rows=>rows.sort((a,b)=>a.email.localeCompare(b.email));assert.deepEqual(sort(exported.rows),sort(source.rows));
    }
    console.log('PASS persistence, binary assets, decimal accounting, invoice checks, data interoperability');
  }
  // Named accounts: a restore acts for a signed-in administrator; a fresh data folder gets one first,
  // and the window shares that session with the main process as the app does after signing in.
  if(!process.env.ASSOCIAGO_STARTUP_DATA_PATH) {
    const own=await (await fetch(`${config.apiBaseUrl}/associations/setup`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Avvio E2E',slug:'avvio-e2e',email:'avvio@example.invalid',password:'Startup-Only-42!',type:'APS',adminName:'Avvio E2E',adminUsername:'admin'})})).json();
    const session=await signIn(config.apiBaseUrl,own.id,'admin','Startup-Only-42!');
    await renderer.evaluate(token=>window.api.setSession(token),session.sessionToken);
  }
  // B-10: verified restore through the real main process (dialog stubbed, local database only).
  let latest=config;
  const local=(await (await fetch(`${config.apiBaseUrl}/v1/database`)).json()).activeType!=='mariadb';
  if(local) {
    const chooseFile=file=>app.evaluate(({dialog},chosen)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[chosen]});},file);
    const notADatabase=path.join(dataPath,'..',`associago-not-db-${Date.now()}.db`);fs.writeFileSync(notADatabase,'hello');
    await chooseFile(notADatabase);
    const refused=await renderer.evaluate(()=>window.api.restoreChoose());
    assert.equal(refused.ok,false);assert.ok(refused.message&&!/HTTP/.test(refused.message),`Refusal must be a readable message: ${refused.message}`);
    fs.rmSync(notADatabase);
    const backup=(await (await fetch(`${config.apiBaseUrl}/v1/backup/create`,{method:'POST'})).json()).path;
    const outside=path.join(dataPath,'..',`associago-restore-source-${Date.now()}.db`);fs.copyFileSync(backup,outside);
    await chooseFile(outside);
    const staged=await renderer.evaluate(()=>window.api.restoreChoose());
    assert.equal(staged.ok,true,staged.message);assert.ok(Number(staged.check.schemaVersion)>=46);
    const applied=await renderer.evaluate(()=>window.api.restoreApply());
    assert.deepEqual({ok:applied.ok,rolledBack:applied.rolledBack},{ok:true,rolledBack:false},applied.message);
    latest=JSON.parse(fs.readFileSync(path.join(dataPath,'config/connection.json')));
    assert.ok((await fetch(latest.healthUrl)).ok,'Backend must be healthy after the restore');
    assert.ok(fs.readdirSync(path.join(dataPath,'backups')).some(name=>name.startsWith('pre-restore_')),'A copy of the previous data must exist');
    await expect.poll(()=>fs.existsSync(path.join(dataPath,'config/restore-done.json')),{timeout:30000}).toBe(false);
    assert.deepEqual(fs.readdirSync(dataPath).filter(name=>name.startsWith('restore-staging-')),[]);
    fs.rmSync(outside);
    console.log('PASS verified restore: refused non-database, checked, swapped with backend stopped, restarted, audited');
  }
  const database=await (await fetch(`${latest.apiBaseUrl}/v1/database`)).json();
  // B-35 (TRD-ARC-052/053/054): ordered stop on quit, no orphan after a crash of the main process.
  let lifecycle='skipped on Windows';
  if(process.platform!=='win32') {
    const {execFileSync}=require('node:child_process');
    const backendPids=()=>{try {return execFileSync('pgrep',['-f','--',`-Dassociago.data.path=${dataPath}`],{encoding:'utf8',env:{...process.env,LC_ALL:'C'}}).trim().split('\n').filter(Boolean).map(Number);} catch {return [];}};
    const commandLine=pid=>fs.readFileSync(`/proc/${pid}/cmdline`,'utf8').split('\0');
    const [first]=backendPids();
    assert.ok(first,'The managed backend must be running');
    const args=commandLine(first);
    assert.ok(args.some(arg=>/^-Xmx\d+[mg]$/.test(arg)),'The backend must start with a heap cap (-Xmx)');
    assert.ok(args.includes(`-Dassociago.parent-pid=${app.process().pid}`),'The backend must watch the app process');
    await app.close();app=null;
    await expect.poll(backendPids,{timeout:20000,message:'Quitting the app must stop the backend'}).toEqual([]);
    const logs=fs.readdirSync(path.join(dataPath,'logs'),{withFileTypes:true}).filter(entry=>entry.isFile()&&entry.name.startsWith('electron-main-')).map(entry=>fs.readFileSync(path.join(dataPath,'logs',entry.name),'utf8')).join('\n');
    assert.match(logs,/Backend stopped \(requested\)/,'Quit must use the ordered stop request, not a kill');
    app = await electron.launch({ args: ['--no-sandbox', path.join(__dirname, '..')], env: {...process.env, ASSOCIAGO_DATA_PATH: dataPath, ASSOCIAGO_MANAGED_BACKEND:'1'}, timeout: 90000 });
    await expect.poll(backendPids,{timeout:90000}).toHaveLength(1);
    await expect.poll(async()=>{
      try {return (await fetch(JSON.parse(fs.readFileSync(path.join(dataPath,'config/connection.json'))).healthUrl)).ok;} catch {return false;}
    },{timeout:90000}).toBe(true);
    app.process().kill('SIGKILL');app=null;
    await expect.poll(backendPids,{timeout:30000,message:'After a crash of the app the backend must not stay behind'}).toEqual([]);
    lifecycle='ordered stop on quit, no orphan after SIGKILL of the main process, heap capped';
    console.log(`PASS ${lifecycle}`);
  }
  const result={result:'PASS', scenario:'Managed backend startup, native zoom, verified restore, backend lifecycle and available persistence checks', database:database.activeType, dataPath, port:latest.port, lifecycle, crossDatabaseImport:!!process.env.ASSOCIAGO_CROSS_DB_JSON};
  fs.mkdirSync(path.join(__dirname,'../test-results'),{recursive:true});
  fs.writeFileSync(path.join(__dirname,`../test-results/startup-${database.activeType}.json`),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
})().catch(error => {console.error(error);process.exitCode=1;}).finally(async()=>{if(app) await app.close();});
