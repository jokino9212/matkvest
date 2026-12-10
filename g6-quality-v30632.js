'use strict';
/* Grade 6: smaller arithmetic, varied steps, worked solutions. */
(()=>{
function g6BookDivisibilityRevised(topic,level,slot){
 const family=slot%5, [p,q]=g6RandomFrom([[2,3],[2,5],[2,7],[2,11],[2,13],[3,5],[3,7],[5,7]].filter(([x,y])=>x*y<=26));
 const r=ri(2,7),a=p*r,b=q*r,n=p*p*q;
 const g=gcd(a,b),l=lcm(a,b);
 const cases={
  prime_factorization:[
   [[`Какой самый маленький простой множитель числа ${n}?`,p],
    [`Какой самый большой простой множитель числа ${n}?`,q],
    [`Сколько простых множителей в разложении ${n}, если считать повторения?`,3],
    [`Сколько различных простых множителей в разложении ${n}?`,2],
    [`Разложение начинается так: ${n} = ${p} · ${p} · □. Какой простой множитель пропущен?`,q]],
   [[`Число ${n} разделили на его наибольший простой множитель ${q}. Сколько простых множителей с повторениями осталось в разложении частного?`,2],
    [`Сколько раз простой множитель ${p} входит в разложение числа ${n*q}?`,2],
    [`Найди сумму различных простых множителей числа ${n}.`,p+q],
    [`Из разложения ${n*p} убрали два множителя ${p}. Какое число дают оставшиеся множители?`,p*q],
    [`Найди сумму простых множителей числа ${n}, считая повторения.`,2*p+q]],
   [[`Число ${n} умножили на ${p*q}. Сколько простых множителей с повторениями будет в разложении результата?`,5],
    [`Найди сумму всех простых множителей с повторениями в разложении произведения ${n} и ${p*q}.`,3*p+2*q],
    [`Числа ${n} и ${q*q*p} разложили на простые множители. Найди произведение простых множителей, которые встречаются в обоих разложениях, учитывая каждый общий простой множитель один раз.`,p*q],
    [`Из числа ${n*q} делением убрали все множители ${q}. На сколько полученное число больше ${p}?`,p*p-p],
    [`Число ${n} умножили на ${p*q}. На сколько больше простых множителей с повторениями стало в его разложении, чем различных?`,3]]
  ],
  prime_composite:[
   [[`Сколько натуральных делителей у простого числа ${q}?`,2],
    [`Кроме 1 и самого числа, сколько натуральных делителей у числа ${p*p}?`,1],
    [`Какой наименьший натуральный делитель числа ${n} больше 1?`,p],
    [`Какой делитель, кроме 1, есть у простого числа ${q}?`,q],
    [`Сколько простых чисел записано в списке 1; ${p}; ${q}; ${p*q}?`,2]],
   [[`Сколько составных чисел в списке 1; ${p}; ${q}; ${p*p}; ${p*q}?`,2],
    [`Сколько натуральных делителей имеет составное число ${p*q}?`,4],
    [`Сколько простых чисел среди натуральных делителей числа ${n}?`,2],
    [`Сколько составных чисел среди натуральных делителей числа ${n}?`,3],
    [`Найди сумму простых чисел в списке 1; ${p}; ${p*p}; ${q}; ${n}.`,p+q]],
   [[`Сколько составных делителей числа ${p*p*q*q} имеют ровно два различных простых множителя?`,4],
    [`Найди сумму составных делителей числа ${n}, которые меньше самого числа.`,p*p+p*q],
    [`Сколько простых чисел встречается среди делителей хотя бы одного из чисел ${n} и ${q*q}?`,2],
    [`Из списка ${p}; ${p*p}; ${q}; ${p*q}; ${n} убрали составные числа. На сколько сумма оставшихся больше наименьшего оставшегося числа?`,q],
    [`Сколько составных делителей числа ${n} остаётся после исключения делителей числа ${p*q}?`,2]]
  ],
  gcd:[
   [[`Найди НОД(${a}; ${b}).`,g],
    [`Какой наибольший общий делитель чисел ${a} и ${2*a}?`,a],
    [`Найди наибольший общий делитель взаимно простых чисел ${p} и ${q}.`,1],
    [`Каков наибольший общий делитель числа ${a} и числа 1?`,1],
    [`Два отрезка длиной ${a} и ${b} см надо разрезать без остатка на равные части. Какова наибольшая длина части?`,g]],
   [[`Из ${a} синих и ${b} красных бусин составляют как можно больше одинаковых наборов без остатка. Сколько наборов получится?`,g],
    [`Найди НОД трёх чисел ${a}; ${b}; ${3*r}.`,r],
    [`Оба числа ${a} и ${b} разделили на НОД. Чему равна сумма полученных чисел?`,p+q],
    [`Найди НОД чисел ${a} и ${b}, а затем увеличь его вдвое.`,2*g],
    [`Сколько натуральных чисел делят одновременно ${a} и ${b}?`,allDivisors(g).length]],
   [[`Для ${a} груш и ${b} яблок сделали максимальное число одинаковых наборов. Сколько фруктов в каждом наборе?`,p+q],
    [`С полос длиной ${a+r} и ${b+r} см отрезали по ${r} см. На какую наибольшую длину можно разрезать обе оставшиеся полосы без остатка?`,g],
    [`Сумма длин двух лент ${a+b} см, первая имеет длину ${a} см. Сколько кусков получится из второй, если разрезать обе на максимально длинные равные куски?`,q],
    [`Найди разность НОД(${2*a}; ${2*b}) и НОД(${a}; ${b}).`,g],
    [`Сколько общих делителей чисел ${a} и ${b} больше 1?`,allDivisors(g).length-1]]
  ],
  coprime:[
   [[`Найди НОД соседних чисел ${a} и ${a+1}.`,1],
    [`Найди НОД двух различных простых чисел ${p} и ${q}.`,1],
    [`Сколько общих делителей у ${p} и ${q}?`,1],
    [`Найди НОД чисел ${a} и ${b}. Если НОД больше 1, числа не взаимно просты.`,r],
    [`Найди сколько общих делителей у ${b} и ${2*b}.`,allDivisors(b).length]],
   [[`Сколько чисел из списка ${p}; ${q}; ${p*q} взаимно просты с ${p}?`,1],
    [`Сколько чисел из списка ${p}; ${q}; ${q*q} взаимно просты с ${p}?`,2],
    [`Числа ${a} и ${b} разделили на общий делитель ${r}. Найди НОД полученных чисел.`,1],
    [`Найди сумму чисел из списка ${p}; ${q}; ${p*q}, которые взаимно просты с ${p}.`,q],
    [`Сколько из чисел ${p}; ${p*p}; ${q}; ${q*q} имеют общий делитель больше 1 с числом ${p*q}?`,4]],
   [[`Сколько из чисел 1; ${p}; ${q}; ${p+q}; ${p*q} взаимно просты с обоими числами ${p} и ${q}?`,2],
    [`Два числа ${a} и ${b} надо разделить на один общий делитель так, чтобы частные были взаимно простыми. Найди этот делитель.`,r],
    [`Найди сумму чисел из списка ${p}; ${q}; ${p+q}; ${p*q}, взаимно простых с ${p*q}.`,p+q],
    [`Даны числа ${p}; ${q}; ${p*q}. Сколько пар можно составить из этих чисел так, чтобы числа в каждой паре были взаимно простыми?`,1],
    [`Найди наибольшее число из списка ${p}; ${p*p}; ${q}; ${p*q}, которое взаимно просто с ${p}.`,q]]
  ],
  lcm:[
   [[`Найди НОК(${a}; ${b}).`,l],
    [`Найди НОК числа ${a} и его кратного ${2*a}.`,2*a],
    [`Каково наименьшее положительное число, кратное и ${p}, и ${q}?`,p*q],
    [`Найди НОК чисел 1 и ${a}.`,a],
    [`Два сигнала звучат каждые ${a} и ${b} секунд. Через сколько секунд они впервые повторятся вместе?`,l]],
   [[`Найди НОК трёх чисел ${p}; ${q}; ${2*q}.`,lcm(p,2*q)],
    [`Найди второе положительное общее кратное чисел ${a} и ${b}.`,2*l],
    [`Сколько раз число ${a} помещается в НОК(${a}; ${b})?`,q],
    [`Найди разность между НОК(${a}; ${b}) и их НОД.`,l-g],
    [`Сколько положительных общих кратных чисел ${p} и ${q} не больше ${3*p*q-1}?`,2]],
   [[`Сигналы повторяются каждые ${a} и ${b} секунд. Найди ближайший момент одновременного сигнала строго после ${l+r} секунд, считая от общего начала.`,2*l],
    [`Найди сумму двух наименьших положительных общих кратных чисел ${a} и ${b}.`,3*l],
    [`Найди, сколько общих кратных чисел ${a} и ${b} лежит строго между ${l} и ${5*l}.`,3],
    [`Наименьшее общее кратное двух чисел равно ${l}, а их НОД равен ${g}. Первое число равно ${a}. Найди второе.`,b],
    [`Найди разность между НОК(${2*a}; ${2*b}) и НОК(${a}; ${b}).`,l]]
  ]
 };
 const [text,answer]=cases[topic][level][family];
 const notes=topic==="lcm"?[
  [`Сравни кратные: первое общее — ${l}.`,`Число ${2*a} уже кратно обоим и меньше общего кратного быть не может.`,`У простых ${p} и ${q} нет общего множителя. НОК — их произведение ${p*q}.`,`Каждое натуральное число кратно 1. Наименьшее общее кратное — ${a}.`,`Оба сигнала повторятся одновременно в первый общий момент: НОК(${a}; ${b}) = ${l}.`],
  [`Число ${2*q} кратно ${q}, поэтому достаточно найти НОК чисел ${p} и ${2*q}.`,`Первое кратное ${l}, второе вдвое больше: ${2*l}.`,`Сначала находим НОК ${l}. Делим его на ${a} и получаем ${q}.`,`НОК = ${l}, НОД = ${g}. Вычитаем: ${l} − ${g} = ${l-g}.`,`Первое общее кратное ${p*q}, второе ${2*p*q}, третье ${3*p*q} и уже выходит за границу.`],
  [`Общие сигналы звучат на ${l}, ${2*l}, … секундах. Первый после ${l+r} — ${2*l}.`,`Первые два общих кратных: ${l} и ${2*l}. Складываем: ${3*l}.`,`Границы не включаем. Остаются ${2*l}, ${3*l} и ${4*l}.`,`Произведение двух чисел равно НОД · НОК. Значит, второе число: ${g} · ${l} : ${a} = ${b}.`,`При удвоении обоих чисел НОК тоже удваивается: ${2*l}. Разность ${2*l} − ${l} = ${l}.`]
 ][level][family]:"";
 const values=(text.match(/\d+/g)||[]).map(Number).filter(x=>x>1);
 const factors=values.filter(value=>value>1).map(value=>`${value} = ${g6PrimeExpansion(value)}`);
 const rule={
  prime_factorization:"Разложи числа на простые множители и учитывай повторения только там, где это требуется.",
  prime_composite:"Простое число имеет ровно два натуральных делителя, составное — больше двух. Число 1 не относится ни к тем, ни к другим.",
  gcd:"Для НОД выпиши общие простые множители в наименьших степенях. Общие делители пары — делители её НОД.",
  coprime:"Взаимно простые числа имеют НОД 1, то есть среди их простых множителей нет общих.",
  lcm:"Для НОК возьми все простые множители в наибольших степенях. Остальные общие кратные получаются умножением НОК на натуральное число. Для двух чисел НОД · НОК равняется их произведению."
 }[topic];
 return g6BookNumber(topic,level,family,text,answer,`${rule}<br>${notes||[...new Set(factors)].join("; ")+"."}<br>Ответ: ${answer}.`);
}
const previous_g6BookDivisibility=g6BookDivisibility;
g6BookDivisibility=function(topic,...args){return (["prime_factorization","prime_composite","lcm"].includes(topic))?g6BookDivisibilityRevised(topic,...args):previous_g6BookDivisibility.call(this,topic,...args);};
// Keep legacy signatures so an unfinished block still recognizes its original questions.
function clarifyMissingLastDigit(question){
 const match=/^Какую (наименьшую|наибольшую) цифру поставить вместо □ в числе (\d{2})□, чтобы оно делилось на (2|3|5|9|10)\?$/.exec(question?.text||"");
 if(!match)return question;
 const [,extreme,prefix,divisor]=match;
 const which=divisor==="10"?"Какую цифру":("Какую "+extreme+" цифру");
 return {...question,text:"У трёхзначного числа первые две цифры — "+prefix[0]+" и "+prefix[1]+
  ". "+which+" нужно поставить в конце, чтобы число делилось на "+divisor+"?",
  inputHint:"Введи только пропущенную цифру."};
}
// Apply the same wording when a previously saved exercise is reopened.
const renderBeforeLastDigitClarification=renderQuizExercise;
renderQuizExercise=function(...args){
 if(/^g6:divisibility_(?:2_5_10|3_9)$/.test(qid))q=clarifyMissingLastDigit(q);
 return renderBeforeLastDigitClarification.apply(this,args);
};
function g6BookReviewRevised(topic,level,slot){
 const family=slot%5,a=ri(2,9),b=ri(2,9),c=ri(2,8),p=ri(2,9);
 const basic=topic==="divisibility_2_5_10", div=(basic?[2,5,10,5,2]:[3,9,3,9,3])[family];
 const base=10*(10*a+b),small=div*ri(2,12);
 const count=(lo,hi,n)=>Math.floor(hi/n)-Math.floor((lo-1)/n);
 const out=(text,answer,ex)=>g6BookNumber(topic,level,family,text,answer,ex);
 if(basic||topic==="divisibility_3_9"){
   const prefix=ri(10+4*level,55+6*level);
   const divisor=basic?[2,5,10][(family+level)%3]:[3,9][(family+level)%2];
   const ds=n=>String(n).split("").reduce((sum,d)=>sum+Number(d),0);
   const detail=(n,d)=>{
    const value=(d===3||d===9)?ds(n):n%10;
    return (d===3||d===9?"Сумма цифр числа "+n+": "+String(n).split("").join(" + ")+" = "+value+". ":"Последняя цифра числа "+n+" — "+value+". ")+
     (n%d===0?"Число делится на ":"Число не делится на ")+d+".";
   };
   const meta={type:topic,variant:"book"+family,level};
   const choice=(text,answer,options,ex)=>g6ChoiceQuestion(text,answer,options,ex,"g6:"+topic+":"+level+":book"+family+":"+text,meta);
   const yesno=(text,yes,ex)=>choice(text,yes?"ДА":"НЕТ",["ДА","НЕТ"],ex);
   if(level===2&&family===1){
    const divisor=basic?10:9, n=10*prefix+ri(0,9),good=n+(divisor-n%divisor)%divisor;
    const a=good-divisor,b=good,c=good+1,d=good+2;
    const all=[a,b,c,d];for(let i=all.length-1;i>0;i--){const j=ri(0,i);[all[i],all[j]]=[all[j],all[i]];}
    const countTerms=all.filter(n=>basic?n%2===0&&n%5===0:n%3===0&&n%9===0).length;
    return out("Сколько чисел из списка "+all.join("; ")+" делятся и на "+(basic?2:3)+", и на "+(basic?5:9)+"?",countTerms,
     (basic?"Если число делится и на 2, и на 5, оно оканчивается на 0. ":"Если число делится на 9, оно уже делится на 3. ")+all.map(n=>detail(n,divisor)).join(" ")+" Таких чисел "+countTerms+".");
   }
   if(family===0){
    const base=10*prefix+ri(0,9), yes=Math.random()<0.5;
    const good=base+(divisor-base%divisor)%divisor;
    const n=yes?good:good+1;
    return yesno("Делится ли число "+n+" на "+divisor+"?",n%divisor===0,detail(n,divisor));
   }
   if(family===1){
    const n=10*prefix+ri(0,9);
    const good=n+(divisor-n%divisor)%divisor;
    const bad1=good-1,bad2=good+1;
    const values=[bad1,good,bad2];for(let i=values.length-1;i>0;i--){const j=ri(0,i);[values[i],values[j]]=[values[j],values[i]];}
    return choice("Какое из чисел "+values.join(", ")+" делится на "+divisor+"?",good,[bad1,bad2],
     [bad1,good,bad2].map(x=>detail(x,divisor)).join(" "));
   }
   if(family===2||family===3){
    const known=basic?0:ds(prefix);
    const first=(divisor-known%divisor)%divisor;
    const last=first+Math.floor((9-first)/divisor)*divisor;
    const answer=family===2?first:last;
    const text="Какую "+(family===2?"наименьшую":"наибольшую")+" цифру поставить вместо □ в числе "+prefix+"□, чтобы оно делилось на "+divisor+"?";
    const explanation=(basic?"Применяем признак по последней цифре. ":"Сумма известных цифр: "+known+". Ищем ближайшую подходящую сумму. ")+
     "Подходящие цифры: "+Array.from({length:Math.floor((9-first)/divisor)+1},(_,i)=>first+i*divisor).join(", ")+". Ответ: "+answer+".";
    return clarifyMissingLastDigit(out(text,answer,explanation));
   }
   const d1=basic?2:3,d2=basic?5:9;
   const wantYes=Math.random()<0.5,base=10*prefix+ri(0,9);
   const m=basic?10:9,good=base+(m-base%m)%m,n=wantYes?good:good+1;
   return yesno("Делится ли число "+n+" одновременно на "+d1+" и на "+d2+"?",n%d1===0&&n%d2===0,detail(n,d1)+" "+detail(n,d2));
 }

 if(topic==="fraction_properties"||topic==="fraction_reduction"){
  const num=Math.min(a,b),den=Math.max(a,b)+(a===b?1:0),g=gcd(num,den),n=num/g,d=den/g,k=2+p%5,m=2+c%3;
  const f=(x,y)=>g6RawFractionHtml(x,y);
  const options=[
   [[`Умножь числитель и знаменатель ${f(n,d)} на ${k}. Найди новый числитель.`,n*k],
    [`Умножь числитель и знаменатель ${f(n,d)} на ${k}. Найди новый знаменатель.`,d*k],
    [`Сократи ${f(n*k,d*k)} полностью. Найди числитель.`,n],
    [`Сократи ${f(n*k,d*k)} полностью. Найди знаменатель.`,d],
    [`На какое наибольшее число можно разделить числитель и знаменатель дроби ${f(n*k,d*k)}?`,k]],
   [[`Дробь ${f(n,d)} привели к знаменателю ${d*k}. Найди новый числитель.`,n*k],
    [`Дробь ${f(n,d)} привели к числителю ${n*k}. Найди новый знаменатель.`,d*k],
    [`Сократи дробь ${f(n*k,d*k)}. Найди сумму числителя и знаменателя.`,n+d],
    [`Сначала умножили числитель и знаменатель ${f(n*k,d*k)} на ${m}. Найди новый знаменатель.`,d*k*m],
    [`Раздели числитель и знаменатель ${f(n*k,d*k)} на ${k}. Найди произведение новых числителя и знаменателя.`,n*d]],
   [[`У дроби ${f(n,d)} увеличили знаменатель до ${d*k}, не меняя значения. Найди сумму новых числителя и знаменателя.`,(n+d)*k],
    [`Сократи ${f(n*k*m,d*k*m)} полностью. На сколько прежний знаменатель больше нового?`,d*(k*m-1)],
    [`Сократи ${f(n*k*m,d*k*m)}. На сколько прежний числитель больше нового?`,n*(k*m-1)],
    [`Сократи ${f(n*k,d*k)}. Затем умножь оба члена новой дроби на ${m}. Найди сумму числителя и знаменателя.`,(n+d)*m],
    [`Из ${d*k*m} деталей ${n*k*m} синих. Запиши долю несократимой дробью и найди сумму её числителя и знаменателя.`,n+d]]
  ];
  const index=(family+(topic==="fraction_reduction"?2:0))%5;
  if(topic==="fraction_reduction"&&family===0){
   const factor=level===0?k:level===1?k*m:k*m*2;
   const fraction=f(n*factor,d*factor);
   const text=level===0?`Сократи дробь ${fraction} полностью.`:level===1?`С помощью НОД запиши несократимую дробь, равную ${fraction}.`:
    `Из ${d*factor} карточек ${n*factor} отмечены. Какую часть всех карточек они составляют? Запиши несократимую дробь.`;
   return g6FractionInputQuestion(text,rational(n,d),`Делим числитель и знаменатель на их НОД ${factor}. Получаем ${f(n,d)}.`,`g6:${topic}:${level}:book${family}:${text}`,{requireReduced:true,audit:{type:topic,variant:`book${family}`,level}});
  }
  const [text,answer]=options[level][index];
  const reason=[
   [`${n} · ${k} = ${n*k}.`,`${d} · ${k} = ${d*k}.`,`Делим ${n*k} и ${d*k} на их НОД ${k}. Числитель — ${n}.`,`После деления на НОД ${k} знаменатель равен ${d*k} : ${k} = ${d}.`,`Числитель и знаменатель несократимой дроби взаимно простые. Общий множитель здесь ${k}.`],
   [`Знаменатель стал в ${k} раз больше. Числитель тоже умножаем на ${k}: ${n*k}.`,`Числитель вырос в ${k} раз. Знаменатель также умножаем на ${k}: ${d*k}.`,`После сокращения на ${k} получаем ${f(n,d)}. Складываем: ${n} + ${d} = ${n+d}.`,`Исходный знаменатель ${d*k}. Умножаем его на ${m}: ${d*k*m}.`,`После деления на ${k} получаем ${f(n,d)}. Перемножаем: ${n} · ${d} = ${n*d}.`],
   [`Знаменатель и числитель увеличили в ${k} раз. Складываем ${n*k} и ${d*k}.`,`Сокращаем на ${k*m}. Новый знаменатель ${d}. Разность ${d*k*m} − ${d} = ${d*(k*m-1)}.`,`Сокращаем на ${k*m}. Новый числитель ${n}. Разность ${n*k*m} − ${n} = ${n*(k*m-1)}.`,`После сокращения ${f(n,d)}. Расширяем на ${m}, значит, новая сумма ${n*m} + ${d*m} = ${(n+d)*m}.`,`Отношение отмеченных деталей ко всем: ${f(n*k*m,d*k*m)}. Делим оба числа на ${k*m}, получаем ${f(n,d)}. Сумма ${n} + ${d} = ${n+d}.`]
  ][level][index];
  return out(text,answer,reason);
 }
 throw Error('Unreachable Grade 6 topic');
}
const previous_g6BookReview=g6BookReview;
g6BookReview=function(topic,...args){return (["divisibility_2_5_10","divisibility_3_9","fraction_properties","fraction_reduction"].includes(topic))?g6BookReviewRevised(topic,...args):previous_g6BookReview.call(this,topic,...args);};
function g6BookFractionsRevised(topic,level,slot){
 const family=slot%5, [a,b,c,d]=g6RandomFrom([[2,3,4,6],[2,4,3,6],[3,4,6,12],[3,6,4,12],[4,6,8,12],[3,8,6,12],[4,8,6,12],[3,6,9,18],[2,5,4,10],[3,5,6,15],[4,5,10,20],[2,8,4,16],[4,6,3,12],[5,10,4,20],[6,8,4,12],[2,7,3,14],[3,9,6,18]]);
 const f=(n,k)=>g6RawFractionHtml(n,k), show=value=>rationalHtml(value,true);
 const x=rational(1,a),y=rational(1,b),ls=lcm(a,b), den=2*ls;
 const p=f(1,a),q=f(1,b),whole=ri(3,8);
 const number=(text,answer,ex)=>g6BookNumber(topic,level,family,text,answer,ex);
 const fracAnswer=(text,answer,ex)=>g6FractionInputQuestion(text,answer,ex,`g6:${topic}:${level}:book${family}:${text}`,{
  preferMixed:topic==="mixed_add_subtract",requireReduced:true,audit:{type:topic,variant:`book${family}`,level}
 });
 if(topic==="fraction_common_denominator"){
  const both=`Наименьший общий знаменатель: НОК(${a}; ${b}) = ${ls}. Дополнительные множители: ${ls} : ${a} = ${ls/a} и ${ls} : ${b} = ${ls/b}.`;
  const triple=lcm(ls,c);
  const data=[
   [[`Найди наименьший общий знаменатель дробей ${p} и ${q}.`,ls,both],
    [`Какой дополнительный множитель нужен, чтобы привести ${p} к знаменателю ${den}?`,den/a,`${den} : ${a} = ${den/a}.`],
    [`К знаменателю ${den} привели дробь ${q}. Чему равен её новый числитель?`,den/b,`Умножаем числитель и знаменатель на ${den} : ${b} = ${den/b}.`],
    [`Для дробей ${p} и ${f(1,2*a)} найди наименьший общий знаменатель.`,2*a,`${2*a} делится на оба знаменателя и уже является одним из них.`],
    [`Найди разность между новым знаменателем ${den} и прежним знаменателем дроби ${p}.`,den-a,`${den} − ${a} = ${den-a}.`]],
   [[`Приведи ${p} и ${q} к наименьшему общему знаменателю. Найди дополнительный множитель для первой дроби.`,ls/a,both],
    [`Приведи ${p} и ${q} к наименьшему общему знаменателю. Найди числитель второй дроби.`,ls/b,both],
    [`Приведи ${p} и ${q} к наименьшему общему знаменателю. Найди сумму дополнительных множителей.`,ls/a+ls/b,`${both} Сумма ${ls/a} + ${ls/b} = ${ls/a+ls/b}.`],
    [`Общий знаменатель для ${p} и ${q} записали как ${den}. На сколько он больше наименьшего общего знаменателя?`,den-ls,`${both} Разность ${den} − ${ls} = ${den-ls}.`],
    [`Приведи ${f(2,a)} и ${q} к наименьшему общему знаменателю для записанных дробей. Найди новый числитель первой дроби, без предварительного сокращения.`,2*ls/a,`${both} Умножаем 2 на ${ls/a}, получаем ${2*ls/a}.`]],
   [[`Найди наименьший общий знаменатель трёх дробей ${p}, ${q} и ${f(1,c)}.`,triple,`${both} НОК(${ls}; ${c}) = ${triple}.`],
    [`Для дробей ${p}, ${q} и ${f(1,c)} найди сумму трёх дополнительных множителей к наименьшему общему знаменателю.`,triple/a+triple/b+triple/c,`Общий знаменатель ${triple}. Складываем ${triple/a}, ${triple/b} и ${triple/c}.`],
    [`Приведи ${p}, ${q}, ${f(1,c)} к наименьшему общему знаменателю. На сколько новый числитель первой дроби больше числителя второй?`,triple/a-triple/b,`Общий знаменатель ${triple}. Новые числители ${triple/a} и ${triple/b}. Вычитаем второй из первого.`],
    [`На сколько общий знаменатель ${2*triple} для дробей ${p}, ${q} и ${f(1,c)} превышает их наименьший общий знаменатель?`,triple,`НОК трёх знаменателей равен ${triple}. Из ${2*triple} вычитаем ${triple}.`],
    [`Приведи ${f(2,a)}, ${q} и ${f(1,c)} к наименьшему общему знаменателю для записанных дробей. Найди сумму трёх новых числителей, без предварительного сокращения.`,2*triple/a+triple/b+triple/c,`Общий знаменатель ${triple}. Новые числители ${2*triple/a}, ${triple/b}, ${triple/c}. Складываем их.`]]
  ];
  return number(...data[level][family]);
 }
 if(topic==="fraction_compare"){
  const r=f(1,c),s=f(1,d),values=[x,y,rational(1,c),rational(1,d)];
  if(level===0&&family===1){
   const n=ri(1,a-1),k=ri(2,3);
   return number(`Какой числитель нужен, чтобы записать ${f(n,a)} со знаменателем ${a*k}?`,n*k,`Знаменатель умножили на ${k}; умножаем на столько же числитель: ${n} · ${k} = ${n*k}.`);
  }
  if(level===0&&family===4){
   const m=ri(1,a-1),n=ri(1,b-1),u=rational(m,a),v=rational(n,b),greater=rationalCmp(u,v)>=0?u:v,l=lcm(a,b);
   return fracAnswer(`Из дробей ${f(m,a)} и ${f(n,b)} запиши ту, которая больше. Если они равны, запиши их общее значение.`,
    greater,`При общем знаменателе ${l} числители равны ${m*l/a} и ${n*l/b}. Большему числителю соответствует большая дробь. Ответ: ${show(greater)}.`);
  }
  const left=level===0?[x,rational(1,a+1),rational(2,a+2),rational(1,b),rational(2,2*a)][family]:
   level===1?[rationalAdd(x,y),rationalSub(x,y),rational(2,a),rational(whole*a+1,a),rationalAdd(x,values[2])][family]:
    [rationalAdd(x,y),rationalSub(values[2],values[3]),rationalAdd(x,values[3]),rational(whole*a+1,a),rationalSub(x,y)][family];
  const right=level===0?[y,x,rational(1,a),rational(1,a),x][family]:
   level===1?[values[2],values[3],rational(3,b),rational(whole*b+1,b),y][family]:
    [rationalAdd(values[2],values[3]),rationalSub(x,y),rationalAdd(y,values[2]),rational(whole*c+1,c),rationalAdd(y,values[2])][family];
  const forms=[
   [[p,q],[f(1,a+1),p],[f(2,a+2),p],[q,p],[f(2,2*a),p]],
   [[p+" + "+q,r],[p+" − "+q,s],[f(2,a),f(3,b)],[whole+" "+p,whole+" "+q],[p+" + "+r,q]],
   [[p+" + "+q,r+" + "+s],[r+" − "+s,p+" − "+q],[p+" + "+s,q+" + "+r],[whole+" "+p,whole+" "+r],[p+" − "+q,q+" + "+r]]
  ];
  const [lhs,rhs]=forms[level][family],answer=left.n*right.d===right.n*left.d?"=":left.n*right.d>right.n*left.d?">":"<";
  const common=lcm(left.d,right.d);
  const text=`Сравни: ${lhs} □ ${rhs}.`;
  return g6ChoiceQuestion(text,answer,["<","=",">"],`Слева ${show(left)}, справа ${show(right)}. При знаменателе ${common} числители ${left.n*common/left.d} и ${right.n*common/right.d}. Знак ${answer===">"?"«больше»":answer==="<"?"«меньше»":"«равно»"}.`,
   `g6:${topic}:${level}:book${family}:${text}`,{type:topic,variant:`book${family}`,level});
 }
 const mixed=topic==="mixed_add_subtract";
 const add=(u,v)=>rationalAdd(u,v),sub=(u,v)=>rationalSub(u,v);
 const u=mixed?rational(whole*a+1,a):x,v=mixed?rational(2*b+1,b):y;
 const w=rational(1,d);
 const format=value=>show(value);
 const combines=[
  [[u,v,"+"],[u,v,"−"],[u,w,"+"],[u,y,"−"],[u,x,"+"]],
  [[u,v,"+"],[u,w,"−"],[v,x,"+"],[u,rational(1,d),"−"],[v,w,"+"]]
 ];
 if(level<2){
  const [left,right,sign]=combines[level][family],answer=sign==="+"?add(left,right):sub(left,right);
  const leftLabel=`Вычисли ${format(left)} ${sign} ${format(right)}.`;
  if(level===1&&family===0){
   return fracAnswer(`К числу ${format(left)} прибавили ${format(right)}. Найди результат в виде дроби или смешанного числа.`,answer,g6FractionAddSubExplanation([left,right],[sign],answer));
  }
  if(level===1&&family===1){
   const total=add(left,right);
   return fracAnswer(`Найди неизвестное слагаемое: □ + ${format(right)} = ${format(total)}.`,left,g6FractionAddSubExplanation([total,right],["−"],left));
  }
  return fracAnswer(leftLabel,answer,g6FractionAddSubExplanation([left,right],[sign],answer));
 }
 const options=[
  [`Вычисли ${format(u)} + ${format(v)} − ${format(w)}.`,sub(add(u,v),w),[u,v,w],["+","−"]],
  [`Вычисли ${format(u)} − (${format(v)} − ${format(w)}).`,add(sub(u,v),w),[u,v,w],["−","+"]],
  [`Вычисли ${format(u)} + ${format(v)} + ${format(w)}.`,add(add(u,v),w),[u,v,w],["+","+"]],
  [`Найди уменьшаемое: □ − ${format(v)} = ${format(add(u,w))}.`,add(add(u,w),v),[add(u,w),v],["+"]],
  [`Найди вычитаемое: ${format(add(add(u,v),w))} − □ = ${format(add(v,w))}.`,u,[add(add(u,v),w),add(v,w)],["−"]]
 ];
 const [text,answer,terms,ops]=options[family];
 if(family===1){
  const inner=sub(v,w);return fracAnswer(text,answer,`Сначала вычисляем разность в скобках: ${format(v)} − ${format(w)} = ${format(inner)}.<br>`+
   g6FractionAddSubExplanation([u,inner],["−"],answer));
 }
 return fracAnswer(text,answer,g6FractionAddSubExplanation(terms,ops,answer));
}
g6BookFractions=g6BookFractionsRevised;
function g6BookFractionProductsRevised(topic,level,slot){
 const mixed=topic==="mixed_multiplication";
 const family=slot%5, a=ri(1,3),b=ri(1,3),d=ri(2,4), k=ri(2,7), m=ri(1,3);
 const x=rational((mixed?a*d:0)+1,d), y=rational((mixed?b*(d+1):0)+1,d+1);
 const f=(n,den)=>g6RawFractionHtml(n,den), show=value=>rationalHtml(value,true);
 const fraction=(text,answer,ex)=>g6FractionInputQuestion(text,answer,ex,`g6:${topic}:${level}:book${family}:${text}`,{
  preferMixed:true,requireReduced:true,audit:{type:topic,variant:`book${family}`,level}
 });
 const product=(left,right)=>rationalMul(left,right);
 const factor=topic==="fraction_distributive"?rational(k):x;
 const first=topic==="fraction_distributive"?rational(1,d):y;
 const second=rational(d-1,d);
 const pairs=[
  [[factor,first],[factor,rational(2)],[first,factor],[factor,rational(1,d)],[factor,second]],
  [[factor,first],[product(factor,first),second],[first,second],[factor,second],[first,rational(m)]],
  [[factor,first],[factor,second],[first,second],[factor,first],[factor,second]]
 ];
 const [a1,b1]=pairs[level][family], base=product(a1,b1);
 const numeric=`Вычисли ${show(a1)} · ${show(b1)}.`;
 if(level===0){
  const prompts=[numeric,`Умножь ${show(a1)} на целое число ${show(b1)}.`,
   `Поменяй множители местами и вычисли ${show(a1)} · ${show(b1)}.`,
   `Возьми ${show(b1)} от ${show(a1)}. Запиши результат дробью или смешанным числом.`,
   `Сколько метров ленты в ${show(b1)} части мотка длиной ${show(a1)} м?`];
  return fraction(prompts[family],base,g6FractionProductExplanation([a1,b1],base));
 }
 if(level===1&&family===1)return fraction(`Найди множитель: □ · ${show(b1)} = ${show(base)}.`,a1,`Чтобы найти неизвестный множитель, делим произведение на известный: ${show(base)} : ${show(b1)} = ${show(a1)}.`);
 if(level===2&&family===0){
  const c=rational(d,2),answer=product(base,c);
  return fraction(`Вычисли ${show(a1)} · ${show(b1)} · ${show(c)}.`,answer,g6FractionProductExplanation([a1,b1,c],answer));
 }
 if(level===2&&family===1)return fraction(`Стороны прямоугольника ${show(a1)} м и ${show(b1)} м. Найди площадь в квадратных метрах.`,base,g6FractionProductExplanation([a1,b1],base));
 if(level===2&&family===2){
  const answer=rationalAdd(base,base);
  return fraction(`Стороны двух одинаковых прямоугольников ${show(a1)} м и ${show(b1)} м. Найди их суммарную площадь в квадратных метрах.`,answer,`Площадь одного ${show(base)} м². Удваиваем и получаем ${show(answer)} м².`);
 }
 if(level===2&&family===3){
  const answer=rationalSub(rationalAdd(base,b1),rational(1,2*d));
  return fraction(`К произведению ${show(a1)} и ${show(b1)} прибавь ${show(b1)}, затем отними ${show(rational(1,2*d))}.`,answer,`Произведение равно ${show(base)}. Прибавляем ${show(b1)}, затем вычитаем ${show(rational(1,2*d))}. Получаем ${show(answer)}.`);
 }
 if(level===2&&family===4){
  const answer=rationalAdd(base,a1);
  return fraction(`К произведению ${show(a1)} и ${show(b1)} прибавь ${show(a1)}.`,answer,`Произведение равно ${show(base)}. Прибавляем ${show(a1)} и получаем ${show(answer)}.`);
 }
 return fraction(numeric,base,g6FractionProductExplanation([a1,b1],base));
}
const previous_g6BookFractionProducts=g6BookFractionProducts;
g6BookFractionProducts=function(topic,...args){return (topic==="mixed_multiplication")?g6BookFractionProductsRevised(topic,...args):previous_g6BookFractionProducts.call(this,topic,...args);};
function g6BookFractionDivisionRevised(topic,level,slot){
 const family=slot%5, a=ri(1,4),b=ri(1,4),d=ri(2,5),e=d+1,k=ri(2,9);
 const x=rational((topic==="mixed_division"?a*d:0)+1,d),y=rational((topic==="mixed_division"?b*e:0)+1,e);
 const r=rational(1,d),s=rational(1,e),v=rational(2,d),whole=d*k;
 const show=value=>rationalHtml(value,true);
 const plus=rationalAdd,minus=rationalSub,times=rationalMul,divide=rationalDiv;
 const fraction=(text,answer,ex)=>g6FractionInputQuestion(text,answer,ex,`g6:${topic}:${level}:book${family}:${text}`,{
  preferMixed:true,requireReduced:true,audit:{type:topic,variant:`book${family}`,level}
 });
 if(topic==="fraction_expressions"){
  const u=rational(whole), w=rational(1,2),t=rational(k);
  const cases=[
   [[`${show(r)} + ${show(s)} · ${show(u)}`,plus(r,times(s,u))],[`${show(r)} · ${show(u)} + ${show(s)}`,plus(times(r,u),s)],
    [`${show(v)} : ${show(r)} − ${show(w)}`,minus(divide(v,r),w)],[`${show(t)} + ${show(s)} : ${show(r)}`,plus(t,divide(s,r))],
    [`${show(v)} · ${show(t)} − ${show(r)}`,minus(times(v,t),r)]],
   [[`(${show(r)} + ${show(s)}) · ${show(u)}`,times(plus(r,s),u)],[`(${show(v)} − ${show(r)}) : ${show(s)}`,divide(minus(v,r),s)],
    [`${show(t)} · (${show(w)} + ${show(s)})`,times(t,plus(w,s))],[`${show(v)} : (${show(r)} + ${show(s)})`,divide(v,plus(r,s))],
    [`${show(r)} + ${show(v)} · ${show(t)} − ${show(s)}`,minus(plus(r,times(v,t)),s)]],
   [[`(${show(r)} + ${show(s)}) · (${show(t)} − ${show(w)})`,times(plus(r,s),minus(t,w))],
    [`(${show(v)} − ${show(r)}) : (${show(s)} + ${show(w)})`,divide(minus(v,r),plus(s,w))],
    [`${show(u)} : (${show(t)} + ${show(w)} · ${show(v)})`,divide(u,plus(t,times(w,v)))],
    [`(${show(v)} : ${show(r)} + ${show(w)}) · ${show(s)}`,times(plus(divide(v,r),w),s)],
    [`(${show(r)} + ${show(w)} · ${show(v)}) : (${show(t)} − ${show(s)})`,divide(plus(r,times(w,v)),minus(t,s))]]
  ];
  const [expr,answer]=cases[level][family];
  return fraction(`Вычисли ${expr}.`,answer,`Сначала считаем в скобках, затем выполняем умножение и деление, после них — сложение и вычитание. Получаем ${show(answer)}.`);
 }
 const cases=[
  [[x,y],[x,rational(2)],[rational(a),y],[x,r],[y,s]],
  [[x,y],[times(x,r),r],[y,x],[x,s],[y,v]],
  [[x,y],[x,r],[y,s],[x,y],[y,x]]
 ];
 const [left,right]=cases[level][family],answer=divide(left,right);
 const work=`Заменяем деление умножением на обратное число: ${show(left)} · ${show(rational(right.d,right.n))} = ${show(answer)}.`;
 if(level===1&&family===1)return fraction(`Найди делимое: □ : ${show(right)} = ${show(answer)}.`,left,`Умножаем частное на делитель: ${show(answer)} · ${show(right)} = ${show(left)}.`);
 if(level===2&&family===0)return fraction(`Вычисли ${show(left)} : ${show(right)} : ${show(r)}.`,divide(answer,r),`${work} Затем ${show(answer)} : ${show(r)} = ${show(divide(answer,r))}.`);
 if(level===2&&family===1)return fraction(`Лента длиной ${show(left)} м. Каково отношение её длины к длине ленты ${show(right)} м?`,answer,work);
 if(level===2&&family===2){const twice=plus(left,left);return fraction(`Две ленты по ${show(left)} м. Каково отношение их суммарной длины к ${show(right)} м?`,divide(twice,right),`Общая длина ${show(twice)} м. Делим её на ${show(right)}, получаем ${show(divide(twice,right))}.`);}
 if(level===2&&family===3)return fraction(`Найди делитель: ${show(left)} : □ = ${show(answer)}.`,right,`Делимое делим на частное: ${show(left)} : ${show(answer)} = ${show(right)}.`);
 if(level===2&&family===4)return fraction(`Вычисли (${show(left)} + ${show(right)}) : ${show(right)}.`,divide(plus(left,right),right),`Сумма в скобках равна ${show(plus(left,right))}. Делим на ${show(right)} и получаем ${show(divide(plus(left,right),right))}.`);
 const prompt=family===3?`Найди отношение ${show(left)} к ${show(right)}.`:`Вычисли ${show(left)} : ${show(right)}.`;
 return fraction(prompt,answer,work);
}
const previous_g6BookFractionDivision=g6BookFractionDivision;
g6BookFractionDivision=function(topic,...args){return (topic==="mixed_division")?g6BookFractionDivisionRevised(topic,...args):previous_g6BookFractionDivision.call(this,topic,...args);};
function g6BookPercentRevised(topic,level,slot){
 const family=slot%5, p=g6RandomFrom([10,20,25,40,50]), units=ri(2,5);
 const total=100*units, part=p*units, other=g6RandomFrom([5,10,15,20]), before=total+100;
 const result=(text,answer,ex,percent=false)=>g6BookNumber(topic,level,family,text,answer,ex,percent);
 if(topic==="percent_of_number"){
  if(level===0){
   if(family===0)return result(`Найди ${p}% от ${total}.`,part,`${total} · ${p} : 100 = ${part}.`);
   if(family===1)return result(`Сколько составляет половина от ${total}, то есть 50%?`,total/2,`${total} : 2 = ${total/2}.`);
   if(family===2)return result(`Из ${total} билетов продали ${p}%. Сколько билетов продали?`,part,`${total} : 100 · ${p} = ${part}.`);
   if(family===3)return result(`Сколько составляет 1% от ${total}?`,units,`${total} : 100 = ${units}.`);
   return result(`В коробке ${total} деталей. Каждая четвёртая деталь синяя. Сколько деталей составляют 25% содержимого?`,total/4,`25% — четверть. ${total} : 4 = ${total/4}.`);
  }
  if(level===1){
   if(family===0)return result(`Товар стоил ${total} рублей. Скидка ${p}%. Сколько рублей стоит товар после скидки?`,total-part,`Скидка ${part} рублей. Осталось ${total} − ${part} = ${total-part} рублей.`);
   if(family===1)return result(`Из ${total} бутылок ${p}% пустые. Сколько непустых бутылок?`,total-part,`Непустых ${100-p}%. Получаем ${total} · ${100-p} : 100 = ${total-part}.`);
   if(family===2)return result(`Есть ${total} метров ткани. Привезли ещё 100 метров. Сколько метров составляют ${p}% нового запаса?`,part+p,`Новый запас ${before} м. ${before} · ${p} : 100 = ${part+p} м.`);
   if(family===3)return result(`Цена ${total} рублей выросла на ${p}%. Найди новую цену в рублях.`,total+part,`Прибавка: ${part}. Новая цена: ${total} + ${part} = ${total+part}.`);
   return result(`На ремонт отложили ${total} рублей. На краску потратили ${p}%, на кисти — ${other}% исходной суммы. Сколько рублей потратили вместе?`,units*(p+other),`Вместе потратили ${p+other}%. Это ${total} · ${p+other} : 100 = ${units*(p+other)}.`);
  }
  if(family===0)return result(`Из ${total} литров воды израсходовали ${p}%, затем ${other}% от оставшихся. Сколько литров останется?`,rational((total-part)*(100-other),100),`После первого расхода ${total-part}. После второго остаётся ${100-other}% от этого числа: ${rationalRu(rational((total-part)*(100-other),100))}.`);
  if(family===1)return result(`Цена ${total} рублей выросла на ${p}%, затем новую цену снизили на ${p}%. На сколько рублей итоговая цена ниже исходной?`,rational(total*p*p,10000),`Промежуточная цена ${total+part}. Итоговая: ${total+part} · ${100-p} : 100. Разность с исходной ценой равна ${rationalRu(rational(total*p*p,10000))} рублей.`);
  if(family===2)return result(`В двух бочках ${total} и ${before} литров воды. Из первой вылили ${p}%, из второй — ${other}%. Сколько литров вылили вместе?`,part+(units+1)*other,`Из первой вылили ${part} л, из второй — ${(units+1)*other} л. Складываем и получаем ${part+(units+1)*other} л.`);
  if(family===3)return result(`Из ${total} метров ткани сначала отрезали ${p}%. Затем добавили 100 м. Сколько метров ткани стало?`,total-part+100,`Сразу после отрезания ${total-part} м. После добавления ${total-part} + 100 = ${total-part+100} м.`);
  return result(`Найди разность между ${p}% от ${before} и ${p}% от ${total}.`,p,`Базы отличаются на 100. Значит, разность равна ${p}% от 100, то есть ${p}.`);
 }
 if(topic==="number_by_percent"){
  if(level===0){
   if(family===0)return result(`${p}% числа равны ${part}. Найди число.`,total,`${part} : ${p} · 100 = ${total}.`);
   if(family===1)return result(`1% запаса составляет ${units} литров. Сколько литров во всём запасе?`,total,`Весь запас — 100%. ${units} · 100 = ${total}.`);
   if(family===2)return result(`Половина запаса, то есть 50%, составляет ${total/2} литров. Найди весь запас в литрах.`,total,`${total/2} · 2 = ${total}.`);
   if(family===3)return result(`В кружок ходят ${part} учеников, это ${p}% всех учеников школы. Сколько учеников в школе?`,total,`На 1% приходится ${units}. На 100% — ${total} учеников.`);
   return result(`Четверть длины дороги, то есть 25%, составляет ${total/4} м. Какова вся длина в метрах?`,total,`${total/4} · 4 = ${total}.`);
  }
  if(level===2){
   if(family===0)return result(`После двух скидок по 50% товар стоит ${total/4} рублей. Найди цену до скидок.`,total,`Каждая скидка оставляет половину цены. Дважды умножаем на 2: ${total/4} · 2 · 2 = ${total}.`);
   if(family===1)return result(`Израсходовали ${p}% запаса и ещё 50 литров. Осталось ${total-part-50} литров. Найди первоначальный запас в литрах.`,total,`Перед дополнительным расходом было ${total-part} л. Это ${100-p}% первоначального запаса, поэтому первоначально было ${total} л.`);
   if(family===2)return result(`После повышения на ${p}% и прибавки ещё 100 рублей цена стала ${total+part+100} рублей. Найди начальную цену.`,total,`До прибавки цена была ${total+part}. Это ${100+p}% начальной цены. Делим на ${100+p} и умножаем на 100: ${total}.`);
   if(family===3)return result(`После расхода ${p}% первого запаса осталось ${total-part} л. После расхода ${other}% второго осталось ${total-units*other} л. Сколько литров было в двух запасах вместе?`,2*total,`Восстанавливаем первый запас: ${total-part} : ${100-p} · 100 = ${total}. Второй: ${total-units*other} : ${100-other} · 100 = ${total}. Сумма ${2*total}.`);
   return result(`В первый день потратили ${p}% бюджета, во второй — ${other}% исходного бюджета. Осталось ${total-units*(p+other)} рублей. Каков исходный бюджет?`,total,`Осталось ${100-p-other}% бюджета. ${total-units*(p+other)} : ${100-p-other} · 100 = ${total}.`);
  }
  if(family===0)return result(`После скидки ${p}% товар стоит ${total-part} рублей. Сколько стоил товар до скидки?`,total,`Новая цена составляет ${100-p}% исходной. ${total-part} : ${100-p} · 100 = ${total}.`);
  if(family===1)return result(`После повышения цены на ${p}% товар стоит ${total+part} рублей. Найди исходную цену.`,total,`Новая цена составляет ${100+p}% исходной. ${total+part} : ${100+p} · 100 = ${total}.`);
  if(family===2)return result(`Израсходовали ${p}% воды. Осталось ${total-part} литров. Сколько литров воды израсходовали?`,part,`Вначале было ${total-part} : ${100-p} · 100 = ${total} л. Израсходовали ${total} − ${total-part} = ${part} л.`);
  if(family===3)return result(`На дорогу ушло ${p}% бюджета, это ${part} рублей. Сколько рублей осталось в бюджете?`,total-part,`Весь бюджет: ${part} : ${p} · 100 = ${total}. Остаток: ${total} − ${part} = ${total-part}.`);
  return result(`Объём увеличился на ${p}%, то есть на ${part} литров. Сколько литров стало?`,total+part,`Исходный объём ${part} : ${p} · 100 = ${total} л. Новый объём ${total+part} л.`);
 }
 return g6BookPercentExtended(topic,level,family,total,p,other);
}
g6BookPercent=g6BookPercentRevised;
function g6BookRatiosRevised(topic,level,slot){
 const family=slot%5, k=ri(2,6), a=ri(2,7), b=a+ri(1,5), c=ri(2,8), p=a*k, q=b*k;
 const out=(text,answer,ex)=>g6BookNumber(topic,level,family,text,answer,ex);
 if(topic==="ratio"){
  const divisor=gcd(p,q),first=p/divisor,second=q/divisor;
  const tasks=[
   [[`Первое число ${p}, второе ${q}. Найди первый член их сокращённого отношения.`,first],
    [`Первое число ${p}, второе ${q}. Найди второй член их сокращённого отношения.`,second],
    [`Из ${p} красных и ${q} синих деталей составили отношение числа красных к числу синих. Найди сумму членов сокращённого отношения.`,first+second],
    [`Отношение ${p} : ${q} сокращают до несократимого. На какое число делят оба члена?`,divisor],
    [`Отношение записано как ${p} : ${q}. Запиши первый член сокращённого обратного отношения.`,second]],
   [[`Было ${p} красных и ${q} синих фишек. Красных стало вдвое больше. Найди первый член сокращённого отношения красных к синим.`,2*p/gcd(2*p,q)],
    [`Сократи отношение ${p*10} мм к ${q} см. Найди второй член отношения.`,second],
    [`Сократи отношение ${p} см к ${q*10} мм. Найди первый член отношения.`,first],
    [`Сократи отношение ${p} дм к ${q*10} см. Найди сумму его членов.`,first+second],
    [`Сократи отношение ${p*12} месяцев к ${q} годам. Найди сумму его членов.`,first+second]],
   [[`Было ${p} красных и ${q} синих фишек. Затем добавили ещё ${p} красных и ${q} синих. На какой общий делитель надо разделить новые количества, чтобы получить несократимое отношение?`,2*divisor],
    [`К отрезку ${p} см добавили ещё ${p*10} мм. Найди первый член сокращённого отношения полученной длины к ${q} см.`,2*p/gcd(2*p,q)],
    [`Из ${p+q} деталей красных ${p}. Найди второй член сокращённого отношения числа красных ко всем остальным.`,second],
    [`Длины двух лент ${q} дм и ${p*10} см. К первой добавили ${q*10} см. Найди сумму членов сокращённого отношения новой длины первой ленты ко второй.`,(2*q+p)/gcd(2*q,p)],
    [`В первой коробке ${p} деталей, во второй ${q}. Из первой переложили ${k} деталей во вторую. Найди первый член сокращённого отношения новых количеств.`,(p-k)/gcd(p-k,q+k)]]
  ];
  const [text,answer]=tasks[level][family];
  const order=level===0?[[p,q],[p,q],[p,q],[p,q],[q,p]][family]:
   level===1?[[2*p,q],[p,q],[p,q],[p,q],[p,q]][family]:
    [[2*p,2*q],[2*p,q],[p,q],[2*q,p],[p-k,q+k]][family];
  const [u,v]=order,d=gcd(u,v);
  const context=level===1?[
   `Красных теперь вдвое больше: ${2*p}.`,`${p*10} мм = ${p} см.`,`${q*10} мм = ${q} см.`,
   `${q*10} см = ${q} дм.`,`${p*12} мес. = ${p} г.`][family]:
   level===2?[`Оба количества удвоились.`,`${p*10} мм = ${p} см, новая длина ${2*p} см.`,
   `Остальных деталей ${p+q} − ${p} = ${q}.`,`${p*10} см = ${p} дм. Первая лента стала ${2*q} дм.`,
   `После перекладывания в первой коробке ${p-k}, во второй ${q+k}.`][family]:"";
  return out(text,answer,`${context} Отношение: ${u} : ${v}. Делим оба числа на их НОД ${d}: ${u/d} : ${v/d}. Ответ: ${answer}.`);
 }
 if(topic==="ratio_value"){
  const val=(x,y)=>rational(x,y);
  const tasks=[
   [[`Найди значение отношения ${p} : ${a}.`,k],[`Чему равно отношение ${q} к ${b}?`,k],
    [`В первой коробке ${p} деталей, во второй ${a}. Найди отношение первой ко второй.`,k],
    [`Найди значение отношения ${a} : ${p}.`,val(1,k)],[`Чему равно значение отношения ${p} : ${p}?`,1]],
   [[`Найди отношение ${p} см к ${a*10} мм.`,k],[`Найди отношение ${q*10} см к ${b} дм.`,k],
    [`Найди отношение ${p*12} месяцев к ${a} годам.`,k],[`На сколько значение отношения ${p} : ${a} больше значения обратного отношения?`,rational(k*k-1,k)],
    [`Найди сумму значений отношений ${p} : ${a} и ${q} : ${b}.`,2*k]],
   [[`Первый член отношения ${p} : ${a} удвоили, второй заменили числом 1. Найди новое значение.`,2*p],
    [`К ${p} см добавили ${a*10} мм. Найди отношение результата к ${a} см.`,k+1],
    [`Из ${p+q} предметов ${p} красных. Найди отношение числа остальных предметов к числу красных.`,val(q,p)],
    [`Найди разность значений отношений ${p+a} : ${a} и ${q-b} : ${b}.`,2],
    [`Найди произведение значений отношений ${p} : ${a} и ${b} : ${q}.`,1]]
  ];
  const [text,answer]=tasks[level][family];
  const reason=level===0?[
   `${p} : ${a} = ${k}.`,`${q} : ${b} = ${k}.`,`Делим количество из первой коробки на количество из второй: ${p} : ${a} = ${k}.`,`Делим ${a} на ${p}, сокращаем на ${a}. Остаётся 1/${k}.`,`Равные ненулевые числа дают частное 1.`
  ][family]:level===1?[
   `${a*10} мм = ${a} см. Делим ${p} : ${a} = ${k}.`,`${q*10} см = ${q} дм. Делим ${q} : ${b} = ${k}.`,`${p*12} мес. = ${p} г. Делим ${p} : ${a} = ${k}.`,
   `Прямое отношение даёт ${k}, обратное — 1/${k}. Вычитаем второе из первого.`,`Значение каждого отношения равно ${k}. Их сумма ${2*k}.`
  ][family]:[
   `Новые числа ${2*p} и 1. Значение отношения: ${2*p} : 1 = ${2*p}.`,`${a*10} мм = ${a} см. Новая длина ${p+a} см; делим на ${a} см.`,
   `Остальных предметов ${p+q} − ${p} = ${q}. Делим ${q} на ${p} и сокращаем.`,`Первое частное ${k+1}, второе ${k-1}. Разность равна 2.`,
   `Первое частное ${k}, второе 1/${k}. В произведении получаем 1.`
  ][family];
  if(typeof answer!=="number"&&answer.d!==1)return g6FractionInputQuestion(text+" Запиши ответ дробью или смешанным числом.",answer,reason+` Ответ: ${rationalHtml(answer,true)}.`,`g6:${topic}:${level}:book${family}:${text}`,{requireReduced:true,audit:{type:topic,variant:`book${family}`,level}});
  return out(text,answer,reason);
 }
 throw Error('Unreachable Grade 6 topic');
}
const previous_g6BookRatios=g6BookRatios;
g6BookRatios=function(topic,...args){return (topic==="ratio"||topic==="ratio_value")?g6BookRatiosRevised(topic,...args):previous_g6BookRatios.call(this,topic,...args);};
function g6BookCompareChangeRevised(topic,level,slot){
 const family=slot%5, a=ri(2,9),b=a+ri(2,8),c=ri(2,8),p=ri(-3,3),k=ri(1,4);
 const out=(text,answer,ex)=>g6BookNumber(topic,level,family,text,answer,ex);
 const display=n=>String(n).replace('-','−');
 if(topic==="quantity_change"){
  const table=[
   [[`Было ${a} литров, стало ${b} литров. Запиши изменение со знаком.`,b-a],
    [`Уровень воды снизился на ${b} см. Какое изменение произошло?`,-b],
    [`Было ${b} рублей, осталось ${a}. Запиши изменение со знаком.`,a-b],
    [`Лифт поднялся на ${c} этажей. Запиши изменение со знаком.`,c],
    [`Температура изменилась с ${a}° до ${b}°. На сколько градусов она изменилась? Запиши со знаком.`,b-a]],
   [[`Температура была −${a}°. Затем изменение составило +${b}°. Какой стала температура?`,b-a],
    [`Отметка была −${a}. Она изменилась на −${b}. Какой стала отметка?`,-a-b],
    [`Температура изменилась с −${a}° до ${b}°. Запиши изменение со знаком.`,a+b],
    [`Баланс изменился с ${b} до −${a} рублей. Найди изменение.`,-a-b],
    [`После увеличения на ${a} уровень стал равен ${b}. Найди прежний уровень.`,b-a]],
   [[`Было −${a}°. Затем потеплело на ${b}° и похолодало на ${c}°. Какая температура стала?`,b-a-c],
    [`Лифт стоял на отметке ${b}, затем опустился на ${a} этажей и ещё на ${c}. Какова новая отметка?`,b-a-c],
    [`Температура была −${a}°, стала ${b}°, затем снизилась на ${c}°. Найди общее изменение от начальной температуры.`,a+b-c],
    [`Баланс вырос на ${b} рублей, затем уменьшился на ${c}. Результат ${a} рублей. Найди начальный баланс.`,a-b+c],
    [`Было ${a}°, затем похолодало на ${b}°. На сколько градусов нужно поднять температуру, чтобы получить ${c}°?`,c-a+b]]
  ];
  const [text,answer]=table[level][family];
  const proof=[
   [`Из нового объёма вычитаем исходный: ${b} − ${a} = +${b-a} л.`,`Уровень снизился, значит изменение отрицательное: −${b} см.`,`Из остатка вычитаем исходное: ${a} − ${b} = ${display(a-b)}.`,`Подъём означает плюс, значит изменение +${c}.`,`Вычитаем начальную температуру из конечной: ${b} − ${a} = +${b-a}°.`],
   [`К исходной температуре прибавляем повышение: −${a} + ${b} = ${display(b-a)}°.`,`Понижение записываем вычитанием: −${a} − ${b} = ${display(-a-b)}.`,`Из конечной температуры вычитаем начальную: ${b} − (−${a}) = +${a+b}°.`,`Из конечного баланса вычитаем исходный: −${a} − ${b} = ${display(-a-b)} ₽.`,`Чтобы вернуться к прежней отметке, отменяем увеличение: ${b} − ${a} = ${b-a}.`],
   [`Потеплело: −${a} + ${b} = ${b-a}°. Похолодало: ${b-a} − ${c} = ${display(answer)}°.`,`Спуск означает вычитание: ${b} − ${a} − ${c} = ${display(answer)}.`,`В конце было ${b} − ${c} = ${b-c}°. Вычитаем исходные −${a}°. Изменение: ${display(answer)}°.`,`Считаем в обратном порядке: возвращаем ${c} ₽, затем убираем прибавку ${b} ₽. Получаем ${a} + ${c} − ${b} = ${display(answer)} ₽.`,`После похолодания было ${a} − ${b} = ${display(a-b)}°. Чтобы получить ${c}°, нужно поднять температуру на ${c} − (${display(a-b)}) = ${answer}°.`]
  ][level][family];
  return out(text,answer,proof);
 }
 throw Error('Unreachable Grade 6 topic');
}
const previous_g6BookCompareChange=g6BookCompareChange;
g6BookCompareChange=function(topic,...args){return (topic==="quantity_change")?g6BookCompareChangeRevised(topic,...args):previous_g6BookCompareChange.call(this,topic,...args);};
function g6BookPieRevised(level,slot){
 const family=slot%5, shift=5*ri(0,3), a=30+shift,b=25,c=20-shift,d=25;
 const values=[a,b,c,d], total=200*ri(1,3), unit=total/100;
 const labels=["Яблоки","Груши","Сливы","Персики"];
 const options=[
  [
   [`Какой процент составляют яблоки? Всего ${total} фруктов.`,a,`Сектор «Яблоки» занимает ${a}% круга.`,true],
   [`Какой процент составляют сливы? Всего ${total} фруктов.`,c,`Сектор «Сливы» занимает ${c}% круга.`,true],
   [`Сколько процентов составляют яблоки и груши вместе? Всего ${total} фруктов.`,a+b,`${a}% + ${b}% = ${a+b}%.`,true],
   [`На сколько процентных пунктов доля яблок больше доли слив? Всего ${total} фруктов.`,a-c,`${a} − ${c} = ${a-c} процентных пунктов.`,false],
   [`Сколько секторов занимают ровно 25% круга? Всего ${total} фруктов.`,2,"По 25% занимают груши и персики.",false]
  ],
  [
   [`Всего ${total} фруктов. Сколько среди них яблок?`,unit*a,`${total} · ${a} : 100 = ${unit*a}.`,false],
   [`Всего ${total} фруктов. Сколько всего груш и слив?`,unit*(b+c),`${b}% + ${c}% = ${b+c}%. Это ${unit*(b+c)} фруктов.`,false],
   [`Всего ${total} фруктов. На сколько яблок больше, чем слив?`,unit*(a-c),`Разница долей ${a-c} процентных пунктов. Разница количества: ${unit*(a-c)}.`,false],
   [`Сколько градусов составляет центральный угол сектора яблок? Всего ${total} фруктов.`,rational(360*a,100),`Полный круг — 360°. Угол сектора: 360° · ${a} : 100 = ${rationalRu(rational(360*a,100))}°.`,false],
   [`Груш ${unit*b}. Сколько всего фруктов?`,total,`Груши составляют ${b}%. Тогда ${unit*b} : ${b} · 100 = ${total}.`,false]
  ],
  [
   [`Яблок ${unit*a}. Сколько персиков?`,unit*d,`На 1% приходится ${unit*a} : ${a} = ${unit} фруктов. Персики составляют ${d}%, это ${unit*d} фруктов.`,false],
   [`Всего ${total} фруктов. Половину груш продали. Сколько фруктов осталось?`,rational(2*total-unit*b,2),`Груш было ${unit*b}. Вычитаем половину этой величины из ${total}.`,false],
   [`Всего ${total} фруктов. Сливы убрали. Сколько фруктов из оставшихся не являются яблоками?`,unit*(100-c-a),`После исключения слив и яблок остаются груши и персики. Это ${b+d}% от ${total}, то есть ${unit*(b+d)} фруктов.`,false],
   [`Всего ${total} фруктов. Добавили ${total} яблок. Какой процент нового количества составляют яблоки?`,rational(100+a,2),`Стало ${total+unit*a} яблок из ${2*total}. Их доля в процентах: ${rationalRu(rational(100+a,2))}%.`,true],
   [`Яблок и груш вместе ${unit*(a+b)}. Сколько слив и персиков вместе?`,unit*(c+d),`Яблоки и груши составляют ${a+b}%. На 1% приходится ${unit}. Сливы и персики составляют ${c+d}%, это ${unit*(c+d)} фруктов.`,false]
  ]
 ];
 const [text,answer,ex,percent]=options[level][family];
 const q=g6BookNumber("pie_charts",level,family,text,answer,ex,percent);
 q.sig+=`:${values.join(",")}`;
 return g7AttachPie(q,{labels,values,title:"Распределение фруктов, %"});
}
g6BookPie=g6BookPieRevised;
function g6BookGeometryRevised(topic,level,slot){
 const family=slot%5, r=ri(2,8),t=r+ri(1,4),n=ri(2,5), scale=ri(2,15)*1000, k=scale/1000;
 const pi=rational(157,50), measure=x=>rationalMul(pi,typeof x==="number"?rational(x):x);
 const fmt=x=>rationalRu(typeof x==="number"?rational(x):x);
 const num=(text,answer,ex)=>g6BookNumber(topic,level,family,text,answer,ex);
 if(topic==="symmetry"){
  const x=ri(-4,4),y=ri(-4,4),u=ri(-1,1),v=ri(-1,1),p={x,y};
  const modes=["vertical","horizontal","center","vertical","horizontal"];
  const mode=modes[family],before=level===0?0:family%2?u:v;
  const ref=mode==="center"?{x:u,y:v}:before;
  const {target,data}=g6SymmetryModel(mode,p,ref);
  const frame=mode==="center"?`относительно центра O(${u}; ${v})`:mode==="vertical"?`относительно прямой x = ${before}`:`относительно прямой y = ${before}`;
  const source=`Точка A(${x}; ${y}) отражена ${frame}.`;
  const base=`Отражение даёт точку (${target.x}; ${target.y}). Для изменяемой координаты удваиваем координату оси или центра и вычитаем исходную координату.`;
  const first=family===0||family===2||family===4;
  const coordinate=first?"абсциссу":"ординату", value=first?target.x:target.y;
  if(level<2){
   const text=level===0||family<3?`${source} Найди ${coordinate} образа.`:
    `${source} На сколько единиц изменилась ${first?"абсцисса":"ордината"}? Введи неотрицательное число.`;
   const answer=level===1&&family>=3?Math.abs(value-(first?x:y)):value;
   return g6AttachGeometry(num(text,answer,`${base} Ответ: ${answer}.`),data);
  }
  const again=g6ReflectPoint(target,mode==="horizontal"?"vertical":"horizontal",0);
  const text=`${source} Полученную точку отразили относительно ${mode==="horizontal"?"прямой x = 0":"прямой y = 0"}. Найди ${coordinate} окончательной точки.`;
  return g6AttachGeometry(num(text,first?again.x:again.y,`${base} Повторное отражение даёт (${again.x}; ${again.y}).`),data);
 }
 const plans={
  scale:[
   [[`Масштаб 1 : ${scale}. На карте ${r} см. Найди расстояние в сантиметрах.`,r*scale,`${r} · ${scale} = ${r*scale} см.`],
    [`Масштаб 1 : ${scale}. Расстояние на местности ${r*scale} см. Сколько сантиметров на карте?`,r,`${r*scale} : ${scale} = ${r} см.`],
    [`Одному сантиметру на карте соответствуют ${scale} см. Найди знаменатель масштаба.`,scale,`Масштаб записывается 1 : ${scale}.`],
    [`Масштаб 1 : ${scale}. Сколько метров на местности соответствуют 1 см на карте?`,scale/100,`Переводим ${scale} см в метры: ${scale/100} м.`],
    [`На плане ${r} см, на местности ${r*scale} см. Найди знаменатель масштаба.`,scale,`${r*scale} : ${r} = ${scale}.`]],
   [[`Масштаб 1 : ${scale}. Два участка на плане занимают ${r} и ${t} см. Найди их суммарную длину на местности в метрах.`,(r+t)*10*k,`Сумма на плане ${r+t} см. Каждый сантиметр соответствует ${10*k} м.`],
    [`Масштаб 1 : ${scale}. Расстояние ${r*10*k} м. Сколько сантиметров на плане?`,r,`Переводим метры в сантиметры и делим на ${scale}, получаем ${r}.`],
    [`На плане ${r} см, на местности ${r*10*k} м. Найди знаменатель масштаба.`,scale,`Переводим в сантиметры: ${r*scale}. Делим на ${r}.`],
    [`На плане длины ${r} и ${t} см. Масштаб 1 : ${scale}. На сколько метров второй отрезок длиннее?`,(t-r)*10*k,`Разность на плане ${t-r} см. Один сантиметр на плане — ${10*k} м.`],
    [`По карте масштаба 1 : ${scale} отмерили ${r} см, затем ещё ${n} см. Найди весь путь в метрах.`,(r+n)*10*k,`Путь на плане ${r+n} см. Умножаем на ${10*k} м/см.`]],
   [[`У плана масштаб 1 : ${scale}. У другой карты 1 : ${2*scale}. На первой карте путь ${2*r} см. Какова длина этого пути на второй карте в сантиметрах?`,r,`Сначала получаем ${2*r*scale} см на местности, затем делим на ${2*scale}.`],
    [`Масштаб 1 : ${scale}. По плану прошли ${r} см, затем на местности ещё ${n} м. Найди общий путь в метрах.`,r*10*k+n,`Первый участок равен ${r*10*k} м. Прибавляем ${n} м.`],
    [`Прямоугольник на плане имеет стороны ${r} см и ${t} см при масштабе 1 : ${scale}. Найди периметр на местности в метрах.`,2*(r+t)*10*k,`Длины на местности ${r*10*k} и ${t*10*k} м. Периметр равен удвоенной сумме.`],
    [`На карте в масштабе 1 : ${scale} отрезок ${r} см. На другой карте тот же отрезок вдвое длиннее. Каков знаменатель второго масштаба?`,scale/2,`Расстояние на местности сохраняется. При удвоении длины на карте знаменатель уменьшается вдвое.`],
    [`Маршрут состоит из ${r} см по карте 1 : ${scale} и ${t} см по карте 1 : ${2*scale}. Найди общий путь в метрах.`,(r+2*t)*10*k,`Первая длина ${r*10*k} м, вторая ${2*t*10*k} м. Складываем.`]]
  ],
  circle:[
   [[`Радиус круга ${r} см. Найди его диаметр.`,2*r],[`Диаметр окружности ${2*t} см. Найди радиус.`,t],
    [`Точка удалена от центра круга на ${r} см, радиус круга ${t} см. На сколько сантиметров расстояние меньше радиуса?`,t-r],
    [`У круга радиус ${r} см. Два радиуса сложили. Найди сумму в сантиметрах.`,2*r],
    [`У двух кругов радиусы ${r} см и ${t} см. Найди разность радиусов.`,t-r]],
   [[`Радиусы двух окружностей ${r} и ${t} см. Найди сумму их диаметров.`,2*(r+t)],
    [`Диаметры двух окружностей ${2*r} и ${2*t} см. Найди разность радиусов.`,t-r],
    [`Диаметр первой окружности ${2*r} см, радиус второй ${t} см. Найди сумму радиусов.`,r+t],
    [`Радиус круга ${r} см. Его увеличили на ${n} см. Найди новый диаметр.`,2*(r+n)],
    [`Диаметр круга ${2*(t+n)} см. Он уменьшился на ${2*n} см. На сколько сантиметров уменьшился радиус?`,n]],
   [[`Радиус ${r} см увеличили на ${n} см. На сколько сантиметров выросла сумма старого и нового радиусов по сравнению со старым диаметром?`,n],
    [`Две окружности с общим центром имеют диаметры ${2*r} см и ${2*t} см. Найди ширину кольца.`,t-r],
    [`У двух кругов один центр. Ширина кольца между ними ${t-r} см. Меньший радиус ${r} см. Найди больший диаметр.`,2*t],
    [`У окружностей один центр. Расстояние между их границами вдоль радиуса ${t-r} см. Больший диаметр ${2*t} см. Найди меньший диаметр.`,2*r],
    [`Меньший радиус ${r} см, больший ${t} см. Во сколько раз разность диаметров больше разности радиусов?`,2]]
  ],
  sphere:[
   [[`Радиус шара ${r} см. Найди диаметр шара.`,2*r],[`Диаметр шара ${2*t} см. Найди радиус шара.`,t],
    [`Радиус шара ${t} см, точка находится внутри на расстоянии ${r} см от центра. На сколько сантиметров до поверхности вдоль луча?`,t-r],
    [`Расстояние между противоположными точками сферы ${2*r} см. Каков радиус?`,r],
    [`Радиусы двух шаров ${r} и ${t} см. Какова разность их радиусов?`,t-r]],
   [[`У первого шара радиус ${r} см, у второго диаметр ${2*t} см. Найди сумму радиусов.`,r+t],
    [`Диаметры двух шаров ${2*r} см и ${2*t} см. На сколько сантиметров различаются радиусы?`,t-r],
    [`В сечении через центр шара получен круг диаметром ${2*r} см. Каков радиус шара?`,r],
    [`Радиус шара был ${r} см и вырос на ${n} см. Каков новый диаметр?`,2*(r+n)],
    [`Шар лежит в коробке высотой ${2*t} см. Радиус шара ${r} см. Сколько сантиметров остаётся над шаром?`,2*(t-r)]],
   [[`Два шара радиусов ${r} см и ${t} см соприкасаются снаружи. Найди расстояние между центрами.`,r+t],
    [`Два шара диаметрами ${2*r} см и ${2*t} см соприкасаются снаружи. Найди расстояние между центрами.`,r+t],
    [`Два шара радиусов ${r} см и ${t} см касаются друг друга и стоят в ряд. Сколько сантиметров они занимают вдоль линии центров?`,2*(r+t)],
    [`Малый и большой шары имеют общий центр. Их диаметры ${2*r} см и ${2*t} см. Найди толщину слоя между ними.`,t-r],
    [`У двух шаров общий центр. Радиус меньшего ${r} см. Толщина слоя до поверхности большего ${t-r} см. Найди диаметр большего шара.`,2*t]]
  ],
  circumference:[
   [[`Радиус окружности ${r} см. Найди её длину.`,measure(2*r)],[`Диаметр окружности ${2*t} см. Найди её длину.`,measure(2*t)],
    [`Радиус окружности ${r} см. Найди длину полуокружности.`,measure(r)],
    [`Диаметр окружности ${2*r} см. Найди длину половины окружности.`,measure(r)],
    [`Колесо радиуса ${r} см делает 1 оборот. Какой путь оно проходит в сантиметрах?`,measure(2*r)]],
   [[`Колесо радиуса ${r} см делает ${n} оборотов. Найди путь в сантиметрах.`,measure(2*r*n)],
    [`Радиусы окружностей ${r} см и ${t} см. Найди сумму их длин.`,measure(2*(r+t))],
    [`Длина окружности ${fmt(measure(2*r))} см. Найди её радиус.`,r],
    [`Длина окружности ${fmt(measure(2*t))} см. Найди её диаметр.`,2*t],
    [`Диаметры ${2*r} и ${2*t} см. Найди разность длин окружностей.`,measure(2*(t-r))]],
   [[`Колесо радиуса ${r} см сделало ${n} оборотов, затем его заменили на колесо радиуса ${t} см и сделали столько же оборотов. Найди общий путь в сантиметрах.`,measure(2*n*(r+t))],
    [`Отрезали проволоку длиной ${fmt(measure(2*(r+t)))} см. Из её части сделали окружность радиуса ${r} см. Найди радиус окружности из остатка.`,t],
    [`Радиус был ${r} см, затем вырос на ${n} см. На сколько сантиметров выросла длина окружности?`,measure(2*n)],
    [`Колесо радиуса ${r} см прошло ${fmt(measure(2*r*n))} см. Сколько полных оборотов оно сделало?`,n],
    [`Диаметр первого колеса ${2*r} см, второго ${2*t} см. Оба сделали по ${n} оборотов. На сколько сантиметров пути больше прошло второе?`,measure(2*n*(t-r))]]
  ],
  circle_area:[
   [[`Радиус круга ${r} см. Найди площадь в квадратных сантиметрах.`,measure(r*r)],[`Диаметр круга ${2*t} см. Найди площадь.`,measure(t*t)],
    [`Радиус полукруга ${r} см. Найди площадь полукруга.`,measure(rational(r*r,2)),`Полукруг — половина круга. Площадь всего круга: 3,14 · ${r}² = ${fmt(measure(r*r))} см². Делим на 2: ${fmt(measure(r*r))} ÷ 2 = ${fmt(measure(rational(r*r,2)))} см².`],
    [`Диаметр круга ${2*r} см. Найди площадь половины круга.`,measure(rational(r*r,2)),`Радиус: ${2*r} ÷ 2 = ${r} см. Площадь круга: 3,14 · ${r}² = ${fmt(measure(r*r))} см². Площадь половины: ${fmt(measure(r*r))} ÷ 2 = ${fmt(measure(rational(r*r,2)))} см².`],
    [`Радиус круга ${r} см. Найди площадь его четверти.`,measure(rational(r*r,4)),`Площадь круга: 3,14 · ${r}² = ${fmt(measure(r*r))} см². Четверть круга: ${fmt(measure(r*r))} ÷ 4 = ${fmt(measure(rational(r*r,4)))} см².`]],
   [[`Радиусы двух кругов ${r} и ${t} см. Найди сумму площадей.`,measure(r*r+t*t)],
    [`Радиусы двух кругов ${r} и ${t} см. Найди разность площадей большего и меньшего.`,measure(t*t-r*r)],
    [`Площадь круга ${fmt(measure(r*r))} см². Найди радиус.`,r],
    [`Площадь круга ${fmt(measure(t*t))} см². Найди диаметр.`,2*t],
    [`Из круга радиуса ${t} см вырезали половину. Найди оставшуюся площадь.`,measure(rational(t*t,2)),`После вырезания половины остаётся другая половина. Площадь круга: 3,14 · ${t}² = ${fmt(measure(t*t))} см². Осталось: ${fmt(measure(t*t))} ÷ 2 = ${fmt(measure(rational(t*t,2)))} см².`]],
   [[`В круге радиуса ${t} см вырезали отверстие радиуса ${r} см. Найди площадь кольца.`,measure(t*t-r*r)],
    [`Площадь двух кругов вместе ${fmt(measure(r*r+t*t))} см². Радиус первого ${r} см. Найди радиус второго.`,t],
    [`Радиус круга вырос с ${r} до ${t} см. На сколько квадратных сантиметров выросла площадь?`,measure(t*t-r*r)],
    [`Радиус ${r} см увеличили на ${n} см. Найди площадь нового круга.`,measure((r+n)**2)],
    [`У двух кругов радиусы ${r} и ${t} см. Найди сумму площади первого круга и половины второго.`,measure(rational(2*r*r+t*t,2)),`Первый круг: 3,14 · ${r}² = ${fmt(measure(r*r))} см². Половина второго: (3,14 · ${t}²) ÷ 2 = ${fmt(measure(rational(t*t,2)))} см². Складываем: ${fmt(measure(rational(2*r*r+t*t,2)))} см².`]]
  ]
 };
 const [text,answer,worked]=plans[topic][level][family];
 const usePi=topic==="circle_area"||topic==="circumference";
 const rule={circle:"Диаметр вдвое больше радиуса.",sphere:"Диаметр шара проходит через центр, его длина равна двум радиусам.",
   circumference:"Используй C = 2 · π · r, или C = π · d.",circle_area:"Сначала найди радиус, затем используй S = π · r²."}[topic];
 return num(text+(usePi?" Возьми π ≈ 3,14.":""),answer,worked||`${rule} По данным условия получаем ${fmt(answer)}.`);
}
const previous_g6BookGeometry=g6BookGeometry;
g6BookGeometry=function(topic,...args){return (["circle_area","circumference"].includes(topic))?g6BookGeometryRevised(topic,...args):previous_g6BookGeometry.call(this,topic,...args);};
function g6BookPrismRevised(topic,level,slot){
 const family=slot%5,a=ri(2,6),b=ri(2,5),c=ri(2,6),p=ri(1,4);
 const basic=topic==="divisibility_2_5_10", div=(basic?[2,5,10,5,2]:[3,9,3,9,3])[family];
 const base=10*(10*a+b),small=div*ri(2,12);
 const count=(lo,hi,n)=>Math.floor(hi/n)-Math.floor((lo-1)/n);
 const out=(text,answer,ex)=>g6BookNumber(topic,level,family,text,answer,ex);
 const volume=topic==="volume",v=a*b*c,surface=2*(a*b+a*c+b*c),edges=4*(a+b+c);
 const tasks=volume?[
  [[`Прямоугольный параллелепипед имеет размеры ${a}, ${b}, ${c} см. Найди объём.`,v],[`Площадь основания ${a*b} см², высота ${c} см. Найди объём.`,v],[`Ребро куба ${a} см. Найди объём.`,a**3],[`Длина ${a} см, ширина ${b} см, высота ${c} см. Чему равен объём?`,v],[`Сколько кубиков по 1 см³ помещается в коробке ${a} × ${b} × ${c} см?`,v]],
  [[`Объём ${v} см³, основание ${a} × ${b} см. Найди высоту.`,c],[`Объём ${v} см³, высота ${c} см. Найди площадь основания.`,a*b],[`Две коробки ${a} × ${b} × ${c} см. Найди суммарный объём.`,2*v],[`У коробки ${a} × ${b} × ${c} см высоту удвоили. Найди объём.`,2*v],[`Коробки со сторонами ${a}, ${b}, ${c} см и ${a}, ${b}, ${c+1} см. Найди разность объёмов.`,a*b]],
  [[`У коробки ${a} × ${b} × ${c} см увеличили высоту на ${p} см. На сколько кубических сантиметров вырос объём?`,a*b*p],[`Коробку ${a} × ${b} × ${c} см заполнили наполовину. Сколько кубических сантиметров занято?`,rational(v,2)],[`Коробка ${a} × ${b} × ${c} см стоит на основании ${a} × ${b} см. В неё налили до уровня ${c-1} см. Какой объём остался пустым?`,a*b],[`В коробке ${a} × ${b} × ${c} см увеличили длину на ${p} см, а высоту удвоили. Найди новый объём.`,2*(a+p)*b*c],[`Из коробки ${a} × ${b} × ${c} см перелили полный объём в сосуд с основанием ${a*b} см². Каков уровень воды в новом сосуде?`,c]]
 ]:[
  [[`Рёбра коробки ${a}, ${b}, ${c} см. Найди площадь основания ${a} × ${b} см.`,a*b],[`Основание ${a} × ${b} см. Найди периметр.`,2*(a+b)],[`Ребро куба ${a} см. Найди сумму длин всех рёбер.`,12*a],[`У коробки рёбра ${a}, ${b}, ${c} см. Найди сумму трёх рёбер, выходящих из одной вершины.`,a+b+c],[`У коробки высота ${c} см. Найди сумму длин четырёх вертикальных рёбер.`,4*c]],
  [[`Размеры коробки ${a}, ${b}, ${c} см. Найди сумму длин всех рёбер.`,edges],[`Размеры коробки ${a}, ${b}, ${c} см. Найди площадь всей поверхности.`,surface],[`Ребро куба ${a} см. Найди площадь поверхности.`,6*a*a],[`Размеры коробки ${a}, ${b}, ${c} см. Найди площадь двух граней ${a} × ${c} см.`,2*a*c],[`Коробка ${a} × ${b} × ${c} см без верхней грани ${a} × ${b} см. Найди площадь оставшихся граней.`,surface-a*b]],
  [[`У коробки ${a} × ${b} × ${c} см увеличили высоту на ${p} см. Найди прибавку к сумме рёбер.`,4*p],[`У коробки ${a} × ${b} × ${c} см увеличили высоту на ${p} см. Найди прибавку к площади поверхности.`,2*(a+b)*p],[`Сумма рёбер ${edges} см, два измерения ${a} и ${b} см. Найди третье.`,c],[`У куба ребро ${a} см. На сколько увеличится площадь поверхности, если ребро увеличить на ${p} см?`,6*((a+p)**2-a*a)],[`Две одинаковые коробки ${a} × ${b} × ${c} см сложили по грани ${a} × ${b} см. Найди площадь поверхности получившегося тела.`,2*surface-2*a*b]]
 ];
 const [text,answer]=tasks[level][family];
 const value=rationalRu(typeof answer==="number"?rational(answer):answer);
 const proof=volume?[
  [`Площадь основания ${a} · ${b} = ${a*b} см². Умножаем на высоту ${c}.`,`Умножаем площадь основания на высоту: ${a*b} · ${c}.`,`У куба три равных измерения: ${a} · ${a} · ${a}.`,`Перемножаем три измерения: ${a} · ${b} · ${c}.`,`Объём коробки ${a} · ${b} · ${c} см³. На каждый кубик приходится ровно 1 см³.`],
  [`Из формулы V = S · h: высота равна ${v} : ${a*b}.`,`Площадь основания равна объёму, делённому на высоту: ${v} : ${c}.`,`Объём одной коробки ${v} см³. Для двух коробок: 2 · ${v}.`,`Площадь основания не меняется, высота удвоилась. Объём тоже удвоился: 2 · ${v}.`,`Вторая коробка выше на 1 см. Объёмы отличаются на объём слоя с тем же основанием: ${a*b} · 1.`],
  [`Прибавился слой высотой ${p} см. Его объём ${a*b} · ${p}.`,`Полный объём ${v} см³. Половина составляет ${v} : 2.`,`До края остался 1 см высоты. Объём пустого слоя ${a*b} · 1.`,`Новая длина ${a+p} см, новая высота ${2*c} см. Объём: ${a+p} · ${b} · ${2*c}.`,`Вода заняла ${v} см³. Уровень равен объёму, делённому на площадь основания: ${v} : ${a*b}.`]
 ]:[
  [`Основание — прямоугольник: ${a} · ${b}.`,`Складываем две длины и две ширины: 2 · (${a} + ${b}).`,`У куба 12 равных рёбер: 12 · ${a}.`,`Из одной вершины выходят по одному ребру каждого размера: ${a} + ${b} + ${c}.`,`Вертикальных рёбер четыре: 4 · ${c}.`],
  [`Каждый размер повторяется у четырёх рёбер: 4 · (${a} + ${b} + ${c}).`,`По две грани каждой площади: 2 · (${a*b} + ${a*c} + ${b*c}).`,`У куба шесть квадратных граней площадью ${a} · ${a}. Умножаем на 6.`,`Площадь одной грани ${a} · ${c}, а таких граней две.`,`Площадь закрытой коробки ${surface} см². Убираем верхнюю грань ${a*b} см².`],
  [`Удлинились только четыре вертикальных ребра. Прибавка 4 · ${p}.`,`Дно и крышка не меняются. Боковые грани стали выше на ${p} см. Прибавка 2 · (${a} + ${b}) · ${p}.`,`Сумма трёх размеров ${edges} : 4 = ${a+b+c}. Из неё вычитаем ${a} и ${b}.`,`Было 6 · ${a}² = ${6*a*a} см². Стало 6 · ${a+p}² = ${6*(a+p)**2} см². Вычитаем старую площадь из новой.`,`У двух коробок было ${2*surface} см². После соединения две грани по ${a*b} см² оказались внутри, вычитаем обе.`]
 ];
 const q=out(text,answer,proof[level][family]+" Ответ: "+value+".");
 if((level===0&&[0,3].includes(family))||(!volume&&level===1&&[0,1,3,4].includes(family))){
  return g6AttachGeometry(q,{kind:"prism",dims:{a,b,c},unit:"см",aria:"Прямоугольный параллелепипед"});
 }
 return q;
}
const reviewBeforePrism=g6BookReview;
g6BookReview=function(topic,...args){return ["prism","volume"].includes(topic)?g6BookPrismRevised(topic,...args):reviewBeforePrism.call(this,topic,...args);};

function g6BookSignedOperationsRevised(topic,level,slot){
 const family=slot%5, a=ri(2,5),b=ri(2,5),c=ri(2,5),d=ri(1,4),p=a+b;
 const display=n=>String(n).replace('-','−');
 const use=(text,answer,steps)=>g6BookNumber(topic,level,family,text,answer,steps);
 const tasks={
  negative_sum:[
   [[`Вычисли (−${a}) + (−${b}).`,-p],[`Температура была −${a}° и снизилась на ${b}°. Какая температура стала?`,-p],[`К долгу ${a} рублей добавили долг ${b} рублей. Запиши новый баланс.`,-p],[`Вычисли (−${a}) + 0.`,-a],[`Точка −${a} сдвинулась влево на ${b}. Найди координату.`,-p]],
   [[`Вычисли (−${a}) + (−${b}) + (−${c}).`,-p-c],[`В записи (−${a}) + □ = −${p} найди пропущенное слагаемое.`,-b],[`Сложи два одинаковых числа, каждое равно −${a}.`,-2*a],[`Вычисли (−${a}) + (−${b}) + 0.`,-p],[`После двух понижений на ${a} и ${b} градусов отметка стала −${p+c}. Какой она была?`,-c]],
   [[`Вычисли (−${a}) + (−${b}) + (−${c}) + (−${d}).`,-p-c-d],[`Если (−${a}) + □ + (−${c}) = −${p+c}, найди пропущенное слагаемое.`,-b],[`Температура была −${a}°. Трижды снизилась на ${b}° и ещё на ${c}°. Какая стала температура?`,-a-3*b-c],[`К сумме (−${a}) + (−${b}) прибавили результат (−${c}) + (−${d}). Найди итог.`,-p-c-d],[`Отрицательное число сложили с (−${b}) и (−${c}) и получили −${p+c}. Найди исходное число.`,-a]]
  ],
  negative_add:[
   [[`Вычисли (−${a}) + ${p}.`,b],[`Вычисли ${a} + (−${p}).`,-b],[`Вычисли (−${a}) + ${a}.`,0],[`Было −${a}°. Потеплело на ${b}°. Найди новую температуру.`,b-a],[`На счёте ${a} рублей. Списали ${b}. Запиши итоговый баланс.`,a-b]],
   [[`Вычисли (−${a}) + ${p} + (−${c}).`,b-c],[`Найди слагаемое: □ + (−${a}) = ${b}.`,p],[`Найди слагаемое: □ + ${a} = −${b}.`,-p],[`Вычисли (−${a}) + ${p} + ${c}.`,b+c],[`Вычисли ${a} + (−${p}) + (−${c}).`,-b-c]],
   [[`Вычисли (−${a}) + ${p} + (−${c}) + ${d}.`,b-c+d],[`Найди слагаемое: □ + (−${a}) + ${c} = ${p}.`,p+a-c],[`Температура −${a}°. Затем потеплело на ${p}°, похолодало на ${c}° и снова потеплело на ${d}°. Какая температура в конце?`,b-c+d],[`Вычисли (−${p}) + ${a} + ${c} + (−${d}).`,c-b-d],[`После прибавления ${a} и −${c} получили ${p}. Какое было начальное число?`,b+c]]
  ],
  negative_subtract:[
   [[`Вычисли ${a} − ${p}.`,-b],[`Вычисли ${a} − (−${b}).`,p],[`Вычисли (−${a}) − ${b}.`,-p],[`Вычисли (−${p}) − (−${a}).`,-b],[`Вычисли 0 − (−${a}).`,a]],
   [[`Вычисли (−${a}) − (−${p}) − ${c}.`,b-c],[`Найди уменьшаемое: □ − (−${a}) = ${p}.`,b],[`Найди вычитаемое: ${a} − □ = −${b}.`,p],[`Найди разность конечной отметки −${a} и начальной ${b}.`,-p],[`Вычисли ${a} − (−${b}) − (−${c}).`,p+c]],
   [[`Вычисли (−${a}) − (−${p}) − (−${c}) − ${d}.`,b+c-d],[`Найди уменьшаемое: □ − (−${a}) − ${c} = ${p}.`,b+c],[`Найди вычитаемое: (−${a}) − □ − ${c} = −${p+c}.`,b],[`Вычисли ${a} − ((−${b}) − ${c}).`,p+c],[`Вычисли (−${a}) − (${b} − (−${c})).`,-p-c]]
  ],
  negative_multiply:[
   [[`Вычисли (−${a}) · ${b}.`,-a*b],[`Вычисли ${a} · (−${b}).`,-a*b],[`Вычисли (−${a}) · (−${b}).`,a*b],[`Вычисли (−${a}) · 0.`,0],[`Вычисли (−${a}) · (−1).`,a]],
   [[`Вычисли (−${a}) · ${b} · (−${c}).`,a*b*c],[`Найди множитель: □ · (−${a}) = ${a*b}.`,-b],[`Вычисли (−${a}) · (−${b}) · (−${c}).`,-a*b*c],[`Вычисли (−${a}) · (${p} − ${a}).`,-a*b],[`Вычисли (−${a}) · ${b} + ${c}.`,-a*b+c]],
   [[`Вычисли (−${a}) · (−${b}) − ${c} · (−${d}).`,a*b+c*d],[`Вычисли (−${a}) · ((−${b}) + ${p}).`,-a*a],[`Найди множитель: (−${a}) · □ + ${c} = ${a*b+c}.`,-b],[`Вычисли (−${a}) · (−${b}) · (−${c}) · (−${d}).`,a*b*c*d],[`Вычисли ((−${a}) · ${b} + ${c}) · (−${d}).`,(a*b-c)*d]]
  ],
  negative_divide:[
   [[`Вычисли (−${a*b}) : ${a}.`,-b],[`Вычисли ${a*b} : (−${a}).`,-b],[`Вычисли (−${a*b}) : (−${a}).`,b],[`Вычисли 0 : (−${a}).`,0],[`Вычисли (−${a}) : (−1).`,a]],
   [[`Вычисли (−${a*b*c}) : (−${a}) : ${c}.`,b],[`Найди делимое: □ : (−${a}) = ${b}.`,-a*b],[`Найди делитель: ${a*b} : □ = −${b}.`,-a],[`Вычисли ((−${a*b}) + ${a*b+a}) : (−${a}).`,-1],[`Вычисли (−${a*b}) : (−${a}) + ${c}.`,b+c]],
   [[`Вычисли (−${a*b*c}) : (−${a}) : (−${c}).`,-b],[`Вычисли ((−${a*b}) − ${a*c}) : (−${a}).`,b+c],[`Найди делитель: ${a*b} : □ − ${c} = −${b+c}.`,-a],[`Найди делимое: □ : (−${a}) + ${c} = ${p+c}.`,-a*p],[`Вычисли ((−${a*b}) : ${a} + ${p}) : (−${a}).`,-1]]
  ]
 };
 const [text,answer]=tasks[topic][level][family];
 const methods={negative_sum:"Складываем модули отрицательных слагаемых и сохраняем знак минус.",negative_add:"При разных знаках вычитаем меньший модуль из большего и ставим знак слагаемого с большим модулем.",negative_subtract:"При вычитании прибавляем число, противоположное вычитаемому.",negative_multiply:"Множители с одинаковыми знаками дают плюс, с разными — минус.",negative_divide:"При одинаковых знаках частное положительное, при разных — отрицательное. Ноль на ненулевое число делится с результатом 0."};
 const notes=[
  [`Знаки разные: минус. Модули: ${a} · ${b} = ${a*b}.`,`Положительный и отрицательный множители дают минус. Модули: ${a} · ${b} = ${a*b}.`,`Знаки одинаковые: плюс. Перемножаем модули: ${a} · ${b}.`,`Умножение любого числа на 0 даёт 0.`,`Два минуса дают плюс, умножение модуля на 1 его не меняет.`],
  [`Два отрицательных множителя дают плюс. Перемножаем модули ${a} · ${b} · ${c}.`,`Делим произведение ${a*b} на известный множитель −${a}. Знак разный, поэтому получаем −${b}.`,`Три минуса дают минус: первые два дают плюс, третий меняет знак. Модуль равен ${a} · ${b} · ${c}.`,`В скобках ${p} − ${a} = ${b}. Умножаем −${a} на ${b}.`,`Умножение делаем первым: −${a} · ${b} = −${a*b}. Затем прибавляем ${c}.`],
  [`Первое произведение ${a*b}, второе −${c*d}. Вычитание второго превращаем в прибавление: ${a*b} + ${c*d}.`,`В скобках −${b} + ${p} = ${a}. Затем −${a} · ${a}.`,`Переносим слагаемое: произведение равно ${a*b+c} − ${c} = ${a*b}. Делим его на −${a}.`,`Группируем множители парами: первые два дают ${a*b}, следующие два дают ${c*d}. Перемножаем результаты.`,`Сначала −${a} · ${b} = −${a*b}. Прибавим ${c}, получим ${display(c-a*b)}. Умножаем на −${d}.`]
 ];
 return use(text,answer,notes[level][family]+" Ответ: "+display(answer)+".");
}
const previous_g6BookSignedOperations=g6BookSignedOperations;
g6BookSignedOperations=function(topic,...args){return (topic==="negative_multiply")?g6BookSignedOperationsRevised(topic,...args):previous_g6BookSignedOperations.call(this,topic,...args);};
const beforeGeometry=g6BookGeometry;
g6BookGeometry=function(topic,level,slot){
 if(topic!=="scale")return beforeGeometry.apply(this,arguments);
 const family=slot%5, n=g6RandomFrom([10,20,25,40,50]),a=ri(2,8),b=ri(2,7),c=ri(1,4),A=a*n,B=b*n,m=x=>rationalRu(rational(x,100));
 const rows=[
  [[`Масштаб плана 1 : ${n}. На плане ${a} см. Сколько это сантиметров в действительности?`,A,`Каждому 1 см на плане соответствует ${n} см на месте. Умножаем: ${a} · ${n} = ${A} см.`],
   [`Масштаб 1 : ${n}. Отрезок на местности имеет длину ${A} см. Сколько сантиметров на плане?`,a,`Чтобы перейти от местности к плану, делим: ${A} : ${n} = ${a} см.`],
   [`Одному сантиметру на плане соответствует ${n} см на месте. Каков знаменатель масштаба 1 : □?`,n,`Единицы уже одинаковые. Записываем отношение 1 : ${n}.`],
   [`Масштаб 1 : ${n}. Сколько сантиметров на местности соответствуют 2 см на плане?`,2*n,`Если 1 см означает ${n} см, то 2 см означают 2 · ${n} = ${2*n} см.`],
   [`Длина на плане ${b} см, реальная длина — ${B} см. Каков знаменатель масштаба 1 : □?`,n,`Узнаём, сколько реальных сантиметров приходится на 1 см плана: ${B} : ${b} = ${n}.`]],
  [[`Масштаб 1 : ${n}. Два участка на плане занимают ${a} и ${b} см. Найди их общую длину в сантиметрах на местности.`,A+B,`На плане ${a} + ${b} = ${a+b} см. На местности ${a+b} · ${n} = ${A+B} см.`],
   [`На местности ${m(A)} м, масштаб 1 : ${n}. Сколько сантиметров на плане?`,a,`Переводим в сантиметры: ${m(A)} м = ${A} см. Делим: ${A} : ${n} = ${a} см.`],
   [`На плане ${b} см, на местности ${m(B)} м. Найди знаменатель масштаба 1 : □.`,n,`Переводим ${m(B)} м в ${B} см. Теперь делим ${B} : ${b} = ${n}.`],
   [`Масштаб 1 : ${n}. Длины двух отрезков на плане ${a} и ${a+c} см. На сколько сантиметров второй длиннее на местности?`,c*n,`На плане разность ${a+c} − ${a} = ${c} см. На местности это ${c} · ${n} = ${c*n} см.`],
   [`На плане отрезок ${a} см. Масштаб 1 : ${n}. Найди его длину на местности в метрах.`,rational(A,100),`Умножаем: ${a} · ${n} = ${A} см. В метрах: ${A} : 100 = ${m(A)} м.`]],
  [[`На первом плане масштаба 1 : ${n} путь занимает ${2*a} см. Сколько сантиметров он займёт на втором плане масштаба 1 : ${2*n}?`,a,`Длина пути одна и та же: ${2*a} · ${n} = ${2*A} см. На втором плане: ${2*A} : ${2*n} = ${a} см.`],
   [`По плану масштаба 1 : ${n} первый участок занимает ${a} см. На месте ко всему пути прибавили ещё ${c} м. Сколько метров составляет новый путь?`,rational(A+100*c,100),`Первый участок ${A} см, то есть ${m(A)} м. Складываем ${m(A)} и ${c}: ${m(A+100*c)} м.`],
   [`Прямоугольная площадка на плане имеет стороны ${a} и ${b} см. Масштаб 1 : ${n}. Найди её реальный периметр в метрах.`,rational(2*(A+B),100),`Периметр на плане 2 · (${a} + ${b}) = ${2*(a+b)} см. На местности ${2*(a+b)} · ${n} = ${2*(A+B)} см, или ${m(2*(A+B))} м.`],
   [`Один и тот же участок на плане масштаба 1 : ${2*n} имеет длину ${b} см, а на другом плане вдвое длиннее. Каков знаменатель масштаба второго плана?`,n,`Реальная длина ${b} · ${2*n} = ${2*B} см. На втором плане ${2*b} см, значит, знаменатель ${2*B} : ${2*b} = ${n}.`],
   [`Маршрут: ${a} см по плану 1 : ${n} и ${b} см по плану 1 : ${2*n}. Сколько метров составляет весь маршрут?`,rational(A+2*B,100),`Первый отрезок ${a} · ${n} = ${A} см, второй ${b} · ${2*n} = ${2*B} см. Вместе ${A+2*B} см, то есть ${m(A+2*B)} м.`]]
 ];
 return g6BookNumber(topic,level,family,...rows[level][family]);
};
const lessonBefore=g6Lesson;
const f=g6RawFractionHtml;
const addendum={
 scale:`<b>Как не запутаться в единицах.</b> На плане масштаба 1 : 25 длина парты 4 см. На месте это 4 · 25 = 100 см = 1 м. Если дана реальная длина, действуй наоборот: сначала переведи в сантиметры, затем дели на 25. Например, 1,5 м = 150 см, на плане 150 : 25 = 6 см.`,
 lcm:`<b>Пример с сигналами.</b> Два таймера прозвенели вместе и повторяются каждые 4 и 6 минут. У первого звонки на 4-й, 8-й, 12-й минуте; у второго на 6-й и 12-й. Первый общий момент — 12 минут, следующий — 24. Если спрашивают «строго после 12 минут», саму 12-ю минуту не считаем.`,
 divisibility_2_5_10:`<b>Если правил два.</b> Число 135 делится на 5, но не на 2. Число 140 делится и на 5, и на 2: оно заканчивается на 0. Только числа с последней цифрой 0 проходят обе проверки сразу.`,
 divisibility_3_9:`<b>Когда пропущена цифра.</b> У трёхзначного числа первые две цифры — 2 и 7. Их сумма: 2 + 7 = 9. Чтобы всё число делилось на 9, нужно дополнить сумму до 9 или 18. Подойдут цифры 0 и 9. Наименьшая из них 0, наибольшая 9.`,
 fraction_compare:`<b>Дроби могут оказаться равны.</b> Чтобы сравнить ${f(2,3)} и ${f(4,6)}, перепишем первую со знаменателем 6: умножаем 2 и 3 на 2, получаем ${f(4,6)}. Значит, ставим знак «=». Если слева или справа выражение, сначала вычисли его, а потом сравни результаты.`,
 mixed_add_subtract:`<b>Когда дробной части не хватает.</b> Запишем 3 ${f(1,4)} как 2 + ${f(5,4)}: взяли одну целую из трёх и заменили её на ${f(4,4)}. Теперь 3 ${f(1,4)} − 1 ${f(3,4)} = 1 ${f(2,4)} = 1 ${f(1,2)}. Не меняй местами дробные части, чтобы избежать отрицательного результата внутри вычисления.`,
 ratio:`<b>Сначала одинаковые единицы, потом сокращение.</b> 4 см : 80 мм = 4 см : 8 см = 1 : 2. Порядок важен: обратное отношение уже 2 : 1.`,
 ratio_value:`<b>Значение отношения — одно число, а не пара чисел.</b> Например, 9 см : 30 мм = 9 см : 3 см = 3. А обратное отношение 3 : 9 имеет значение ${f(1,3)}.`,
 inverse_proportion:`<b>Сначала проверь условие.</b> Если работают одинаково быстро и весь объём тот же, 3 человека за 8 часов выполняют 24 человеко-часа работы. Шестерым нужно 24 : 6 = 4 часа. Если скорость работы у людей разная, одной численности для расчёта недостаточно.`,
 coordinate_plane:`<b>После преобразования сначала запиши новые координаты.</b> Отразим A(−2; 3) относительно Ox. По горизонтали ничего не меняется, а по вертикали переходим с 3 на −3. Получаем (−2; −3): оба знака минус, значит, III четверть. Точки на самих осях не относятся ни к одной четверти.`,
 quantity_change:`<b>Не путай изменение и новое значение.</b> Было −3 °C, стало 2 °C. Изменение: 2 − (−3) = +5 °C. Если известны начальная температура и изменение, складываем: −3 + 5 = 2 °C.`,
 line_graphs:`<b>Как читать график.</b> Найди нужное время на горизонтальной оси. Поднимись до точки графика, затем посмотри её высоту на вертикальной оси. Например, в 2 ч уровень был 5, а в 4 ч — 8: уровень вырос на 8 − 5 = 3, не на 4 − 2.`
};
g6Lesson=function(id){const html=lessonBefore.apply(this,arguments),extra=addendum[rawCourseId(id)];return extra?html+'<div class="g6-theory"><p>'+extra+'</p></div>':html;};
const reviewBeforeMixed=g6BookReview;
g6BookReview=function(topic,level,slot){
 if(topic!=="mixed_multiply_divide")return reviewBeforeMixed.apply(this,arguments);
 const p=slot%5, x=rational(2*ri(1,3)+1,2), y=rational(3*ri(1,3)+1,3), z=rational(ri(1,3)),w=rational(1,2);
 const atom=value=>({kind:"leaf",value});
 const op=(op,a,b)=>({kind:"calc",op,left:a,right:b});
 const [X,Y,Z,W]=[x,y,z,w].map(atom);
 const M=(a,b)=>op("·",a,b),D=(a,b)=>op(":",a,b),A=(a,b)=>op("+",a,b),S=(a,b)=>op("−",a,b);
 const rows=[
  [M(X,Y),D(X,Z),M(Y,Z),D(Z,Y),M(W,X)],
  [D(M(X,Y),Z),M(D(X,Y),W),D(X,M(Y,Z)),M(Y,D(Z,X)),D(D(Y,X),Z)],
  [M(A(X,W),Y),D(S(A(X,Y),W),Z),D(X,D(Y,Z)),A(M(X,W),D(Y,Z)),S(M(X,Y),M(W,Y))]
 ];
 const tree=rows[level][p],show=n=>n.kind==="leaf"?rationalHtml(n.value,true):`(${show(n.left)} ${n.op} ${show(n.right)})`;
 const expression=show(tree).slice(1,-1),text=`Вычисли ${expression}.`;
 const solution=g6ExprCalculationSteps(tree);
 const explanation=`Смешанные числа переводим в неправильные дроби: ${rationalHtml(x,true)} = ${g6RawFractionHtml(x.n,x.d)}, ${rationalHtml(y,true)} = ${g6RawFractionHtml(y.n,y.d)}. Считаем в порядке действий: <br>${solution.steps.join("<br>")}`;
 return g6FractionInputQuestion(text,solution.value,explanation,`g6:${topic}:${level}:book${p}:small:${text}`,{requireReduced:true,preferMixed:true,audit:{type:topic,variant:`book${p}`,level}});
};

})();
