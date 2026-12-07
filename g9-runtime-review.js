/* Grade 9 lessons and practice. Keep legacy slots and restore IDs unchanged. */
(() => {
 "use strict";
 const content=globalThis.MK9_BANK;
 const topic=(id)=>Object.hasOwn(content.topics,id)?content.topics[id]:null;
 const ids=Object.keys(content.topics),types=["Алгебра","Геометрия","Вероятность и статистика"];
 const completed=()=>ids.reduce((n,id)=>n+completedStages(id),0);
 const gradeSummary=()=>`Этапов: ${completed()}/${ids.length*3}`;
 const oldStats=stats;
 stats=function(){const result=oldStats.apply(this,arguments);const el=document.getElementById("mk9Progress");if(el)el.textContent=gradeSummary();return result;};
 const detailed = (id,stage)=>content.detailedPractice?.[id]?.[stage]||null;
 const detailedIndex=new Map();
 function detailedPlan(id, stage, count){
  const rows=detailed(id,stage);
  if(!rows)throw Error("MatKvest 9: detailed curriculum missing");
  const key=id+":"+stage, sig=row=>key+":"+row[0];
  if(!detailedIndex.has(key)){
   const map=new Map;for(const family of rows)for(const row of family)map.set(sig(row),row);
   detailedIndex.set(key,map);
  }
  const seen=new Map(historyList().map((v,i)=>[v,i]));
  const available=shuffleOptions(rows.map(group=>({
   rows:shuffleOptions(group.slice()).sort((a,b)=>(seen.has(sig(a))?60-seen.get(sig(a)):0)-(seen.has(sig(b))?60-seen.get(sig(b)):0)),
   uses:0
  })));
  const selected=[];
  let previous=null;
  while(selected.length<count){
   const possible=available.filter(x=>x.rows.length);
   if(!possible.length)throw Error("MatKvest 9: detailed practice pool exhausted");
   const newOnly=possible.filter(x=>!seen.has(sig(x.rows[0])));
   // The opening round samples different structures; later prefer fresh exercises with the same spread.
   const least=Math.min(...possible.map(x=>x.uses));
   const needSpread=selected.length<Math.min(3,rows.length);
   const candidates=needSpread?possible.filter(x=>x.uses===least):(newOnly.length?newOnly:possible);
   candidates.sort((a,b)=>Number(a===previous)-Number(b===previous)||
    (a.uses-b.uses)||Number(seen.has(sig(a.rows[0])))-Number(seen.has(sig(b.rows[0]))));
   const next=candidates[0];
   selected.push(sig(next.rows.shift()));next.uses++;previous=next;
  }
  return selected;
 }
 function detailedQuestion(id,stage,pos){
  const key=id+":"+stage, rows=detailed(id,stage);
  if(!blockSession.mk9DetailedPicks)blockSession.mk9DetailedPicks=detailedPlan(id,stage,blockSession.total);
  if(!detailedIndex.has(key)){
   const map=new Map();for(const family of rows)for(const row of family)map.set(key+":"+row[0],row);
   detailedIndex.set(key,map);
  }
  const row=detailedIndex.get(key).get(blockSession.mk9DetailedPicks[pos]);
  if(!row)throw Error("MatKvest 9: saved detailed exercise unavailable");
  const q=questionFrom(id,stage,row);registerSignature(q.sig);q._signature=q.sig;return q;
 }
 const prevFresh=freshQuiz;
 freshQuiz=function(id){
  const entry=topic(id);if(!entry)return prevFresh.apply(this,arguments);
  const stage=activeDifficulty(), pos=blockSession?.done||0,slot=entry[1][stage][pos];
  if(blockSession?.mk9PracticeVersion===2&&detailed(id,stage))return detailedQuestion(id,stage,pos);
  if(!slot)throw Error("MatKvest 9: invalid stage position");
  if(!blockSession?.mk9Picks){
   const slots=entry[1][stage],plan=shuffleOptions(slots.map((_,i)=>i%2));
   const candidates=slots.map((variants,index)=>shuffleOptions(variants.map((_,j)=>j)
       .filter(j=>variants[j][4]===null||variants[j][4]===plan[index])));
   const family = row=>row[4]??(row[0].replace(/[−-]?\d+(?:[.,]\d+)?/g,"#"));
   const novel=blockSession.mk9PracticeVersion===1&&content.practiceEdits?.[id]?.[stage];
   if(novel && candidates.length>1){
    const seen=new Map(historyList().map((sig,i)=>[sig,i]));
    const priority=(row)=>seen.has(id+":"+stage+":"+row[0])?60-seen.get(id+":"+stage+":"+row[0]):0;
    candidates.forEach((choices,i)=>choices.sort((a,b)=>priority(slots[i][a])-priority(slots[i][b])));
    const hasNovel=!seen.has(id+":"+stage+":"+novel[0]);
    const place=hasNovel?ri(0,candidates.length-1):-1;
    if(hasNovel)blockSession.mk9NewIndex=place;
    // When available, give the first two remaining slots different legacy task families.
    const positions=candidates.map((_,i)=>i).filter(i=>i!==place);
    const [a,b]=positions;
    if(b!==undefined){
     const pair=candidates[a].flatMap(aj=>candidates[b]
      .filter(bj=>family(slots[a][aj])!==family(slots[b][bj])).map(bj=>[aj,bj]))[0];
     if(pair){candidates[a]=[pair[0],...candidates[a].filter(j=>j!==pair[0])];
     candidates[b]=[pair[1],...candidates[b].filter(j=>j!==pair[1])];}
    }
   }
   const selected=[],owner=new Map();
   function reserve(index,seen){
    for(const j of candidates[index]){
     const prompt=slots[index][j][0];
     if(seen.has(prompt))continue;
     seen.add(prompt);
     if(!owner.has(prompt)||reserve(owner.get(prompt),seen)){
      owner.set(prompt,index);selected[index]=j;return true;
     }
    }
    return false;
   }
   if(!slots.every((_,j)=>reserve(j,new Set())))throw Error("MatKvest 9: duplicate training block");
   blockSession.mk9Picks=selected;
  }
  const fresh=blockSession.mk9PracticeVersion===1&&pos===blockSession.mk9NewIndex;
  const picked=(fresh&&content.practiceEdits?.[id]?.[stage])||slot[blockSession.mk9Picks[pos]];
  // A saved attempt reuses its exact task order after restart.
  const maker=()=>questionFrom(id,stage,picked);
  const q=maker();registerSignature(q.sig);q._signature=q.sig;return q;
 };
 function questionFrom(id,stage,picked){
   const [prompt,solution,mode,answer,,visuals]=picked;
   const signature=id+":"+stage+":"+prompt,html=visuals?esc(visuals[0])+"<br>"+visuals[1]:esc(prompt),
         explain=esc(solution)+(visuals?.[2]?"<br>"+visuals[2]:"");
   if(mode==="number")return g6NumberInputQuestion(html,answer,explain,signature,{inputHint:"Введи число. Дробь можно записать через /, например 2/3."});
   if(mode==="coordinate")return g6CoordinateInputQuestion(html,answer[0],answer[1],explain,signature);
   if(mode==="multi")return g6MultiInputQuestion(html,answer,explain,signature);
   if(mode==="choice")return g7StrictChoice(html,esc(answer.labels[answer.index]),
          answer.labels.filter((_,i)=>i!==answer.index).map(esc),explain,signature);
   throw Error("MatKvest 9: invalid question format");
 }

 const meta=new Map;
 for(const [course,chapters] of content.chapters)
  for(const [group,keys] of chapters)
   for(const id of keys)meta.set(id,{key:id,grade:9,topicId:id.slice(3),title:topic(id)[0],
     group:course+" • "+group,course,courseTitle:course,kind:"quiz",implemented:true,
     rendererType:"quiz",order:meta.size});
 function scopedQuestion(target,exclude){
  const id=String(target.key||("g9:"+String(target.topicId).replace(/^g9:/,"")));
  const stage=target.stageIndex,entry=topic(id);
  if(!entry||![0,1,2].includes(stage))throw Error("MatKvest 9: invalid review topic");
  const rows=detailed(id,stage)?.flat()||entry[1][stage].flat();
  const candidates=exclude?rows.filter(v=>id+":"+stage+":"+v[0]!==exclude):rows;
  return questionFrom(id,stage,candidates[ri(0,candidates.length-1)]);
 }
 const oldMeta=analyticsTopicMeta;
 analyticsTopicMeta=function(id){return meta.get(String(id))??oldMeta.apply(this,arguments);};
 const oldKeys=analyticsCoreKeys;
 analyticsCoreKeys=function(){return [...oldKeys.apply(this,arguments),...ids];};
 const oldTeacherKeys=teacherGradeTopicKeys;
 teacherGradeTopicKeys=function(g){return Number(g)===9?ids.slice():oldTeacherKeys.apply(this,arguments);};
 const oldSections=knowledgeGradeSections;
 knowledgeGradeSections=function(g){
  return Number(g)===9?content.chapters.map(([title,chapters],i)=>({id:"g9-review-"+i,title,desc:"",
      keys:chapters.flatMap(([,ks])=>ks)})):oldSections.apply(this,arguments);
 };
 const oldWeak=weakQuestion;
 weakQuestion=function(t){
  if(Number(t.grade)!==9)return oldWeak.apply(this,arguments);
  return freshCandidate(()=>scopedQuestion(t),q=>"weaktopic:"+q.sig,180);
 };
 const oldErrors=freshErrorQuiz;
 freshErrorQuiz=function(t){
  if(Number(t.grade)!==9)return oldErrors.apply(this,arguments);
  return freshCandidate(()=>scopedQuestion(t,t.questionSignature),q=>"errorwork:"+q.sig,180);
 };
 const oldControl=controlQuestion;
 controlQuestion=function(t){
  if(Number(t.grade)!==9)return oldControl.apply(this,arguments);
  return freshControlCandidate(()=>scopedQuestion(t),q=>q.sig,t,200);
 };
 const oldTeacherSummary=buildTeacherStudentSummary;
 buildTeacherStudentSummary=function(name,profile){
  const out=oldTeacherSummary.apply(this,arguments), progress=teacherCourseProgress(profile,9);
  return {...out,grade9Progress:progress.percent,hasG9:progress.done>0||
      (profile?.attemptHistory||[]).some(a=>Number(a.grade)===9)};
 };
 const oldTeacherFilter=teacherStudentPassesFilter;
 teacherStudentPassesFilter=function(s){return teacherListFilter==="g9"?s.hasG9:oldTeacherFilter.apply(this,arguments);};
 const oldReport=buildStudentReportData;
 buildStudentReportData=function(raw,opts){
  const out=oldReport.apply(this,arguments);if(out.error)return out;
  const profile=reportCloneProfile(raw);
  out.courseProgress.g9=teacherCourseProgress(profile,9);
  out.courseProgress.g9Stages=teacherStageBreakdown(profile,9);
  out.courseProgress.g9Sections=knowledgeGradeSections(9).map(({title,keys})=>({title,...teacherCourseProgress(profile,9,keys)}));
  out.knowledge.g9=buildKnowledgeMapData(profile,9);
  return out;
 };
 const oldKnowledgeHtml=reportKnowledgeGradeHtml;
 reportKnowledgeGradeHtml=function(data,g){
  if(Number(g)!==9)return oldKnowledgeHtml.apply(this,arguments);
  const model=studentReportKnowledgeModel(data,9);
  if(!model.started)return `<div class="report-empty">${esc(model.empty)}</div>`;
  return `<div class="report-grade-title"><h3>${model.icon} 9 класс</h3><span>${esc(model.caption)}</span></div><div class="report-knowledge-grid">${model.topics.map(t=>`<div class="report-topic-chip ${esc(t.tone)}"><b>${esc(t.title)}</b><small>${esc(t.description)}</small></div>`).join("")}</div>`;
 };
 const oldCourseHtml=reportCourseCardHtml;
 reportCourseCardHtml=function(data,g){
  if(Number(g)!==9)return oldCourseHtml.apply(this,arguments);
  const model=studentReportCourseModel(data,9);
  return `<div class="report-course-card"><div class="report-course-head"><b>${model.icon} 9 класс</b><strong>${esc(model.status)}</strong></div><div class="report-stage-line">${model.stages.map(s=>`<span>${esc(s)}</span>`).join("")}</div>${model.sections.map(s=>`<div class="report-section-line"><span>${esc(s.title)}</span><b>${esc(s.value)}</b></div>`).join("")}</div>`;
 };
 const prevAttemptTitle=attemptTitle;
 attemptTitle=function(id){const entry=topic(id);return entry?"9 класс • "+entry[0]:prevAttemptTitle.apply(this,arguments);};
 const prevTitle=quizTitleForId;
 quizTitleForId=function(id){return topic(id)?.[0]??prevTitle.apply(this,arguments);};
 const prevRenderTopics=renderTopics;
 renderTopics=function(){if(currentGrade===9)return renderGrade();return prevRenderTopics.apply(this,arguments);};

 // Use the same accessible topic pictograms and sizing as Grades 1–8.
 const iconSet=Object.freeze({"real_number_estimate":"radical","estimate_error":"rational","function_parity":"functionArrow","graph_properties":"curve","graph_intersection":"curve","fractional_linear_graph":"curve","graph_points":"coordinates","vector_coordinates":"coordinates","coordinate_midpoint":"coordinates","rotation":"coordinates","parabola_vertex":"parabola","systems_line_parabola":"parabola","quadratic_zeros":"quadratic","biquadratic":"quadratic","linear_equation":"equation","factor_polynomial":"polynomial","rational_equation":"fractionFormula","word_equation":"story","quadratic_inequalities":"inequality","inequality_intervals":"inequality","half_planes":"inequality","systems_linear":"system","sequence_recursive":"network","combinations":"network","arithmetic_term":"arithmetic","arithmetic_sum":"arithmetic","geometric_term":"power","geometric_sum":"power","compound_interest":"ratio","vector_operations":"parallel","translation":"parallel","vector_length":"angle","trig_reduction":"angle","radians":"angle","vector_basis":"geometryReview","circle_equation":"circleRadius","circle_arc":"circleRadius","coordinate_line":"curve","circle_crossing":"inscribedCircle","polygon_radii":"inscribedCircle","secants_tangent":"inscribedCircle","triangle_area_applied":"area","sector_area":"area","sine_rule":"triangle","cosine_rule":"triangle","vector_dot":"similar","homothety":"similar","scale_similarity":"similar","regular_polygon":"geometry","circular_segment":"compass","reflection":"identity","chords":"circleRadius","stat_recap":"statistics","standard_deviation":"statistics","observed_frequency":"statistics","event_union":"union","product_rule":"tree","permutations":"factorTree","pascal":"partition","geometric_probability":"chance","first_success":"dice","bernoulli":"dice","distribution_table":"table","expected_value":"bar","random_variance":"scatter","frequency_trial":"statsReview"});
 function topicPictogram(id){
  const symbol=iconSet[id.slice(3)];
  const course=meta.get(id)?.course;
  const theme=course==="Геометрия"?"teal":course==="Вероятность и статистика"?"violet":"blue";
  return '<span class="ico mk874-topic-icon mk874-theme-'+theme+'" aria-hidden="true"><svg class="mk874-svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#mk874-svg-'+symbol+'"></use></svg></span>';
 }
 // The same textbook contents and course renderer already used by Grades 1–8.
 const oldContents=window.mkTextbookContentsModel;
 const chapterLabels=[
  ["I","II","III","IV","V"],
  ["X","XI","XII","XIII","XIV","XV",null],
  [null,null,null,null,null]
 ];
 const searchable=value=>String(value||"").toLocaleLowerCase("ru").replace(/ё/g,"е")
  .replace(/[^\p{L}\p{N}]+/gu," ").trim();
 window.mkTextbookContentsModel=function(grade){
  if(Number(grade)!==9)return oldContents.apply(this,arguments);
  // Install the common menu stylesheet even when Grade 9 is the first class opened.
  if(!document.getElementById("mk-g5-toc-style"))oldContents(8);
  return {parts:content.chapters.map(([title,chapters],i)=>({id:"g9-course-"+i,title,
   chapters:chapters.map(([chapter,names],j)=>({id:"g9-chapter-"+i+"-"+j,title:chapter,
    ordinal:chapterLabels[i]?.[j]??null,start:null,sections:[{id:0,title:null,
      rows:names.map((id,k)=>({id:k,number:null,ids:[id],links:[{id,title:topic(id)[0],secondary:false,subtitle:null}],
        searchable:searchable(title+" "+chapter+" "+topic(id)[0]),missing:null,status:null}))}]}))})),issues:[]};
 };
 function openNineTopic(id){
  if(!topic(id))return;
  return mk854OpenTopic(9,id,showTopic);
 }
 function renderGrade(){
  currentGrade=9;
  document.body.classList.remove("elementary-mode");
  const subjects=content.chapters.map(([title,chapters],i)=>{
    const sections=chapters.map(([chapter,names],j)=>{
      const topics=names.map(id=>({id,title:topic(id)[0],subtitle:"",subject:title,
        aliases:chapter,iconHtml:topicPictogram(id),className:"g7-card ready",pending:false,
        progress:completedStages(id)+"/3 этапа"}));
      return {id:j,title:chapter,done:names.filter(id=>completedStages(id)===3).length,topics};
    });
    const courseId=["algebra","geometry","probability_statistics"][i];
    return {id:courseId,title,sections,iconHtml:window.mk874GroupIcon(9,{id:courseId},true),
      done:sections.reduce((n,x)=>n+x.done,0),total:sections.reduce((n,x)=>n+x.topics.length,0)};
  });
  renderCourseView(9,types.join(" • ")+".",null,openNineTopic,renderGrade,{subjects});
  scrollTo(0,0);
 }
 function theory(id){
  const card=content.detailedLessons?.[id]||content.lessonCards?.[id];
  if(!card){
   const [prompt,solution]=topic(id)[1][0][0][0];
   return `<b>Пример</b><br>${esc(prompt)}<br><br><b>Разбор</b><br>${esc(solution)}`;
  }
  const blocks=[["Правило простыми словами",card.rule],...(card.steps?[["Как действовать",card.steps]]:[]),["Пример",card.prompt],
   ["Как решить",card.solution],["Ответ",card.answer],["Частая ошибка",card.mistake]];
  return blocks.map(([title,body])=>`<b>${title}</b><br>${esc(body)}`).join("<br><br>");
 }
 function showTopic(id){
  if(!topic(id))return;
  openStagePicker(id,topic(id)[0],"",index=>start(id,index),{
   theoryOverride:theory(id),
   descriptions:["Простые примеры по правилу.","Разные условия: найди неизвестное или выбери способ.","Обратные задачи и решения в несколько шагов."]
  });
 }
 function start(id,index){
  if(!topic(id)||!stageUnlocked(id,index))return;
  beginBlock(id,index,"g9quiz");
  blockSession.mk9PracticeVersion=detailed(id,index)?2:1;
  quiz(id);
 }
 function quiz(id,render=nextQ){
  qid=id;currentGrade=9;
  showSchoolAttempt("9 класс • "+topic(id)[0],{lesson:theory(id)});
  render();
 }
 globalThis.mk9StartStage=start;
 globalThis.mk9ShowTopic=showTopic;
 globalThis.mk9OpenQuiz=quiz;
 globalThis.mk9RenderGrade=renderGrade;
 globalThis.mk9OpenTopic=openNineTopic;
 const prevExtra=mk854ExtraRouteRenderer;
 mk854ExtraRouteRenderer=route=>{
  if(route.screen==="grade9-review"){renderGrade();return true;}
  if(route.screen==="grade9-topic"&&topic(route.topicId)){renderGrade();showTopic(route.topicId);return true;}
  return prevExtra(route);
 };
 const prevOpenGrade=openGrade;
 openGrade=function(grade){
  if(Number(grade)!==9)return prevOpenGrade.apply(this,arguments);
  if(mk854Restoring)return renderGrade();
  return mk854PushAndRender({screen:"grade",grade:9},renderGrade);
 };
 homeDashboardActions["grade-9"]=()=>openGrade(9);
 globalThis.mk9MountHomeTile=grid=>{
  if(grid.querySelector("#mk9Progress"))return;
  grid.insertAdjacentHTML("beforeend",`<section class="grade-card g7-card"><div class="grade-ico">${gradeBookIcon(9,false)}</div><h2>9 КЛАСС</h2><p>${types.join(" • ")}.</p><div class="grade-summary" id="mk9Progress">${gradeSummary()}</div><button class="btn primary" data-home-action="grade-9">Открыть 9 класс</button></section>`);
 };
})();
