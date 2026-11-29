import { randomUUID } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { parseProfile } from './profile-validation.mjs';
const db=DynamoDBDocumentClient.from(new DynamoDBClient({}));
const s3=new S3Client({});
const TableName=process.env.PROFILES_TABLE, Bucket=process.env.PROFILE_BUCKET;
const reply=(statusCode,body)=>({statusCode,headers:{'content-type':'application/json','cache-control':'no-store'},body:JSON.stringify(body)});
async function view(item) {
  const {userId,name='',email='',phone='',city='',role='',updatedAt,photoKey}=item;
  const photoUrl=photoKey?await getSignedUrl(s3,new GetObjectCommand({Bucket,Key:photoKey}),{expiresIn:900}):null;
  return {userId,name,email,phone,city,role,updatedAt,photoUrl};
}
export async function handler(event) {
  const claims=event.requestContext?.authorizer?.jwt?.claims;
  if(!claims?.sub || claims.token_use!=='access' || claims.client_id!==process.env.CLIENT_ID || Number(claims.exp)<=Date.now()/1000) return reply(401,{message:'Entre novamente para continuar.'});
  const userId=claims.sub;
  const method=event.requestContext?.http?.method;
  if(!['GET','PUT'].includes(method))return reply(405,{message:'Método não permitido.'});
  try {
    const current=(await db.send(new GetCommand({TableName,Key:{userId},ConsistentRead:true}))).Item;
    if(method==='GET')return reply(200,await view(current || {userId}));
    const body=event.isBase64Encoded?Buffer.from(event.body || '','base64').toString('utf8'):event.body;
    let parsed;
    try {parsed=parseProfile(body);}catch(error){return reply(400,{message:error.message});}
    let photoKey=current?.photoKey;
    if(parsed.photo) {
      const photo=parsed.photo;
      photoKey=`profiles/${userId}/${randomUUID()}.${photo.extension}`;
      await s3.send(new PutObjectCommand({Bucket,Key:photoKey,Body:photo.bytes,ContentType:photo.contentType,ServerSideEncryption:'AES256'}));
    }
    const item={userId,...parsed.profile,updatedAt:new Date().toISOString(),...(photoKey?{photoKey}:{})};
    await db.send(new PutCommand({TableName,Item:item}));
    console.log(JSON.stringify({route:'PUT /profile',requestId:event.requestContext.requestId,result:'saved',hasPhoto:Boolean(photoKey)}));
    return reply(200,await view(item));
  }catch(error){
    console.error(JSON.stringify({route:`${method} /profile`,requestId:event.requestContext.requestId,errorType:error.name}));
    return reply(500,{message:'Não foi possível salvar ou carregar o perfil. Tente novamente.'});
  }
}
