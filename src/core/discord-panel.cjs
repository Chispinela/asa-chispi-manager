const {isIP,isIPv4}=require('node:net');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const {mapLabel}=require('./catalog.cjs');

const schedules=require('./schedule.cjs');

const ASSETS={thumbnail:'icon-256.png',image:'discord-banner.png'};
const FULL=['thumbnail','image'],THUMB=['thumbnail'];

const words={
  en:{backupSoon:'Backup',title:'Server status',online:'Online',offline:'Offline',starting:'Starting or no response',players:'Players',empty:'Nobody connected',noAddress:'Address unavailable',version:'Version',noServers:'No servers configured',status:'Status',active:'Active since',connect:'Connect',connected:'Connected players',updated:'Live updates',updating:'Updating',restarting:'Restarting',stopping:'Shutting down',backup:'Backing up',cluster:'Cluster',next:'Next scheduled',restart:'Restart',update:'Update',stop:'Shutdown',in:'in',mods:'Mods',summary:'{online}/{total} servers online · {players} players connected',total:'Total players'},
  es:{backupSoon:'Copia de seguridad',title:'Estado de los servidores',online:'En línea',offline:'Apagado',starting:'Iniciando o sin respuesta',players:'Jugadores',empty:'Nadie conectado',noAddress:'Dirección no disponible',version:'Versión',noServers:'No hay servidores configurados',status:'Estado',active:'Activo desde',connect:'Dirección de conexión',connected:'Jugadores conectados',updated:'Actualización automática',updating:'Actualizando',restarting:'Reiniciando',stopping:'Apagándose',backup:'Haciendo copia de seguridad',cluster:'Clúster',next:'Próximo programado',restart:'Reinicio',update:'Actualización',stop:'Apagado',in:'en',mods:'Mods',summary:'{online}/{total} servidores en línea · {players} jugadores conectados',total:'Jugadores totales'},
  pt:{backupSoon:'Cópia de segurança',title:'Estado dos servidores',online:'Online',offline:'Desligado',starting:'A iniciar ou sem resposta',players:'Jogadores',empty:'Ninguém ligado',noAddress:'Endereço indisponível',version:'Versão',noServers:'Nenhum servidor configurado',status:'Estado',active:'Ativo desde',connect:'Endereço de ligação',connected:'Jogadores ligados',updated:'Atualização automática',updating:'A atualizar',restarting:'A reiniciar',stopping:'A desligar',backup:'A criar cópia de segurança',cluster:'Cluster',next:'Próximo agendado',restart:'Reinício',update:'Atualização',stop:'Encerramento',in:'dentro de',mods:'Mods',summary:'{online}/{total} servidores online · {players} jogadores ligados',total:'Total de jogadores'},
  ru:{backupSoon:'Резервная копия',title:'Состояние серверов',online:'В сети',offline:'Выключен',starting:'Запускается или не отвечает',players:'Игроки',empty:'Никого нет в сети',noAddress:'Адрес недоступен',version:'Версия',noServers:'Нет настроенных серверов',status:'Статус',active:'Запущен с',connect:'Адрес подключения',connected:'Подключённые игроки',updated:'Автоматическое обновление',updating:'Обновляется',restarting:'Перезапускается',stopping:'Выключается',backup:'Резервное копирование',cluster:'Кластер',next:'Следующее по расписанию',restart:'Перезапуск',update:'Обновление',stop:'Выключение',in:'через',mods:'Моды',summary:'Серверов в сети: {online}/{total} · игроков: {players}',total:'Всего игроков'},
  zh:{backupSoon:'备份',title:'服务器状态',online:'在线',offline:'离线',starting:'启动中或无响应',players:'玩家',empty:'无人在线',noAddress:'地址不可用',version:'版本',noServers:'未配置服务器',status:'状态',active:'启动时间',connect:'连接地址',connected:'在线玩家',updated:'自动更新',updating:'正在更新',restarting:'正在重启',stopping:'正在关闭',backup:'正在备份',cluster:'集群',next:'下次计划',restart:'重启',update:'更新',stop:'关闭',in:'',mods:'模组',summary:'{online}/{total} 台服务器在线 · {players} 名玩家在线',total:'玩家总数'},
  ja:{backupSoon:'バックアップ',title:'サーバーの状態',online:'オンライン',offline:'停止中',starting:'起動中または応答なし',players:'プレイヤー',empty:'接続中のプレイヤーなし',noAddress:'アドレス取得不可',version:'バージョン',noServers:'サーバー未設定',status:'状態',active:'稼働開始',connect:'接続先',connected:'接続中のプレイヤー',updated:'自動更新',updating:'更新中',restarting:'再起動中',stopping:'停止処理中',backup:'バックアップ中',cluster:'クラスター',next:'次の予定',restart:'再起動',update:'更新',stop:'停止',in:'',mods:'MOD',summary:'オンライン {online}/{total} 台 · プレイヤー {players} 人',total:'プレイヤー合計'}
};

const COLORS={online:0x2dc98a,countdown:0xf5c542,starting:0xe5a53e,busy:0x4f8ff7,offline:0xdf405a,summary:0x9260df};

function validPanelHost(value){
  return value.length<=253&&(isIP(value)||value.split('.').every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label)));
}

function display(value,length=100){
  return String(value).replace(/[\r\n\t]/g,' ').slice(0,length).replace(/[\\`*_~|<>\[\]]/g,'\\$&');
}

const stamp=(value,style='R')=>{const ms=value instanceof Date?value.getTime():Date.parse(value);return Number.isFinite(ms)?`<t:${Math.floor(ms/1000)}:${style}>`:'—';};

function bar(count,max){
  if(!max)return '';
  const filled=Math.min(10,Math.round(count/max*10));
  return '▰'.repeat(filled)+'▱'.repeat(10-filled);
}

function rosterFields(roster,label){
  const fields=[];
  let names='';
  for(const player of roster){
    const name=display(player.characterName||player.name||'—');
    const next=names?names+' · '+name:name;
    if(next.length>950){
      fields.push({name:label,value:names});
      names=name;
    }else names=next;
  }
  if(names)fields.push({name:label,value:names});
  return fields;
}

// Everything the panel shows about one server, computed once per update.
function describe(manager,server,host,w,now){
  const job=manager.jobs.get(server.id),plan=manager.plans?.get(server.id),timer=manager.countdowns?.get(server.id);
  const ready=Boolean(server.pid&&manager.online.has(server.id)&&!job);
  const roster=ready?Object.values(manager.state.players[server.id]||{}).filter(p=>p.online):[];
  let kind,text;
  if(job==='updating'||(!server.pid&&['queued','updating'].includes(plan?.phase))){kind='busy';text='🔵 '+w.updating;}
  else if(job==='backup'){kind='busy';text='💾 '+w.backup;}
  else if(job==='restarting'){kind='starting';text='🔄 '+w.restarting;}
  else if(job==='stopping'||plan?.phase==='stopping'){kind='starting';text='🟠 '+w.stopping;}
  else if(ready&&timer){kind='countdown';text=`⏳ ${(timer.action==='backup'?w.backupSoon:w[timer.action])||w.restart} ${w.in} ${stamp(new Date(timer.endsAt))}`.replace('  ',' ');}
  else if(ready){kind='online';text='🟢 '+w.online;}
  else if(server.pid||job==='starting'){kind='starting';text='🟡 '+w.starting;}
  else{kind='offline';text='🔴 '+w.offline;}
  const address=host?`${isIP(host)===6?'['+host+']':host}:${server.port}`:'';
  let next=null;
  for(const schedule of manager.state.schedules||[]){
    if(schedule.serverId!==server.id||!['restart','update'].includes(schedule.action))continue;
    const at=schedules.nextRun(schedule,new Date(now));
    if(at&&(!next||at<next.at))next={at,action:schedule.action};
  }
  return {server,ready,roster,kind,text,address,next,cluster:(manager.state.clusters||[]).find(c=>c.id===server.clusterId),gameVersion:manager.version(server).gameVersion};
}

function serverCard(info,w,footer,media){
  const {server,ready,roster}=info;
  const started=server.pid?Date.parse(server.startedAt):NaN;
  const count=server.pid&&!ready?'—':roster.length;
  const fields=[
    {name:w.status,value:info.text,inline:true},
    {name:w.players,value:`\`${count}/${server.maxPlayers}\``+(ready?'\n'+bar(roster.length,server.maxPlayers):''),inline:true},
    {name:w.version,value:info.gameVersion?`\`${info.gameVersion}\``:'—',inline:true},
    {name:w.active,value:Number.isFinite(started)?stamp(new Date(started)):'—',inline:true},
    {name:w.connect,value:info.address?`\`${info.address}\``:w.noAddress,inline:true}
  ];
  if(info.cluster)fields.push({name:w.cluster,value:display(info.cluster.name,100),inline:true});
  if(server.mods?.length)fields.push({name:w.mods,value:String(server.mods.length),inline:true});
  if(info.next)fields.push({name:w.next,value:`${w[info.next.action]} · ${stamp(info.next.at,'f')} (${stamp(info.next.at)})`,inline:true});
  const names=rosterFields(roster,w.connected);
  if(ready&&!names.length)names.push({name:w.connected,value:w.empty});
  const base={title:display(server.name,120),description:display(mapLabel(server.map)),color:COLORS[info.kind],footer};
  const cards=[{embed:{...base,fields:[...fields,...names.slice(0,5)]},media}];
  for(let index=5;index<names.length;index+=5){
    cards.push({embed:{...base,title:base.title+' · '+(Math.floor(index/5)+1),fields:names.slice(index,index+5)},media:[]});
  }
  return cards;
}

function summaryLine(list,w){
  const online=list.filter(i=>i.ready).length,players=list.reduce((n,i)=>n+i.roster.length,0);
  return w.summary.replace('{online}',online).replace('{total}',list.length).replace('{players}',players);
}

function compactField(info,w){
  const {server,ready,roster}=info;
  const parts=[info.text,`👥 \`${server.pid&&!ready?'—':roster.length}/${server.maxPlayers}\``];
  if(info.address)parts.push(`\`${info.address}\``);
  if(info.gameVersion)parts.push('v'+display(info.gameVersion,20));
  let value=parts.join(' · ');
  if(info.next)value+=`\n${w.next}: ${w[info.next.action]} ${stamp(info.next.at)}`;
  if(roster.length){
    const names=roster.map(p=>display(p.characterName||p.name||'—',40)).join(', ');
    value+='\n'+(names.length>700?names.slice(0,700)+'…':names);
  }
  return {name:display(`${server.name} · ${mapLabel(server.map)}`,250),value:value.slice(0,1024)};
}

function renderCards(manager,host,language,mode='cards',now=Date.now()){
  const w=words[language]||words.en;
  const footer={text:'ASA Chispi Manager · '+w.updated};
  if(!manager.state.servers.length)return [{embed:{title:w.title,description:w.noServers,color:COLORS.summary,footer},media:FULL}];
  const list=manager.state.servers.map(server=>describe(manager,server,host,w,now));
  if(mode==='compact'){
    const cards=[];
    for(let index=0;index<list.length;index+=10){
      const fields=list.slice(index,index+10).map(info=>compactField(info,w));
      cards.push({embed:{title:w.title+(index?' · '+(index/10+1):''),description:index?'':summaryLine(list,w),color:list.some(i=>i.ready)?COLORS.online:COLORS.summary,fields,footer},media:index?[]:FULL});
    }
    return cards;
  }
  if(list.length===1)return serverCard(list[0],w,footer,FULL);
  const summary={embed:{title:w.title,description:summaryLine(list,w),color:COLORS.summary,footer,fields:list.slice(0,25).map(info=>({name:display(info.server.name,120),value:`${info.text} · 👥 ${info.server.pid&&!info.ready?'—':info.roster.length}/${info.server.maxPlayers}`,inline:true}))},media:FULL};
  return [summary,...list.flatMap(info=>serverCard(info,w,footer,THUMB))];
}

class DiscordPanel{
  constructor(manager){
    this.manager=manager;
    this.status={};
    this.media=new Map();
  }

  async publicHost(settings,now){
    if(settings.discordPanelAddress)return settings.discordPanelAddress;
    if(!settings.discordPanelAutoIp)return '';
    if(this.ip&&now<this.ip.expires)return this.ip.value;
    try{
      const response=await fetch('https://1.1.1.1/cdn-cgi/trace',{signal:AbortSignal.timeout(5000),redirect:'error'});
      const value=response.ok?(await response.text()).match(/^ip=(.+)$/m)?.[1]?.trim():'';
      if(!isIPv4(value||''))throw Error('Public IPv4 unavailable.');
      this.ip={value,expires:now+60000};
    }catch{
      this.ip={value:'',expires:now+15000};
    }
    return this.ip.value;
  }

  async writeCard(route,method,card,payload,id){
    const send=body=>this.manager.discordRequest(route,{method,body});
    const wanted=card.media||[];
    if(!wanted.length){
      const message=await send(JSON.stringify({...payload,attachments:[]}));
      this.media.delete(id);
      return message;
    }
    const retained=this.media.get(id);
    if(retained&&Object.keys(retained).sort().join()===[...wanted].sort().join())return send(JSON.stringify({...payload,embeds:[{...payload.embeds[0],...retained}]}));
    const embed={...payload.embeds[0]},attachments=wanted.map((field,index)=>({id:index,filename:ASSETS[field]}));
    for(const field of wanted)embed[field]={url:'attachment://'+ASSETS[field]};
    const form=new FormData();
    form.set('payload_json',JSON.stringify({...payload,embeds:[embed],attachments}));
    for(const [index,field] of wanted.entries()){
      const bytes=readFileSync(path.join(__dirname,'..','..','assets',ASSETS[field]));
      form.set(`files[${index}]`,new Blob([bytes],{type:'image/png'}),ASSETS[field]);
    }
    const message=await send(form);
    // Discord resolves inline attachments to CDN URLs and can omit them from the attachments array.
    const found={};
    for(const field of wanted){
      const url=message.embeds?.[0]?.[field]?.url?.split('?')[0];
      if(url?.startsWith('https://cdn.discordapp.com/attachments/'))found[field]={url};
    }
    if(Object.keys(found).length===wanted.length)this.media.set(message.id,found);else this.media.delete(message.id);
    return message;
  }

  async update(){
    const m=this.manager,settings=m.state.settings,channel=settings.discordPanelChannelId;
    if(!channel||this.busy)return;
    const key=JSON.stringify([channel,settings.discordGuildId,settings.botToken]);
    const now=Date.now();
    if(this.retry?.key===key&&now<this.retry.until)return;
    this.busy=true;
    const current=()=>m.state.settings.discordPanelChannelId===channel&&
      m.state.settings.discordGuildId===settings.discordGuildId&&m.state.settings.botToken===settings.botToken&&
      m.state.settings.discordPanelAddress===settings.discordPanelAddress&&
      m.state.settings.discordPanelAutoIp===settings.discordPanelAutoIp&&
      m.state.settings.discordPanelMode===settings.discordPanelMode;
    try{
      if(this.channel?.key!==key||now>=this.channel.expires){
        const info=await m.discordRequest('/channels/'+channel);
        if(!info.guild_id||![0,5].includes(info.type))throw Error('Choose a Discord server text channel.');
        if(settings.discordGuildId&&info.guild_id!==settings.discordGuildId)throw Error('This channel belongs to a different Discord server.');
        this.channel={key,guildId:info.guild_id,expires:now+300000};
      }
      const host=await this.publicHost(settings,now);
      if(!current())return;
      const pages=renderCards(m,host,settings.language,settings.discordPanelMode,now);
      const contentKey=JSON.stringify(pages);
      if(this.last?.key===key&&this.last.contentKey===contentKey&&now-this.last.at<60000)return;
      const ids=(m.state.discordPanelMessages??={})[channel]??=[];
      const route=`/channels/${channel}/messages`;
      for(const [index,page] of pages.entries()){
        if(!current())return;
        const payload={content:'',embeds:[{...page.embed,timestamp:new Date(now).toISOString()}],allowed_mentions:{parse:[]}};
        if(ids[index]){
          try{
            await this.writeCard(route+'/'+ids[index],'PATCH',page,payload,ids[index]);
            continue;
          }catch(error){
            if(error.discordCode!==10008)throw error;
          }
        }
        const nonce=createHash('sha256').update(`${m.dir}\n${channel}\n${index}\n${ids[index]||''}`).digest('hex').slice(0,24);
        const message=await this.writeCard(route,'POST',page,{...payload,nonce,enforce_nonce:true,flags:4096});
        ids[index]=message.id;
        m.save();
      }
      while(current()&&ids.length>pages.length){
        try{await m.discordRequest(route+'/'+ids.at(-1),{method:'DELETE'});}
        catch(error){if(error.discordCode!==10008)throw error;}
        this.media.delete(ids.pop());
        m.save();
      }
      if(!current())return;
      this.last={key,contentKey,at:now};
      this.status={channel,updatedAt:new Date(now).toISOString(),url:`https://discord.com/channels/${this.channel.guildId}/${channel}/${ids[0]}`,ipUnavailable:settings.discordPanelAutoIp&&!host};
    }catch(error){
      this.retry={key,until:now+60000};
      if(current())this.status={...this.status,channel,error:error.message};
    }finally{
      this.busy=false;
    }
  }
}

module.exports={DiscordPanel,validPanelHost,renderCards};
