/** Test candidate: encrypted offline copy of exact legacy export bytes. Never a migration permit. */
const TYPE='matkvest-v307-local-hold', ITERATIONS=600_000, MAX=8*1024*1024;
const utf8=new TextEncoder(), text=new TextDecoder('utf-8',{fatal:true});
const invalid=()=>new Error('INVALID_HOLD');
function base64(a){
 let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s);
}
function decode(s,max,min=1){
 if(typeof s!=='string'||s.length>Math.ceil(max/3)*4||s.length%4!==0)throw invalid();
 try {const b=Uint8Array.from(atob(s),x=>x.charCodeAt(0));
  if(b.length<min||b.length>max||base64(b)!==s)throw invalid(); return b;
 }catch{throw invalid();}
}
function sourceCheck(bytes){
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>MAX)throw new Error('INVALID_BACKUP_SIZE');
 let b;try{b=JSON.parse(text.decode(bytes));}catch{throw new Error('INVALID_BACKUP');}
 if(b?.format!=='matkvest-4-backup'||b.version!==4||!b.profiles||typeof b.profiles!=='object'||
   Array.isArray(b.profiles)||!Array.isArray(b.drafts)||!b.drafts.length)throw new Error('INVALID_BACKUP');
}
async function keyFor(crypto,password,salt){
 if(typeof password!=='string'||password.length<12||utf8.encode(password).length>1024)throw new Error('INVALID_HOLD_PASSPHRASE');
 const raw=await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:ITERATIONS},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const aad=(s,n)=>utf8.encode(JSON.stringify([TYPE,1,ITERATIONS,s,n]));
export async function sealLegacyHold(source,password){
 sourceCheck(source);const copy=new Uint8Array(source), crypto=globalThis.crypto;
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const hs=base64(salt),hi=base64(iv), key=await keyFor(crypto,password,salt);
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(hs,hi)},key,copy);
 return JSON.stringify({format:TYPE,version:1,iterations:ITERATIONS,salt:hs,iv:hi,ciphertext:base64(new Uint8Array(data))});
}
export async function openLegacyHold(serialized,password){
 if(typeof serialized!=='string'||serialized.length>Math.ceil((MAX+16)/3)*4+512)throw invalid();
 let env;try{env=JSON.parse(serialized);}catch{throw invalid();}
 if(!env||Object.keys(env).sort().join(',')!=='ciphertext,format,iterations,iv,salt,version'||
  env.format!==TYPE||env.version!==1||env.iterations!==ITERATIONS)throw invalid();
 const salt=decode(env.salt,16,16),iv=decode(env.iv,12,12),data=decode(env.ciphertext,MAX+16,17);
 const crypto=globalThis.crypto,key=await keyFor(crypto,password,salt);
 let plain;
 try{plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad(env.salt,env.iv)},key,data);}catch{throw new Error('HOLD_CANNOT_OPEN');}
 const source=new Uint8Array(plain);sourceCheck(source);return source;
}
