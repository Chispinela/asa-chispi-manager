const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const os=require('node:os');
const {Manager}=require('../src/core/manager.cjs');const countdown=require('../src/core/countdown.cjs');const schedules=require('../src/core/schedule.cjs');

function fixture(t,count=2){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'asa-countdown-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const m=new Manager(path.join(root,'manager'));let clock=Date.parse('2026-12-16T10:00:00Z');
  m.now=()=>clock;m.sleep=async ms=>{clock+=ms;};m.refreshProcesses=async()=>[];
  const sent=[],calls=[];
  m.command=async(id,text)=>{sent.push({id,at:(clock-Date.parse('2026-12-16T10:00:00Z'))/1000,text});return '';};
  for(let i=0;i<count;i++){const id='s'+i;m.state.servers.push({id,name:'Server '+i,map:'TheIsland_WP',port:7777+i*10,pid:100+i,maxPlayers:10});m.online.add(id);m.state.players[id]={p:{online:true,name:'P'}};}
  for(const name of ['stop','start','restart','install'])m[name]=async id=>{calls.push(name+':'+id);if(name==='stop')m.server(id).pid=null;if(name==='start')m.server(id).pid=999;};
  return {m,sent,calls,elapsed:()=>(clock-Date.parse('2026-12-16T10:00:00Z'))/1000};
}

test('restart warns players at 10m, 5m, 2m, 1m and 10s before restarting',async t=>{
  const {m,sent,calls,elapsed}=fixture(t,1);
  const {done}=await m.plan({ids:['s0'],action:'restart'});
  const results=await done;
  assert.deepEqual(results,{s0:'done'});
  assert.deepEqual(calls,['restart:s0']);
  assert.equal(elapsed(),600);
  const broadcasts=sent.filter(x=>x.text.startsWith('Broadcast '));
  assert.deepEqual(broadcasts.map(x=>x.at),[0,300,480,540,590,600]);
  assert.match(broadcasts[0].text,/reiniciará en 10 minutos/);
  assert.match(broadcasts[4].text,/10 segundos/);
  assert.ok(sent.some(x=>x.text.startsWith('ServerChat ')&&/1 minuto/.test(x.text)));
});

test('an empty server is restarted without waiting, unless the schedule requires the full countdown',async t=>{
  const {m,sent,calls,elapsed}=fixture(t,1);m.state.players.s0.p.online=false;
  await (await m.plan({ids:['s0'],action:'restart'})).done;
  assert.equal(elapsed(),0);assert.equal(sent.length,0);assert.deepEqual(calls,['restart:s0']);
  await (await m.plan({ids:['s0'],action:'restart',skipEmpty:false})).done;
  assert.equal(elapsed(),600);
});

test('a countdown can be cancelled and the server keeps running',async t=>{
  const {m,sent,calls}=fixture(t,1);
  const realSleep=m.sleep;let cancelled=false;
  m.sleep=async ms=>{await realSleep(ms);if(!cancelled&&m.now()-Date.parse('2026-12-16T10:00:00Z')>=200000){cancelled=true;await m.cancelCountdown('s0');}};
  const results=await (await m.plan({ids:['s0'],action:'update'})).done;
  assert.deepEqual(results,{s0:'cancelled'});
  assert.deepEqual(calls,[]);
  assert.match(sent.at(-1).text,/cancelado/);
  assert.equal(m.plans.size,0);assert.equal(m.countdowns.size,0);
});

test('bulk update warns online servers, updates one at a time and restarts only those that were running',async t=>{
  const {m,calls}=fixture(t,3);m.server('s2').pid=null;
  let concurrent=0,max=0;m.install=async id=>{concurrent++;max=Math.max(max,concurrent);await Promise.resolve();calls.push('install:'+id);concurrent--;};
  const results=await (await m.plan({ids:['s0','s1','s2'],action:'update'})).done;
  assert.deepEqual(results,{s0:'done',s1:'done',s2:'done'});
  assert.equal(max,1);
  assert.deepEqual(calls.filter(x=>x.startsWith('install')),['install:s0','install:s1','install:s2']);
  assert.deepEqual(calls.filter(x=>x.startsWith('start')).sort(),['start:s0','start:s1']);
  assert.ok(calls.indexOf('stop:s0')<calls.indexOf('install:s0'));
});

test('bulk start launches every selected server and reports individual failures',async t=>{
  const {m}=fixture(t,2);m.start=async id=>{if(id==='s1')throw Error('Install the ASA dedicated server files first.');};
  const {results}=await m.plan({ids:['s0','s1'],action:'start'});
  assert.equal(results.s0,'done');assert.match(results.s1,/Install/);
});

test('a second plan for a server with a running countdown is refused',async t=>{
  const {m}=fixture(t,1);let release;m.sleep=()=>new Promise(r=>release=r);
  await m.plan({ids:['s0'],action:'restart'});
  await assert.rejects(m.plan({ids:['s0'],action:'stop'}),/already running/);
  await new Promise(r=>setImmediate(r));assert.ok(m.countdowns.has('s0'));
  await m.cancelCountdown('s0');release();assert.deepEqual(await m.lastPlan,{s0:'cancelled'});
});

test('warning lists parse minutes and seconds; custom messages need {time}',async t=>{
  assert.deepEqual(countdown.parseWarnings('10m, 5m, 2m, 1m, 10s'),[600,300,120,60,10]);
  assert.throws(()=>countdown.parseWarnings('2h'));
  const {m}=fixture(t,0);
  await m.saveSettings({restartWarnings:'15m 5m 30s',restartMessage:'Reinicio en {time}'});
  assert.deepEqual(m.state.settings.restartWarnings,[900,300,30]);
  await assert.rejects(m.saveSettings({restartMessage:'Sin tiempo'}),/\{time\}/);
  assert.equal(countdown.message('warning',{language:'es',seconds:90,template:'Reinicio en {time}'}),'Reinicio en 1 minuto 30 segundos');
});

test('scheduled restarts start the countdown early so the server goes down on time',async t=>{
  const {m}=fixture(t,1);const planned=[];m.plan=async data=>{planned.push(data);return {done:Promise.resolve({})};};
  await m.saveSchedule({serverId:'s0',days:[0,1,2,3,4,5,6],times:['04:00'],action:'restart'});
  m.scheduleTick(new Date(2026,11,16,3,49));assert.equal(planned.length,0);
  m.scheduleTick(new Date(2026,11,16,3,50));assert.equal(planned.length,1);
  assert.equal(planned[0].action,'restart');assert.equal(planned[0].skipEmpty,false);
  m.scheduleTick(new Date(2026,11,16,3,50));assert.equal(planned.length,1);
  assert.equal(schedules.nextRun({days:[3],times:['04:00']},new Date(2026,11,16,3,0)).getHours(),4);
});

test('a backup of a running server warns players before closing it, and can be cancelled',async t=>{
  const {m,sent,elapsed}=fixture(t,1);const backed=[];
  m.backupInternal=async s=>{backed.push(s.id);return {id:'b'};};m.stopInternal=async s=>{s.pid=null;};m.startInternal=async s=>{s.pid=5;};
  await m.backup('s0','scheduled');
  assert.deepEqual(backed,['s0']);assert.equal(elapsed(),600);
  assert.match(sent.find(x=>x.text.startsWith('Broadcast')).text,/copia de seguridad en 10 minutos/);
  const realSleep=m.sleep;m.sleep=async ms=>{await realSleep(ms);if(m.countdowns.has('s0'))await m.cancelCountdown('s0');};
  await assert.rejects(m.backup('s0'),/cancelled during the countdown/);
  assert.equal(backed.length,1);assert.equal(m.jobs.size,0);
});
