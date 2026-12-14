// ---- post-game report ----------------------------------------------------------
var REPO=false,REP={key:'',html:''};
function accOf(loss){return Math.max(0,Math.min(100,103.1668*Math.exp(-0.04354*loss)-3.1669))}
function gradeOf(a,n){if(n<2)return ['мало ходов','#8a8f98'];if(a>=90)return ['отлично','#1BACA6'];if(a>=78)return ['хорошо','#5B8BB0'];if(a>=60)return ['средне','#E8A33D'];return ['слабо','#D9534F']}
function repDone(){var n=pos.hist.length;if(n<2)return false;for(var k=0;k<=n;k++)if(!G.res[k])return false;return true}
function repNames(){
  function nmOf(c){
    var k=charOf(c);
    if(B&&c===-1)return 'Леви и Миттенс';
    if(S.mode==='bot')return c===S.human?'Вы':(k&&CH[k]?CH[k].name:'Бот');
    if(S.mode==='bb')return (k&&CH[k]?CH[k].name:'Бот')+(c===1?' (белые)':' (чёрные)');
    return c===1?'Белые':'Чёрные';
  }
  return [nmOf(1),nmOf(-1)];
}
function repHuman(c){return (S.mode==='bot'&&c===S.human)||S.mode==='two'}
function buildReport(){
  var n=pos.hist.length,q=new Position(S.vk);if(S.startFen)q.setFEN(S.startFen);
  var side=[{},{}];
  var cats=['open','tact','strat','end'];
  var st=[0,1].map(function(){var o={acc:[],cnt:{},book:0};cats.forEach(function(c){o[c]=[]});return o});
  for(var i=0;i<n;i++){
    var sd=turnAt(i)===1?0:1,lb=G.lab[i],m=pos.hist[i],to=(m>>8)&255;
    var cap=q.b[to]!==0,np=0;
    for(var s=0;s<q.n*q.n;s++){var p=q.b[s];if(p&&Math.abs(p)>1&&Math.abs(p)!==6)np++}
    var gap=0,a=G.res[i];if(a&&a.list&&a.list.length>1)gap=wp(a.list[0].score)-wp(a.list[1].score);
    q.play(m);
    var chk=q.inCheck();
    if(lb){
      var loss=lb.loss||0,ac=accOf(loss);
      st[sd].acc.push(ac);st[sd].cnt[lb.k]=(st[sd].cnt[lb.k]||0)+1;
      if(lb.k==='book')st[sd].book++;
      var cat;
      if(np<=10)cat='end';else if(i<24)cat='open';else if(cap||chk||gap>=15||lb.k==='brilliant'||lb.k==='great')cat='tact';else cat='strat';
      st[sd][cat].push(ac);
    }
  }
  var names=repNames(),coachName=S.coach?COACHES[S.coach]:'Тренер';
  var voice={mittens:['Мяу. ','Мррр. '],levi:['',''],fischer:['','']}[S.coach||'x']||['',''];
  var html='<h3 style="margin:0 0 6px;font-size:15px">Сводка партии · оценка тренера ('+coachName+')</h3>';
  var res=stInfo&&stInfo.over?(stInfo.kind==='mate'?'Мат. Победа '+(stInfo.winner===1?'белых':'чёрных'):(stInfo.kind==='boss'?'Победа над боссом':'Ничья')):'Партия продолжается';
  html+='<p class="note" style="margin:0 0 8px">'+res+' · '+Math.ceil(n/2)+' ходов</p>';
  var advAll=[];
  [0,1].forEach(function(sd){
    var o=st[sd],c=sd===0?1:-1;
    var avg=o.acc.length?o.acc.reduce(function(x,y){return x+y},0)/o.acc.length:0;
    var chips=LORDER.filter(function(k){return o.cnt[k]}).map(function(k){return '<span class="cp" title="'+LAB[k].n+'"><i class="sym" style="background:'+LAB[k].c+'">'+LAB[k].s+'</i>'+o.cnt[k]+' '+LAB[k].n.toLowerCase()+'</span>'}).join('');
    html+='<div class="rep-side"><b>'+names[sd]+'</b> · точность '+Math.round(avg)+'%<div class="row" style="margin:4px 0">'+chips+'</div>';
    var rows=[['open','Дебют'],['tact','Тактика'],['strat','Стратегия'],['end','Эндшпиль']];
    html+='<div class="rep-ph">';
    rows.forEach(function(r){
      var arr=o[r[0]],a=arr.length?arr.reduce(function(x,y){return x+y},0)/arr.length:0,g=gradeOf(a,arr.length);
      html+='<span class="ph"><span>'+r[1]+'</span><b style="color:'+g[1]+'">'+g[0]+'</b><small>'+(arr.length>=2?Math.round(a)+'% · '+arr.length+' ход.':'')+'</small></span>';
    });
    html+='</div>';
    if(repHuman(c)){
      var adv=[],worst=null,wa=101;
      rows.forEach(function(r){var arr=o[r[0]];if(arr.length>=2){var a=arr.reduce(function(x,y){return x+y},0)/arr.length;if(a<wa){wa=a;worst=r[0]}}});
      var bl=o.cnt.blunder||0,ms=o.cnt.mistake||0,mi=o.cnt.miss||0,ib=o.cnt.inacc||0;
      if(bl)adv.push('Зевков: '+bl+'. Перед каждым ходом спрашивайте: что бьёт соперник и что из моего не защищено? Это ритуал из Большой школы.');
      if(mi)adv.push('Упущено выигрышей: '+mi+'. Когда соперник ошибся, ищите шахи, взятия, вилки и жертвы прежде, чем делать спокойный ход.');
      if(ms+ib>=3)adv.push('Ошибок и неточностей: '+(ms+ib)+'. Чаще сверяйтесь с чек-листом из школы и используйте подсказку на разборе, не во время партии.');
      var wt={open:'Дебют слабее всего. Выводите коней и верблюдов, занимайте центр пешками, не выводите ферзя рано, рокируйтесь до начала атаки.',
        tact:'Тактика слабее всего. Тренируйте вилки верблюдом, связки и сквозные удары: тренажёры в Большой школе и вкладка «Этюды».',
        strat:'Стратегия слабее всего. Ищите опорные поля для коней и верблюдов, открывайте линии для ладей, не бросайте пешечную структуру, держите короля в безопасности.',
        end:'Эндшпиль слабее всего. Двигайте проходные пешки, активируйте короля, помните, что король с одним верблюдом не ставит мат.'}[worst];
      if(worst&&wa<85)adv.push(wt);
      if(!adv.length)adv.push('Играно чисто. Попробуйте уровень выше или режим с тренером.');
      html+='<div class="rep-adv"><b>Советы '+(S.mode==='two'?'игроку '+names[sd]:'вам')+':</b><ul>'+adv.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul></div>';
    }
    html+='</div>';
  });
  return html;
}
function renderReport(){
  var el=$('g-rep'),btn=$('b-rep');
  var n=pos.hist.length;
  btn.disabled=n<4;btn.textContent=REPO?'Скрыть сводку':'Сводка';
  if(!REPO||n<2){el.hidden=true;return}
  el.hidden=false;
  if(!repDone()){el.innerHTML='<p class="note" style="margin:0">Тренер разбирает партию… ('+G.res.filter(Boolean).length+' из '+(n+1)+')</p>';return}
  var key=n+':'+G.ver+':'+(stInfo&&stInfo.kind)+':'+S.coach+':'+S.mode;
  if(REP.key!==key){REP.key=key;REP.html=buildReport()}
  el.innerHTML=REP.html;
}
