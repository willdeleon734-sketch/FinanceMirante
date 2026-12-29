// Cloudflare Worker: gateway único, sem token GitHub no navegador.
const LIMIT=4_000_000, PATH='mirante-dados.json';
const keys=['expenses','agents','receipts','income','shopping','payouts','reservations','accommodations','inventory','maintenance','suppliers','recurring','reimbursements','cashAdjustments','audit'];
function valid(s){return s&&typeof s==='object'&&['expenses','agents','receipts'].every(k=>Array.isArray(s[k]))&&keys.every(k=>s[k]===undefined||(Array.isArray(s[k])&&s[k].every(x=>x&&typeof x==='object'&&(k==='audit'||(typeof x.id==='string'&&/^[a-zA-Z0-9_.-]{1,160}$/.test(x.id)))&&(k!=='expenses'||(Array.isArray(x.payments)&&x.payments.every(p=>p&&typeof p.id==='string'&&/^[a-zA-Z0-9_.-]{1,160}$/.test(p.id)))))));}
function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
function decode(s){return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)))}
async function equal(a,b){const enc=new TextEncoder(),h=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(x)));let [x,y]=await Promise.all([h(a),h(b)]),v=0;for(let i=0;i<x.length;i++)v|=x[i]^y[i];return v===0}
export default {async fetch(request,env){
 const origin=request.headers.get('Origin'),allowed=env.SITE_ORIGIN;
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff',...(origin&&origin===allowed?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, PUT, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'}:{})};
 const out=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
 if(new URL(request.url).pathname!=='/sync')return out({error:'Rota inexistente.'},404);
 if(origin&&origin!==allowed)return out({error:'Origem não permitida.'},403);
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(!['GET','PUT'].includes(request.method))return out({error:'Método inválido.'},405);
 if(!env.GITHUB_TOKEN||!env.TEAM_KEY||env.TEAM_KEY.length<16||!env.GITHUB_OWNER||!env.GITHUB_REPO||!allowed)return out({error:'Servidor ainda não configurado.'},503);
 let auth=request.headers.get('Authorization')||'';
 if(auth.length>1024||!await equal(auth,'Bearer '+env.TEAM_KEY))return out({error:'Chave de equipe inválida.'},401);
 const base='https://api.github.com/repos/'+encodeURIComponent(env.GITHUB_OWNER)+'/'+encodeURIComponent(env.GITHUB_REPO), branch=env.GITHUB_BRANCH||'main';
 const gh=(path,method='GET',body)=>fetch(base+path,{method,headers:{Accept:'application/vnd.github+json','Authorization':'Bearer '+env.GITHUB_TOKEN,'User-Agent':'Mirante-Gestao','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',cache:'no-store'});
 const file='/contents/'+PATH;
 try{
  // Impede publicar os nomes dos hóspedes e recibos por engano.
  let repo=await gh('');if(!repo.ok)return out({error:'GitHub indisponível: confira token e repositório.'},502);
  let info=await repo.json();if(info.private!==true||info.has_pages===true)return out({error:'Use repositório de dados privado, separado do site.'},403);
  let meta=await gh(file+'?ref='+encodeURIComponent(branch)), current=null;
  if(meta.ok){current=await meta.json();if(current.type!=='file'||!current.sha||current.size>LIMIT)return out({error:'Arquivo remoto inválido ou grande demais.'},422)}
  else if(meta.status===404){let b=await gh('/branches/'+encodeURIComponent(branch));if(!b.ok)return out({error:'Branch inexistente ou sem acesso.'},502)}
  else return out({error:'Não foi possível consultar os dados no GitHub.'},502);
  if(request.method==='GET'){
   if(!current)return out({sha:null,data:null});
   let blob=await gh('/git/blobs/'+encodeURIComponent(current.sha));if(!blob.ok)return out({error:'Não foi possível ler o backup.'},502);
   let b=await blob.json();if(b.encoding!=='base64')return out({error:'Formato inválido.'},422);
   let data=JSON.parse(decode(b.content));if(!valid(data))return out({error:'Backup remoto inválido.'},422);
   return out({sha:current.sha,data});
  }
  if(Number(request.headers.get('Content-Length'))>LIMIT+1024)return out({error:'Backup excede 4 MB.'},413);
  let bytes=await request.arrayBuffer();if(bytes.byteLength>LIMIT+1024)return out({error:'Backup excede 4 MB.'},413);
  let payload;try{payload=JSON.parse(new TextDecoder().decode(bytes))}catch{return out({error:'JSON inválido.'},400)}
  if(!payload||!valid(payload.data)||!(payload.sha===null||typeof payload.sha==='string'))return out({error:'Backup incompatível.'},400);
  if(payload.sha!==(current?.sha??null))return out({error:'Outra pessoa salvou antes. Preserve o backup local e carregue a versão atual.'},409);
  let raw=new TextEncoder().encode(JSON.stringify(payload.data));if(raw.length>LIMIT)return out({error:'Backup excede 4 MB.'},413);
  let put=await gh(file,'PUT',{message:'Mirante: atualização de dados',content:b64(raw),branch,...(current?{sha:current.sha}:{})});
  if(put.status===409||put.status===422)return out({error:'Conflito ou gravação rejeitada. Confira a versão no servidor.'},409);
  if(!put.ok)return out({error:'GitHub recusou o salvamento. Confira permissões do token.'},502);
  let result=await put.json();return out({sha:result.content.sha});
 }catch{return out({error:'Falha ao consultar o GitHub. Tente novamente.'},502)}
}};
