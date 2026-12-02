'use strict';
// Preserve existing UI assertions from pwa_verified_refresh_browser.cjs;
// run only the remaining stage-2 surfaces against the real candidate, not a spoofed build.
const assert=require('node:assert/strict');
const {withMatkvestBrowser}=require('./matkvest_browser_harness.cjs');
const {gotoApp,reloadApp}=require('./v306_test_navigation.cjs');
async function resume(page){
 await reloadApp(page);
 await page.locator('.mk872-training-dialog[data-v-app]').getByRole('alertdialog',{name:/незавершённая тренировка/})
  .getByRole('button',{name:'Продолжить',exact:true}).click();
}

async function confirmSkip(page,exercise){
 await exercise.getByRole('button',{name:/Пропустить задание/}).click();
 await page.locator('.mk872-training-dialog[data-v-app]').getByRole('button',{name:'Да, пропустить задание',exact:true}).click();
}

async function seedQuickTrainingPlan(page){
 await page.evaluate(()=>{
  const plan={planId:'vue-quick-plan-fixture',items:[{
   itemId:'quick-multiply-three',type:'quick',trainerId:'multiplication',mode:'errors',
   selection:{tables:[3]},title:'Таблица на 3: ошибки',status:'pending'
  }]};
  state.activeTrainingPlan=plan;
  for(let factor=1;factor<=10;factor++)quickUpdateFactStats('multiplication',quickFactKey('multiplication',3,factor),false);
  save();
  mk854PushAndRender({screen:'home'},()=>MK854_CORE_RENDER_HOME());
 });
}

async function fillColumnCells(column){
 const required=column.locator('input[data-exp]:not(.mark-in)');
 const expected=await required.evaluateAll(inputs=>inputs.map(input=>input.dataset.exp));
 for(const [i,digit] of expected.entries())await required.nth(i).fill(digit);
}

async function checkReviewExercises(page){
 const keys=['g4:moro_missing_sub','g4:table','g4:column:add'];
 const quiz=page.locator('#qstage[data-v-app]'),table=page.locator('#tstage[data-v-app]');
 const column=page.locator('#stage[data-v-app]');
 const frame=page.locator('#schoolAttemptFrame[data-v-app]');
 const bar=frame.getByRole('progressbar');
 const report=page.locator('.vue-report[data-v-app]');
 const wallet=page.getByRole('button',{name:'Открыть кошелёк и посмотреть монеты',exact:true});
 const lessons={
  errorwork:/верно с первой попытки/,
  weaktopic:/не открывает ступени/,
  controlreview:/3 заданий/,
 };
 for(const kind of Object.keys(lessons)){
  const attempt=await page.evaluate(({kind,keys})=>{
   const targets=keys.map(key=>({...analyticsTopicMeta(key),stageIndex:0}));
   if(kind==='errorwork'){
    const now=Date.now();
    state.attemptHistory.push(...targets.map((target,i)=>({
     id:'vue-review-source-'+i,key:target.key,topicId:target.topicId,grade:4,stageIndex:0,
     kind:target.kind,status:'finished',endedAt:now-i,total:1,done:1,correct:0,
     items:[{itemId:'vue-review-item-'+i,kind:target.kind,topicId:target.topicId,grade:4,taskMode:target.taskMode,
      prompt:'Исходное задание',finalCorrect:false,firstTry:false,skipped:false,endedAt:now-i}]
    })));
    startErrorWorkBlock(3,null,4);
   }else if(kind==='weaktopic')startWeakPracticeBlock(targets,'mixed');
   else startControlReviewBlock(targets,4);
   return blockSession.attemptId;
  },{kind,keys});
  await frame.locator('.lesson').filter({hasText:lessons[kind]}).waitFor({state:'attached'});
  const input=quiz.locator('#quizInput');
  await input.fill('19');
  if(kind==='errorwork'){
   const before=await page.evaluate(()=>({source:blockSession.errorCurrentSource,item:blockSession.currentItem.itemId,prompt:q.text}));
   await resume(page);
   assert.equal(await bar.getAttribute('aria-valuenow'),'0');
   assert.equal(await input.inputValue(),'19');
   assert.equal(await page.evaluate(()=>blockSession.attemptId),attempt);
   assert.deepEqual(await page.evaluate(()=>({source:blockSession.errorCurrentSource,item:blockSession.currentItem.itemId,prompt:q.text})),before);
  }
  await input.fill('0');
  await input.press('Enter');
  await quiz.getByText(/Пока неверно/).waitFor();
  assert.equal(await page.evaluate(()=>blockSession.currentItem.checks.length),1);
  await confirmSkip(page,quiz);
  assert.equal(await bar.getAttribute('aria-valuenow'),'1');
  const factors=(await table.locator('.flash').innerText()).match(/(\d+) × (\d+)/);
  assert(factors);
  await table.getByRole('textbox',{name:'Ответ'}).fill(String(Number(factors[1])*Number(factors[2])));
  await table.getByRole('textbox',{name:'Ответ'}).press('Enter');
  await table.getByText(/✅ Верно!/).waitFor();
  if(kind==='controlreview'){
   const earned=await wallet.innerText();
   const last=await page.evaluate(()=>blockSession.items.at(-1));
   await resume(page);
   assert.equal(await bar.getAttribute('aria-valuenow'),'2');
   await table.getByText(/✅ Верно!/).waitFor();
   assert.equal(await wallet.innerText(),earned);
   assert.deepEqual(await page.evaluate(()=>blockSession.items.at(-1)),last);
  }
  await table.getByRole('button',{name:/Следующий пример/}).click();
  const digits=column.locator('input[data-row="final"]');
  await digits.first().waitFor();
  assert.equal(await page.locator('#tstage[data-v-app]').count(),0);
  assert.equal(await bar.getAttribute('aria-valuenow'),'2');
  if(kind==='weaktopic'){
   const operands=(await column.locator('.cgrid .cell').allTextContents()).map(value=>value.trim()).join('').split('+');
   assert.equal(operands.length,2);
   const answer=String(Number(operands[0])+Number(operands[1]));
   assert.equal(await digits.count(),answer.length);
   for(const [index,value] of [...answer].entries())await digits.nth(index).fill(value);
   await digits.last().press('Enter');
   await column.getByText(/✅ Отлично!/).waitFor();
   await column.getByRole('button',{name:/Посмотреть результат|Итоги блока/}).click();
  }else await confirmSkip(page,column);
  await report.getByRole('button',{name:/Разбор попытки/}).waitFor();
  const saved=await page.evaluate(id=>state.attemptHistory.find(attempt=>attempt.id===id).items.map(item=>[item.kind,!!item.finalCorrect,!!item.skipped]),attempt);
  assert.deepEqual(saved,[['quiz',false,true],['table',true,false],['column',kind==='weaktopic',kind!=='weaktopic']],kind);
  await report.getByRole('button',{name:'Закрыть окно',exact:true}).click();
 }
}

async function checkTrainingPlan(page){
 await page.evaluate(()=>{
  mk854PushAndRender({screen:'home'},()=>MK854_CORE_RENDER_HOME());
  const id=state.profileId,hit=teacherProfileById(id);
  hit.profile.activeTrainingPlan={planId:'vue-plan-fixture',items:[
   {itemId:'review-subtraction',type:'curriculum',targetId:'g4:moro_missing_sub',title:'Неизвестное уменьшаемое',status:'pending'},
   {itemId:'review-table',type:'curriculum',targetId:'g4:table',title:'Таблица умножения',status:'pending'},
  ]};
  trainingPlanPersistProfile(id);
  teacherUnlocked=true;
  openTrainingPlanEditor(id);
 });
 const plan=page.locator('#trainingPlanVue[data-v-app]');
 const items=plan.locator('.training-plan-item');
 await items.first().getByRole('button',{name:/Ниже/}).click();
 await items.first().getByRole('heading',{name:'Таблица умножения',exact:true}).waitFor();
 await items.first().getByRole('button',{name:/Ниже/}).click();
 await plan.getByRole('button',{name:'Начать тренировку',exact:true}).click();
 assert.equal(await items.last().getByRole('button',{name:'Начать',exact:true}).isEnabled(),false);
 await reloadApp(page);
 await plan.getByRole('heading',{name:/План тренировки/,level:1}).waitFor();
 assert.equal(await plan.getByRole('progressbar').getAttribute('aria-valuenow'),'0');
 await items.first().getByRole('button',{name:'Начать',exact:true}).click();
 const quiz=page.locator('#qstage[data-v-app]');
 const field=quiz.locator('#quizInput');
 const prompt=await quiz.locator('.quizq').innerText();
 const equation=/x − (\d+) = (\d+)/.exec(prompt);
 assert(equation,prompt);
 const correct=String(Number(equation[1])+Number(equation[2]));
 await field.fill(correct);
 await resume(page);
 assert.equal(await field.inputValue(),correct);
 await page.locator('.training-plan-modal-return[data-v-app]').getByRole('button',{name:/Вернуться к плану/}).waitFor();
 await field.press('Enter');
 await quiz.getByText(/✅ Верно/).waitFor();
 await quiz.getByRole('button',{name:/Следующий пример/}).click();
 for(let i=0;i<4;i++)await confirmSkip(page,quiz);
 await page.locator('.vue-report[data-v-app]').getByRole('heading',{name:/Тренировка завершена/}).waitFor();
 await page.getByRole('button',{name:/Вернуться к плану/}).click();
 await items.first().getByRole('button',{name:'Открыть снова',exact:true}).waitFor();
 assert.equal(await plan.getByRole('progressbar').getAttribute('aria-valuenow'),'1');
 await reloadApp(page);
 assert.equal(await plan.getByRole('progressbar').getAttribute('aria-valuenow'),'1');
 assert(await items.last().getByRole('button',{name:'Начать',exact:true}).isEnabled());
 await plan.getByRole('button',{name:'← Главный экран',exact:true}).click();
 const home=page.locator('#homeDashboard[data-v-app]');
 await home.getByRole('button',{name:'Открыть план',exact:true}).waitFor();
 assert.match(await home.locator('.home-training-plan').innerText(),/Выполнено 1 из 2 блоков/);
}

async function checkQuickTrainingPlan(page){
 await seedQuickTrainingPlan(page);
 const home=page.locator('#homeDashboard[data-v-app]');
 const plan=page.locator('#trainingPlanVue[data-v-app]');
 const frame=page.locator('#quickTrainerFrame[data-v-app]');
 const stage=frame.locator('#quickStage[data-v-app]');
 const planReturn=frame.getByRole('button',{name:/Вернуться к плану/});
 const launch=plan.getByRole('button',{name:'Начать',exact:true});
 const start=stage.getByRole('button',{name:'Начать тренировку',exact:true});
 const exit=page.locator('.mk872-training-dialog[data-v-app]').getByRole('alertdialog',{name:'Выйти из тренировки?',exact:true});
 const progress=plan.getByRole('progressbar');
 await home.locator('.home-training-plan').getByRole('button',{name:/Открыть план/}).click();
 await launch.click();
 await frame.getByRole('heading',{name:'Таблица умножения',level:1}).waitFor();
 await reloadApp(page);
 await planReturn.waitFor();
 assert.equal(await stage.locator('#quickSelectionText').textContent(),'3');
 assert.equal(await stage.locator('.quick-smart-row').getByRole('button',{name:/Ошибки/}).getAttribute('aria-pressed'),'true');
 await planReturn.click();
 await launch.click();
 await start.click();
 await frame.locator('#quickTopline').waitFor();
 assert.equal(await frame.locator('#quickRangeLabel').textContent(),'3 • Ошибки');
 const active=()=>page.evaluate(()=>[quickSession.recordId,quickQuestion.instanceId,state.coins,state.xp]);
 const beforeExit=await active();
 await planReturn.click();
 await exit.getByRole('button',{name:'Остаться в тренировке',exact:true}).click();
 assert.deepEqual(await active(),beforeExit);
 assert(await planReturn.evaluate(button=>button===document.activeElement));
 await planReturn.click();
 await exit.getByRole('button',{name:'Выйти и удалить попытку',exact:true}).click();
 await launch.waitFor();
 assert.equal(await progress.getAttribute('aria-valuenow'),'0');
 assert.equal(await page.evaluate(()=>mk872ReadDraft()),null);
 await launch.click();
 await start.click();
 for(let i=0;i<5;i++){
  const expected=await page.evaluate(()=>String(quickQuestion.correct));
  const prompt=await stage.locator('.quick-question').innerText();
  await stage.getByRole('button',{name:expected,exact:true}).press(i%2===0?'Space':'Enter');
  await stage.getByText(/✅ Верно!/).waitFor();
  if(i===0){
   const saved=await active();
   await resume(page);
   await planReturn.waitFor();
   assert.equal(await frame.locator('#quickRangeLabel').textContent(),'3 • Ошибки');
   assert.equal(await stage.locator('.quick-question').innerText(),prompt);
   await stage.getByText(/✅ Верно!/).waitFor();
   assert.deepEqual(await active(),saved);
  }
  if(i<4)await stage.getByRole('button',{name:/Следующий пример/}).press('Enter');
 }
 const [attempt]=await active();
 await stage.getByRole('button',{name:'Завершить тренировку',exact:true}).press('Enter');
 await stage.getByRole('heading',{name:'Тренировка завершена!',exact:true}).waitFor();
 assert.equal(await planReturn.count(),1);
 assert.equal(await stage.locator('.quick-summary-stat').first().innerText(),'5\nРешено');
 await planReturn.press('Space');
 await plan.getByRole('heading',{name:/План выполнен/}).waitFor();
 assert.equal(await progress.getAttribute('aria-valuenow'),'1');
 await reloadApp(page);
 await plan.getByRole('heading',{name:/План выполнен/}).waitFor();
 assert.equal(await progress.getAttribute('aria-valuenow'),'1');
 assert.equal(await page.evaluate(()=>mk872ReadDraft()),null);
 assert.equal(await page.evaluate(id=>state.attemptHistory.filter(record=>record.id===id&&record.status==='finished'&&record.done===5).length,attempt),1);
 assert.deepEqual(await page.evaluate(id=>state.attemptHistory.find(record=>record.id===id).items.map(item=>[item.rewardXP,item.rewardCoins]),attempt),Array.from({length:5},()=>[3,1]));
 await plan.getByRole('button',{name:'← Главный экран',exact:true}).click();
 console.log('PASS_QUICK_FRAME_AND_PLAN_OFFLINE',page.viewportSize().width);
}

async function checkOfflineMixRestart(page){
 await page.evaluate(()=>openGrade(5));
 const previousDraftId=await page.evaluate(()=>mk872ReadDraft()?.attemptId);
 const play=page.locator('#mainView .g5-mix').getByRole('button',{name:'Играть',exact:true});
 const intro=page.locator('#modal > .vue-report[data-v-app]');
 const start=intro.getByRole('button',{name:'Начать микс',exact:true});
 await play.click();
 await intro.getByRole('heading',{name:/Микс по дробям/}).waitFor();
 await intro.getByText(/Вопросы внутри попытки не повторяются/).waitFor();
 await intro.getByRole('button',{name:'Закрыть окно',exact:true}).click();
 await intro.waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>mk872ReadDraft()?.attemptId),previousDraftId);
 await play.click();
 await start.click();
 const exercise=page.locator('#qstage[data-v-app]');
 const frame=page.locator('#schoolAttemptFrame[data-v-app]');
 const bar=frame.getByRole('progressbar');
 await frame.getByText(/9 из 12/).waitFor();
 const learning=page.locator('.mk872-training-dialog[data-v-app]');
 const askRestart=learning.getByRole('button',{name:'Начать заново',exact:true});
 const confirmRestart=learning.getByRole('alertdialog',{name:'Начать тренировку заново?',exact:true});
 const attemptId=await page.evaluate(()=>blockSession.attemptId);
 await confirmSkip(page,exercise);
 await exercise.getByText(/Задание пропущено/).waitFor();
 assert.equal(await bar.getAttribute('aria-valuenow'),'1');
 const question=await exercise.locator('.quizq').innerText();
 await resume(page);
 assert.equal(await bar.getAttribute('aria-valuenow'),'1');
 assert.equal(await exercise.locator('.quizq').innerText(),question);
 assert.equal(await page.evaluate(()=>blockSession.attemptId),attemptId);
 await reloadApp(page);
 await askRestart.click();
 await confirmRestart.getByRole('button',{name:'Отмена — сохранить попытку',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>{const draft=mk872ReadDraft();return [draft.attemptId,draft.values.block.done]}),[attemptId,1]);
 await reloadApp(page);
 await askRestart.click();
 await confirmRestart.getByRole('button',{name:'Да, начать заново',exact:true}).click();
 assert.equal(await page.evaluate(()=>mk872ReadDraft()),null);
 await start.click();
 assert.equal(await bar.getAttribute('aria-valuenow'),'0');
 assert.equal(await bar.getAttribute('aria-valuemax'),'12');
 assert.notEqual(await page.evaluate(()=>blockSession.attemptId),attemptId);
 await page.keyboard.press('Escape');
 await learning.getByRole('button',{name:'Выйти и удалить попытку',exact:true}).click();
 await learning.waitFor({state:'detached'});
 assert.deepEqual(await page.evaluate(()=>[mk872ReadDraft(),state.activeAttempt]),[null,null]);
 console.log('PASS_LEARNING_DIALOGS_OFFLINE',page.viewportSize().width);
}

async function checkOfflineGrade4Block(page){
 await page.evaluate(()=>{openGrade(4);startQuizStage('moro_missing_sub',0);});
 const frame=page.locator('#schoolAttemptFrame[data-v-app]');
 const bar=frame.getByRole('progressbar');
 await frame.getByRole('heading',{name:/Неизвестное уменьшаемое и вычитаемое/}).waitFor();
 await frame.locator('.lesson').waitFor();
 assert.equal(await bar.getAttribute('aria-valuenow'),'0');
 const quiz=page.locator('#qstage[data-v-app]');
 const field=quiz.locator('#quizInput');
 const learning=page.locator('.mk872-training-dialog[data-v-app]');
 const exit=learning.getByRole('alertdialog',{name:'Выйти из тренировки?',exact:true});
 const stay=exit.getByRole('button',{name:'Остаться в тренировке',exact:true});
 const leave=exit.getByRole('button',{name:'Выйти и удалить попытку',exact:true});
 const current=()=>page.evaluate(()=>({attempt:blockSession.attemptId,item:blockSession.currentItem.itemId}));
 async function answer(){
  const prompt=await quiz.locator('.quizq').innerText();
  const equation=/x − (\d+) = (\d+)/.exec(prompt);
  assert(equation,prompt);
  return String(Number(equation[1])+Number(equation[2]));
 }
 const notice=page.locator('#rewardNotice[data-v-app] #rewardPop.show');
 const firstAnswer=await answer();
 await field.fill(firstAnswer);
 const original=await current(),prompt=await quiz.locator('.quizq').innerText();
 await page.keyboard.press('Escape');
 await exit.waitFor();
 assert(await stay.evaluate(button=>button===document.activeElement));
 await page.keyboard.press('Shift+Tab');
 assert(await leave.evaluate(button=>button===document.activeElement));
 await page.keyboard.press('Tab');
 assert(await stay.evaluate(button=>button===document.activeElement));
 await page.keyboard.press('Escape');
 await exit.waitFor({state:'detached'});
 assert(await field.evaluate(input=>input===document.activeElement));
 await frame.getByRole('button',{name:'Закрыть окно',exact:true}).click();
 await stay.click();
 await exit.waitFor({state:'detached'});
 assert.deepEqual(await current(),original);
 assert.equal(await field.inputValue(),firstAnswer);
 const originalDraft=await page.evaluate(()=>mk872ReadDraft());
 assert.equal(originalDraft.attemptId,original.attempt);
 assert.equal(originalDraft.schema,2);
 assert.equal(Object.hasOwn(originalDraft,'html'),false);
 assert.equal(originalDraft.view.fields.find(field=>field.key==='quizInput').value,firstAnswer);
 await page.keyboard.press('F5');
 await resume(page);
 assert.equal(await bar.getAttribute('aria-valuemax'),'5');
 assert.deepEqual(await current(),original);
 assert.equal(await quiz.locator('.quizq').innerText(),prompt);
 assert.equal(await field.inputValue(),firstAnswer);
 for(let i=0;i<5;i++){
  await field.fill(await answer());
  if(i===1)await quiz.locator('#quizCheck').click();
  else await field.press('Enter');
  await quiz.getByText(/✅ Верно!/).waitFor();
  if(i===0){
   await notice.getByText(/\+10 XP +\+\d+/).waitFor();
   const beforeRetry=await page.evaluate(()=>[state.xp,state.coins]);
   assert.deepEqual(await page.evaluate(()=>award(true,'normal')),{xp:0,coins:0,bonus:'',duplicate:true});
   assert.deepEqual(await page.evaluate(()=>[state.xp,state.coins]),beforeRetry);
   const feedback=await quiz.locator('#qfb').innerText();
   await resume(page);
   assert.equal(await bar.getAttribute('aria-valuenow'),'1');
   assert.equal(await quiz.locator('#qfb').innerText(),feedback);
   assert.equal(await field.isDisabled(),true);
   assert.deepEqual(await page.evaluate(()=>[state.xp,state.coins]),beforeRetry);
  }
  const next=quiz.getByRole('button',{name:/Следующий пример|Посмотреть результат/});
  if(i===0)await next.press('Enter');
  else await next.click();
 }
 const result=page.locator('.vue-report[data-v-app] .block-result');
 await result.getByText('Верно с первой: 5 из 5',{exact:true}).waitFor();
 await result.getByText(/Бонус за первое прохождение/).waitFor();
 const wallet=page.getByRole('button',{name:'Открыть кошелёк и посмотреть монеты',exact:true});
 const earned=await wallet.innerText();
 await result.getByRole('button',{name:/Разбор попытки/}).click();
 await page.getByRole('button',{name:/К итогам/}).click();
 await result.getByText('Верно с первой: 5 из 5',{exact:true}).waitFor();
 assert.equal(await wallet.innerText(),earned);
 assert.equal(await page.evaluate(()=>mk872ReadDraft()),null);
 // An obsolete draft can still exist if a browser closed before pruning storage.
 await page.evaluate(draft=>localStorage.setItem(mk872DraftKey(),JSON.stringify(draft)),originalDraft);
 await reloadApp(page);
 await page.waitForFunction(()=>mk872ReadDraft()===null);
 assert.equal(await page.getByRole('alertdialog',{name:/незавершённая тренировка/}).count(),0);
 assert.equal(await page.evaluate(id=>state.attemptHistory.filter(record=>record.id===id&&record.status==='finished').length,original.attempt),1);
 assert.equal(await wallet.innerText(),earned);
 assert.equal(await page.evaluate(()=>progressFor('moro_missing_sub').best[0]),5);
}

async function checkTableVueEvents(browser,address,viewport){
 const context=await browser.newContext({viewport,isMobile:viewport.width<600,hasTouch:viewport.width<600});
 try{
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await gotoApp(page,address);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);
  const table=page.locator('#tstage[data-v-app]');
  const input=table.getByRole('textbox',{name:'Ответ'});
  const primary=table.locator('#tablePrimary');
  const skip=table.locator('#tableSkip');
  const dialog=page.locator('.mk872-training-dialog[data-v-app]');
  const read=()=>page.evaluate(()=>{
   const item=blockSession.currentItem??blockSession.items.at(-1);
   return {attempt:blockSession.attemptId,item:item.itemId,example:[ta,tb],done:blockSession.done,
    checks:item.checks.map(check=>check.correct),xp:state.xp,coins:state.coins,
    achievements:Object.keys(achievementUnlockView(state)).sort()};
  });
  for(const kind of ['table','controlreview','errorwork']){
   await page.evaluate(kind=>{
    openGrade(4);
    if(kind==='table'){startTableStage(0);return}
    const target={...analyticsTopicMeta('g4:table'),stageIndex:0};
    if(kind==='controlreview'){startControlReviewBlock([target,target,target],4);return}
    const now=Date.now();
    state.attemptHistory.unshift({id:'table-event-source',key:target.key,topicId:target.topicId,grade:4,
     stageIndex:0,kind:'table',status:'finished',endedAt:now,total:3,done:3,correct:0,
     items:Array.from({length:3},(_,i)=>({itemId:'table-event-source-'+i,kind:'table',topicId:target.topicId,
      grade:4,prompt:`2 × ${i+2} = ?`,finalCorrect:false,firstTry:false,skipped:false,endedAt:now-i}))});
    startErrorWorkBlock(3,null,4);
   },kind);
   await input.waitFor();
   assert(await table.evaluate(host=>!host.onclick&&!host.onkeydown&&!host.querySelector('[onclick],[onkeydown]')));
   const original=await read();
   await input.press('Enter');
   await table.getByText(/Сначала введи ответ/).waitFor();
   assert.deepEqual(await read(),original);
   const answer=String(original.example[0]*original.example[1]);
   await input.fill(answer);
   if(kind==='controlreview')await primary.press('Space');
   else await input.press('Enter');
   await table.getByText(/✅ Верно!/).waitFor();
   assert(await skip.isHidden());
   assert(await primary.evaluate(button=>button===document.activeElement));
   const scored=await read(),rewards=kind==='table'?[10,3]:[5,1];
   assert.deepEqual(await page.evaluate(()=>[blockSession.lastAnswerReward.xp,blockSession.lastAnswerReward.coins]),rewards,kind);
   const earned=await page.evaluate(ids=>ids.map(id=>achievementById(id)?.reward??{}),
    scored.achievements.filter(id=>!original.achievements.includes(id)));
   assert.deepEqual([scored.xp-original.xp,scored.coins-original.coins],
    rewards.map((amount,i)=>amount+earned.reduce((total,reward)=>total+(reward[i===0?'xp':'coins']??0),0)),kind);
   assert.deepEqual(scored.checks,[true]);
   await page.keyboard.press('F5');
   await resume(page);
   await table.getByText(/✅ Верно!/).waitFor();
   assert.deepEqual(await read(),scored);
   assert.equal(await input.inputValue(),answer);
   assert.equal(await input.getAttribute('readonly'),'');
   assert(await primary.evaluate(button=>button===document.activeElement));
   await page.keyboard.down('Enter');
   await page.keyboard.down('Enter');
   await page.keyboard.up('Enter');
   await input.waitFor();
   const pending=await read();
   assert.equal(pending.done,1);
   assert.notEqual(pending.item,original.item);
   assert.deepEqual(pending.checks,[]);
   await input.fill('0');
   await primary.press('Enter');
   await table.getByText(/Пока неверно/).waitFor();
   const attempted=await read();
   assert.deepEqual(attempted.checks,[false]);
   await resume(page);
   await table.getByText(/Пока неверно/).waitFor();
   assert.deepEqual(await read(),attempted);
   assert.equal(await input.inputValue(),'0');
   await skip.press('Space');
   await dialog.getByRole('button',{name:'Вернуться к заданию',exact:true}).press('Enter');
   assert(await skip.evaluate(button=>button===document.activeElement));
   assert.deepEqual(await read(),attempted);
   await skip.press('Enter');
   await dialog.getByRole('button',{name:'Да, пропустить задание',exact:true}).press('Space');
   assert.deepEqual(await page.evaluate(id=>blockSession.items.filter(item=>item.itemId===id).map(item=>item.skipped),pending.item),[true]);
   const afterSkip=await read();
   assert.equal(afterSkip.done,2);
   assert.deepEqual([afterSkip.xp,afterSkip.coins],[attempted.xp,attempted.coins]);
   await page.keyboard.press('Escape');
   await dialog.getByRole('button',{name:'Выйти и удалить попытку',exact:true}).click();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS_TABLE_VUE_EVENTS_OFFLINE',viewport.width);
 }finally{await context.close()}
}

async function checkColumnVueEvents(browser,address,viewport){
 const context=await browser.newContext({viewport,isMobile:viewport.width<600,hasTouch:viewport.width<600});
 try{
  const page=await context.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await gotoApp(page,address);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);
  const column=page.locator('#stage[data-v-app]');
  const primary=column.locator('#columnPrimary'),skip=column.locator('#columnSkip');
  const required=column.locator('input[data-exp]:not(.mark-in)');
  const dialog=page.locator('.mk872-training-dialog[data-v-app]');
  const feedback=column.locator('#fb');
  const values=()=>column.locator('input').evaluateAll(inputs=>inputs.map(input=>input.value));
  const read=()=>page.evaluate(()=>{
   const item=blockSession.currentItem??blockSession.items.at(-1);
   return {attempt:blockSession.attemptId,item:item.itemId,example:[task.a,task.b],operation:mode,done:blockSession.done,
    checks:item.checks.map(check=>check.correct),xp:state.xp,coins:state.coins,
    achievements:Object.keys(achievementUnlockView(state)).sort()};
  });
  const scenarios=[['column','add'],['column','sub'],['column','mul'],['column','div'],
   ['controlreview','mul'],['controlreview','div'],['errorwork','mul'],['errorwork','div']];
  for(const [kind,operation] of scenarios){
   await page.evaluate(({kind,operation})=>{
    openGrade(4);
    state.streak=0;
    if(kind==='column'){startColumnStage(operation,operation==='sub'?1:0);return}
    const target={...analyticsTopicMeta('g4:column:'+operation),stageIndex:0};
    if(kind==='controlreview'){startControlReviewBlock([target,target,target],4);return}
    const now=Date.now(),id='column-event-source-'+operation;
    state.attemptHistory.unshift({id,key:target.key,topicId:target.topicId,grade:4,
     stageIndex:0,kind:'column',status:'finished',endedAt:now,total:3,done:3,correct:0,
     items:Array.from({length:3},(_,i)=>({itemId:id+'-'+i,kind:'column',topicId:target.topicId,taskMode:operation,
      grade:4,prompt:operation==='div'?`${(21+i)*3} : 3`:`${21+i} × 34`,
      finalCorrect:false,firstTry:false,skipped:false,endedAt:now-i}))});
    startErrorWorkBlock(3,errorGroupKey(target),4);
   },{kind,operation});
   await required.first().waitFor();
   assert.equal(await primary.innerText(),operation==='div'?'Проверить все шаги':'Проверить всю запись');
   assert(await column.evaluate(host=>!host.onclick&&!host.oninput&&!host.onkeydown&&!host.querySelector('[onclick],[oninput],[onkeydown]')));
   const original=await read();
   assert.equal(original.operation,operation);
   await page.waitForFunction(()=>document.activeElement?.matches('#stage input[data-row][data-col]'));
   await required.first().press('Enter');
   await feedback.filter({hasText:/Заполни обязательные клетки/}).waitFor();
   assert.deepEqual(await read(),original);
   assert(await required.first().evaluate(input=>input===document.activeElement));
   if(kind==='column'&&operation==='sub'){
    const dot=column.locator('input.dot-in[data-exp="•"]').first();
    await dot.click();
    assert.equal(await dot.inputValue(),'•');
    await dot.click();
    assert.equal(await dot.inputValue(),'');
    await dot.fill('.');
    assert.equal(await dot.inputValue(),'•');
   }
   const row=column.locator(operation==='div'?'input[data-row="quot"]':'input[data-row="final"]');
   const right=operation==='div';
   await row.nth(right?0:1).press(right?'ArrowRight':'ArrowLeft');
   assert(await row.nth(right?1:0).evaluate(input=>input===document.activeElement));
   await row.nth(right?0:1).press('7');
   assert(await row.nth(right?1:0).evaluate(input=>input===document.activeElement));
   await fillColumnCells(column);
   const submitted=await values();
   if(kind==='controlreview')await primary.press('Space');
   else await required.last().press('Enter');
   await feedback.filter({hasText:/✅ Отлично!/}).waitFor();
   assert(await skip.isHidden());
   assert(await primary.evaluate(button=>button===document.activeElement));
   assert.equal(await column.locator('input:not([readonly])').count(),0);
   const scored=await read(),rewards=kind==='column'?[15,5]:[5,1];
   assert.deepEqual(await page.evaluate(()=>[blockSession.lastAnswerReward.xp,blockSession.lastAnswerReward.coins]),rewards,[kind,operation]);
   const earned=await page.evaluate(ids=>ids.map(id=>achievementById(id)?.reward??{}),
    scored.achievements.filter(id=>!original.achievements.includes(id)));
   assert.deepEqual([scored.xp-original.xp,scored.coins-original.coins],
    rewards.map((amount,i)=>amount+earned.reduce((total,reward)=>total+(reward[i===0?'xp':'coins']??0),0)));
   assert.deepEqual(scored.checks,[true]);
   await page.keyboard.press('F5');
   await resume(page);
   await feedback.filter({hasText:/✅ Отлично!/}).waitFor();
   assert.deepEqual(await read(),scored);
   assert.deepEqual(await values(),submitted);
   assert(await primary.evaluate(button=>button===document.activeElement));
   await page.keyboard.down('Enter');
   await page.keyboard.down('Enter');
   await page.keyboard.up('Enter');
   await required.first().waitFor();
   const pending=await read();
   assert.equal(pending.done,1);
   assert.notEqual(pending.item,scored.item);
   assert.deepEqual(pending.checks,[]);
   await fillColumnCells(column);
   const wrong=column.locator(operation==='div'?'input[data-row="prod0"]':'input[data-row="final"]').first();
   const incorrect=String((Number(await wrong.getAttribute('data-exp'))+1)%10);
   await wrong.fill(incorrect);
   await primary.press('Enter');
   await feedback.filter({hasText:/Пока неверно/}).waitFor();
   assert(await wrong.evaluate(input=>input.classList.contains('bad')&&input===document.activeElement));
   if(operation==='div')assert.equal(await column.locator('input.qin.bad').count(),0);
   const attempted=await read(),wrongValues=await values();
   assert.deepEqual(attempted.checks,[false]);
   await resume(page);
   await feedback.filter({hasText:/Пока неверно/}).waitFor();
   assert.deepEqual(await read(),attempted);
   assert.deepEqual(await values(),wrongValues);
   assert(await wrong.evaluate(input=>input.classList.contains('bad')));
   await skip.press('Space');
   await dialog.getByRole('button',{name:'Вернуться к заданию',exact:true}).press('Enter');
   assert(await skip.evaluate(button=>button===document.activeElement));
   assert.deepEqual(await read(),attempted);
   await skip.press('Enter');
   await dialog.getByRole('button',{name:'Да, пропустить задание',exact:true}).press('Space');
   assert.deepEqual(await page.evaluate(id=>blockSession.items.filter(item=>item.itemId===id).map(item=>item.skipped),pending.item),[true]);
   const afterSkip=await read();
   assert.equal(afterSkip.done,2);
   assert.deepEqual([afterSkip.xp,afterSkip.coins],[attempted.xp,attempted.coins]);
   await page.keyboard.press('Escape');
   await dialog.getByRole('button',{name:'Выйти и удалить попытку',exact:true}).click();
   console.log('PASS_COLUMN_SCENARIO_OFFLINE',viewport.width,kind,operation);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS_COLUMN_VUE_EVENTS_OFFLINE',viewport.width);
 }finally{await context.close()}
}
const cases={review:checkReviewExercises,plan:checkTrainingPlan,quickplan:checkQuickTrainingPlan,mix:checkOfflineMixRestart,grade4:checkOfflineGrade4Block,table:checkTableVueEvents,column:checkColumnVueEvents};
withMatkvestBrowser(async(browser,url)=>{
 const name=process.argv[2];assert(cases[name],'Unknown stage 2 scenario');
 for(const width of [390,1280]){
  const viewport={width,height:844};
  if(name==='table'||name==='column'){await cases[name](browser,url,viewport);console.log('PASS_STAGE2_SPECIAL',name,width);continue}
  const ctx=await browser.newContext({viewport,isMobile:width<600,hasTouch:width<600});
  try{
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await gotoApp(p,url);await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await ctx.setOffline(true);
   await cases[name](p);
   assert.equal(await p.evaluate(()=>mk305FlushWrites()),true);
   assert.deepEqual(errors,[]);
   console.log('PASS_STAGE2_SPECIAL',name,width);
  }finally{await ctx.close()}
 }
}).catch(e=>{console.error(e);process.exitCode=1});
