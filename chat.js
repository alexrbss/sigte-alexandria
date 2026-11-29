import { config } from './config.js';
import { accessSession } from './auth.js';
import { escapeHtml as esc } from './model.js';
let socket, reconnectTimer, renewalTimer, generation=0, attempts=0, active=false;
let status='Desconectado', pending=null;
const messages=[];
function update() {
  const target=document.querySelector('#chat-status');
  if (!target) return;
  target.textContent=status;
  const button=document.querySelector('#chat-send');
  if(button) button.disabled=socket?.readyState!==WebSocket.OPEN || Boolean(pending);
  document.querySelector('#chat-progress').textContent=pending?'Preparando resposta…':'';
  const history=document.querySelector('#chat-history');
  history.innerHTML=messages.map(m=>`<article class="chat-message ${m.role}"><b>${m.role==='question'?'Você':m.role==='answer'?'Assistente':'Aviso'}</b><p>${esc(m.text)}</p><small>${esc(m.requestId || '')}</small></article>`).join('') || '<div class="empty"><h2>Como posso ajudar?</h2><p>Escreva uma pergunta para iniciar a conversa.</p></div>';
  history.scrollTop=history.scrollHeight;
}
function failPending(text) {
  if (!pending) return;
  clearTimeout(pending.timer);
  messages.push({role:'error',text,requestId:pending.id});
  pending=null;
}
export function chatPage() {
  return `<div class="page-heading"><div><div class="eyebrow">ASSISTENTE</div><h1>Chat com IA</h1><p>Tire dúvidas e explore ideias. As respostas podem conter erros.</p></div><span id="chat-status" role="status"></span></div><section class="panel chat-panel"><div id="chat-history" role="log" aria-live="polite"></div><p id="chat-progress" role="status"></p><form id="chat-form"><label for="chat-question">Sua pergunta</label><textarea id="chat-question" name="question" maxlength="2000" rows="3" placeholder="O que é AWS Lambda?" required></textarea><div class="chat-actions"><small>Até 2.000 caracteres. Não envie dados pessoais dos alunos.</small><button class="primary" id="chat-send" type="submit" disabled>Enviar pergunta</button></div></form><button class="link" data-action="chat-reconnect" type="button">Reconectar</button></section>`;
}
export function mountChat() { update(); }
export function connectChat(reset=false) {
  if (reset) { attempts=0; disconnectChat(false); }
  if(active) return;
  active=true;
  const run=++generation;
  open(run);
}
async function open(run) {
  if (!active || run!==generation) return;
  if (!config.wsUrl) {status='Chat aguardando configuração'; active=false; update(); return;}
  status='Conectando'; update();
  try {
    const session=await accessSession();
    if (!active || run!==generation) return;
    const url=new URL(config.wsUrl);
    if(url.protocol!=='wss:') throw new Error('WSS required');
    url.searchParams.set('access_token',session.accessToken);
    const ws=new WebSocket(url);
    socket=ws;
    ws.onopen=()=>{
      if(run!==generation) {ws.close();return;}
      attempts=0;status='Conectado';update();
      renewalTimer=setTimeout(async()=>{
        try {await accessSession(true); if(run!==generation)return; ws.close(1000,'Renovação de sessão');}
        catch {if(run!==generation)return; disconnectChat(false);status='Sessão expirada. Saia e entre novamente.';update();}
      },Math.max(1000,session.expiresAt-Date.now()-60000));
    };
    ws.onmessage=event=>{
      if(run!==generation || event.data.length>32768)return;
      let value;try{value=JSON.parse(event.data);}catch{return;}
      if(!pending || value.requestId!==pending.id || !['answer','error'].includes(value.type))return;
      const text=value.type==='answer'?value.text:value.message;
      if(typeof text!=='string')return;
      clearTimeout(pending.timer);pending=null;
      messages.push({role:value.type,text,requestId:value.requestId});update();
    };
    ws.onerror=()=>{if(run===generation){status='Não foi possível conectar';update();}};
    ws.onclose=()=>{
      if(run!==generation)return;
      clearTimeout(renewalTimer);
      failPending('A conexão foi encerrada. Sua pergunta não foi reenviada.');
      retry(run);
    };
  } catch {status='Não foi possível autenticar o chat';retry(run);}
}
function retry(run) {
  if(!active || run!==generation)return;
  if(attempts>=4){active=false;status='Desconectado. Tente reconectar ou entre novamente.';update();return;}
  status='Desconectado. Tentando reconectar…';update();
  reconnectTimer=setTimeout(()=>open(run),Math.min(16000,1000*2**attempts++));
}
export function disconnectChat(clear=true) {
  active=false;generation++;
  clearTimeout(reconnectTimer);clearTimeout(renewalTimer);
  socket?.close(1000,'Sessão encerrada');socket=null;
  failPending('A sessão foi encerrada.');
  if(clear)messages.length=0;
  status='Desconectado';update();
}
document.addEventListener('submit',event=>{
  if(event.target.id!=='chat-form')return;
  event.preventDefault();
  const question=event.target.question.value.trim();
  if(!question || question.length>2000 || pending || socket?.readyState!==WebSocket.OPEN)return;
  const requestId=crypto.randomUUID();
  messages.push({role:'question',text:question,requestId});
  pending={id:requestId,timer:setTimeout(()=>{failPending('A resposta demorou mais que o esperado. Você pode tentar uma nova pergunta.');update();},35000)};
  try{socket.send(JSON.stringify({requestId,question}));event.target.reset();}
  catch{failPending('Não foi possível enviar a pergunta. Tente novamente.');}
  update();
});
