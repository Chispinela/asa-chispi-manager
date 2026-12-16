// In-game warnings sent through RCON before a restart, shutdown or update.
const DEFAULT_WARNINGS=[600,300,120,60,10];
const ACTIONS=['restart','stop','update','backup'];

const messages={
  en:{restart:'The server will restart in {time}. Get somewhere safe.',stop:'The server will shut down in {time}. Get somewhere safe.',update:'The server will update and restart in {time}. Get somewhere safe.',backup:'A backup will run in {time}: the server will close and come back. Get somewhere safe.',cancelled:'The {action} warning has been cancelled. The server stays open.',now:'Saving the world. The server is going down now.',actions:{restart:'restart',stop:'shutdown',update:'update',backup:'backup'}},
  es:{restart:'El servidor se reiniciará en {time}. Ponte a salvo.',stop:'El servidor se apagará en {time}. Ponte a salvo.',update:'El servidor se actualizará y reiniciará en {time}. Ponte a salvo.',backup:'Se hará una copia de seguridad en {time}: el servidor se cerrará y volverá a abrir. Ponte a salvo.',cancelled:'Se ha cancelado el aviso de {action}. El servidor sigue abierto.',now:'Guardando el mundo. El servidor se cierra ahora.',actions:{restart:'reinicio',stop:'apagado',update:'actualización',backup:'copia de seguridad'}},
  pt:{restart:'O servidor vai reiniciar dentro de {time}. Procure um lugar seguro.',stop:'O servidor vai desligar dentro de {time}. Procure um lugar seguro.',update:'O servidor vai atualizar e reiniciar dentro de {time}. Procure um lugar seguro.',backup:'Será feita uma cópia de segurança dentro de {time}: o servidor vai fechar e voltar. Procure um lugar seguro.',cancelled:'O aviso de {action} foi cancelado. O servidor continua aberto.',now:'A guardar o mundo. O servidor vai fechar agora.',actions:{restart:'reinício',stop:'encerramento',update:'atualização',backup:'cópia de segurança'}},
  ru:{restart:'Сервер перезапустится через {time}. Найдите безопасное место.',stop:'Сервер выключится через {time}. Найдите безопасное место.',update:'Сервер обновится и перезапустится через {time}. Найдите безопасное место.',backup:'Через {time} будет резервное копирование: сервер закроется и снова откроется. Найдите безопасное место.',cancelled:'Предупреждение ({action}) отменено. Сервер продолжает работать.',now:'Сохраняем мир. Сервер выключается.',actions:{restart:'перезапуск',stop:'выключение',update:'обновление',backup:'резервное копирование'}},
  zh:{restart:'服务器将在 {time} 后重启，请前往安全地点。',stop:'服务器将在 {time} 后关闭，请前往安全地点。',update:'服务器将在 {time} 后更新并重启，请前往安全地点。',backup:'将在 {time} 后进行备份：服务器会关闭并重新开启，请前往安全地点。',cancelled:'已取消{action}提醒，服务器继续运行。',now:'正在保存世界，服务器即将关闭。',actions:{restart:'重启',stop:'关闭',update:'更新',backup:'备份'}},
  ja:{restart:'サーバーは {time} 後に再起動します。安全な場所へ移動してください。',stop:'サーバーは {time} 後に停止します。安全な場所へ移動してください。',update:'サーバーは {time} 後に更新・再起動します。安全な場所へ移動してください。',backup:'{time} 後にバックアップを行います。サーバーは一度停止して再開します。安全な場所へ移動してください。',cancelled:'{action}の予告は取り消されました。サーバーは稼働を続けます。',now:'ワールドを保存しています。サーバーを停止します。',actions:{restart:'再起動',stop:'停止',update:'更新',backup:'バックアップ'}}
};

function unit(language,value,name){
  try{return new Intl.NumberFormat(language,{style:'unit',unit:name,unitDisplay:'long'}).format(value);}
  catch{return `${value} ${name}${value===1?'':'s'}`;}
}

function formatDuration(seconds,language='es'){
  seconds=Math.max(0,Math.round(seconds));
  const minutes=Math.floor(seconds/60),rest=seconds%60;
  if(!minutes)return unit(language,rest,'second');
  if(!rest)return unit(language,minutes,'minute');
  return unit(language,minutes,'minute')+' '+unit(language,rest,'second');
}

function validateWarnings(list){
  if(!Array.isArray(list))throw Error('Warnings must be a list of seconds.');
  const values=[...new Set(list.map(Number))].sort((a,b)=>b-a);
  if(!values.length||values.length>12||values.some(x=>!Number.isInteger(x)||x<5||x>3600))throw Error('Warnings: 1–12 values between 5 seconds and 60 minutes.');
  return values;
}

// Accepts "10m, 5m, 2m, 1m, 10s" or plain seconds.
function parseWarnings(text){
  const values=String(text).split(/[\s,;]+/).filter(Boolean).map(token=>{
    const m=token.match(/^(\d+)\s*(m|min|s|sec|seg)?$/i);
    if(!m)throw Error('Use values such as 10m, 5m, 2m, 1m, 10s.');
    return Number(m[1])*(/^m/i.test(m[2]||'s')?60:1);
  });
  return validateWarnings(values);
}

function describeWarnings(list){
  return (list||DEFAULT_WARNINGS).map(x=>x%60===0?x/60+'m':x+'s').join(', ');
}

function message(kind,{language='es',seconds=0,server='',template='',action='restart'}={}){
  const table=messages[language]||messages.en;
  const text=kind==='warning'?(template||table[action]||table.restart):table[kind];
  return String(text)
    .replaceAll('{time}',formatDuration(seconds,language))
    .replaceAll('{server}',server)
    .replaceAll('{action}',table.actions[action]||action)
    .replace(/[\r\n\0]/g,' ')
    .slice(0,400);
}

module.exports={DEFAULT_WARNINGS,ACTIONS,formatDuration,validateWarnings,parseWarnings,describeWarnings,message};
