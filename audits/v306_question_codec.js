/* Synthetic runtime generated-question wire contract.
 * Only for trusted generator output, never imported/user/profile/receipt data.
 * Absent object properties are encoded exactly as in the legacy JSON draft.
 * No numeric coercion, array hole substitution, toJSON, or arbitrary data cleanup.
 */
(function(root){
 'use strict';
 const fail=(code,path)=>Object.assign(new Error(code+': '+path),{code,path});
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const integer=Number.isSafeInteger;
 const rat=x=>object(x)&&integer(x.n)&&integer(x.d)&&x.d>0;
 const text=x=>typeof x==='string'&&x.trim().length>0;
 const modes=Object.freeze(['choice','number','fraction','time','coordinate','remainder','linear','ratio','multi']);
 function validate(q){
  if(!object(q)||!text(q.text))throw fail('QUESTION_REQUIRED_FIELD','$.text');
  const mode=q.answerMode??'choice';
  if(!modes.includes(mode))throw fail('QUESTION_MODE_UNSUPPORTED','$.answerMode');
  const need=(test,path)=>{if(!test)throw fail('QUESTION_REQUIRED_FIELD',path)};
  if(mode==='choice'){
   need(Array.isArray(q.choices)&&q.choices.length>=2,'$.choices');
   need(q.choices.every(c=>object(c)&&['string','number'].includes(typeof c.key)&&['string','number'].includes(typeof c.label)),'$.choices[]');
   need(['string','number'].includes(typeof q.ans)&&q.choices.filter(c=>String(c.key)===String(q.ans)).length===1,'$.ans');
  }else if(mode==='number'||mode==='fraction')need(rat(q.answerRat),'$.answerRat');
  else if(mode==='time')need(integer(q.answerMinutes)&&q.answerMinutes>=0&&q.answerMinutes<1440,'$.answerMinutes');
  else if(mode==='coordinate')need(object(q.answerPoint)&&rat(q.answerPoint.x)&&rat(q.answerPoint.y),'$.answerPoint');
  else if(mode==='remainder')need(integer(q.answerQuotient)&&integer(q.answerRemainder)&&q.answerRemainder>=0,'$.answerQuotient/answerRemainder');
  else if(mode==='linear')need(object(q.answerLinear)&&rat(q.answerLinear.a)&&rat(q.answerLinear.b),'$.answerLinear');
  else if(mode==='ratio')need(Array.isArray(q.answerRatio)&&q.answerRatio.length===2&&q.answerRatio.every(integer)&&q.answerRatio[1]!==0,'$.answerRatio');
  else if(mode==='multi')need(Array.isArray(q.answerList)&&q.answerList.length>0&&q.answerList.every(integer),'$.answerList');
  if(q.stage18FixedDenominator!=null)need(integer(q.stage18FixedDenominator)&&q.stage18FixedDenominator>0,'$.stage18FixedDenominator');
  if(q.stage18AnswerForm!=null){
   const f=q.stage18AnswerForm;
   need(object(f)&&['mixed','improper','exact'].includes(f.kind),'$.stage18AnswerForm');
   if(f.kind==='exact')need(integer(f.n)&&integer(f.d)&&f.d>0,'$.stage18AnswerForm.exact');
  }
  return mode;
 }
 function encodeGeneratedQuestion(raw){
  const omissions=[],stack=new Set();
  function visit(v,path){
   if(v===null||typeof v==='string'||typeof v==='boolean')return v;
   if(typeof v==='number'&&Number.isFinite(v)&&!Object.is(v,-0))return v;
   if(!v||typeof v!=='object'||stack.has(v))throw Object.assign(fail('QUESTION_NON_JSON_VALUE',path),{reason:Object.is(v,-0)?'negative-zero':typeof v==='number'&&!Number.isFinite(v)?'non-finite':stack.has(v)?'cycle':typeof v});
   stack.add(v);
   try{
    if(Array.isArray(v)){
     if(Reflect.ownKeys(v).length!==v.length+1||Object.keys(v).length!==v.length)throw fail('QUESTION_ARRAY_SHAPE',path);
     return Array.from({length:v.length},(_,i)=>{
      const d=Object.getOwnPropertyDescriptor(v,String(i));
      if(!d||!Object.hasOwn(d,'value')||!d.enumerable||d.value===undefined)throw fail('QUESTION_ARRAY_SHAPE',path+'['+i+']');
      return visit(d.value,path+'['+i+']');
     });
    }
    if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw fail('QUESTION_OBJECT_SHAPE',path);
    const out={};
    for(const k of Reflect.ownKeys(v)){
     if(typeof k!=='string'||k==='toJSON'||k==='__proto__')throw fail('QUESTION_OBJECT_KEY',path);
     const d=Object.getOwnPropertyDescriptor(v,k),next=path+'.'+k;
     if(!d.enumerable||!Object.hasOwn(d,'value'))throw fail('QUESTION_OBJECT_SHAPE',next);
     // A generator-only absent object property has exactly the same wire
     // representation as the legacy JSON draft. Never permit this for an
     // array or required answer field; validate the complete mode below.
     if(d.value===undefined){omissions.push(next);continue}
     Object.defineProperty(out,k,{value:visit(d.value,next),enumerable:true,writable:true,configurable:true});
    }
    return out;
   }finally{stack.delete(v)}
  }
  const question=visit(raw,'$'),mode=validate(question);
  // Verify exact existing legacy wire semantics, not an independently
  // invented representation. No user/imported object reaches this adapter.
  if(JSON.stringify(question)!==JSON.stringify(raw))throw fail('QUESTION_WIRE_DIVERGENCE','$');
  return {question,mode,omissions};
 }
 const api=Object.freeze({encodeGeneratedQuestion,validate,modes});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.mk306QuestionCodec=api;
})(typeof globalThis==='object'?globalThis:this);
