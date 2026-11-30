import { config } from './config.js';
import { accessSession } from './auth.js';
import { escapeHtml as esc } from './model.js';

let conversationId;
let pending;
const messages = [];

function update() {
  const status = document.querySelector('#chat-status');
  if (!status) return;
  status.textContent = conversationId ? 'Conversa ativa' : 'Chat indisponível';
  document.querySelector('#chat-send').disabled = !conversationId || Boolean(pending);
  document.querySelector('#chat-progress').textContent = pending ? 'Preparando resposta…' : '';
  const history = document.querySelector('#chat-history');
  history.innerHTML = messages.map(({role, text, requestId}) =>
    `<article class="chat-message ${role}"><b>${role === 'question' ? 'Você' : role === 'answer' ? 'Assistente' : 'Aviso'}</b><p>${esc(text)}</p><small>${esc(requestId || '')}</small></article>`
  ).join('') || '<div class="empty"><h2>Como posso ajudar?</h2><p>Escreva uma pergunta para iniciar a conversa.</p></div>';
  history.scrollTop = history.scrollHeight;
}

export function chatPage() {
  return `<div class="page-heading"><div><div class="eyebrow">ASSISTENTE</div><h1>Chat com IA</h1><p>O assistente usa as mensagens desta conversa para responder.</p></div><span id="chat-status" role="status"></span></div><section class="panel chat-panel"><div id="chat-history" role="log" aria-live="polite"></div><p id="chat-progress" role="status"></p><form id="chat-form"><label for="chat-question">Sua pergunta</label><textarea id="chat-question" name="question" maxlength="2000" rows="3" placeholder="Que horas são agora em Alexandria?" required></textarea><div class="chat-actions"><small>Até 2.000 caracteres. Não envie dados pessoais dos alunos.</small><button class="primary" id="chat-send" type="submit" disabled>Enviar pergunta</button></div></form></section>`;
}

export function mountChat() { update(); }

export function connectChat() {
  if (config.chatApiUrl) conversationId ||= crypto.randomUUID();
  update();
}

export function disconnectChat() {
  pending?.abort();
  pending = null;
  conversationId = null;
  messages.length = 0;
  update();
}

document.addEventListener('submit', async event => {
  if (event.target.id !== 'chat-form') return;
  event.preventDefault();
  const question = event.target.elements.question.value.trim();
  if (!question || question.length > 2000 || pending || !conversationId) return;

  const request = new AbortController();
  const sessionId = conversationId;
  pending = request;
  messages.push({role: 'question', text: question});
  event.target.reset();
  update();

  try {
    const session = await accessSession();
    const response = await fetch(config.chatApiUrl, {
      method: 'POST',
      headers: {Authorization: `Bearer ${session.accessToken}`, 'Content-Type': 'application/json'},
      body: JSON.stringify({question, conversationId: sessionId}),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(32_000)]),
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 || response.status === 403) throw new Error('Entre novamente para usar o chat.');
    if (response.status === 429) throw new Error('Muitas perguntas. Aguarde um pouco e tente novamente.');
    if (!response.ok) throw new Error(data.message || 'O assistente está temporariamente indisponível.');
    if (typeof data.text !== 'string' || !data.text) throw new Error('O assistente não retornou uma resposta.');
    if (pending === request) messages.push({role: 'answer', text: data.text, requestId: data.requestId});
  } catch (error) {
    if (pending === request) {
      const text = error.name === 'TimeoutError' ? 'A resposta demorou mais que o esperado. Tente novamente.'
        : error instanceof TypeError ? 'Não foi possível acessar o chat. Tente novamente.' : error.message;
      messages.push({role: 'error', text});
    }
  } finally {
    if (pending === request) {
      pending = null;
      update();
    }
  }
});
