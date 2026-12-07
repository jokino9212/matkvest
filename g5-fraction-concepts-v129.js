/* MathQuest Grade 5 v129: seven properly scaffolded fraction concepts.
 * Every learner-facing question goes through makeG5Question, with 5 families
 * on each of the 3 practice tiers; fraction arithmetic uses reduced rationals.
 */
(function(){
'use strict';
if(typeof makeG5Question!=='function'||typeof g5q!=='function'||typeof g5nums!=='function'||typeof g5FractionChoices!=='function'||typeof frac!=='function')throw Error('v129 fraction prerequisites unavailable');
const IDS=['frac_equal','frac_reduce','frac_common_lcm','frac_compare_diff','frac_add_diff','frac_sub_diff','frac_mul_common'];
const previous=makeG5Question,covered=new Set(IDS);
const T=()=>Math.max(0,Math.min(2,Number(activeDifficulty())||0));
const F=()=>Math.max(0,Number(blockSession?.done)||0)%5,r=(a,b)=>ri(a,b);
const Q=(n,d)=>['rat',n,d],ADD=(...x)=>['add',...x],SUB=(x,y)=>['sub',x,y],MUL=(x,y)=>['mul',x,y],DIV=(x,y)=>['div',x,y],MAX=(...x)=>['max',...x],MIN=(...x)=>['min',...x],ABS=x=>['abs',x];
const NUM=x=>['num',x],DEN=x=>['den',x],LCM=(a,b)=>['lcm',a,b],GCD=(a,b)=>['gcd',a,b];
const gcd=(a,b)=>{a=Math.abs(a);b=Math.abs(b);while(b){const temp=a%b;a=b;b=temp;}return a};
const lcm=(a,b)=>a/gcd(a,b)*b;
function reduce(a,b){
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||b<=0)throw Error('Invalid exact fraction');
 const d=gcd(a,b);return {n:a/d,d:b/d};
}
function solve(node){
 if(!Array.isArray(node))throw Error('v129 missing rational expression');
 const [op,...x]=node,E=solve;
 if(op==='rat')return reduce(x[0],x[1]);
 if(op==='cmp')return {n:relation(E(x[0]),E(x[1]))+1,d:1};
 if(op==='add')return x.map(E).reduce((a,b)=>reduce(a.n*b.d+b.n*a.d,a.d*b.d),{n:0,d:1});
 if(op==='sub'){const a=E(x[0]),b=E(x[1]);return reduce(a.n*b.d-b.n*a.d,a.d*b.d)}
 if(op==='mul'){const a=E(x[0]),b=E(x[1]);return reduce(a.n*b.n,a.d*b.d)}
 if(op==='div'){const a=E(x[0]),b=E(x[1]);if(!b.n)throw Error('Division by zero');return reduce(a.n*b.d,a.d*b.n)}
 if(op==='max'||op==='min'){const vals=x.map(E);return vals.reduce((a,b)=>{
  const c=a.n*b.d-b.n*a.d;
  return op==='max'?(c>=0?a:b):(c<=0?a:b);
 })}
 if(op==='abs'){const a=E(x[0]);return reduce(Math.abs(a.n),a.d)}
 if(op==='num'){const a=E(x[0]);return {n:a.n,d:1}}
 if(op==='den'){const a=E(x[0]);return {n:a.d,d:1}}
 if(op==='lcm')return {n:lcm(x[0],x[1]),d:1};
 if(op==='gcd')return {n:gcd(x[0],x[1]),d:1};
 throw Error('Unknown fraction expression '+op);
}
const format=(a,b)=>frac(a,b);
const primeFactors=n=>{
 if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid factorization '+n);
 const f=[],original=n;
 for(let p=2;p*p<=n;p++)while(n%p===0){f.push(p);n/=p;}
 if(n>1)f.push(n);
 return {original,f};
};
function showFactors(n){
 const x=primeFactors(n);return n+' = '+(x.f.length?x.f.join(' · '):'1');
}
function workedLCM(denoms){
 const xs=[...new Set(denoms)].sort((a,b)=>a-b);
 if(xs.length===0||xs.some(x=>!Number.isSafeInteger(x)||x<=0))throw Error('Invalid denominator factors');
 const counts=new Map();
 for(const value of xs){
  const local=new Map();
  for(const p of primeFactors(value).f)local.set(p,(local.get(p)||0)+1);
  for(const [p,c] of local)counts.set(p,Math.max(counts.get(p)||0,c));
 }
 const terms=[...counts.entries()].sort((a,b)=>a[0]-b[0]).flatMap(([p,c])=>Array(c).fill(p));
 const common=terms.reduce((v,p)=>v*p,1);
 const factors=terms.length?terms.join(' · '):'1';
 const additional=xs.map(d=>common+' : '+d+' = '+common/d).join('; ');
 return {common,steps:'Разложим знаменатели на простые множители: '+xs.map(showFactors).join('; ')+'. Берём простые множители в наибольших количествах: '+factors+' = '+common+'. Дополнительные множители: '+additional+'.'};
}
function displayedArithmeticSteps(plan,short=false){
 const sequence=[];
 const lcmText=(worked,ds)=>short?(new Set(ds).size===1?'Знаменатели уже одинаковы.':'Наименьший общий знаменатель — '+worked.common+'.'):worked.steps;
 const value=x=>x.d===1?String(x.n):format(x.n,x.d);
 function visit(node){
  const op=node[0],args=node.slice(1);
  if(op==='rat')return {n:args[0],d:args[1]};
  if(op==='abs'){
   const raw=visit(args[0]),positive=reduce(Math.abs(raw.n),raw.d);
   sequence.push('Расстояние между значениями равно модулю разности: |'+value(raw)+'| = '+value(positive)+'.');
   return positive;
  }
  if(!['add','sub','mul','cmp','max','min'].includes(op))return solve(node);
  if(op==='mul'){
   const left=visit(args[0]),right=visit(args[1]),result=solve(node);
   const first=gcd(left.n,right.d),second=gcd(right.n,left.d);
   const n1=left.n/first,n2=right.n/second,d1=left.d/second,d2=right.d/first;
   const cancellation=[
    first>1?'сокращаем '+left.n+' и '+right.d+' на '+first:'',
    second>1?'сокращаем '+right.n+' и '+left.d+' на '+second:''
   ].filter(Boolean);
   sequence.push('Умножаем '+value(left)+' · '+value(right)+'. '+
    (cancellation.length?'Перед умножением '+cancellation.join(', ')+'. ':'')+
    format(n1+' · '+n2,d1+' · '+d2)+' = '+format(n1*n2,d1*d2)+
    (n1*n2===result.n&&d1*d2===result.d?'.':' = '+value(result)+'.'));
   return result;
  }
  if(op==='cmp'||op==='max'||op==='min'){
   const values=args.map(visit),common=workedLCM(values.map(v=>v.d)),nums=values.map(v=>v.n*(common.common/v.d));
   const answer=solve(node);
   const conclusion=op==='cmp'
    ?nums[0]+' '+(comparisonSigns[answer.n]==='<'?'&lt;':comparisonSigns[answer.n])+' '+nums[1]
    :(op==='max'?'Наибольшее':'Наименьшее')+' значение '+value(answer);
   sequence.push(lcmText(common,values.map(v=>v.d))+' При одном знаменателе сравниваем числители: '+nums.join(', ')+'. '+conclusion+'.');
   return answer;
  }
  const values=args.map(visit);
  let acc=values[0];
  for(let i=1;i<values.length;i++){
   const next=values[i],worked=workedLCM([acc.d,next.d]),common=worked.common;
   const left=acc.n*(common/acc.d),right=next.n*(common/next.d);
   const numerator=op==='add'?left+right:left-right;
   const res=reduce(numerator,common);
   const symbol=op==='add'?'+':'−';
   sequence.push(lcmText(worked,[acc.d,next.d])+' Приводим дроби: '+format(acc.n,acc.d)+' = '+format(left,common)+', '+format(next.n,next.d)+' = '+format(right,common)+'. '+format('('+left+' '+symbol+' '+right+')',common)+' = '+format(numerator,common)+'.'+(res.d!==common?' Сокращаем до '+(res.d===1?res.n:format(res.n,res.d))+'.':''));
   acc=res;
  }
  return acc;
 }
 visit(plan);
 return sequence.join(' ');
}
function reductionSteps(values){
 return values.map(([a,b])=>{
  const divisor=gcd(a,b),n=a/divisor,d=b/divisor;
  return 'Разложим числитель и знаменатель: '+showFactors(a)+'; '+showFactors(b)+'. Общие простые множители дают НОД '+divisor+'. Делим оба числа на '+divisor+': '+a+'/'+b+' = '+n+'/'+d+'.';
 }).join(' ');
}

function safeFractionChoices(n,d){
 // The legacy helper sometimes leaves only two choices after deduplication.
 // Construct four mathematically distinct, properly rendered alternatives.
 const list=[],seen=new Set();
 function add(x,y,key){
  if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||x<0||y<2)return;
  const z=reduce(x,y),canonical=z.n+'/'+z.d;
  if(z.d<2||seen.has(canonical))return;
  list.push({key,label:format(z.n,z.d)});seen.add(canonical);
 }
 add(n,d,n+'/'+d);
 const variants=[
  [n+1,d],[n+2,d],[n,d+1],[n+1,d+1],[n,d+2],[Math.max(1,n-1),d],
  [n+3,d],[n+2,d+1],[n+1,d+2],[Math.max(1,n-2),d+1],[n+1,d+3]
 ];
 for(let i=0;i<variants.length&&list.length<4;i++)add(variants[i][0],variants[i][1],'wrong_v129_'+i);
 if(list.length!==4||list[0].key!==n+'/'+d)throw Error('v129 cannot construct distinct fraction distractors');
 return list;
}
// §33: two continuous bars represent exactly the SAME unit interval.
// Splitting every original share into k equal shares preserves the shaded quantity.
function equalFractionPropertyModel(a,d,k){
 if(!Number.isSafeInteger(a)||!Number.isSafeInteger(d)||!Number.isSafeInteger(k)||
    a<1||a>=d||d<2||k<2||d*k>70)
  throw Error('§33 invalid same-whole fraction illustration');
 const x0=94,wholeWidth=480,h=29,rows=[
  {n:a,den:d,y:8,label:'До'},
  {n:a*k,den:d*k,y:55,label:'После'}
 ];
 const pictures=rows.map(({n,den,y,label})=>{
  const cell=wholeWidth/den;
  const cells=Array.from({length:den},(_,i)=>'<rect x="'+(x0+i*cell).toFixed(4)+
   '" y="'+y+'" width="'+cell.toFixed(4)+'" height="'+h+
   '" fill="'+(i<n?'#5d9cdc':'#edf3fc')+'"/>').join('');
  const cuts=Array.from({length:den-1},(_,i)=>{
   const x=(x0+(i+1)*cell).toFixed(4);
   return '<line x1="'+x+'" x2="'+x+'" y1="'+y+'" y2="'+(y+h)+
    '" stroke="#52617a" stroke-width="'+((i+1)%k===0?1.1:0.6)+'"/>';
  }).join('');
  return '<text x="3" y="'+(y+20)+'" font-size="15" fill="currentColor">'+label+
   '</text>'+cells+cuts+'<rect x="'+x0+'" y="'+y+'" width="'+wholeWidth+
   '" height="'+h+'" fill="none" stroke="#52617a" stroke-width="2"/>';
 }).join('');
 const label='Основное свойство дроби: одинаковые целые. '+a+'/'+d+
  ' равно '+(a*k)+'/'+(d*k)+'. Закрашена одна и та же доля, каждая старая часть '+
  'разделена ещё на '+k+' равных частей.';
 return '<div class="mk-g5-equal-property" style="width:100%;max-width:650px;overflow:hidden;margin:8px auto">'+
  '<svg class="mk-g5-equal-property-svg" role="img" aria-label="'+label+
  '" viewBox="0 0 590 100" width="100%" style="display:block;height:auto" '+
  'preserveAspectRatio="xMidYMid meet">'+pictures+'</svg></div>';
}

// §34: demonstrate reduction without changing how much of one whole is shaded.
function reductionWholeDiagram(n,d,k){
 if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||!Number.isSafeInteger(k)||
    n<1||n>=d||k<2||d*k>55)throw Error('§34 invalid reduction diagram');
 const x0=90,width=480,h=29;
 const bars=[{num:n*k,den:d*k,y:8,name:'Было'},
             {num:n,den:d,y:55,name:'Стало'}];
 const rows=bars.map(row=>{
  const unit=width/row.den;
  const cells=Array.from({length:row.den},(_,i)=>'<rect x="'+(x0+i*unit).toFixed(4)+
   '" y="'+row.y+'" width="'+unit.toFixed(4)+'" height="'+h+'" fill="'+
   (i<row.num?'#5d9cdc':'#edf3fc')+'"/>').join('');
  const lines=Array.from({length:row.den-1},(_,i)=>{
   const x=(x0+(i+1)*unit).toFixed(4);
   return '<line x1="'+x+'" x2="'+x+'" y1="'+row.y+'" y2="'+(row.y+h)+
    '" stroke="#52617a" stroke-width="0.9"/>';
  }).join('');
  return '<text x="3" y="'+(row.y+20)+'" font-size="14" fill="currentColor">'+row.name+
   '</text>'+cells+lines+'<rect x="'+x0+'" y="'+row.y+'" width="'+width+
   '" height="'+h+'" fill="none" stroke="#52617a" stroke-width="2"/>';
 }).join('');
 const caption='Сокращение дроби '+(n*k)+'/'+(d*k)+' на '+k+
   ' даёт '+n+'/'+d+'. На двух полосах одинаковое целое: одинаковая длина '+
   'закрашенной части, части каждой полосы равны.';
 return '<div style="width:100%;max-width:650px;overflow:hidden;margin:8px auto">'+
  '<svg class="mk-g5-reduction-diagram" role="img" aria-label="'+caption+
  '" viewBox="0 0 590 100" width="100%" style="display:block;height:auto" '+
  'preserveAspectRatio="xMidYMid meet">'+rows+'</svg></div>';
}

const section36=new Set(['frac_compare_diff','frac_add_diff','frac_sub_diff']);
const comparisonSigns=['<','=','>'];
const relation=(a,b)=>Math.sign(a.n*b.d-b.n*a.d);
const compare=(a,b)=>['cmp',a,b];

function section36Model(rows,den){
 const colors=['#5d9cdc','#edf3fc'];
 const width=456,h=22,x=12,cell=width/den;
 const bars=rows.map((n,i)=>{
  const y=6+30*i;
  const parts=Array.from({length:den},(_,j)=>'<rect x="'+(x+j*cell).toFixed(3)+'" y="'+y+
   '" width="'+cell.toFixed(3)+'" height="'+h+'" fill="'+colors[Number(j>=n)]+'"/>').join('');
  const cuts=Array.from({length:den-1},(_,j)=>{
   const at=(x+(j+1)*cell).toFixed(3);
   return '<line x1="'+at+'" y1="'+y+'" x2="'+at+'" y2="'+(y+h)+'" stroke="#52617a" stroke-width="0.7"/>';
  }).join('');
  return '<g>'+parts+cuts+'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+h+
   '" fill="none" stroke="#52617a" stroke-width="1.5"/></g>';
 }).join('');
 return '<svg class="mk-g5-section36" role="img" aria-label="Одинаковые целые, в каждой полосе '+den+
  ' равных долей. Закрашено по строкам: '+rows.join(', ')+
  '." viewBox="0 0 480 '+(rows.length*30+3)+'" width="100%" style="display:block;max-width:480px;height:auto;margin:6px auto">'+bars+'</svg>';
}

function section36Spec(id,t,p){
 // One shared factor, two distinct denominators, and a third denominator for later tiers.
 const g=r(2,5+t),k=r(2,4+t),m=k+1,h=r(2,4+t);
 const d=g*k,e=g*m,j=g*h;
 const a=r(1,d-1),b=r(1,e-1),c=r(1,j-1);
 const A=Q(a,d),B=Q(b,e),C=Q(c,j),ONE=Q(1,1),HALF=Q(1,2);
 const f=format,S=x=>x[2]===1?String(x[1]):f(x[1],x[2]), sum=(x,y)=>S(x)+' + '+S(y), diff=(x,y)=>S(x)+' − '+S(y);
 const order=relation(solve(A),solve(B))>=0?[A,B]:[B,A];
 const [big,small]=order;
 const scaledDen=d*2,partLeft=r(1,d-1),partRight=r(1,scaledDen-1);
 const partA=Q(partLeft,d),partB=Q(partRight,scaledDen);
 const lesson=(text,plan,steps,diagram='')=>({id,t,p,text:text+diagram,plan,
  steps,mode:plan[0]==='cmp'?'sign':solve(plan).d===1?'int':'frac',
  why:displayedArithmeticSteps(plan,id==='frac_compare_diff'||id==='frac_add_diff'),factorAudit:null});
 const sign=(left,right,plan,steps,diagram='')=>lesson('Поставь знак: '+left+' □ '+right+'.',plan,steps,diagram);
 const calc=(text,plan,steps,diagram='')=>lesson('Вычисли '+text+'.',plan,steps,diagram);
 if(id==='frac_compare_diff'){
  if(t===0){
   if(p===0){
    const model=lesson('Сравни закрашенные части равных полос: верхняя □ нижняя.',
     compare(partA,partB),1,section36Model([partLeft*2,partRight],scaledDen));
    const a=partLeft*2,b=partRight,sign=comparisonSigns[Math.sign(a-b)+1];
    return {...model,why:'Обе полосы поделены на '+scaledDen+' одинаковых клеток. Вверху закрашено '+a+', внизу — '+b+'. Сравниваем '+a+' '+(sign==='<'?'&lt;':sign)+' '+b+'.'};
   }
   if(p===1){
    const den=[3,4,5,6,8][r(0,4)],left=Q(r(1,den-1),den),right=Q(r(1,2*den-1),2*den);
    return sign(S(left),S(right),compare(left,right),2);
   }
   if(p===2){
    const den=r(3,8),n=r(1,den-1),k=r(2,3);
    return {id,t,p,text:'Найди пропущенный числитель: '+format(n,den)+' = '+format('□',den*k)+'.',
     plan:Q(n*k,1),steps:2,mode:'int',factorAudit:null,
     why:'Знаменатель '+den+' умножили на '+k+'. Чтобы значение дроби не изменилось, умножаем числитель на то же число: '+n+' · '+k+' = '+(n*k)+'.'};
   }
   if(p===3){
    const den=r(4,10),left=Q(r(1,den-1),den);
    return lesson('Какая дробь больше: '+S(left)+' или '+S(HALF)+'? Если дроби равны, выбери их общее значение.',
     MAX(left,HALF),2);
   }
   const first=Q(r(1,4),5),second=Q(r(1,3),4),third=Q(r(1,2),3);
   return lesson('Найди наименьшую из трёх дробей: '+[first,second,third].map(S).join(', ')+'.',MIN(first,second,third),2);
  }
  if(t===1){
   if(p===0)return lesson('Найди наибольшую из дробей '+[A,B,C].map(S).join(', ')+'.',MAX(A,B,C),3);
   if(p===1)return lesson('Найди наименьшую из дробей '+[A,B,C].map(S).join(', ')+'.',MIN(A,B,C),3);
   if(p===2)return sign('('+sum(A,C)+')',S(B),compare(ADD(A,C),B),4);
   if(p===3)return sign('('+diff(big,small)+')',S(C),compare(SUB(big,small),C),4);
   return sign(S(A),'('+sum(B,C)+')',compare(A,ADD(B,C)),4);
  }
  if(p===0)return sign('('+sum(A,C)+')','('+sum(B,Q(1,d))+')',compare(ADD(A,C),ADD(B,Q(1,d))),5);
  if(p===1)return sign('('+diff(big,small)+')','('+diff(ONE,C)+')',compare(SUB(big,small),SUB(ONE,C)),5);
  if(p===2){
   const given=ADD(A,B),exact=relation(solve(given),solve(C))<0?A:C;
   return sign('('+sum(A,B)+' − '+S(exact)+')',S(HALF),compare(SUB(given,exact),HALF),5);
  }
  if(p===3)return sign('(2 − ('+sum(A,B)+'))','('+diff(Q(2,1),C)+')',compare(SUB(Q(2,1),ADD(A,B)),SUB(Q(2,1),C)),6);
  return sign('('+sum(A,B)+')','('+S(ONE)+' − ('+diff(ONE,C)+'))',compare(ADD(A,B),SUB(ONE,SUB(ONE,C))),6);
 }
 if(id==='frac_add_diff'){
  if(t===0){
   if(p===0){
    const n=r(1,d-1),b=r(1,scaledDen-n*2);
    const first=Q(n,d),second=Q(b,scaledDen);
    return calc(sum(first,second),ADD(first,second),2,section36Model([n*2,b,n*2+b],scaledDen));
   }
   if(p===1)return calc(sum(A,B),ADD(A,B),2);
   if(p===2){
    const left=Q(d-r(1,2),d),right=Q(e-r(1,2),e);
    return calc(sum(left,right),ADD(left,right),3);
   }
   if(p===3)return lesson('До обеда прошли '+S(A)+' км, после обеда — '+S(B)+' км. Сколько километров прошли всего?',ADD(A,B),2);
   const target=r(1,2),n=r(1,g-1),right=Q(k*(target*g-n),d);
   return calc(sum(Q(n,g),right),ADD(Q(n,g),right),3);
  }
  if(t===1){
   if(p===0)return calc(sum(A,B)+' + '+S(C),ADD(A,B,C),4);
   if(p===1)return calc(S(A)+' + ('+sum(B,C)+')',ADD(A,ADD(B,C)),4);
   if(p===2)return lesson('В кувшин налили '+S(A)+' л воды, потом '+S(B)+' л и ещё '+S(C)+' л. Сколько литров налили?',ADD(A,B,C),4);
   if(p===3)return calc(sum(A,Q(d-a,d))+' + '+S(C),ADD(A,Q(d-a,d),C),4);
   return calc('('+sum(A,B)+') + ('+sum(C,Q(1,e))+')',ADD(ADD(A,B),ADD(C,Q(1,e))),5);
  }
  // Comparable denominators keep the arithmetic short. The new challenge is the method.
  const [u,v,w]=[[4,6,12],[6,9,18],[8,12,24],[5,10,20],[6,8,24]][r(0,4)];
  const n=r(1,u-1),m=r(1,v-1),q=r(1,w-1);
  const x=Q(n,u),y=Q(m,v),z=Q(q,w),complement=Q(u-n,u);
  if(p===0){
   const grouped=lesson('Сгруппируй дроби так, чтобы сначала получить единицу. Вычисли '+S(x)+' + '+S(y)+' + '+S(complement)+' + '+S(z)+'.',
    ADD(ADD(x,complement),ADD(y,z)),4);
   return {...grouped,why:'У первой и третьей дробей общий знаменатель, а числители в сумме дают '+u+'. Сложим их первыми, чтобы получить 1. '+grouped.why};
  }
  if(p===1){
   const target=Q(r(w*2,w*3-1),w);
   return lesson('Три отрезка вместе составляют '+S(target)+' м. Длина первых двух — '+S(x)+' м и '+S(y)+' м. Найди длину третьего отрезка.',
    SUB(target,ADD(x,y)),4);
  }
  if(p===2){
   const first=ADD(x,y),second=ADD(z,complement);
   return lesson('Сравни пары. Поставь знак: ('+sum(x,y)+') □ ('+sum(z,complement)+').',compare(first,second),4);
  }
  if(p===3){
   const difference=Q(r(1,w-1),w);
   return lesson('Первый кусок ленты длиной '+S(x)+' м, второй — '+S(y)+' м. Третий на '+S(difference)+' м длиннее второго. Найди общую длину ленты.',
    ADD(x,y,ADD(y,difference)),4);
  }
  const whole=Q(3,1);
  return lesson('На работу было отведено 3 ч. На первую часть ушло '+S(x)+' ч, на вторую — '+S(y)+' ч, на третью — '+S(z)+' ч. Сколько времени осталось?',
   SUB(whole,ADD(x,y,z)),4);
 }
 if(t===0){
  if(p===0){
   const n=r(1,d-1),b=r(1,n*2-1);
   const first=Q(n,d),second=Q(b,scaledDen);
   return calc(diff(first,second),SUB(first,second),2,section36Model([n*2,b,n*2-b],scaledDen));
  }
  if(p===1)return calc(diff(big,small),SUB(big,small),2);
  if(p===2)return calc(diff(ONE,A),SUB(ONE,A),2);
  if(p===3){
   const length=Q(r(1,3)*d+a,d);
   return lesson('Было '+S(length)+' м ткани, отрезали '+S(B)+' м. Сколько метров осталось?',SUB(length,B),3);
  }
  return lesson('На сколько отличаются доли '+S(A)+' и '+S(B)+'?',ABS(SUB(A,B)),3);
 }
 if(t===1){
  if(p===0){
   const first=Q(d+a,d);
   return calc(S(first)+' − '+S(B)+' − '+f(1,d*e),SUB(SUB(first,B),Q(1,d*e)),4);
  }
  if(p===1)return calc(S(Q(2,1))+' − ('+sum(A,B)+')',SUB(Q(2,1),ADD(A,B)),4);
  if(p===2)return calc(S(ONE)+' − ('+diff(big,small)+')',SUB(ONE,SUB(big,small)),4);
  if(p===3)return lesson('В канистре было '+S(Q(2,1))+' л воды. Из неё вылили '+S(A)+' л, затем долили '+S(B)+' л. Сколько литров стало?',ADD(SUB(Q(2,1),A),B),4);
  return calc('('+sum(A,B)+') − '+S(Q(1,d*e)),SUB(ADD(A,B),Q(1,d*e)),4);
 }
 if(p===0)return calc(S(Q(3,1))+' − '+S(A)+' − '+S(B)+' − '+S(C),SUB(SUB(SUB(Q(3,1),A),B),C),6);
 if(p===1)return calc('('+sum(Q(2,1),A)+') − ('+sum(B,C)+')',SUB(ADD(Q(2,1),A),ADD(B,C)),5);
 if(p===2)return calc(S(Q(2,1))+' − ('+S(A)+' + ('+diff(ONE,C)+'))',SUB(Q(2,1),ADD(A,SUB(ONE,C))),5);
 if(p===3)return lesson('Первый маршрут состоит из участков '+S(ONE)+' км и '+S(A)+' км, второй — из '+S(B)+' км и '+S(C)+' км. На сколько километров различаются длины маршрутов?',ABS(SUB(ADD(ONE,A),ADD(B,C))),6);
 return calc(S(Q(3,1))+' − ('+sum(A,B)+') − ('+diff(ONE,C)+')',SUB(SUB(Q(3,1),ADD(A,B)),SUB(ONE,C)),6);
}

function productModel(a,d,b,e){
 const cellWidth=390/d,cellHeight=132/e;
 const rows=Array.from({length:e},(_,y)=>Array.from({length:d},(_,x)=>{
  const fill=x<a&&y<b?'#397dbe':x<a||y<b?'#c4ddf5':'#edf3fc';
  return '<rect x="'+(5+x*cellWidth).toFixed(3)+'" y="'+(5+y*cellHeight).toFixed(3)+
   '" width="'+cellWidth.toFixed(3)+'" height="'+cellHeight.toFixed(3)+'" fill="'+fill+'" stroke="#52617a" stroke-width=".55"/>';
 }).join('')).join('');
 return '<svg class="mk-g5-section37" role="img" aria-label="Прямоугольник: '+d+' столбцов и '+e+
  ' строк. Выделено столбцов: '+a+', строк: '+b+'. Тёмные клетки показывают пересечение."'+
  ' viewBox="0 0 400 142" width="100%" style="display:block;max-width:400px;height:auto;margin:6px auto">'+rows+'</svg>';
}

function multiplicationSpec(id,t,p){
 const d=r(3,9+3*t),e=r(4,10+3*t),a=r(1,d-1),b=r(1,e-1),n=r(2,8+2*t);
 const A=Q(a,d),B=Q(b,e),C=Q(r(1,4),r(5,9+2*t)),N=Q(n,1);
 const show=([,x,y])=>y===1?String(x):format(x,y);
 const product=(...args)=>args.map(show).join(' · ');
 const task=(text,plan,steps)=>({id,t,p,text,plan,steps,mode:solve(plan).d===1?'int':'frac',
  why:displayedArithmeticSteps(plan),factorAudit:null});
 const calculate=(expr,plan,steps)=>task('Вычисли '+expr+'.',plan,steps);
 if(t===0){
  if(p===0)return task('Вычисли '+product(A,B)+'.'+productModel(a,d,b,e),MUL(A,B),2);
  if(p===1)return calculate(product(N,A),MUL(N,A),2);
  if(p===2)return task('Стороны прямоугольника равны '+show(A)+' м и '+show(B)+' м. Найди площадь в квадратных метрах.',MUL(A,B),2);
  if(p===3){
   const k=r(2,5);
   const left=Q(k*a,d*k+1),right=Q(b,k*e);
   return task('Сократи перед умножением и вычисли '+product(left,right)+'.',MUL(left,right),3);
  }
  // A reciprocal pair with one additional natural factor can give an integer.
  const inverse=Q(d,a);
  return calculate(product(A,inverse,N),MUL(MUL(A,inverse),N),3);
 }
 const sum=(x,y)=>show(x)+' + '+show(y),diff=(x,y)=>show(x)+' − '+show(y);
 if(t===1){
  if(p===0)return calculate('('+sum(A,B)+') · '+show(C),MUL(ADD(A,B),C),4);
  if(p===1)return calculate(show(A)+' · ('+diff(Q(1,1),B)+')',MUL(A,SUB(Q(1,1),B)),4);
  if(p===2)return calculate(product(A,B,C),MUL(MUL(A,B),C),4);
  if(p===3)return task('Стороны прямоугольника равны '+show(A)+' м и '+show(B)+' м. К первой стороне прибавили '+show(C)+' м. Найди новую площадь в квадратных метрах.',MUL(ADD(A,C),B),4);
  const left=Q(d+a,d),right=Q(e+b,e);
  return calculate(product(left,right,C),MUL(MUL(left,right),C),5);
 }
 if(p===0)return calculate('('+sum(A,B)+') · ('+diff(Q(1,1),C)+')',MUL(ADD(A,B),SUB(Q(1,1),C)),5);
 if(p===1)return calculate(product(A,B)+' + '+product(B,C),ADD(MUL(A,B),MUL(B,C)),5);
 if(p===2)return calculate('('+sum(A,B)+') · '+show(C)+' − '+product(B,C),SUB(MUL(ADD(A,B),C),MUL(B,C)),6);
 if(p===3)return task('Стороны прямоугольника равны '+show(A)+' м и '+show(B)+' м. Каждую сторону увеличили на '+show(C)+' м. Найди новую площадь в квадратных метрах.',MUL(ADD(A,C),ADD(B,C)),5);
 return calculate('('+sum(A,B)+') · '+product(C,N)+' + '+product(A,C),ADD(MUL(MUL(ADD(A,B),C),N),MUL(A,C)),6);
}

function makeSpec(id,t,p){
 if(id==='frac_mul_common')return multiplicationSpec(id,t,p);
 if(section36.has(id))return section36Spec(id,t,p);
 const d=id==='frac_equal'?(t===0?r(4,10):t===1&&p<=1?r(4,8):t===1?r(5,13):r(6,18)):r(4,9+t*2),e=r(3,10+t*2),a=r(1,d-1),b=r(1,e-1),k=id==='frac_equal'&&t===1&&p<=1?r(2,5):r(2,5+t),m=r(2,4+t),c=r(2,5+t),h=r(2,5+t);
 const f1=Q(a,d),f2=Q(b,e);
 const s=(n,den)=>format(n,den);
 const common=lcm(d,e);
 let tasks;
 if(id==='frac_equal'){
  if(t===0)tasks=[
   ['Дробь '+s(a,d)+' расширили умножением числителя и знаменателя на '+k+'. Каким стал числитель?',Q(a*k,1),'При расширении дроби умножаем оба компонента на один множитель.',1,'int'],
   ['В дроби '+s(a,d)+' умножили числитель и знаменатель на '+k+'. Каким стал знаменатель?',Q(d*k,1),'Знаменатель умножается на тот же дополнительный множитель.',1,'int'],
   ['Какую несократимую дробь обозначает '+s(a*k,d*k)+'?',f1,'Делим числитель и знаменатель на общий множитель, затем сокращаем до конца.',2,'frac'],
   ['В равенстве '+s(a,d)+' = '+s(a*k,d*k)+' на сколько увеличился числитель?',Q(a*(k-1),1),'Разница между новым и старым числителем.',2,'int'],
   ['Числитель '+a+' при расширении дроби '+s(a,d)+' стал '+(a*k)+'. Во сколько раз расширили дробь?',Q(k,1),'Разделим новый числитель на старый.',2,'int']
  ];else if(t===1)tasks=[
   ['Найди пропущенный числитель: '+s(a,d)+' = x/'+(d*k)+'.',Q(a*k,1),'Знаменатель увеличился в '+k+' раз; умножим и числитель.',2,'int'],
   ['Найди пропущенный знаменатель: '+s(a,d)+' = '+(a*k)+'/x.',Q(d*k,1),'Умножим знаменатель на коэффициент расширения.',2,'int'],
   ['Дробь '+s(a,d)+' расширили на '+k+', затем ещё на '+m+'. Каким стал знаменатель?',Q(d*k*m,1),'Дважды умножим исходный знаменатель.',3,'int'],
   ['Дробь '+s(a*k*m,d*k*m)+' сначала сократили на '+k+'. Какой теперь числитель?',Q(a*m,1),'Делим числитель на первый общий множитель.',2,'int'],
   ['Чему равно в несократимом виде '+s(a*k*m,d*k*m)+'?',f1,'Общие множители '+k+' и '+m+' сокращаются; затем сокращаем полностью.',3,'frac']
  ];else tasks=[
   ['После расширения '+s(a,d)+' сначала на '+k+', затем на '+m+' получили дробь с каким числителем?',Q(a*k*m,1),'Выполним два последовательных расширения.',3,'int'],
   ['Дробь '+s(a*k*m,d*k*m)+' сократили сначала на '+k+', затем на '+m+'. Каков знаменатель после указанных двух сокращений?',Q(d,1),'Последовательно разделим числитель и знаменатель на '+k+' и '+m+'.',3,'int'],
   ['Дробь '+s(a,d)+' расширили на '+k+' и '+m+' последовательно. На сколько итоговый знаменатель больше исходного?',Q(d*(k*m-1),1),'Вычислим новый знаменатель d·k·m и вычтем исходный d.',4,'int'],
   ['Дробь '+s(a*k*m,d*k*m)+' сократили на '+k+', а затем снова расширили на '+c+'. Какой числитель получился?',Q(a*m*c,1),'Сначала делим числитель, затем умножаем.',4,'int'],
   ['Представь '+s(a*k*m,d*k*m)+' в виде несократимой обыкновенной дроби после всех возможных сокращений.',f1,'Сократим общие множители и найдём НОД оставшихся числителя и знаменателя.',4,'frac']
  ];
 }
 if(id==='frac_reduce'){
  // §34 only reduces fractions, including staged reductions and GCD.
  // No premature cross-denominator addition or multiplication from later sections.
  const several=k*m*c,threeNum=a*several,threeDen=d*several;
  if(t===0)tasks=[
   ['Сократи дробь '+s(a*k,d*k)+' до несократимого вида.',f1,
    'Разделим оба числа на общий множитель, потом на их оставшийся НОД.',2,'frac'],
   ['У дроби '+s(b*m,e*m)+' сначала сократи множитель '+m+', затем доведи сокращение до конца. Какая дробь получится?',f2,
    'Сначала делим оба числа на '+m+', затем на НОД '+gcd(b,e)+'.',2,'frac'],
   ['Найди НОД числителя и знаменателя дроби '+s(a*k,d*k)+'.',Q(gcd(a*k,d*k),1),
    'Найдём наибольшее число, на которое делятся оба компонента.',2,'int'],
   ['У дроби '+s(a*k,d*k)+' после деления числителя и знаменателя на '+k+' каким станет знаменатель?',Q(d,1),
    'Знаменатель '+(d*k)+' делим на '+k+'. Получаем '+d+'.',2,'int'],
   ['После деления числителя и знаменателя дроби '+s(a*k,d*k)+' на '+k+' каким станет числитель?',Q(a,1),
    'Числитель '+(a*k)+' делим на '+k+'. Получаем '+a+'.',2,'int']
  ];else if(t===1)tasks=[
   ['Сократи дробь '+s(a*k*m,d*k*m)+' до несократимого вида.',f1,
    'По очереди сократим на '+k+', '+m+' и оставшийся НОД.',3,'frac'],
   ['У дроби '+s(a*k*m,d*k*m)+' сначала сократили на '+k+'. Каким стал знаменатель?',Q(d*m,1),
    'После одного сокращения осталось '+d+' · '+m+' = '+(d*m)+'.',3,'int'],
   ['Найди НОД числителя и знаменателя дроби '+s(a*k*m,d*k*m)+'.',Q(gcd(a*k*m,d*k*m),1),
    'Общие множители '+k+' и '+m+' не забываем: НОД = '+gcd(a,d)+' · '+k+' · '+m+'.',3,'int'],
   ['Дробь '+s(a*k*m,d*k*m)+' сократили сначала на '+k+', затем на '+m+'. Какой числитель получился?',Q(a,1),
    'Числитель последовательно делим на '+k+' и на '+m+'.',3,'int'],
   ['После сокращения дроби '+s(a*k*m,d*k*m)+' сначала на '+k+', затем на '+m+' найди НОД оставшихся числителя и знаменателя.',Q(gcd(a,d),1),
    'После двух сокращений остаётся '+a+'/'+d+'. Найдём НОД оставшихся чисел.',4,'int']
  ];else tasks=[
   ['Найди НОД числителя и знаменателя дроби '+s(threeNum,threeDen)+'.',Q(gcd(threeNum,threeDen),1),
    'Сначала раскладываем числитель и знаменатель на множители, затем ищем полный НОД.',4,'int'],
   ['Дробь '+s(threeNum,threeDen)+' последовательно сократили на '+k+', '+m+' и '+c+'. Каким стал числитель?',Q(a,1),
    'Проводим три последовательных сокращения без изменения значения дроби.',4,'int'],
   ['Дробь '+s(a*k*m,d*k*m)+' сократили на '+k+', затем на '+m+', после этого сократили полностью. Какую несократимую дробь получили?',f1,
    'После двух сокращений получим '+a+'/'+d+', потом сократим на НОД.',5,'frac'],
   ['После сокращения дроби '+s(a*k*m,d*k*m)+' на '+k+' и '+m+' оба оставшихся числа снова умножили на '+c+'. Затем дробь сократили полностью. Какая несократимая дробь получилась?',f1,
    'Сокращение и последующее расширение на одинаковый множитель не изменяют дробь.',5,'frac'],
   ['Дробь '+s(threeNum,threeDen)+' сократили на '+k+', затем на '+m+' и '+c+', затем на НОД полученных чисел. Какой знаменатель остался?',Q(d/gcd(a,d),1),
    'После трёх сокращений остаётся '+a+'/'+d+'. Затем делим знаменатель на НОД '+gcd(a,d)+'.',5,'int']
  ];
 }
 if(id==='frac_common_lcm'){
  if(t===0)tasks=[
   ['Найди наименьший общий знаменатель дробей '+s(1,d)+' и '+s(1,e)+'.',Q(common,1),'НОК двух знаменателей — наименьшее число, кратное обоим.',2,'int'],
   ['К знаменателю '+d+' и кратному ему '+(d*k)+' найди НОК.',Q(d*k,1),'Если одно число кратно другому, НОК — большее.',2,'int'],
   ['Для дробей '+s(a,d)+' и '+s(1,d*k)+' найди наименьший общий знаменатель.',Q(d*k,1),'Второй знаменатель кратен первому.',2,'int'],
   ['Дробь '+s(a,d)+' привели к знаменателю '+(d*k)+'. Найди новый числитель.',Q(a*k,1),'Дополнительный множитель равен '+k+'.',2,'int'],
   ['Какой дополнительный множитель нужен для знаменателя '+d+', чтобы получить '+(d*m)+'?',Q(m,1),'Делим новый знаменатель на старый.',2,'int']
  ];else if(t===1)tasks=[
   ['Найди наименьший общий знаменатель '+d+', '+e+' и '+(d*k)+'.',Q(lcm(common,d*k),1),'Постепенно ищем НОК для трёх знаменателей.',3,'int'],
   ['Первую дробь '+s(a,d)+' привели к НОК знаменателей '+d+' и '+e+'. Каким стал её числитель?',Q(a*(common/d),1),'Найдём НОК и дополнительный множитель для первой дроби.',3,'int'],
   ['Вторую дробь '+s(b,e)+' привели к НОК '+common+'. Какой получился числитель?',Q(b*(common/e),1),'Общий знаменатель делим на исходный и умножаем числитель.',3,'int'],
   ['Найди сумму дополнительных множителей для знаменателей '+d+' и '+e+'.',Q(common/d+common/e,1),'Разложим знаменатели на простые множители, найдём НОК '+common+'. Дополнительные множители: '+common+'/'+d+' = '+(common/d)+' и '+common+'/'+e+' = '+(common/e)+'. Их сумма '+(common/d+common/e)+'.',3,'int'],
   ['Найди НОК знаменателей дробей '+s(a,d*k)+' и '+s(b,e)+'.',Q(lcm(d*k,e),1),'Сопоставим кратные обоих знаменателей.',3,'int']
  ];else tasks=[
   ['Найди НОК для знаменателей '+d+', '+e+' и '+(d*m)+'.',Q(lcm(common,d*m),1),'НОК трёх чисел через разложение на простые множители.',4,'int'],
   ['Приведи '+s(a,d)+' к НОК знаменателей '+d+', '+e+', '+(d*m)+'. Каким станет числитель?',Q(a*(lcm(common,d*m)/d),1),'Сначала НОК трёх, затем дополнительный множитель.',4,'int'],
   ['Приведи '+s(b,e)+' к НОК трёх знаменателей '+d+', '+e+' и '+(e*k)+'. Найди числитель.',Q(b*(lcm(common,e*k)/e),1),'Определяем НОК трёх знаменателей и умножаем числитель.',4,'int'],
   ['Приведи знаменатели '+d+', '+e+' и '+(d*e)+' к наименьшему общему. Найди сумму трёх дополнительных множителей.',Q(lcm(common,d*e)/d+lcm(common,d*e)/e+lcm(common,d*e)/(d*e),1),'Разложим все три знаменателя на простые множители. Найдём НОК '+lcm(common,d*e)+'. Дополнительные множители: '+(lcm(common,d*e)/d)+', '+(lcm(common,d*e)/e)+' и '+(lcm(common,d*e)/(d*e))+'. Сложим их.',5,'int'],
   ['Найди НОК чисел '+(d*k)+', '+(e*m)+' и '+d+'.',Q(lcm(lcm(d*k,e*m),d),1),'Разложим три знаменателя на простые множители и соберём НОК.',4,'int']
  ];
 }
 if(!tasks||tasks.length!==5)throw Error('v129 no task family '+id+' '+t);
 let [text,plan,why,steps,mode]=tasks[p];
 if(id==='frac_reduce'&&t===0)text+=' '+reductionWholeDiagram(p===1?b:a,p===1?e:d,p===1?m:k);
 // §33 introductory and first practice models make equivalence visible, never just asserted.
 if(id==='frac_equal'&&(t===0||t===1&&(p===0||p===1)))
  text+=' '+equalFractionPropertyModel(a,d,k);
 let worked='',factorAudit=null;
 if(id==='frac_common_lcm'){
  const byTier=[
   [[d,e],[d,d*k],[d,d*k],[d,d*k],[d,d*m]],
   [[d,e,d*k],[d,e],[d,e],[d,e],[d*k,e]],
   [[d,e,d*m],[d,e,d*m],[d,e,e*k],[d,e,d*e],[d*k,e*m,d]]
  ];
  const detail=workedLCM(byTier[t][p]);worked=detail.steps;factorAudit={denominators:byTier[t][p],lcm:detail.common};
 }else if(id==='frac_reduce'){
  const primary=t===0?(p===1?[b*m,e*m]:[a*k,d*k]):
   t===1?[a*k*m,d*k*m]:
   (p===0||p===1||p===4)?[a*k*m*c,d*k*m*c]:[a*k*m,d*k*m];
  worked=reductionSteps([primary]);
 }else if(id==='frac_equal'&&((t===0&&p===2)||((t===1||t===2)&&p===4))){
  worked=reductionSteps([t===0?[a*k,d*k]:[a*k*m,d*k*m]]);
 }
 return {id,t,p,text,plan,why:why+(worked?' '+worked:''),steps,mode,factorAudit};
}
function question(id){
 const t=T(),p=F();
 let data,v;
 for(let attempt=0;attempt<50;attempt++){
  data=makeSpec(id,t,p);
  v=solve(data.plan);
  // Never present 0 or 1 as an ordinary fraction with denominator >= 2.
  if(data.mode!=='frac'||v.d!==1)break;
 }
 if(data.mode==='frac'&&v.d===1)throw Error('v129 cannot generate fraction '+id+'/'+t+'/'+p);
 if(!Number.isSafeInteger(v.n)||!Number.isSafeInteger(v.d)||v.n<0||v.d<=0||v.n>200000000)throw Error('v129 invalid rational answer '+id+'/'+t+'/'+p+' '+v.n+'/'+v.d);
 const key='v129_'+id+'_L'+t+'_F'+p;
 let options,correct,mode=data.mode;
 if(mode==='sign'){
  options=comparisonSigns.map((label,i)=>({label,key:String(i)}));correct=String(v.n);
 }else if(mode==='frac'){
  if(v.d===1)throw Error('v129 unexpectedly integer fraction '+key);
  options=safeFractionChoices(v.n,v.d);correct=v.n+'/'+v.d;
 }else{
  if(v.d!==1)throw Error('v129 integer family produced fraction '+key);
  options=g5nums(v.n,[v.n+1,v.n+2,v.n+3]);correct=String(v.n);
 }
 const answer=options.find(option=>String(option.key)===correct).label;
 const q=g5q(data.text,options,correct,data.why+' Ответ: '+(answer==='<'?'&lt;':answer)+'.',key);
 const keys=q.choices.filter(c=>String(c.key)===String(q.correct));
 if(keys.length!==1||new Set(q.choices.map(c=>String(c.label))).size!==q.choices.length)throw Error('v129 duplicate answers '+key);
 return {text:q.text,ans:String(q.correct),choices:q.choices,ex:q.explain,
  sourceTopicId:id,templateId:q.templateId,sig:['g5',id,'v129',t,p,q.text,correct].join(':'),
  correctLabel:String(keys[0].label),correctText:String(keys[0].label),
  mk129:{id,t,p,steps:data.steps,mode,plan:data.plan,expected:v,factorAudit:data.factorAudit}};
}
makeG5Question=function(id){return covered.has(id)?question(id):previous.apply(this,arguments)};
const originalLesson=g5Lesson;
g5Lesson=function(id){
 const html=originalLesson.apply(this,arguments),f=format;
 if(id==='frac_compare_diff')return html+'<div class="g5-theory"><p><b>Как увидеть сравнение.</b> Возьми две полосы одинаковой длины и раздели обе на 6 равных клеток. Доля '+f(1,2)+' занимает 3 клетки, а '+f(2,3)+' — 4. Значит, '+f(1,2)+' &lt; '+f(2,3)+'.</p><p><b>Если две дроби равны.</b> Чтобы получить знаменатель 6 из 3, умножаем на 2. С числителем поступаем так же: '+f(2,3)+' = '+f(4,6)+'.</p></div>';
 if(id==='frac_add_diff')return html+'<div class="g5-theory"><p><b>Как посчитать проще.</b> В сумме '+f(3,4)+' + '+f(1,6)+' + '+f(1,4)+' сначала сложи четверти: '+f(3,4)+' + '+f(1,4)+' = 1. Получается '+f(7,6)+'. Не нужно приводить все три дроби к общему знаменателю.</p><p><b>Как найти недостающую часть.</b> Из общей длины вычти сумму известных длин. Если всего 2 м, а известные куски — '+f(1,2)+' и '+f(1,4)+' м, их сумма '+f(3,4)+' м. Осталось 2 − '+f(3,4)+' = '+f(5,4)+' м.</p></div>';
 return html;
};
window.mkG5V129Tiered=IDS.slice();
})();
