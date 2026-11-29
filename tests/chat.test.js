import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuestion,answerText } from '../backend/logic.mjs';
const requestId='a617e6b7-2ca7-4ae2-b923-1ff60ef23134';
test('chat accepts a question without action for the default route',()=>{assert.deepEqual(parseQuestion(JSON.stringify({requestId,question:' Hello '})),{requestId,question:'Hello'});});
test('chat rejects malformed, empty and oversized messages',()=>{
  for(const body of ['{','null','[]',JSON.stringify({requestId,question:''}),JSON.stringify({requestId,question:'x'.repeat(2001)}),JSON.stringify({requestId:'invalid',question:'Hi'})])assert.throws(()=>parseQuestion(body));
});
test('provider blocked and empty answers become errors',()=>{
  assert.throws(()=>answerText({promptFeedback:{blockReason:'SAFETY'}}));
  assert.throws(()=>answerText({candidates:[{finishReason:'SAFETY',content:{parts:[{text:'blocked'}]}}]}));
  assert.throws(()=>answerText({candidates:[]}));
});
test('answer joins text and keeps escaped JSON under the frame limit',()=>{
  const text=answerText({candidates:[{content:{parts:[{text:'a'},{text:'b'}]}}]});assert.equal(text,'ab');
  const large=answerText({candidates:[{content:{parts:[{text:'\u0001'.repeat(12000)}]}}]});
  assert.ok(Buffer.byteLength(JSON.stringify({requestId,type:'answer',text:large}))<32768);
});
