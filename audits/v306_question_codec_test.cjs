'use strict';
const assert=require('node:assert/strict');
const {encodeGeneratedQuestion:encode,modes}=require('./v306_question_codec.js');
const rat=(n,d=1)=>({n,d});
const fixtures={
 choice:{choices:[{key:'a',label:'1'},{key:'b',label:'2'}],ans:'a'},
 number:{answerRat:rat(2)},
 fraction:{answerRat:rat(7,3),stage18AnswerForm:{kind:'exact',n:7,d:3},stage18FixedDenominator:3},
 time:{answerMinutes:600},
 coordinate:{answerPoint:{x:rat(-2),y:rat(3,2)}},
 remainder:{answerQuotient:4,answerRemainder:1},
 linear:{answerLinear:{a:rat(2),b:rat(3)}},
 ratio:{answerRatio:[2,3]},
 multi:{answerList:[1,2,3]}
};
assert.deepEqual(Object.keys(fixtures),modes);
for(const [mode,answer] of Object.entries(fixtures)){
 const input={text:'Question',answerMode:mode,...answer,mk5Audit:{numerator:undefined,denominator:undefined,expected:2},stage18ConversionType:undefined,optionalNested:{value:undefined}};
 const result=encode(input);
 assert.equal(result.mode,mode);assert.deepEqual(result.question,JSON.parse(JSON.stringify(input)));
 assert(result.omissions.includes('$.mk5Audit.numerator'));assert(result.omissions.includes('$.stage18ConversionType'));
 const mandatory=Object.keys(answer)[0];
 assert.throws(()=>encode({...input,[mandatory]:undefined}),e=>e.code==='QUESTION_REQUIRED_FIELD');
}
const base={text:'Number',answerMode:'number',answerRat:rat(5)};
assert.throws(()=>encode({...base,other:[undefined]}),/QUESTION_ARRAY_SHAPE/);
assert.throws(()=>encode({...base,other:[,1]}),/QUESTION_ARRAY_SHAPE/);
for(const bad of [NaN,Infinity,-0,1n,()=>0,new Date(),new Map()])assert.throws(()=>encode({...base,other:bad}),/QUESTION_(NON_JSON_VALUE|OBJECT_SHAPE)/);
assert.throws(()=>encode({...base,answerRat:{n:2,d:0}}),/QUESTION_REQUIRED_FIELD/);
assert.throws(()=>encode({...base,answerMode:'unknown'}),/QUESTION_MODE_UNSUPPORTED/);
assert.throws(()=>encode({...base,stage18AnswerForm:{kind:'exact',n:2,d:undefined}}),/QUESTION_REQUIRED_FIELD/);
const cycle={...base};cycle.cycle=cycle;assert.throws(()=>encode(cycle),/QUESTION_NON_JSON_VALUE/);
const accessor={...base};Object.defineProperty(accessor,'x',{enumerable:true,get(){throw Error('must not evaluate')}});assert.throws(()=>encode(accessor),/QUESTION_OBJECT_SHAPE/);
console.log('V306_QUESTION_CODEC_PASS 9 formats, required fields, exact legacy wire, rejection of lossy non-JSON values');
