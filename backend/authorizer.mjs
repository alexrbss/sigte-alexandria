import { CognitoJwtVerifier } from 'aws-jwt-verify';
export const verifier=CognitoJwtVerifier.create({userPoolId:process.env.USER_POOL_ID,tokenUse:'access',clientId:process.env.CLIENT_ID});
export async function handler(event) {
  try {
    const jwt=event.queryStringParameters?.access_token;
    if(!jwt || jwt.length>16384)throw new Error('Unauthorized');
    const claims=await verifier.verify(jwt);
    return {principalId:claims.sub,policyDocument:{Version:'2012-10-17',Statement:[{Action:'execute-api:Invoke',Effect:'Allow',Resource:event.methodArn}]},context:{sub:claims.sub,expiresAt:String(claims.exp)}};
  } catch {throw new Error('Unauthorized');}
}
