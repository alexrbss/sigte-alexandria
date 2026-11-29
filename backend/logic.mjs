export function parseQuestion(body) {
  if(typeof body!=='string' || Buffer.byteLength(body)>12000)throw new Error('Mensagem inválida.');
  let value;try {value=JSON.parse(body);}catch {throw new Error('A mensagem precisa ser um JSON válido.');}
  if(!value || typeof value!=='object' || Array.isArray(value))throw new Error('Mensagem inválida.');
  if(typeof value.requestId!=='string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value.requestId))throw new Error('Identificador da pergunta inválido.');
  if(typeof value.question!=='string' || !value.question.trim() || value.question.length>2000)throw new Error('Escreva uma pergunta de 1 a 2.000 caracteres.');
  return {requestId:value.requestId,question:value.question.trim()};
}
export function answerText(value) {
  if(value.promptFeedback?.blockReason)throw new Error('Não foi possível responder a essa pergunta. Reformule o texto.');
  const candidate=value.candidates?.[0];
  if(['SAFETY','RECITATION','BLOCKLIST','PROHIBITED_CONTENT','SPII'].includes(candidate?.finishReason))throw new Error('Não foi possível responder a essa pergunta. Reformule o texto.');
  const text=(candidate?.content?.parts || []).map(p=>typeof p.text==='string'?p.text:'').join('').trim();
  if(!text)throw new Error('O serviço não retornou uma resposta. Tente outra pergunta.');
  // Even with JSON escapes, at most 4,000 UTF-16 units keep the frame below 32 KB.
  return text.length>4000?text.slice(0,3990)+'…':text;
}
