import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync,sign } from 'node:crypto';
process.env.USER_POOL_ID='us-east-1_Test123';
process.env.CLIENT_ID='test-browser';
const {handler,verifier}=await import('../backend/authorizer.mjs');
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
verifier.cacheJwks({keys:[{...publicKey.export({format:'jwk'}),kid:'test-key',alg:'RS256',use:'sig'}]});
const base={iss:'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_Test123',sub:'test-user',client_id:'test-browser',token_use:'access',exp:Math.floor(Date.now()/1000)+300};
function jwt(changes={}) {
 const body=[Buffer.from(JSON.stringify({alg:'RS256',kid:'test-key'})).toString('base64url'),Buffer.from(JSON.stringify({...base,...changes})).toString('base64url')].join('.');
 return body+'.'+sign('RSA-SHA256',Buffer.from(body),privateKey).toString('base64url');
}
const event=token=>({methodArn:'arn:aws:execute-api:us-east-1:123456789012:test/prod/$connect',queryStringParameters:{access_token:token}});
test('authorizer verifies signature and returns route-scoped policy',async()=>{
 const result=await handler(event(jwt()));assert.equal(result.principalId,'test-user');assert.equal(result.policyDocument.Statement[0].Resource,event().methodArn);assert.equal(result.context.expiresAt,String(base.exp));
});
test('authorizer denies missing, malformed, expired, ID and wrong-client/pool tokens',async()=>{
 for(const token of [undefined,'invalid',jwt({exp:1}),jwt({token_use:'id',aud:'test-browser'}),jwt({client_id:'other'}),jwt({iss:'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_Other'})])await assert.rejects(handler(event(token)),/Unauthorized/);
 const valid=jwt();const parts=valid.split('.');parts[1]=Buffer.from(JSON.stringify({...base,sub:'forged'})).toString('base64url');await assert.rejects(handler(event(parts.join('.'))),/Unauthorized/);
});
