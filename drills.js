// ---- drill generators (training positions) -----------------------------------
var DR=(function(){
  var CAMEL=[[3,1],[3,-1],[-3,1],[-3,-1],[1,3],[1,-3],[-1,3],[-1,-3]];
  var KN=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
  var KG=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  var RK=[[1,0],[-1,0],[0,1],[0,-1]],BS=[[1,1],[1,-1],[-1,1],[-1,-1]];
  var VAL={1:1,2:3,3:3,4:5,5:9,6:100,7:3};
  function rnd(a,b){return a+Math.floor(Math.random()*(b-a+1))}
  function pick(a){return a[rnd(0,a.length-1)]}
  function sqName(n,s){return 'abcdefghijkl'[s%n]+(n-((s/n)|0))}
  function attackSquares(q,s){
    var n=q.n,p=q.b[s],t=Math.abs(p),sg=p>0?1:-1,r=(s/n)|0,c=s%n,out=[];
    function add(rr,cc){if(rr>=0&&rr<n&&cc>=0&&cc<n)out.push(rr*n+cc)}
    function jump(list){list.forEach(function(d){add(r+d[0],c+d[1])})}
    if(t===1){add(r-sg,c-1);add(r-sg,c+1)}
    else if(t===2)jump(KN);else if(t===7)jump(CAMEL);else if(t===6)jump(KG);
    else{
      var dirs=[];if(t===4||t===5)dirs=dirs.concat(RK);if(t===3||t===5)dirs=dirs.concat(BS);
      dirs.forEach(function(d){var rr=r+d[0],cc=c+d[1];while(rr>=0&&rr<n&&cc>=0&&cc<n){var x=rr*n+cc;out.push(x);if(q.b[x])break;rr+=d[0];cc+=d[1]}});
    }
    return out;
  }
  function hanging(q,color){ // pieces (not king/pawn) of color attacked by opponent and not defended
    var res=[];
    for(var s=0;s<q.n*q.n;s++){var p=q.b[s];if(!p||p*color<0)continue;var t=Math.abs(p);if(t===6||t===1)continue;
      if(q.isAtt(s,-color)&&!q.isAtt(s,color))res.push(s)}
    return res;
  }
  function randomPos(minP,maxP,evenOnly){
    for(var tries=0;tries<300;tries++){
      var q=new E.Position('12'),np=rnd(minP,maxP),ok=true;
      if(evenOnly&&np%2)np++;
      for(var i=0;i<np;i++){
        var L=q.legal();if(!L.length){ok=false;break}
        var caps=L.filter(function(m){return q.b[(m>>8)&255]!==0}),r=Math.random(),m;
        if(caps.length&&r<0.3)m=pick(caps);
        else{var pcs=L.filter(function(x){return Math.abs(q.b[x&255])!==1});m=(r<0.8&&pcs.length)?pick(pcs):pick(L)}
        q.play(m);
      }
      if(ok&&!q.status().over&&!q.inCheck())return q;
    }
    return null;
  }
  // --- generators: each returns {fen,flip?,kind,prompt,answer:[squares] | solution:[coords],ring:[squares],explain} ---
  function genCamelSq(){
    var n=12,q=new E.Position('12');q.b.fill(0);
    var cs=rnd(2,9)+n*rnd(2,9);q.b[cs]=7;
    var used={};used[cs]=1;
    function put(v,lo,hi){for(var k=0;k<60;k++){var s=rnd(0,n*n-1);if(!used[s]&&(!lo||((s/n)|0)>=lo&&((s/n)|0)<=hi)){used[s]=1;q.b[s]=v;return}}}
    put(6,9,11);put(-6,0,2);
    var extra=rnd(3,6),types=[1,2,3,4,5,7,-1,-2,-3,-4,-5,-7];
    for(var i=0;i<extra;i++)put(pick(types));
    q.turn=1;q.rights=0;q.ep=-1;q.hm=0;
    var ans=attackSquares(q,cs);
    return {fen:q.fen(),kind:'camelsq',multi:true,
      prompt:'Нажмите на все поля, которые бьёт белый верблюд (на него указывает кольцо). Поля с фигурами тоже считаются.',
      answer:ans,ring:[cs],
      explain:'Верблюд бьёт восемь полей на 3+1: три клетки по прямой и одна в сторону. Если часть полей за краем доски, их меньше.'};
  }
  function genCamelHit(){
    for(var t=0;t<300;t++){
      var q=randomPos(14,40,true);if(!q)continue;
      var cands=[];
      for(var s=0;s<q.n*q.n;s++){if(q.b[s]===-7){
        var hit=attackSquares(q,s).filter(function(x){return q.b[x]>0});
        if(hit.length>=1&&hit.length<=3)cands.push({s:s,hit:hit})}}
      if(!cands.length)continue;
      var c=pick(cands);
      return {fen:q.fen(),kind:'camelhit',multi:true,
        prompt:'Ход белых. Чёрный верблюд (кольцо) бьёт часть ваших фигур. Нажмите на все белые фигуры и пешки под его ударом.',
        answer:c.hit,ring:[c.s],
        explain:'Верблюд соперника бьёт поля на 3+1. Соседние клетки он не бьёт, поэтому фигура рядом с ним в безопасности от него.'};
    }
    return null;
  }
  function genLoose(own){
    for(var t=0;t<400;t++){
      var q=randomPos(14,44,true);if(!q)continue;
      var h=hanging(q,own?1:-1);
      if(h.length>=1&&h.length<=3)return {fen:q.fen(),kind:own?'looseown':'loose',multi:true,
        prompt:own?'Ход белых. Нажмите на все ваши фигуры (кроме пешек и короля), которые бьют чёрные и которые никто не защищает.':'Ход белых. Нажмите на все чёрные фигуры (кроме пешек и короля), которые вы бьёте и которые никто не защищает.',
        answer:h,ring:[],
        explain:own?'Фигура висит, если её бьёт соперник и свои фигуры её не прикрывают. Перед каждым ходом пройдите по своим фигурам и проверьте это.':'Висящая фигура это бесплатная добыча. Проверьте, нельзя ли её взять прямо сейчас, и не потеряете ли вы что-то после этого.'};
    }
    return null;
  }
  function genThreat(){
    for(var t=0;t<500;t++){
      var q=randomPos(15,45,true);if(!q||!q.hist.length)continue;
      var m=q.hist[q.hist.length-1],fr=m&255,to=(m>>8)&255,pc=q.b[to];
      if(pc>=0||Math.abs(pc)===6)continue;
      var mv=VAL[Math.abs(pc)];
      // attacks of the moved piece before and after
      var prev=new E.Position('12');for(var i=0;i<q.hist.length-1;i++)prev.play(q.hist[i]);
      var before=attackSquares(prev,fr),after=attackSquares(q,to),th=[];
      after.forEach(function(x){
        var p=q.b[x];if(p<=0||Math.abs(p)===6||Math.abs(p)===1)return;
        if(before.indexOf(x)>=0)return;
        if(VAL[p]>mv||!q.isAtt(x,1))th.push(x);
      });
      if(th.length>=1&&th.length<=2)return {fen:q.fen(),kind:'threat',multi:true,
        prompt:'Соперник только что сходил (ход выделен, фигура в кольце). Нажмите на ваши фигуры, которым этот ход создал угрозу: они дороже ходившей фигуры или никем не защищены.',
        answer:th,ring:[to],last:[fr,to],
        explain:'После хода соперника всегда спрашивайте: какие поля теперь бьёт эта фигура и что на них стоит. Именно так находят угрозы.'};
    }
    return null;
  }
  function genFork(){
    for(var t=0;t<500;t++){
      var q=randomPos(14,40,true);if(!q||q.inCheck())continue;
      var L=q.legal(),sols=[];
      for(var i=0;i<L.length;i++){
        var m=L[i],fr=m&255,to=(m>>8)&255,pc=q.b[fr],ap=Math.abs(pc);
        if(ap===1||ap===6)continue;
        q.make(m);
        var ok=!q.isAtt(to,-1);
        var targets=0;
        if(ok){attackSquares(q,to).forEach(function(x){var p=q.b[x];if(p>=0)return;var a=Math.abs(p);if(a===1)return;
          if(a===6||VAL[a]>VAL[ap]||!q.isAtt(x,-1))targets++});}
        q.unmake();
        if(ok&&targets>=2)sols.push(q.coord(m));
      }
      if(sols.length>=1&&sols.length<=3)return {fen:q.fen(),kind:'fork',solution:sols,ring:[],
        prompt:'Ход белых. Найдите ход, после которого фигура встаёт на безопасное поле и бьёт сразу две цели: короля или фигуры, которые дороже её или не защищены.',
        explain:'Вилка: одна фигура бьёт две цели сразу. Чтобы её найти, возьмите две цели и поищите поле, откуда видны обе. Для верблюда это поля на 3+1 от каждой.'};
    }
    return null;
  }
  var KINDS={camelsq:genCamelSq,camelhit:genCamelHit,loose:function(){return genLoose(false)},looseown:function(){return genLoose(true)},threat:genThreat,fork:genFork};
  function gen(kind){
    for(var i=0;i<4;i++){var it=KINDS[kind]();if(it)return it}
    return null;
  }
  return {gen:gen,attackSquares:attackSquares,hanging:hanging,KINDS:KINDS,sqName:sqName};
})();
if(typeof module!=='undefined')module.exports=DR;
