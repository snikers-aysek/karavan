// ---- online play: peer-to-peer (WebRTC), no server; players swap two codes ----
var NET={pc:null,dc:null,ready:false,role:'',msg:''};
function netSupported(){return typeof RTCPeerConnection!=='undefined'}
function b64(u8){var s='';for(var i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s)}
function unb64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function pipe(u8,Ctor,mode){
  var st=new Ctor('deflate-raw'),w=st.writable.getWriter();w.write(u8);w.close();
  return new Response(st.readable).arrayBuffer().then(function(b){return new Uint8Array(b)});
}
function packDesc(d){
  var j=JSON.stringify({t:d.type,s:d.sdp}),u=new TextEncoder().encode(j);
  if(typeof CompressionStream!=='undefined')return pipe(u,CompressionStream).then(function(c){return 'Z'+b64(c)});
  return Promise.resolve('R'+b64(u));
}
function unpackDesc(str){
  str=(str||'').replace(/\s+/g,'');
  var k=str.charAt(0),u;try{u=unb64(str.slice(1))}catch(e){return Promise.reject(new Error('bad'))}
  var p=k==='Z'?pipe(u,DecompressionStream):Promise.resolve(u);
  return p.then(function(b){var o=JSON.parse(new TextDecoder().decode(b));if(!o.t||!o.s)throw new Error('bad');return {type:o.t,sdp:o.s}});
}
function waitIce(pc){
  return new Promise(function(res){
    if(pc.iceGatheringState==='complete')return res();
    var t=setTimeout(res,6000);
    pc.onicegatheringstatechange=function(){if(pc.iceGatheringState==='complete'){clearTimeout(t);res()}};
  });
}
function netSend(o){try{if(NET.dc&&NET.dc.readyState==='open')NET.dc.send(JSON.stringify(o))}catch(e){}}
function netClose(){
  try{if(NET.dc)NET.dc.close()}catch(e){}try{if(NET.pc)NET.pc.close()}catch(e){}
  NET.pc=NET.dc=null;NET.ready=false;NET.role='';NET.msg='';
  if($('n-t1')){$('n-t1').value='';$('n-t2').value=''}
}
function netNote(t){NET.msg=t;var e=$('n-note');if(e)e.textContent=t}
function netStep(a,b){ // a: show my code, b: show input for the other code
  $('n-w1').hidden=!a;$('n-w2').hidden=!b;
}
function netOpen(dc){
  NET.dc=dc;
  dc.onopen=function(){
    NET.ready=true;netStep(false,false);
    if(NET.role==='host'){S.human=1;netSend({t:'start',vk:S.vk});newGame()}
    netNote('Соединено. Играйте!');render();
  };
  dc.onclose=function(){if(NET.ready){NET.ready=false;netNote('Соперник отключился.');render()}};
  dc.onmessage=function(e){var m;try{m=JSON.parse(e.data)}catch(x){return}netGot(m)};
}
function netMkPc(){
  netClose();
  var pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  pc.onconnectionstatechange=function(){
    if(pc.connectionState==='failed'){NET.ready=false;netNote('Не удалось соединиться. Попробуйте ещё раз (бывает на мобильном интернете).');render()}
  };
  NET.pc=pc;return pc;
}
function netHost(){
  if(!netSupported()){netNote('Этот браузер не поддерживает игру по сети.');return}
  var pc=netMkPc();NET.role='host';
  netOpen(pc.createDataChannel('game'));
  netNote('Готовлю код…');netStep(false,false);
  pc.createOffer().then(function(o){return pc.setLocalDescription(o)}).then(function(){return waitIce(pc)}).then(function(){return packDesc(pc.localDescription)}).then(function(c){
    $('n-t1').value=c;$('n-l1').textContent='1. Скопируйте этот код и отправьте другу:';
    $('n-l2').textContent='3. Вставьте ответный код друга:';$('n-go').textContent='Подключить';
    netStep(true,true);netNote('Ждём ответный код.');
  }).catch(function(){netNote('Не получилось создать код.')});
}
function netJoin(){
  if(!netSupported()){netNote('Этот браузер не поддерживает игру по сети.');return}
  var pc=netMkPc();NET.role='guest';
  pc.ondatachannel=function(e){netOpen(e.channel)};
  $('n-l2').textContent='1. Вставьте код, который прислал друг:';$('n-go').textContent='Дальше';
  netStep(false,true);netNote('Вставьте код друга.');
}
function netGo(){
  var pc=NET.pc;if(!pc)return;
  unpackDesc($('n-t2').value).then(function(d){
    if(NET.role==='host')return pc.setRemoteDescription(d).then(function(){netNote('Соединяемся…')});
    return pc.setRemoteDescription(d).then(function(){return pc.createAnswer()}).then(function(a){return pc.setLocalDescription(a)}).then(function(){return waitIce(pc)}).then(function(){return packDesc(pc.localDescription)}).then(function(c){
      $('n-t1').value=c;$('n-l1').textContent='2. Скопируйте ответный код и отправьте другу:';netStep(true,false);netNote('Ждём, пока друг вставит ваш код.');
    });
  }).catch(function(){netNote('Код не подошёл. Скопируйте его целиком и попробуйте снова.')});
}
function netGot(m){
  if(m.t==='start'){S.vk=m.vk;S.human=-1;buildControls();newGame();render()}
  else if(m.t==='move'){
    if(!pos||over||pos.turn===S.human||m.n!==pos.hist.length){netNote('Позиции разошлись. Начните новую игру.');return}
    var mv=findCoord(pos,m.c);if(mv)doMove(mv);else netNote('Получен неверный ход. Начните новую игру.');
  }
  else if(m.t==='new'){S.human=m.you;newGame();netNote('Новая игра. Вы играете '+(S.human===1?'белыми':'чёрными')+'.')}
  else if(m.t==='resign'){netResign(-S.human)}
}
function netResign(loser){over=true;thinking=false;stInfo={over:true,kind:'resign',winner:-loser};curLegal=[];sel=null;targets=[];render()}
function netNew(){S.human=-S.human;netSend({t:'new',you:-S.human});newGame();netNote('Новая игра. Вы играете '+(S.human===1?'белыми':'чёрными')+'.')}
function netUI(){
  var on=S.mode==='net';
  $('net-box').hidden=!on;
  $('b-resign').hidden=!(on&&NET.ready&&!over);
  if(on){$('b-undo').hidden=true;$('b-hint').hidden=true}
  else $('b-undo').hidden=false;
  if(on){
    $('n-close').hidden=!NET.pc;$('n-host').hidden=$('n-join').hidden=!!NET.pc;
    if(!NET.pc&&!NET.msg)netNote(netSupported()?'Один создаёт игру, другой присоединяется. Серверов нет: вы обмениваетесь двумя кодами.':'Этот браузер не поддерживает игру по сети.');
  }
}
