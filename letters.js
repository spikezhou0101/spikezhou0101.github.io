// GitHub Pages guestbook. Issue URLs never contain private names or message text.
import {CompactEncrypt,compactDecrypt,importJWK} from './jose.js?v=2727b58b0d3d';
import {inboxPublic} from './inbox-public.js?v=8cd14ec9a4a8';

const repo='spikezhou0101/spikezhou0101.github.io';
export const issueRoot='https://github.com/'+repo+'/issues';
export const feed='https://api.github.com/repos/'+repo+'/issues?state=open&sort=created&direction=desc&per_page=100';
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const alg='RSA-OAEP-256',cipher='A256GCM',typ='zhou-meteor+jwe';
let recipient;
function checked(note){
 if(typeof note?.message!=='string'||typeof note.name!=='string')throw Error('invalid');
 const name=note.name.trim(),message=note.message.trim();
 if(!message||message.length>360||name.length>32||/[\r\n\u0000]/.test(name)||message.includes('\u0000'))throw Error('invalid');
 return {name,message};
}
async function seal(note,id){
 recipient??=importJWK(inboxPublic,alg);
 return new CompactEncrypt(enc.encode(JSON.stringify(checked(note))))
   .setProtectedHeader({alg,enc:cipher,typ,kid:id}).encrypt(await recipient);
}
async function unseal(payload,id,key){
 const {plaintext,protectedHeader}=await compactDecrypt(payload,key,{
   keyManagementAlgorithms:[alg],contentEncryptionAlgorithms:[cipher],maxDecompressedContentLength:4096
 });
 if(protectedHeader.typ!==typ||protectedHeader.kid!==id)throw Error('invalid');
 return checked(JSON.parse(dec.decode(plaintext)));
}
// Imported key material stays in this browser session, never in a URL or browser storage.
export async function unlock(jwk){
 if(jwk?.kty!=='RSA'||jwk.n!==inboxPublic.n||jwk.e!==inboxPublic.e||!jwk.d)throw Error('badKey');
 const key=await importJWK({...jwk,ext:false,key_ops:['decrypt']},alg,{extractable:false});
 if(key.type!=='private'||key.extractable)throw Error('badKey');
 const id=crypto.randomUUID(),test={name:'',message:crypto.randomUUID()};
 const result=await unseal(await seal(test,id),id,key);
 if(result.message!==test.message)throw Error('badKey');
 return key;
}
const marker=(mode,id)=>'<!-- zhou-meteor-v1 '+mode+' '+id+' -->';
export async function prepareIssue(note){
 const {name,message}=checked(note),published=note.published===true;
 const id=crypto.randomUUID();
 const mode=published?'public':'sealed';
 const content=published?[name||'☄',...message.split(/\r?\n/)].map(line=>'    '+line).join('\n'):
   '    '+await seal({name,message},id);
 const body=marker(mode,id)+'\n\n'+content;
 const url=new URL(issueRoot+'/new');
 url.searchParams.set('title','☄ '+(published?'Public':'Encrypted')+' meteor · '+id.slice(0,8));
 url.searchParams.set('body',body);
 return {url:url.href,id,published};
}
export function parseIssue(issue){
 if(!issue||issue.pull_request||issue.state!=='open'||!Number.isSafeInteger(issue.number)||issue.number<1||
    typeof issue.body!=='string'||issue.body.length>5400)return null;
 const body=issue.body.replace(/\r\n/g,'\n');
 const m=body.match(/^<!-- zhou-meteor-v1 (public|sealed) ([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}) -->\n+([\s\S]+)$/);
 if(!m)return null;
 const [,mode,nonce,content]=m,created=Date.parse(issue.created_at);
 if(!Number.isFinite(created))return null;
 const account=typeof issue.user?.login==='string'?issue.user.login.slice(0,64):'';
 const info={id:issue.number,nonce,created,account,published:mode==='public'};
 if(info.published){
   const [who,...lines]=content.split('\n').map(s=>s.replace(/^ {4}/,''));
   try{return {...info,...checked({name:who==='☄'?'':who,message:lines.join('\n')})}}catch{return null}
 }
 const payload=content.trim();
 if(!/^[\w-]+(?:\.[\w-]+){4}$/.test(payload))return null;
 return {...info,payload};
}
export async function visibleNotes(items,key){
 const notes=[];
 for(const item of items){
   if(item.published)notes.push(item);
   else if(key)try{
     const {payload,...header}=item;
     notes.push({...header,...await unseal(payload,item.nonce,key)});
   }catch{/* One malformed envelope cannot hide other people's messages. */}
 }
 return notes;
}
