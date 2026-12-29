/* Sincronização compartilhada: token GitHub somente no servidor. */
var syncUrl=String(window.MIRANTE_SYNC_URL||'').trim().replace(/\/+$/,'');
if(!/^https:\/\/[a-zA-Z0-9.-]+(?::\d+)?$/.test(syncUrl))syncUrl='';
var syncStorage='mirante-sync12:'+syncUrl,syncMeta={sha:null,known:false,dirty:false},syncKey='',syncReady=false,syncBusy=false,syncConflict=false,syncInitial=false,syncTimer=null,syncSuppress=false,syncMessage='',syncLast=JSON.stringify(state);
try{let m=JSON.parse(localStorage.getItem(syncStorage));if(m&&typeof m==='object')syncMeta={sha:m.sha??null,known:m.known===true,dirty:m.dirty===true};syncKey=localStorage.getItem(syncStorage+':key')||sessionStorage.getItem(syncStorage+':key')||''}catch{}
function syncRemember(){try{localStorage.setItem(syncStorage,JSON.stringify(syncMeta))}catch{}}
function syncStatus(msg){syncMessage=msg;let x=$('syncStatus');if(x){x.textContent=msg;x.dataset.kind=syncConflict?'warn':syncMeta.dirty?'pending':syncReady?'ok':'neutral'}let y=$('syncModalStatus');if(y)y.textContent=msg}
function syncSchedule(){clearTimeout(syncTimer);if(syncUrl&&syncKey&&syncReady&&!syncConflict&&!syncInitial&&syncMeta.dirty)syncTimer=setTimeout(()=>syncPush(),900)}
const originalSave12=save;
save=function(){let ok=originalSave12();if(ok&&!syncSuppress){let next=JSON.stringify(state);if(syncUrl&&next!==syncLast){syncMeta.dirty=true;syncRemember();syncStatus('Alterações locais aguardando envio');syncSchedule()}syncLast=next}return ok};
function syncHasData(){return Object.values(state).some(x=>Array.isArray(x)&&x.length)}
async function syncRequest(method,body){let r=await fetch(syncUrl+'/sync',{method,headers:{Authorization:'Bearer '+syncKey,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});let b=await r.json().catch(()=>({}));if(!r.ok){let e=Error(b.error||'Servidor indisponível.');e.status=r.status;throw e}return b}
function syncApply(data,sha){validateBackup11(data);let old=state,baseline=auditBaseline;try{syncSuppress=true;state=structuredClone(data);migrate();auditBaseline=auditProjection();if(!originalSave12())throw Error('Não foi possível guardar a versão online neste navegador.');syncLast=JSON.stringify(state);syncMeta={sha,known:true,dirty:false};syncRemember();syncConflict=false;syncReady=true;syncInitial=false;render();return true}catch(e){state=old;auditBaseline=baseline;throw e}finally{syncSuppress=false}}
async function syncPull({force=false,connect=false}={}){
 if(!syncUrl||!syncKey||syncBusy)return;
 if(!force&&!connect&&($('modal').open||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)))return;
 syncBusy=true;let before=JSON.stringify(state);syncStatus('Consultando a versão online…');
 try{let remote=await syncRequest('GET');
  if(!Object.prototype.hasOwnProperty.call(remote,'data')||!Object.prototype.hasOwnProperty.call(remote,'sha'))throw Error('Resposta inesperada do servidor.');
  if(remote.data===null){
   if(syncMeta.known&&syncMeta.sha!==null&&!force){syncConflict=true;syncReady=false;syncStatus('Arquivo online não encontrado. Preserve o backup local.');return}
   syncMeta={sha:null,known:true,dirty:syncHasData()};syncRemember();syncReady=true;syncInitial=true;syncConflict=false;syncStatus('Base online vazia. Importe os dados e clique em Salvar online.');return;
  }
  validateBackup11(remote.data);
  // Não descarta alterações feitas durante uma consulta.
  if(JSON.stringify(state)!==before){syncConflict=true;syncReady=false;syncStatus('Alteração durante consulta. Exporte e confira a versão online.');return}
  if(force){if((syncMeta.dirty||syncHasData())&&!confirm('A versão online substituirá os dados locais. Você já exportou um backup, se necessário?')){syncStatus('Dados locais preservados.');return}syncApply(remote.data,remote.sha)}
  else if(syncMeta.known&&syncMeta.sha===remote.sha){syncReady=true;syncInitial=false;syncConflict=false}
  else if(syncMeta.dirty||( !syncMeta.known&&syncHasData())){
   if(connect&&!syncMeta.dirty&&confirm('Já existem dados neste aparelho. Carregar a base online no lugar deles? Exporte o backup local antes se precisar preservar alterações.'))syncApply(remote.data,remote.sha);
   else{syncConflict=true;syncReady=false;syncStatus('Há dados locais diferentes da base online. Exporte o backup e escolha Carregar versão online.');return}
  }else syncApply(remote.data,remote.sha);
  syncStatus(syncMeta.dirty?'Alterações locais aguardando envio':'Dados online atualizados · '+new Date().toLocaleTimeString('pt-BR'));
 }catch(e){syncReady=false;syncStatus('Sem sincronização: '+e.message+' Dados locais preservados.')}finally{syncBusy=false;syncSchedule()}
}
async function syncPush(manual=false){
 if(!syncUrl||!syncKey){syncOpen();return}
 if(syncBusy)return;
 if(syncConflict){syncStatus('Conflito: exporte seus dados e carregue a versão online antes de salvar.');return}
 if(!syncReady){await syncPull({connect:true});if(!syncReady||syncConflict)return}
 if(syncInitial&&!manual)return;
 if(syncInitial&&!confirm('Publicar a primeira base compartilhada no GitHub?'))return;
 if(!syncMeta.dirty&&!syncInitial){syncStatus('Tudo atualizado online.');return}
 let snap=structuredClone(state),serialized=JSON.stringify(snap);syncBusy=true;syncStatus('Salvando online…');
 try{let r=await syncRequest('PUT',{sha:syncMeta.sha,data:snap});if(!r.sha)throw Error('Confirmação de salvamento inválida.');
 syncMeta={sha:r.sha,known:true,dirty:JSON.stringify(state)!==serialized};syncRemember();syncInitial=false;syncStatus(syncMeta.dirty?'Novas alterações aguardando envio':'Salvo online · '+new Date().toLocaleTimeString('pt-BR'));
 }catch(e){if(e.status===409){syncConflict=true;syncReady=false;syncStatus('Conflito: outro sócio salvou antes. Exporte seu backup e confira a versão online.')}else{syncReady=false;syncStatus('Não enviado. Dados locais preservados: '+e.message)}}finally{syncBusy=false;syncSchedule()}
}
function syncOpen(){show('<h2>Salvamento online</h2><p id="syncModalStatus" role="status">'+esc(syncMessage)+'</p>'+(!syncUrl?'<p>O endereço do servidor ainda não foi configurado no arquivo config.js.</p>':!syncKey?'<p>Use a chave compartilhada pelo responsável. Não é necessário ter GitHub.</p><label>Chave da equipe<input id="syncKeyInput" type="password" autocomplete="off"></label><label><input id="syncRememberKey" type="checkbox"> Lembrar neste aparelho de confiança</label><button onclick="syncConnect()">Conectar</button>':'<p>As alterações são enviadas automaticamente após a primeira publicação. Se não houver internet, os dados permanecem neste navegador.</p><div class="actions"><button onclick="syncPush(true)">Salvar online agora</button><button class="alt" onclick="syncPull({force:true})">Carregar versão online</button><button class="alt" onclick="backup()">Exportar backup local</button><button class="alt" onclick="syncDisconnect()">Desconectar</button></div>')+'<button class="alt" onclick="closeModal()">Fechar</button>')}
async function syncConnect(){lasync function syncConnect(){let k=$('syncKeyInput').value.trim();if(k.length<16){syncStatus('Confira a chave da equipe.');return}syncKey=k;let remember=$('syncRememberKey').checked;$('syncKeyInput').value='';await syncPull({connect:true});if(syncReady||syncConflict){try{(remember?localStorage:sessionStorage).setItem(syncStorage+':key',k)}catch{}syncOpen()}else{syncKey='';syncStatus(syncMessage)}}et k=$('syncKeyInput').value.trim();if(k.length<16){syncStatus('Confira a chave da equipe.');return}syncKey=k;let remember=$('syncRememberKey').checked;$('syncKeyInput').value='';await syncPull({connect:true});if(syncReady||syncConflict){try{(remember?localStorage:sessionStorage).setItem(syncStorage+':key',k)}catch{}syncOpen()}else{syncKey='';syncStatus('Não foi possível conectar. Confira a chave e o servidor.')}}
function syncDisconnect(){if(syncBusy)return;clearTimeout(syncTimer);syncKey='';syncReady=false;try{localStorage.removeItem(syncStorage+':key');sessionStorage.removeItem(syncStorage+':key')}catch{}syncStatus('Desconectado. Dados locais preservados.');syncOpen()}
function syncTick(){if(!syncUrl||!syncKey||syncBusy||syncConflict)return;if(syncMeta.dirty&&syncReady&&!syncInitial)syncPush();else if(!syncInitial)syncPull()}
if(syncUrl){syncStatus(syncKey?'Conectando à base compartilhada…':'Conecte-se com a chave da equipe');if(syncKey)syncPull({connect:true});setInterval(syncTick,60000);window.addEventListener('online',syncTick);window.addEventListener('focus',syncTick)}
else syncStatus('Modo local · configure o salvamento online');
