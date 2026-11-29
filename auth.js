import { config } from './config.js';
let tokens = null;
let refreshing = null;
const b64 = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
export function configured() { return Boolean(config.cognitoDomain && config.clientId && config.redirectUri); }
export function authenticated() { return Boolean(tokens); }
export async function beginLogin() {
  if (!configured()) throw new Error('O acesso ainda está sendo configurado.');
  const verifier = b64(crypto.getRandomValues(new Uint8Array(48)));
  const state = b64(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem('sigte.pkce', JSON.stringify({ verifier, state, created: Date.now() }));
  const challenge = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  const url = new URL('/oauth2/authorize', config.cognitoDomain);
  url.search = new URLSearchParams({ response_type:'code', client_id:config.clientId, redirect_uri:config.redirectUri, scope:'openid email profile', state, code_challenge:challenge, code_challenge_method:'S256' });
  location.assign(url);
}
async function exchange(params) {
  const response = await fetch(new URL('/oauth2/token', config.cognitoDomain), {method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams({client_id:config.clientId, ...params}), signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error('Não foi possível validar sua sessão. Entre novamente.');
  const value = await response.json();
  if (!value.access_token || !Number.isFinite(value.expires_in)) throw new Error('Resposta de autenticação inválida.');
  tokens = { accessToken:value.access_token, refreshToken:value.refresh_token || tokens?.refreshToken, expiresAt:Date.now() + value.expires_in * 1000 };
  return tokens;
}
export async function finishLogin() {
  const params = new URLSearchParams(location.search);
  if (!params.has('code') && !params.has('error')) return false;
  history.replaceState(null, '', location.pathname + location.hash);
  const saved = sessionStorage.getItem('sigte.pkce');
  sessionStorage.removeItem('sigte.pkce');
  const transaction = saved ? JSON.parse(saved) : null;
  if (!transaction || params.get('state') !== transaction.state || Date.now()-transaction.created > 600000) throw new Error('A tentativa de login expirou. Tente novamente.');
  if (params.has('error')) throw new Error('O login não foi concluído. Tente novamente.');
  await exchange({grant_type:'authorization_code', code:params.get('code'), redirect_uri:config.redirectUri, code_verifier:transaction.verifier});
  return true;
}
export async function accessSession(force = false) {
  if (!tokens) throw new Error('Entre novamente para continuar.');
  if (!force && tokens.expiresAt > Date.now()+60000) return tokens;
  if (!tokens.refreshToken) throw new Error('Sua sessão expirou. Entre novamente.');
  refreshing ||= exchange({grant_type:'refresh_token',refresh_token:tokens.refreshToken}).finally(()=>{refreshing=null;});
  return refreshing;
}
export function signOut() {
  tokens = null;
  sessionStorage.removeItem('sigte.pkce');
  sessionStorage.removeItem('sigte.alexandria.session.v1');
  if (!configured()) return;
  const url = new URL('/logout', config.cognitoDomain);
  url.search = new URLSearchParams({client_id:config.clientId,logout_uri:config.redirectUri});
  location.assign(url);
}
