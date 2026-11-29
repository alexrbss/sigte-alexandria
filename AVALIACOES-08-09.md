# Avaliações 08 e 09 - SIGTE Alexandria

## Fluxo implementado

Login Cognito (Authorization Code com PKCE) → access token em memória → WebSocket autenticado em `$connect` → pergunta sem campo `action` na rota `$default` → Lambda → Gemini → `PostToConnection` → resposta no chat.

O frontend mantém as telas de alunos, motoristas, veículos e rotas. Os cadastros continuam sendo dados acadêmicos locais no navegador, como na versão anterior. O login demonstrativo não autentica o chat.

## Executar e testar

```sh
npm ci --prefix backend
npm test
npm run build
npm run dev
```

O servidor abre em `http://127.0.0.1:5180`. Para testar login local, a URL precisa estar entre os callbacks permitidos do Cognito e em `config.js`. O pacote estático `dist/` não contém código do backend ou segredos.

## Configuração pública

`config.js` recebe somente `cognitoDomain`, `clientId`, `redirectUri` e `wsUrl`, depois da criação dos recursos. O callback deve corresponder exatamente ao configurado no app client, incluindo a barra final.

## Backend e implantação

`infra/template.yaml` cria User Pool/app client público, domínio de login, duas Lambdas (authorizer e processamento), API WebSocket, rotas `$connect`, `$disconnect` e `$default`, estágio `prod`, tabela de conexões e segredo Gemini. Reutiliza a LabRole existente. O authorizer verifica assinatura RS256, issuer, expiração, `token_use=access` e `client_id` usando `aws-jwt-verify`.

A conexão armazena `connectionId`, `sub` e expiração em DynamoDB. Cada mensagem verifica a expiração explicitamente; TTL serve apenas para limpeza. A chamada Gemini tem timeout de 18 segundos e a resposta é limitada para caber em um frame. O cliente não reenvia perguntas automaticamente.

Instalar dependências do backend com o lockfile, compactar o conteúdo de `backend/` em `backend.zip` e colocar junto de `infra/deploy.sh` e `infra/template.yaml`. No CloudShell do laboratório:

```sh
FRONTEND_URL='https://rubens.atchin.web.ufersa.dev.br/' GEMINI_MODEL='gemini-3.1-flash-lite' bash deploy.sh
```

`infra/domain.yaml` cria certificado regional ACM, validação DNS, domínio API Gateway e alias Route 53. Usar `api.rubens.atchin.web.ufersa.dev.br` com o ApiId retornado e a zona já verificada. O callback da Lambda usa o endpoint padrão HTTPS com `/prod`; o frontend usa o domínio WSS personalizado na raiz.

A chave deve ser armazenada como texto simples no segredo `sigte-alexandria-gemini`, nunca no frontend, Git, chat ou prints. `GEMINI_MODEL` precisa ser confirmado com a chave real. A conta Cognito de apresentação é criada pelo administrador; a senha é definida pelo usuário.

O frontend é publicado manualmente no Amplify, app `doe626c8qm0sc`, branch `main`, enviando um ZIP com o conteúdo de `dist/` na raiz. O projeto não possui um repositório remoto vinculado.

## Prints da atividade

1. DevTools → Network → WS: handshake 101 no domínio `api.rubens.atchin.web.ufersa.dev.br`; ocultar todo o valor de `access_token` antes de capturar.
2. Messages: pergunta enviada e resposta `type: answer`, com o mesmo `requestId`.
3. CloudWatch `/aws/lambda/sigte-alexandria-chat`: registro com `routeKey: $default`, mesmo `requestId`, `connectionId` e `result: answer`.
4. Interface com a pergunta e resposta reais e endereço `rubens.atchin.web.ufersa.dev.br` visível.
5. API Gateway: rotas e mapeamento do domínio, se solicitado.

Não usar resposta simulada como evidência. Os 20 testes locais verificam regras existentes, validação de mensagens, limites de resposta e tokens ausente, inválido, expirado, ID token, client/pool incorretos e assinatura adulterada. Eles não substituem a demonstração ponta a ponta na AWS.

## Referências

- https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-websocket-api-lambda-auth.html
- https://docs.aws.amazon.com/cognito/latest/developerguide/authorization-endpoint.html
- https://docs.aws.amazon.com/cognito/latest/developerguide/token-endpoint.html
- https://ai.google.dev/api

