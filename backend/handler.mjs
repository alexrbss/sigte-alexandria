import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient,PutCommand,GetCommand,DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { ApiGatewayManagementApiClient,PostToConnectionCommand,DeleteConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi';
import { SecretsManagerClient,GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { parseQuestion,answerText } from './logic.mjs';
const db=DynamoDBDocumentClient.from(new DynamoDBClient({}));
const management=new ApiGatewayManagementApiClient({endpoint:process.env.WS_MANAGEMENT_ENDPOINT,maxAttempts:2});
const secrets=new SecretsManagerClient({});
const TableName=process.env.CONNECTIONS_TABLE;
let secret;
async function apiKey() {
  if(process.env.GEMINI_API_KEY)return process.env.GEMINI_API_KEY;
  if(!secret || secret.until<Date.now()) {
    const result=await secrets.send(new GetSecretValueCommand({SecretId:process.env.GEMINI_SECRET_ARN}));
    const value=result.SecretString?.trim();
    if(!value)throw new Error('Configuração do serviço indisponível.');
    secret={value,until:Date.now()+300000};
  }
  return secret.value;
}
async function remove(connectionId){await db.send(new DeleteCommand({TableName,Key:{connectionId}}));}
async function post(connectionId,payload) {
  try{await management.send(new PostToConnectionCommand({ConnectionId:connectionId,Data:Buffer.from(JSON.stringify(payload))}));return true;}
  catch(error){if(error.name==='GoneException'){await remove(connectionId);return false;}throw error;}
}
export async function handler(event) {
  const started=Date.now();
  const {connectionId,routeKey}=event.requestContext || {};
  if(!connectionId)return {statusCode:400};
  let requestId=null,result='error';
  try {
    if(routeKey==='$connect') {
      const auth=event.requestContext.authorizer;
      const expiresAt=Number(auth?.expiresAt);
      if(!auth?.sub || !Number.isFinite(expiresAt) || expiresAt<=Date.now()/1000)return {statusCode:401};
      await db.send(new PutCommand({TableName,Item:{connectionId,sub:auth.sub,expiresAt}}));
      result='connected';return {statusCode:200};
    }
    if(routeKey==='$disconnect'){await remove(connectionId);result='disconnected';return {statusCode:200};}
    const record=await db.send(new GetCommand({TableName,Key:{connectionId},ConsistentRead:true}));
    if(!record.Item || record.Item.expiresAt<=Date.now()/1000){
      await remove(connectionId);
      try{await management.send(new DeleteConnectionCommand({ConnectionId:connectionId}));}catch(error){if(error.name!=='GoneException')throw error;}
      result='expired';return {statusCode:401};
    }
    let input;
    try {input=parseQuestion(event.body);requestId=input.requestId;}
    catch(error){
      try {const value=JSON.parse(event.body);if(typeof value?.requestId==='string' && /^[0-9a-f-]{36}$/i.test(value.requestId))requestId=value.requestId;}catch{}
      await post(connectionId,{requestId,type:'error',message:error.message});result='invalid';return {statusCode:200};
    }
    let payload;
    try {
      const key=await apiKey();
      const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(process.env.GEMINI_MODEL)}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:input.question}]}],generationConfig:{maxOutputTokens:1024}}),signal:AbortSignal.timeout(18000)});
      if(!response.ok)throw new Error(response.status===429?'O serviço está ocupado. Aguarde um pouco e tente novamente.':'O assistente está temporariamente indisponível. Tente novamente.');
      payload={requestId,type:'answer',text:answerText(await response.json())};
    } catch(error){
      const safe=/^(O serviço|O assistente|Não foi possível responder|O serviço não retornou)/.test(error.message);
      payload={requestId,type:'error',message:safe?error.message:'Não foi possível obter a resposta agora. Tente novamente mais tarde.'};
    }
    // Check the session again after the external request, before sending the answer.
    if(record.Item.expiresAt<=Date.now()/1000){await remove(connectionId);try{await management.send(new DeleteConnectionCommand({ConnectionId:connectionId}));}catch{}result='expired';return {statusCode:401};}
    const sent=await post(connectionId,payload);result=sent?payload.type:'gone';
    return {statusCode:200};
  } catch(error){
    // Never log the event, tokens, provider body, keys, or question text.
    result=error.name==='AccessDeniedException'?'access_denied':'internal_error';
    return {statusCode:500};
  } finally {console.log(JSON.stringify({routeKey,requestId,connectionId,result,durationMs:Date.now()-started}));}
}
