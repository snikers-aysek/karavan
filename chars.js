// ---- characters, curses, coaches ----------------------------------------------
var IMG={levi:'/*IMG_LEVI*/',cat:'/*IMG_CAT*/',fischer:'/*IMG_FISCHER*/',mittens:'/*IMG_MITTENS*/'};
var CH={
  basic:{name:'Бот',lvl:-1},
  calm:{name:'Тренер',lvl:-1},
  levi:{name:'Крипи Леви',lvl:3,laser:true},
  vitti:{name:'Витти Элиен',lvl:2},
  fischer:{name:'Бобби Фишер',lvl:3},
  mittens:{name:'Миттенс',lvl:4},
  martin:{name:'Мартин (250 Elo)',lvl:1},
  paladin:{name:'Лучезарный Паладин Мартин',lvl:4},
  boss:{name:'Леви и Миттенс',lvl:2,laser:true}
};
var LINES={
  levi:{start:['Я вижу каждый твой ход. Каждый.','Лазеры прогреты. Не моргай.'],
    capture:['ПЫЩ! Бесплатная фигура.','Лазер не промахивается.','Была твоя. Теперь пепел.'],
    check:['Шах. Не отводи глаз.','Король, не бегай.'],
    idle:['Не моргай. Я не моргаю.','Ты слышишь гудение? Это лазер.','Ещё ход. Ещё ближе.'],
    lost:['Ты тронул мою фигуру…','Ты заплатишь.'],win:['Король пал. Как и должно быть.'],lose:['Это… невозможно. Лазер остыл.']},
  vitti:{start:['Сегодня только Элиен гамбит 2.0!','Конь уже нервничает. И правильно.'],
    sac:['Это Элиен гамбит 2.0!','Это май легаси, май прейшос!','Конь отдан ради великой идеи!','Гамбит 2.0 не обсуждается!'],
    capture:['Это Элиен гамбит 2.0!','Это май легаси, май прейшос!'],check:['Шах! И это тоже Элиен гамбит 2.0!'],
    idle:['Где мой следующий конь?','Это май легаси, май прейшос!'],lost:['Жертва принята. Так и было задумано.'],
    win:['Элиен гамбит 2.0 победил!'],lose:['Это май легаси, май прейшос… а я проиграл.']},
  fischer:{start:['Шахматы — это война. Я иду в бой.','Порядок — это скука. Я скоро это исправлю.'],
    pre:['Порядок — это скука. Смотри.'],post:['Хаос! Теперь решает голова, а не теория.','Фигуры, по местам! По любым.'],
    capture:['Просто и жёстко.','Это не случайность.'],check:['Шах.'],idle:['Думай.','Ход за ходом.'],lost:['Хорошо. Ты хоть что-то видишь.'],
    win:['Партия закончена. Я предупреждал.'],lose:['Ты выиграл. Не привыкай.']},
  mittens:{start:['Мяу. Это была твоя последняя нормальная партия.','Мррр. Я пришёл не играть, а убирать.'],
    capture:['Мяу. Это было больно?','Я просто съел. Мне можно.','Фигура пала. Тоже мне потеря.'],
    check:['Шах. Беги, если успеешь.'],idle:['Я видел котят, которые играют лучше.','Ты это всерьёз?','Мррр. Слабо.'],
    lost:['Ты тронул мою фигуру. Это будет стоить.'],win:['Мяу. Всё закончилось быстро.'],lose:['Мяу?.. Это ошибка.']},
  mittens_c:{start:['ПОЧЕМУ ТЫ НА МЕНЯ СМОТРИШЬ?','Мяу. Мяу. МЯУ.'],
    capture:['Лазер. Мяу. Лазер.','Я тоже умею стрелять.'],check:['Шах. Не моргай.'],
    idle:['Я смотрю. Я всегда смотрю.','Мяу… мяу… мяу.'],lost:['Моя фигура!'],win:['Мяу. Конец.'],lose:['Не… мяу…']},
  martin:{start:['Здравствуйте! Мои дети сказали, что я сегодня выиграю.','Я очень люблю верблюдов. Они такие добрые.'],
    capture:['Ой, я что-то съел! Дети будут гордиться.','Какой милый верблюд. Можно его взять?'],
    check:['Ой, кажется, это шах. Простите!'],idle:['Мой младший тоже любит верблюдов. Он называет их «горбатые лошадки».','Ходы такие сложные, а дома меня ждут дети.','Верблюд — самое доброе животное. Почти как мои дети.'],
    lost:['Ничего страшного, фигуры вырастут заново.','Спасибо, что поиграли со мной!'],win:['Ой, я выиграл? Расскажу детям!'],lose:['Вы молодец! Дети будут рады за вас.'],
    blunder:['Ой, а куда это моя фигура делась?','Кажется, я зевнул. Ничего, верблюды зевают тоже.']},
  paladin:{start:['СВЕТ ПРОБУЖДАЕТСЯ. Я — Лучезарный Паладин.','Тьма, ты выбрала не того соперника.'],
    capture:['Свет не знает пощады.','Пепел к пеплу.'],check:['Шах именем света.'],idle:['Мои дети ждут. Я не могу проиграть.','Верблюды благословляют этот ход.'],
    burn:['ЛУЧ СВЕТА! Мата не будет.','Сожжено дотла. Не в мою смену.'],lost:['Свет терпелив.'],win:['Свет победил.'],lose:['Свет… вернётся.']},
  cursed:{start:['[CURSED] Л…Е…В…И…','Я больше не я. Ты тоже скоро.','ЛЕВИ.EXE ЗАПУЩЕН.'],
    capture:['Вкусно. Лазер хочет ещё.','Фигура пала. Тишина.'],check:['Шах. Не смотри на экран.'],
    idle:['Кто-то стоит за твоей спиной.','Ты слышишь гудение?','Я вижу тебя.'],lost:['Больно. Мне нравится.'],win:['Теперь ты тоже проклят.'],lose:['Свет… режет… мне глаза…']}
};
var CHAT={sp:'',pending:false},B=null,INTRO=false,LOCK=false,CHT=[],NGKEEP=false,FI={at:0,done:false},HINTED=false;
var STORY=false,CURSE={},ACH=[],C={cur:null,ign:null,said:-1};
try{STORY=localStorage.getItem('caravan-story')==='1';CURSE=JSON.parse(localStorage.getItem('caravan-curse')||'{}');ACH=JSON.parse(localStorage.getItem('caravan-ach')||'[]')}catch(e){}
function saveCh(){try{localStorage.setItem('caravan-story',STORY?'1':'0');localStorage.setItem('caravan-curse',JSON.stringify(CURSE));localStorage.setItem('caravan-ach',JSON.stringify(ACH))}catch(e){}}
function fx(){return STORY}
function chRand(a){return a[Math.floor(Math.random()*a.length)]}
function fishPly(){var v=0;try{v=parseInt(localStorage.getItem('caravan-fishply')||'',10)}catch(e){}return v>0?v:10+Math.floor(Math.random()*30)}
function bossN(){var v=0;try{v=parseInt(localStorage.getItem('caravan-bossn')||'',10)}catch(e){}return v>0?v:15}
function bossPly(){var v=0;try{v=parseInt(localStorage.getItem('caravan-bossply')||'',10)}catch(e){}return v>0?v:200}
function creepyPair(){return fx()&&S.mode==='bb'&&((S.char==='levi'&&S.char2==='mittens')||(S.char==='mittens'&&S.char2==='levi'))}
function charOf(turn){
  if(!STORY)return '';
  if(B&&turn===-1)return 'boss';
  if(S.mode==='bot')return turn!==S.human?S.char:'';
  if(S.mode==='bb')return turn===1?S.char:S.char2;
  return '';
}
function isBotSide(turn){return (S.mode==='bot'&&turn!==S.human)||S.mode==='bb'}
function isCursed(k){return fx()&&(k==='basic'||k==='vitti'||k==='fischer')&&!!CURSE[k]}
function paladinOn(turn){
  if(!fx()||S.mode!=='bb'||charOf(turn)!=='martin')return false;
  var o=charOf(-turn);return o==='levi'||isCursed(o||'basic');
}
function botKey(turn){
  if(B&&turn===-1)return 'boss';
  if(!isBotSide(turn))return '';
  var k=charOf(turn)||'basic';
  if(k==='martin'&&paladinOn(turn))return 'paladin';
  return k;
}
function chLevel(turn){
  var k=botKey(turn),li;
  if(k==='basic')li=S.mode==='bb'&&turn===-1?S.level2:S.level;else li=CH[k].lvl;
  if(isCursed(k))li=Math.min(4,li+1);
  return LEVELS[li];
}
function mittensCreepy(){return creepyPair()||!!B||(CHAT.lock===true)}
// ---- avatars: provided photos for the creepy pair, clean tiles for the rest ----
var TILE={levi:['Л','#3b3f4a'],mittens:['М','#7a5c3a'],vitti:['В','#2f6b43'],fischer:['Ф','#2f4a7a'],martin:['Ма','#8a6a2a'],paladin:['✦','#c9a227'],basic:['Б','#5a6168'],calm:['Т','#3f6f5a'],boss:['Л+М','#6a1b1b']};
function avatar(k,creepy,cursed){
  if(k==='levi'&&(creepy!==false))return '<img src="'+IMG.levi+'" alt="">';
  if(k==='mittens')return '<img src="'+(creepy?IMG.cat:IMG.mittens)+'" alt="">';
  if(k==='fischer')return '<img src="'+IMG.fischer+'" alt="">';
  var t=TILE[k]||['?','#555'];
  return '<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><rect width="64" height="64" rx="10" fill="'+t[1]+'"/>'+(cursed?'<rect x="2" y="2" width="60" height="60" rx="9" fill="none" stroke="#e5242b" stroke-width="3"/>':'')+(k==='paladin'?'<circle cx="32" cy="32" r="26" fill="none" stroke="#fff6c0" stroke-width="3"/>':'')+'<text x="32" y="40" text-anchor="middle" font-size="'+(t[0].length>1?22:30)+'" font-family="system-ui,sans-serif" font-weight="700" fill="#fff">'+t[0]+'</text></svg>';
}
function say(k,text,o){
  o=o||{};var el=$('chat');
  if(CHAT.lock&&!o.lockOK)return;
  if(!k||(!text&&!o.silent)){if(el)el.hidden=true;return}
  if(!STORY&&k!=='calm'){el.hidden=true;return}
  var cur=!!o.cursed||isCursed(k),creepy=o.creepy!==undefined?o.creepy:(k==='mittens'?mittensCreepy():true);
  var nm=CH[k]?CH[k].name:k;
  if(k==='mittens'&&creepy)nm='Крипи Миттенс';
  if(k==='levi'&&o.creepy===false)nm='Леви';
  if(cur)nm='[CURSED] '+nm;
  el.hidden=false;el.className='chat'+(cur?' cursed':'')+(k==='paladin'?' paladin':'');
  el.innerHTML='<div class="chav">'+avatar(k,creepy,cur)+'</div><div class="chtx"><b>'+nm+'</b><span>'+(text||'')+'</span></div>';
  CHAT.sp=k;
}
function line(k,ev){
  var L=isCursed(k)&&LINES.cursed[ev]?LINES.cursed:(k==='mittens'&&mittensCreepy()?LINES.mittens_c:LINES[k]);
  var a=L&&(L[ev]||(ev==='sac'?L.capture:null));return a?chRand(a):null;
}
// ---- lasers and beams ----
function beamHTML(fr,to,n,w,col){
  var a=dIdx(fr,n,S.flipped),b=dIdx(to,n,S.flipped);
  var x1=(a%n)+.5,y1=((a/n)|0)+.5,x2=(b%n)+.5,y2=((b/n)|0)+.5;
  return '<line class="lz g" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+col+'" stroke-width="'+(w*3)+'" stroke-linecap="round"/><line class="lz" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#fff" stroke-width="'+w+'" stroke-linecap="round"/><circle class="lz" cx="'+x2+'" cy="'+y2+'" r=".42" fill="'+col+'"/>';
}
function showBeams(h){
  if(reduceMotion()||!h)return;
  var el=$('las');el.setAttribute('viewBox','0 0 '+pos.n+' '+pos.n);el.innerHTML=h;
  setTimeout(function(){if($('las').innerHTML===h)$('las').innerHTML=''},1100);
}
function fireLasers(fr,to,burst,mover){
  if(!fx())return;
  var n=pos.n,h=beamHTML(fr,to,n,.1,'#ff2a2a');
  if(burst){
    var tg=[];for(var s=0;s<n*n;s++){var p=pos.b[s];if(p&&p*mover<0)tg.push(s)}
    for(var i=0;i<3&&tg.length;i++){var t=tg.splice(Math.floor(Math.random()*tg.length),1)[0];h+=beamHTML(to,t,n,.06,'#ff5a1f')}
  }
  showBeams(h);
}
function chReset(){
  CHT.forEach(clearTimeout);CHT=[];INTRO=false;B=null;LOCK=false;CHAT.lock=false;HINTED=false;C={cur:null,ign:null,said:-1};
  FI={at:fishPly(),done:false};
  var el=$('chat');if(el)el.hidden=true;if($('las'))$('las').innerHTML='';if($('lock'))$('lock').hidden=true;
}
function infect(){
  if(!fx()||S.mode!=='bb')return;
  [1,-1].forEach(function(side){
    var me=charOf(side),o=charOf(-side);
    if(o!=='levi')return;
    var k=me||'basic';
    if(k!=='basic'&&k!=='vitti'&&k!=='fischer')return;
    if(CURSE[k])return;
    CURSE[k]=1;saveCh();
    var nm=k==='basic'?'обычный бот':CH[k].name;
    $('mv-cap').hidden=false;$('mv-cap').textContent='Крипи Леви заразил: '+nm+'. Статус: [CURSED]. Снять проклятие можно победой без подсказок или кнопкой очистки в меню.';
  });
}
function chStart(){
  infect();
  var k=null;
  if(S.mode==='bot'&&S.coach){coachIntro();return}
  if(S.mode==='bot')k=botKey(-S.human);else if(S.mode==='bb')k=botKey(1);
  if(S.mode==='bb'&&botKey(1)==='basic')k=botKey(-1);
  if(k&&k!=='basic'||(k==='basic'&&isCursed('basic'))){var l=line(k,'start');if(l)say(k,l)}
  if(creepyPair()){CHT.push(setTimeout(function(){var o=S.char==='mittens'?'levi':'mittens';var l2=line(o,'start');if(l2&&!over&&CHAT.sp!==o)say(o,l2)},2600))}
  if(S.mode==='bb'&&paladinOn(1)||paladinOn(-1)){var pl=line('paladin','start');if(pl)say('paladin',pl)}
}
// ---- Vitti: always sacrifice a knight ----
function vittiMove(){
  var L=pos.legal(),opp=-pos.turn,quiet=[],caps=[];
  for(var i=0;i<L.length;i++){
    var m=L[i];if(Math.abs(pos.b[m&255])!==2)continue;
    var to=(m>>8)&255;if(!pos.isAtt(to,opp))continue;
    (pos.b[to]?caps:quiet).push(m);
  }
  var pool=quiet.length?quiet:caps;
  if(pool.length)return chRand(pool);
  var best=0,bs=-99,n=pos.n;
  for(var j=0;j<L.length;j++){
    var mm=L[j];if(Math.abs(pos.b[mm&255])!==2)continue;
    var r=(((mm>>8)&255)/n)|0,adv=pos.turn===1?(n-1-r):r,sc=adv+Math.random()*1.5;
    if(sc>bs){bs=sc;best=mm}
  }
  return best;
}
// ---- Fischer: shuffle every piece ----
function shuffleFen(){
  var n=pos.n,base=pos.fen().split(' '),sqs=[],vals=[];
  for(var s=0;s<n*n;s++){var p=pos.b[s];if(p&&Math.abs(p)!==1){sqs.push(s);vals.push(p)}}
  for(var t=0;t<300;t++){
    var v=vals.slice();for(var i=v.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=v[i];v[i]=v[j];v[j]=x}
    var q=new Position(S.vk);q.setFEN(pos.fen());
    for(var k=0;k<sqs.length;k++)q.b[sqs[k]]=v[k];
    var f=q.fen().split(' ');f[2]='-';f[3]='-';f[4]='0';f[5]='1';f[1]=base[1];
    var fen=f.join(' '),w=new Position(S.vk);
    try{w.setFEN(fen)}catch(e){continue}
    if(w.isAtt(w.ksq[w.turn===1?1:0],w.turn))continue;
    if(w.inCheck()||w.status().over)continue;
    return fen;
  }
  return null;
}
function fischerDue(k){return fx()&&k==='fischer'&&!FI.done&&pos.hist.length>=FI.at&&!over}
function doShuffle(){
  FI.done=true;
  var fen=shuffleFen();if(!fen)return false;
  say('fischer',line('fischer','pre'));
  CHT.push(setTimeout(function(){
    NGKEEP=true;newGame(null,fen);
    var l=line('fischer','post');if(l)say('fischer',l);
    $('mv-cap').hidden=false;$('mv-cap').textContent='Фишер перемешал все фигуры на доске. Партия продолжается с новой позиции.';
  },1300));
  return true;
}
// ---- Paladin passive: burn any piece that could mate in one ----
function paladinBurn(){
  var f=pos.fen(),removed=[];
  for(var it=0;it<6;it++){
    var q=new Position(S.vk);q.setFEN(f);
    var me=q.turn,opp=-me,g=f.split(' ');g[1]=opp===1?'w':'b';g[3]='-';
    var w=new Position(S.vk);try{w.setFEN(g.join(' '))}catch(e){break}
    if(w.isAtt(w.ksq[opp===1?1:0],opp))break;
    var from=-1,L=w.legal();
    for(var i=0;i<L.length&&from<0;i++){w.make(L[i]);if(w.status().kind==='mate')from=L[i]&255;w.unmake()}
    if(from<0)break;
    q.b[from]=0;removed.push(from);
    var h=q.fen().split(' ');h[2]='-';h[3]='-';f=h.join(' ');
  }
  return removed.length?{fen:f,removed:removed}:null;
}
function doBurn(res){
  var n=pos.n,me=pos.turn,ks=pos.ksq[me===1?0:1],h='';
  res.removed.forEach(function(s){h+=beamHTML(ks,s,n,.14,'#ffd54a')});
  showBeams(h);say('paladin',line('paladin','burn'));
  CHT.push(setTimeout(function(){NGKEEP=true;newGame(null,res.fen)},1000));
}
// ---- picking the bot move ----
function chPick(k,r){
  if(fx()&&k==='vitti'){var m=vittiMove();if(m){CHAT.pending=pos.isAtt((m>>8)&255,-pos.turn);return m}}
  if(k==='martin'&&Math.random()<.65){var L=pos.legal();if(L.length){CHAT.blunder=true;return chRand(L)}}
  return r&&r.move;
}
function chOnMove(m,cap,mover,key){
  if(!key)return;
  var laser=fx()&&(CH[key].laser||isCursed(key)||creepyPair());
  if(laser)fireLasers(m&255,(m>>8)&255,cap||pos.inCheck()||creepyPair(),mover);
  var sp=key==='boss'?(B.sp=(B.sp==='levi'?'mittens':'levi')):key,ev=null;
  if(key==='vitti'&&CHAT.pending){ev='sac';CHAT.pending=false}
  else if(over)ev=null;
  else if(pos.inCheck())ev='check';
  else if(cap)ev='capture';
  else if(key==='martin'&&CHAT.blunder&&Math.random()<.5)ev='blunder';
  else if(Math.random()<.22)ev='idle';
  CHAT.blunder=false;
  if(ev&&(key!=='basic'||isCursed('basic'))){var l=line(sp,ev);if(l)say(sp,l)}
}
function chOnEnd(){
  if(!stInfo)return;
  if(S.mode==='bot'&&!B&&stInfo.kind==='mate'){
    var bk=botKey(-S.human),botWon=stInfo.winner!==S.human;
    if(isCursed(bk)&&!botWon&&!HINTED){
      delete CURSE[bk];if(ACH.indexOf('exorcist')<0)ACH.push('exorcist');saveCh();
      $('mv-cap').hidden=false;$('mv-cap').textContent='Достижение: «Экзорцист». Проклятие снято: победа без подсказок.';
      say(bk,'Свет… я снова я. Спасибо.',{cursed:false});buildCurses();return;
    }
    if(bk&&(bk!=='basic'||isCursed('basic'))){var l=line(bk,botWon?'win':'lose');if(l)say(bk,l)}
    return;
  }
  var k=B?'levi':(S.mode==='bot'?botKey(-S.human):botKey(1));
  if(!k||!stInfo||stInfo.kind!=='mate')return;
  var bw=B?stInfo.winner===-1:(S.mode==='bot'?stInfo.winner!==S.human:false);
  var l2=line(k,bw?'win':'lose');if(l2)say(B&&!bw?'mittens':k,l2);
}
// ---- boss fight ----
var BOSS_FEN='rncbnqknbcnr/rncbnqpnbcnr/pppppppppppp/pppppppppppp/12/12/12/12/12/12/PPPPPPPPPPPP/RNCBNQKNBCNR w KQ - 0 1';
function chCheckBoss(){
  if(B||INTRO||!creepyPair()||over||pos.hist.length<bossPly())return false;
  INTRO=true;
  var seq=[['levi','…стоп. Почему мы обстреливаем друг друга?'],['mittens','Мяу? Кто посадил нас за эту доску?'],['levi','Нас посадил игрок. Тот, кто смотрит.'],['mittens','Это был ТЫ.'],['levi','ОБЪЕДИНЯЕМСЯ.'],['mittens','Двойная армия. Один король. Пятнадцать ходов.']];
  seq.forEach(function(x,i){CHT.push(setTimeout(function(){say(x[0],x[1]);fireLasers(0,pos.n*pos.n-1,true,1)},i*2200))});
  CHT.push(setTimeout(function(){
    INTRO=false;B={phase:1,count:0,sp:'levi'};
    S.vk='12';S.mode='bot';S.human=1;S.coach='';
    NGKEEP=true;buildControls();newGame(null,BOSS_FEN);
    say('levi','Выживи '+bossN()+' ходов. Потом уйдёт Миттенс. Потом я.');
  },seq.length*2200+300));
  render();return true;
}
function bossRemoveHalf(){
  var n=pos.n,sq=[];for(var s=0;s<n*n;s++){var p=pos.b[s];if(p<0&&Math.abs(p)!==6)sq.push(s)}
  for(var i=sq.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=sq[i];sq[i]=sq[j];sq[j]=x}
  var q=new Position(S.vk);q.setFEN(pos.fen());
  for(var k=0;k<Math.floor(sq.length/2);k++)q.b[sq[k]]=0;
  var f=q.fen().split(' ');f[2]='-';f[3]='-';f[4]='0';return f.join(' ');
}
// ---- coaches ----
var COACHES={mittens:'Миттенс',levi:'Леви',fischer:'Бобби Фишер'};
function coachSay(text,o){if(S.coach==='calm'){say('calm',text,{force:true});return}
  say(S.coach,text,Object.assign({force:true,creepy:S.coach==='levi'?false:undefined},o||{}))}
function coachIntro(){
  if(S.coach==='calm'){coachSay('Я рядом. Покажу связки и незащищённые фигуры, разберу ваши ходы и подскажу лучший по кнопке «Подсказка».');CHT.push(setTimeout(function(){if(!over&&pos.turn===S.human&&!pos.hist.length)coachLook()},400));return}
  var t={mittens:'Я тренер. Буду показывать связки и сквозные удары. Не игнорируй.',levi:'Я просто хочу быть хорошим тренером. Давай играть.',fischer:'Смотри на всю доску сразу. Я подскажу, где тонко.'}[S.coach];
  coachSay(t,{creepy:false});
  CHT.push(setTimeout(function(){if(!over&&pos.turn===S.human&&!pos.hist.length)coachLook()},400));
}
function valOf(p){var a=Math.abs(p);return a===6?10000:(E.VAL[a]||0)}
function findFeatures(q,color){
  var n=q.n,out=[],D=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
  for(var s=0;s<n*n;s++){
    var p=q.b[s];if(!p||p*color<0)continue;var t=Math.abs(p);if(t!==3&&t!==4&&t!==5)continue;
    for(var d=0;d<8;d++){
      var diag=D[d][0]!==0&&D[d][1]!==0;if(t===3&&!diag)continue;if(t===4&&diag)continue;
      var r=(s/n)|0,c=s%n,a=-1,b=-1;
      for(;;){r+=D[d][0];c+=D[d][1];if(r<0||r>=n||c<0||c>=n)break;var x=r*n+c;
        if(q.b[x]){if(a<0){if(q.b[x]*color>0)break;a=x}else{if(q.b[x]*color<0)b=x;break}}}
      if(a<0||b<0)continue;
      var v1=valOf(q.b[a]),v2=valOf(q.b[b]);
      if(v2>v1&&v2>=300&&v1>=100)out.push({kind:'pin',s:s,a:a,b:b,key:s+'-'+a+'-'+b});
      else if(v1>v2&&v2>=300)out.push({kind:'skewer',s:s,a:a,b:b,key:s+'-'+a+'-'+b});
    }
  }
  return out;
}
function nm(s){return FILES[s%pos.n]+(pos.n-((s/pos.n)|0))}
function acc(w){return w==='пешка'?'пешку':(w==='ладья'?'ладью':w)}
function cj(){var s=(C.jt&&Date.now()-C.jta<40000)?C.jt+' ':'';C.jt=null;return s}
function pname(s){return PN[Math.abs(pos.b[s])]}
function coachLook(){
  if(!S.coach||over||pos.turn!==S.human)return;
  var f=findFeatures(pos,S.human);
  if(S.coach==='calm')f=f.filter(function(x){return valOf(pos.b[x.a])>=300});
  if(f.length){
    var ft=f[0];C.cur=ft;hintMv=ft.s|(ft.a<<8);render();
    var what=ft.kind==='pin'?'Связка':'Сквозной удар';
    if(S.coach==='calm'){coachSay(cj()+what+': '+pname(ft.s)+' '+nm(ft.s)+' давит на '+acc(pname(ft.a))+' '+nm(ft.a)+', дальше на линии '+pname(ft.b)+' '+nm(ft.b)+'. Стрелка показывает линию.');return}
    var txt=what+': '+pname(ft.s)+' '+nm(ft.s)+' давит на '+pname(ft.a)+' '+nm(ft.a)+', а за ней стоит '+pname(ft.b)+' '+nm(ft.b)+'. Посмотри на стрелку.';
    coachSay(S.coach==='mittens'?(C.ign===ft.key?'Я показал это уже. Ещё раз. '+txt:txt):txt,{creepy:S.coach==='levi'?false:undefined});
    return;
  }
  C.cur=null;
  var hang=DR.hanging(pos,S.human);
  if(hang.length&&S.coach==='calm'){coachSay(cj()+'Внимание: '+pname(hang[0])+' на '+nm(hang[0])+' под боем и не защищён.');return}
  if(S.coach==='calm'){if(C.jt&&Date.now()-C.jta<40000)coachSay(cj().trim());return}
  if(hang.length){coachSay('Осторожно: твой '+PN[Math.abs(pos.b[hang[0]])]+' на '+nm(hang[0])+' бит и не защищён.');return}
  var tips={mittens:['Мяу. Проверь шахи и взятия соперника.','Думай, что ответит бот, а не что хочется тебе.'],levi:['Хороший ход. Проверь, не висит ли что-то.','Спокойно. Сначала безопасность короля.'],fischer:['Ищи слабые поля. Они всегда есть.','Фигура без защиты это приглашение.']};
  if(Math.random()<.5)coachSay(chRand(tips[S.coach]));
}
function forceUndo(){
  pos.undo();logRu.pop();logEn.pop();coordLog.pop();G.ver++;
  var h=pos.hist;last=h.length?[h[h.length-1]&255,(h[h.length-1]>>8)&255]:null;
  sel=null;targets=[];hintMv=null;refreshState();render();renderLog();
}
function coachLock(){
  LOCK=true;CHAT.lock=true;say('mittens','',{silent:true,force:true,creepy:true,lockOK:true});
  $('lock').innerHTML='<img src="'+IMG.cat+'" alt="">';$('lock').hidden=false;
  CHT.push(setTimeout(function(){LOCK=false;CHAT.lock=false;$('lock').hidden=true;coachSay('Хватит. Смотри на стрелки.',{creepy:false})},20000));
  render();
}
function coachAfter(m,cap,mover,matBefore){
  if(mover===S.human){
    var f=C.cur;C.cur=null;
    if(S.coach==='calm'){C.ign=null;return false}
    if(S.coach==='mittens'&&f){
      var used=(m&255)===f.s&&(((m>>8)&255)===f.a||((m>>8)&255)===f.b);
      if(used){C.ign=null;coachSay('Мяу. Наконец-то.',{creepy:false})}
      else if(fx()){C.ign=null;coachLock()}
      else{C.ign=f.key;coachSay('Ты видел стрелку? Я не люблю повторяться.')}
    }
    if(S.coach==='levi'&&over&&stInfo.kind==='stalemate'&&fx()&&matBefore*S.human>=500){
      say('levi','Я просто хочу быть хорошим тренером.',{force:true,creepy:true});
      CHT.push(setTimeout(function(){forceUndo();CHT.push(setTimeout(function(){say('levi','Давай ещё раз. Ты выигрываешь, держи это.',{force:true,creepy:false})},800))},1000));
      return true;
    }
  }else if(!over){coachLook()}
  return false;
}
// called after every move; true = took over control
function chAfter(m,cap,mover,key,matBefore){
  if(S.mode==='bot'&&S.coach&&!B){if(coachAfter(m,cap,mover,matBefore)){return true}}
  chOnMove(m,cap,mover,key);
  if(over){chOnEnd();return false}
  if(B&&mover===1){
    B.count++;
    if(B.phase===1&&B.count>=bossN()){
      B.phase=2;say('mittens','Мя… у… Меня… больше… нет…');
      var fen=bossRemoveHalf();
      CHT.push(setTimeout(function(){NGKEEP=true;newGame(null,fen);say('levi','Миттенс исчез. Остался я. Ещё '+bossN()+' ходов.')},900));
      return true;
    }
    if(B.phase===2&&B.count>=2*bossN()){
      B.phase=3;say('levi','Лазер… остыл…');
      CHT.push(setTimeout(function(){over=true;thinking=false;stInfo={over:true,kind:'boss',winner:1};curLegal=[];botTok++;render();say('levi','Ты победил. Лазеры выключены.')},700));
      return true;
    }
  }
  if(!B&&chCheckBoss())return true;
  return false;
}
function buildCurses(){
  var ks=Object.keys(CURSE).filter(function(k){return CURSE[k]}),el=$('curse-info');if(!el)return;
  var names=ks.map(function(k){return k==='basic'?'обычный бот':CH[k].name});
  el.textContent=(names.length?'Проклятые боты: '+names.join(', ')+'. ':'Проклятых ботов нет. ')+(ACH.indexOf('exorcist')>=0?'Достижение: «Экзорцист».':'');
}

// ---- calm coach: explanations of moves ----
function idea(q,m){
  var to=(m>>8)&255,v=q.b[to],parts=[];
  if(v)parts.push('берёт '+PN[Math.abs(v)]+' на '+FILES[to%q.n]+(q.n-((to/q.n)|0)));
  if((m>>16)&15)parts.push('превращает пешку');
  var t=q.turn;q.play(m);
  if(q.status().kind==='mate')parts.push('ставит мат');
  else if(q.inCheck())parts.push('даёт шах');
  q.undo();
  return parts.join(', ');
}
function coachJudge(){
  if(S.coach!=='calm'||S.mode!=='bot'||!pos.hist.length)return;
  for(var i=pos.hist.length-1;i>=Math.max(0,pos.hist.length-4)&&i>C.said;i--){
    if(turnAt(i)!==S.human)continue;
    var lb=G.lab[i],a=G.res[i],b=G.res[i+1];
    if(!lb||!a||!b||!a.list||!a.list.length)continue;
    C.said=Math.max(C.said,i);
    judgeMsg(i,lb,a,b);
    return;
  }
}
function judgeMsg(i,lb,a,b){
  var k=lb.k,q=posAt(i);
  if(k==='brilliant'||k==='great'){coachSay('Сильный ход: '+q.san(pos.hist[i],S.lang)+'.');return}
  if(k!=='blunder'&&k!=='mistake'&&k!=='miss'&&k!=='inacc')return;
  var best=a.list[0],mv=pos.hist[i];
  var head=(k==='blunder'?'Зевок':k==='mistake'?'Ошибка':k==='miss'?'Упущенная возможность':'Неточность')+': '+q.san(mv,S.lang)+'.';
  var why='';
  var qa=posAt(i+1),rep=b.list&&b.list[0];
  if(b.score>=29000)why=' Соперник получает форсированный мат.';
  else if(rep&&rep.move){
    var tv=qa.b[(rep.move>>8)&255];
    if(tv&&Math.abs(tv)>=2)why=' Теперь '+qa.san(rep.move,S.lang)+' выигрывает '+acc(PN[Math.abs(tv)])+'.';
    else{var h=DR.hanging(qa,S.human);if(h.length)why=' '+PN[Math.abs(qa.b[h[0]])][0].toUpperCase()+PN[Math.abs(qa.b[h[0]])].slice(1)+' на '+FILES[h[0]%qa.n]+(qa.n-((h[0]/qa.n)|0))+' остался без защиты.'}
  }
  var id=idea(q,best.move);
  var msg=head+why+' Лучше было '+q.san(best.move,S.lang)+(id?' ('+id+')':'')+', оценка '+evTxt(best.score*turnAt(i))+'.';
  C.jt=msg;C.jta=Date.now();coachSay(msg);
}
function coachHintText(q,m,score){
  var id=idea(q,m);
  return 'Лучший ход: '+q.san(m,S.lang)+(id?' — '+id:'')+'. Оценка '+evTxt(score*q.turn)+'.';
}
