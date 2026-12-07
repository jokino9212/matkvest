/* Grade 11 closed preview; uses the existing lesson rendering and storage. */
(() => {
 "use strict";
 const content=globalThis.MK11_BANK;
 const practiceCache=new Map();
 function previousPracticePool(id,stage){
  const legacy=content.topics[id]?.[1][stage], edit=content.practiceEdits?.[id]?.[stage];
  if(!edit)return legacy;
  const key=id+":"+stage;
  if(!practiceCache.has(key)){
   const dropped=new Set(edit[1]);
   practiceCache.set(key,[...legacy.filter(row=>!dropped.has(row[0])),...edit[0]]);
  }
  return practiceCache.get(key);
 }
 function practicePool(id,stage){
  const old=previousPracticePool(id,stage), plan=content.detailedPractice?.[id]?.[stage];
  if(!plan)return old;
  const key="detailed:"+id+":"+stage;
  if(!practiceCache.has(key)){
   const rows=plan.map(ref=>typeof ref==="number"?old[ref]:ref);
   if(rows.some(row=>!Array.isArray(row)))throw Error("MatKvest 11: invalid curriculum reference");
   practiceCache.set(key,rows);
  }
  return practiceCache.get(key);
 }
 Object.defineProperties(content,{
  practicePool:{value:practicePool},
  previousPracticePool:{value:previousPracticePool}
 });
 const topic=(id)=>Object.hasOwn(content.topics,id)?content.topics[id]:null;
 const ids=content.active,types=["Алгебра","Геометрия","Вероятность и статистика"];
 const completed=()=>ids.reduce((n,id)=>n+completedStages(id),0);
 const gradeSummary=()=>`Этапов: ${completed()}/${ids.length*3}`;
 const oldStats=stats;
 stats=function(){const result=oldStats.apply(this,arguments);const el=document.getElementById("mk11Progress");if(el)el.textContent=gradeSummary();return result;};
 const prevFresh=freshQuiz;
 freshQuiz=function(id){
  const entry=topic(id);if(!entry)return prevFresh.apply(this,arguments);
  const stage=activeDifficulty(), pos=blockSession?.done||0;
  const legacy=entry[1][stage], practice=practicePool(id,stage);
  if(!blockSession||pos>=blockSession.total)throw Error("MatKvest 11: invalid stage position");
  const lastPublished=content.previousLayouts?.[id]?.[stage]??entry[1][stage];
  const old=stage>0&&content.previousStages[id]?.[stage-1]||lastPublished;
  const rev=blockSession.mk11PoolRev;
  const current=rev===content.revision, variety4=rev==="variety-4", lessons5=rev==="lessons-5";
  const pool=current?practice:lessons5?previousPracticePool(id,stage):variety4?legacy:
     rev==="base-3"?legacy.slice(0,40):
     blockSession.mk11PoolRev==="levels-2"?lastPublished:old;
  if(!pool)throw Error("MatKvest 11: stage pool missing");
  if(!blockSession.mk11Picks){
   if(current||variety4||lessons5){
    const recent=new Map(historyList().map((sig,index)=>[sig,index]));
    const recentAge=row=>recent.get(id+":"+stage+":"+row[0])??-1;
    blockSession.mk11Picks=current&&content.detailedPractice
       ?detailedPicks(pool,blockSession.total,recentAge)
       :variedPicks(pool,blockSession.total,recentAge);
   }else{
    const order=shuffleOptions(Array.from({length:blockSession.total},(_,i)=>i%2));
    const candidates=[0,1].map(f=>{
      const items=pool.map((row,j)=>row[4]===f?j:-1).filter(j=>j>=0);
      const seen=j=>wasRecent(id+":"+stage+":"+pool[j][0]);
      return [...shuffleOptions(items.filter(seen)),...shuffleOptions(items.filter(j=>!seen(j)))];
    });
    blockSession.mk11Picks=order.map(f=>candidates[f].pop());
   }
  }
  const picked=pool[blockSession.mk11Picks[pos]];
  // A saved attempt reuses its exact task order after restart.
  const maker=()=>questionFrom(id,stage,picked);
  const q=maker();registerSignature(q.sig);q._signature=q.sig;return q;
 };
 // Each round uses different forms. Within each form, pick unseen exercises before repeats.
 function variedPicks(pool,total,recentAge){
  const groups=new Map();
  pool.forEach((row,index)=>{
   if(!groups.has(row[4]))groups.set(row[4],{fresh:[],seen:[]});
   groups.get(row[4])[recentAge(row)>=0?"seen":"fresh"].push(index);
  });
  for(const g of groups.values()){
   g.fresh=shuffleOptions(g.fresh);
   g.seen=shuffleOptions(g.seen).sort((a,b)=>recentAge(pool[a])-recentAge(pool[b]));
  }
  const picks=[];
  let previous;
  while(picks.length<total){
   const active=shuffleOptions(Array.from(groups.keys()).filter(k=>{
    const g=groups.get(k);return g.fresh.length||g.seen.length;
   }));
   const round=[...active.filter(k=>groups.get(k).fresh.length),...active.filter(k=>!groups.get(k).fresh.length)];
   if(!round.length)throw Error("MatKvest: not enough distinct exercises");
   // Rotate the first slot if the previous round ended on the same form.
   if(picks.length===0){
    const editorial=round.findIndex(k=>String(k).startsWith("new:")&&groups.get(k).fresh.length);
    if(editorial>0)round.unshift(round.splice(editorial,1)[0]);
   }
   if(round.length>1&&round[0]===previous)round.push(round.shift());
   for(const k of round){
    const g=groups.get(k);picks.push((g.fresh.length?g.fresh:g.seen).pop());
    previous=k;
    if(picks.length===total)break;
   }
  }
  return picks;
 }
 // For new blocks require distinct families in the first cycle. Skip recently
 // seen prompts globally when enough families and questions remain.
 function detailedPicks(pool,total,recentAge){
  const groups=new Map();
  pool.forEach((row,index)=>{
   if(!groups.has(row[4]))groups.set(row[4],{items:[],used:0,tag:row[4]});
   groups.get(row[4]).items.push(index);
  });
  const lanes=[...groups.values()];
  for(const lane of lanes)lane.items=shuffleOptions(lane.items).sort((a,b)=>{
   const x=recentAge(pool[a]),y=recentAge(pool[b]);return (x<0?-100:-x)-(y<0?-100:-y);
  });
  const result=[];let last=null;
  while(result.length<total){
   const available=shuffleOptions(lanes.filter(x=>x.items.length));
   if(!available.length)throw Error("MatKvest 11: detailed practice pool exhausted");
   const coverage=result.length<Math.min(4,lanes.length);
   const fresh=available.filter(x=>recentAge(pool[x.items[0]])<0);
   const least=Math.min(...available.map(x=>x.used));
   const usable=coverage?available.filter(x=>x.used===least):(fresh.length?fresh:available);
   usable.sort((a,b)=>Number(a===last)-Number(b===last)||
      (result.length===0?Number(String(b.tag).startsWith("deep:"))-Number(String(a.tag).startsWith("deep:")):0)||
      a.used-b.used||Number(recentAge(pool[a.items[0]])>=0)-Number(recentAge(pool[b.items[0]])>=0));
   last=usable[0];result.push(last.items.shift());last.used++;
  }
  return result;
 }
 const mathText=globalThis.mkSeniorMath.text;
 function questionFrom(id,stage,picked){
   const [prompt,solution,mode,answer,,visuals]=picked;
   const signature=id+":"+stage+":"+prompt,html=visuals?mathText(visuals[0])+"<br>"+visuals[1]:mathText(prompt),
         explain=mathText(solution)+(visuals?.[2]?"<br>"+visuals[2]:"");
   if(mode==="number")return g6NumberInputQuestion(html,answer,explain,signature,{inputHint:"Введите целое число, обыкновенную или десятичную дробь."});
   if(mode==="coordinate")return g6CoordinateInputQuestion(html,answer[0],answer[1],explain,signature);
   if(mode==="multi")return g6MultiInputQuestion(html,answer,explain,signature);
   if(mode==="choice")return globalThis.mkSeniorMath.choices(g7StrictChoice(html,esc(answer.labels[answer.index]),
          answer.labels.filter((_,i)=>i!==answer.index).map(esc),explain,signature),answer.labels);
   throw Error("MatKvest 11: invalid question format");
 }

 const meta=new Map;
 for(const [course,chapters] of content.chapters)
  for(const [group,keys] of chapters)
   for(const id of keys)meta.set(id,{key:id,grade:11,topicId:id.slice(4),title:topic(id)[0],
     group:course+" • "+group,course,courseTitle:course,kind:"quiz",implemented:true,
     rendererType:"quiz",order:meta.size});
 function scopedQuestion(target,exclude){
  const id=String(target.key||("g11:"+String(target.topicId).replace(/^g11:/,"")));
  const stage=target.stageIndex,entry=topic(id);
  if(!entry||![0,1,2].includes(stage))throw Error("MatKvest 11: invalid review topic");
  const rows=practicePool(id,stage);
  const candidates=exclude?rows.filter(v=>id+":"+stage+":"+v[0]!==exclude):rows;
  return questionFrom(id,stage,candidates[ri(0,candidates.length-1)]);
 }
 for(const id of Object.keys(content.topics))if(!meta.has(id)){
  meta.set(id,{key:id,grade:11,topicId:id.slice(4),title:topic(id)[0],group:"11 класс • Архив",kind:"quiz",implemented:true,rendererType:"quiz",order:meta.size});
 }
 const oldMeta=analyticsTopicMeta;
 analyticsTopicMeta=function(id){return meta.get(String(id))??oldMeta.apply(this,arguments);};
 const oldKeys=analyticsCoreKeys;
 analyticsCoreKeys=function(){return [...oldKeys.apply(this,arguments),...Object.keys(content.topics)];};
 const oldTeacherKeys=teacherGradeTopicKeys;
 teacherGradeTopicKeys=function(g){return Number(g)===11?ids.slice():oldTeacherKeys.apply(this,arguments);};
 const oldSections=knowledgeGradeSections;
 knowledgeGradeSections=function(g){
  return Number(g)===11?content.chapters.map(([title,chapters],i)=>({id:"g11-review-"+i,title,desc:"",
      keys:chapters.flatMap(([,ks])=>ks)})):oldSections.apply(this,arguments);
 };
 const oldWeak=weakQuestion;
 weakQuestion=function(t){
  if(Number(t.grade)!==11)return oldWeak.apply(this,arguments);
  return freshCandidate(()=>scopedQuestion(t),q=>"weaktopic:"+q.sig,180);
 };
 const oldErrors=freshErrorQuiz;
 freshErrorQuiz=function(t){
  if(Number(t.grade)!==11)return oldErrors.apply(this,arguments);
  return freshCandidate(()=>scopedQuestion(t,t.questionSignature),q=>"errorwork:"+q.sig,180);
 };
 const oldControl=controlQuestion;
 controlQuestion=function(t){
  if(Number(t.grade)!==11)return oldControl.apply(this,arguments);
  return freshControlCandidate(()=>scopedQuestion(t),q=>q.sig,t,200);
 };
 const oldTeacherSummary=buildTeacherStudentSummary;
 buildTeacherStudentSummary=function(name,profile){
  const out=oldTeacherSummary.apply(this,arguments), progress=teacherCourseProgress(profile,11);
  return {...out,grade11Progress:progress.percent,hasG11:progress.done>0||
      (profile?.attemptHistory||[]).some(a=>Number(a.grade)===11)};
 };
 const oldTeacherFilter=teacherStudentPassesFilter;
 teacherStudentPassesFilter=function(s){return teacherListFilter==="g11"?s.hasG11:oldTeacherFilter.apply(this,arguments);};
 const oldReport=buildStudentReportData;
 buildStudentReportData=function(raw,opts){
  const out=oldReport.apply(this,arguments);if(out.error)return out;
  const profile=reportCloneProfile(raw);
  out.courseProgress.g11=teacherCourseProgress(profile,11);
  out.courseProgress.g11Stages=teacherStageBreakdown(profile,11);
  out.courseProgress.g11Sections=knowledgeGradeSections(11).map(({title,keys})=>({title,...teacherCourseProgress(profile,11,keys)}));
  out.knowledge.g11=buildKnowledgeMapData(profile,11);
  return out;
 };
 const oldKnowledgeHtml=reportKnowledgeGradeHtml;
 reportKnowledgeGradeHtml=function(data,g){
  if(Number(g)!==11)return oldKnowledgeHtml.apply(this,arguments);
  const model=studentReportKnowledgeModel(data,11);
  if(!model.started)return `<div class="report-empty">${esc(model.empty)}</div>`;
  return `<div class="report-grade-title"><h3>${model.icon} 11 класс</h3><span>${esc(model.caption)}</span></div><div class="report-knowledge-grid">${model.topics.map(t=>`<div class="report-topic-chip ${esc(t.tone)}"><b>${esc(t.title)}</b><small>${esc(t.description)}</small></div>`).join("")}</div>`;
 };
 const oldCourseHtml=reportCourseCardHtml;
 reportCourseCardHtml=function(data,g){
  if(Number(g)!==11)return oldCourseHtml.apply(this,arguments);
  const model=studentReportCourseModel(data,11);
  return `<div class="report-course-card"><div class="report-course-head"><b>${model.icon} 11 класс</b><strong>${esc(model.status)}</strong></div><div class="report-stage-line">${model.stages.map(s=>`<span>${esc(s)}</span>`).join("")}</div>${model.sections.map(s=>`<div class="report-section-line"><span>${esc(s.title)}</span><b>${esc(s.value)}</b></div>`).join("")}</div>`;
 };
 const prevAttemptTitle=attemptTitle;
 attemptTitle=function(id){const entry=topic(id);return entry?"11 класс • "+entry[0]:prevAttemptTitle.apply(this,arguments);};
 const prevTitle=quizTitleForId;
 quizTitleForId=function(id){return topic(id)?.[0]??prevTitle.apply(this,arguments);};
 const prevRenderTopics=renderTopics;
 renderTopics=function(){if(currentGrade===11)return renderGrade();return prevRenderTopics.apply(this,arguments);};

 // Use the same accessible topic pictograms and sizing as Grades 1–8.
 const iconSet=Object.freeze(content.icons);
 function topicPictogram(id){
  const symbol=iconSet[id.slice(4)];
  const course=meta.get(id)?.course;
  const theme=course==="Геометрия"?"teal":course==="Вероятность и статистика"?"violet":"blue";
  return '<span class="ico mk874-topic-icon mk874-theme-'+theme+'" aria-hidden="true"><svg class="mk874-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#mk874-svg-'+symbol+'"></use></svg></span>';
 }
 // The same textbook contents and course renderer already used by Grades 1–8.
 const oldContents=window.mkTextbookContentsModel;
 const reference=(course,chapter)=>content.textbooks?.outline?.[course]?.[chapter];
 const searchable=value=>String(value||"").toLocaleLowerCase("ru").replace(/ё/g,"е")
  .replace(/[^\p{L}\p{N}]+/gu," ").trim();
 window.mkTextbookContentsModel=function(grade){
  if(Number(grade)!==11)return oldContents.apply(this,arguments);
  // Install the common menu stylesheet even when Grade 11 is the first class opened.
  if(!document.getElementById("mk-g5-toc-style"))oldContents(8);
  return {parts:content.chapters.map(([title,chapters],i)=>({id:"g11-course-"+i,title,
   chapters:chapters.map(([chapter,names],j)=>{
    const source=reference(title,chapter);
    return {id:"g11-chapter-"+i+"-"+(source?.slug??j),title:chapter,
     ordinal:source?.ordinal??null,start:null,sections:[{id:0,title:null,
      rows:names.map((id,k)=>{
       const subtitle=source?.references?.[id]??null;
       return {id:k,number:null,ids:[id],links:[{id,title:topic(id)[0],secondary:false,subtitle}],
        searchable:searchable([title,chapter,topic(id)[0],subtitle].filter(Boolean).join(" ")),missing:null,status:null};
      })}]};
   })})),issues:[]};
 };
 function openElevenTopic(id){
  if(!topic(id))return;
  return mk854OpenTopic(11,id,showTopic);
 }
 function renderGrade(){
  currentGrade=11;
  document.body.classList.remove("elementary-mode");
  const subjects=content.chapters.map(([title,chapters],i)=>{
    const sections=chapters.map(([chapter,names],j)=>{
      const topics=names.map(id=>({id,title:topic(id)[0],subtitle:"",subject:title,
        aliases:[chapter,reference(title,chapter)?.references?.[id]].filter(Boolean).join(" "),iconHtml:topicPictogram(id),className:"g7-card ready",pending:false,
        progress:completedStages(id)+"/3 этапа"}));
      return {id:j,title:[reference(title,chapter)?.ordinal,chapter].filter(Boolean).join(". "),done:names.filter(id=>completedStages(id)===3).length,topics};
    });
    const courseId=["algebra","geometry","probability_statistics"][i];
    return {id:courseId,title,sections,iconHtml:window.mk874GroupIcon(11,{id:courseId},true),
      done:sections.reduce((n,x)=>n+x.done,0),total:sections.reduce((n,x)=>n+x.topics.length,0)};
  });
  renderCourseView(11,types.join(" • ")+". Базовый курс.",null,openElevenTopic,renderGrade,{subjects});
  scrollTo(0,0);
 }
 function theory(id){
  const card=content.detailedLessons?.[id]||content.lessonCards?.[id];
  if(card){
   const list=items=>items.map((step,i)=>String(i+1)+". "+mathText(step)).join("<br>");
   const lines=(label,body)=>'<b>'+label+'</b><br>'+body;
   return [
    lines("Правило простыми словами",mathText(card.rule)),
    ...(card.why?[lines("Как понять правило",mathText(card.why))]:[]),
    lines("Как действовать",list(card.steps)),
    lines("Пример",mathText(card.example.prompt)),
    lines("Решение по шагам",list(card.example.steps)),
    lines("Ответ",mathText(card.example.answer)),
    lines("Частая ошибка",mathText(card.mistake)),
    ...(card.application?[lines("Ещё один пример",mathText(card.application.prompt)+
      (card.application.visual?"<br>"+card.application.visual:"")+"<br>"+mathText(card.application.solution)+
      "<br><b>Ответ:</b> "+mathText(card.application.answer))]:[])
   ].join("<br><br>");
  }
  const ex=topic(id)[1][0][0];
  return `<b>Учебный пример</b><br>${mathText(ex[0])}${ex[5]?.[1]?"<br>"+ex[5][1]:""}<br><br><b>Разбор учебного примера</b><br>${mathText(ex[1])}`;
 }
 function showTopic(id){
  if(!topic(id))return;
  openStagePicker(id,topic(id)[0],"",index=>start(id,index),{
   theoryOverride:theory(id),
   ...(topic(id)[1][1][0][4]!==null?{descriptions:["Один основной приём.","Комбинация приёмов или другая постановка.","Обратная задача, модель или решение в несколько шагов."]}:{})
  });
 }
 function start(id,index){
  if(!topic(id)||!stageUnlocked(id,index))return;
  beginBlock(id,index,"g11quiz");
  blockSession.mk11PoolRev=content.detailedPractice?.[id]?.[index]?content.revision:"lessons-5";
  quiz(id);
 }
 function quiz(id,render=nextQ){
  qid=id;currentGrade=11;
  if(render!==nextQ)globalThis.mkSeniorMath.restore(q,id,content);
  showSchoolAttempt("11 класс • "+topic(id)[0],{lesson:theory(id)});
  render();
 }
 globalThis.mk11StartStage=start;
 globalThis.mk11ShowTopic=showTopic;
 globalThis.mk11OpenQuiz=quiz;
 globalThis.mk11RenderGrade=renderGrade;
 globalThis.mk11OpenTopic=openElevenTopic;
 const prevOpenGrade=openGrade;
 openGrade=function(grade){
  if(Number(grade)!==11)return prevOpenGrade.apply(this,arguments);
  if(mk854Restoring)return renderGrade();
  return mk854PushAndRender({screen:"grade",grade:11},renderGrade);
 };
 homeDashboardActions["grade-11"]=()=>openGrade(11);
 globalThis.mk11MountHomeTile=grid=>{
  if(grid.querySelector("#mk11Progress"))return;
  grid.insertAdjacentHTML("beforeend",`<section class="grade-card g7-card"><div class="grade-ico">${gradeBookIcon(11,false)}</div><h2>11 КЛАСС</h2><p>${types.join(" • ")}.</p><div class="grade-summary" id="mk11Progress">${gradeSummary()}</div><button class="btn primary" data-home-action="grade-11">Открыть 11 класс</button></section>`);
 };
})();
