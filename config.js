// Public browser configuration only. Never put a Gemini key here.
export const config = Object.freeze({
  cognitoDomain: "https://sigte-259689052162.auth.us-east-1.amazoncognito.com",
  clientId: "331htecibia8s7is6m06ukmrjf",
  redirectUri: globalThis.location?.origin === "https://main.doe626c8qm0sc.amplifyapp.com" ? "https://main.doe626c8qm0sc.amplifyapp.com/" : "https://rubens.atchin.web.ufersa.dev.br/",
  profileApiUrl: "https://fef7gzy676.execute-api.us-east-1.amazonaws.com",
  chatApiUrl: "https://n35wso5fb4.execute-api.us-east-1.amazonaws.com/v1/chat",
});


