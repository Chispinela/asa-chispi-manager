const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const os=require('node:os');
const ini=require('../src/core/ini.cjs');const {Manager,argsFor,EXE}=require('../src/core/manager.cjs');const {maps,mapInfo,mapLabel}=require('../src/core/catalog.cjs');
function tmp(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'asa-maps-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));return root;}

test('Dragontopia is offered as a paid official map and launches as Dragontopia_WP',()=>{
  assert.ok(maps.includes('Dragontopia_WP'));
  assert.equal(mapInfo.find(m=>m.id==='Dragontopia_WP').paid,true);
  assert.equal(mapLabel('Dragontopia_WP'),'Dragontopia');
  assert.equal(mapLabel('MyCustomMap_WP'),'My Custom Map');
  const args=argsFor({map:'Dragontopia_WP',port:7777,queryPort:27015,maxPlayers:70});
  assert.equal(args[0],'Dragontopia_WP?listen');
});

test('import detects Dragontopia from an existing launch script',t=>{
  const root=tmp(t),folder=path.join(root,'server');fs.mkdirSync(path.dirname(path.join(folder,EXE)),{recursive:true});fs.writeFileSync(path.join(folder,EXE),'');
  fs.writeFileSync(path.join(folder,'start.bat'),'start ShooterGame\\Binaries\\Win64\\ArkAscendedServer.exe Dragontopia_WP?listen?SessionName=X -port=7787 -QueryPort=27025 -WinLiveMaxPlayers=20\r\n');
  const m=new Manager(path.join(root,'manager'));const info=m.inspectFolder(folder);
  assert.equal(info.map,'Dragontopia_WP');assert.equal(info.port,7787);assert.equal(info.maxPlayers,20);
});

test('automatic backups are pruned to the retention limit; manual backups are kept',async t=>{
  const root=tmp(t),m=new Manager(path.join(root,'manager'));const s={id:'srv',name:'S'};m.state.settings.backupRetention=2;
  const mk=(i,reason)=>{const file=path.join(root,`b${i}.tar`);fs.writeFileSync(file,'x');return {id:'b'+i,serverId:'srv',reason,file};};
  // newest first, as backupInternal stores them
  m.state.backups=[mk(5,'scheduled'),mk(4,'manual'),mk(3,'before-update'),mk(2,'scheduled'),mk(1,'manual'),{...mk(0,'scheduled'),serverId:'other'}];
  const removed=await m.pruneBackups(s);
  assert.deepEqual(removed.map(b=>b.id),['b2']);
  assert.deepEqual(m.state.backups.map(b=>b.id),['b5','b4','b3','b1','b0']);
  assert.ok(!fs.existsSync(path.join(root,'b2.tar')));assert.ok(fs.existsSync(path.join(root,'b1.tar')));
  m.state.settings.backupRetention=0;assert.deepEqual(await m.pruneBackups(s),[]);
  await assert.rejects(m.saveSettings({backupRetention:-1}),/0–500/);
  await m.saveSettings({backupRetention:7});assert.equal(m.state.settings.backupRetention,7);
});

test('INI saves keep only the newest dated backups',t=>{
  const root=tmp(t),file=path.join(root,'Game.ini');fs.writeFileSync(file,'[A]\r\nK=0\r\n');
  for(let i=0;i<30;i++)fs.writeFileSync(`${file}.chispi-${1000+i}-abc123.bak`,'old');
  ini.write(file,'[A]\r\nK=1\r\n');
  const baks=fs.readdirSync(root).filter(n=>n.endsWith('.bak'));
  assert.equal(baks.length,25);assert.ok(!baks.includes('Game.ini.chispi-1000-abc123.bak'));
  assert.equal(ini.get(ini.read(file).text,'A','K'),'1');
});
