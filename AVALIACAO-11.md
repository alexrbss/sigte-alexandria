# Avaliação 11 — Perfil com S3 e DynamoDB

## Recursos publicados

- Site: https://rubens.atchin.web.ufersa.dev.br/#profile
- HTTP API: https://fef7gzy676.execute-api.us-east-1.amazonaws.com
- Rotas autenticadas: GET /profile e PUT /profile.
- Bucket privado: rubens-profile-2026.2.
- Tabela: rubens-message-2026.2, chave de partição userId (sub do Cognito).
- Lambda: sigte-alexandria-profile, LabRole existente.
- Stack: sigte-alexandria-profile.

## Funcionamento

Meu perfil carrega os dados pela API e permite editar nome, e-mail de contato, telefone, cidade, cargo e foto. O e-mail de contato não altera a credencial de login. PUT /profile envia os campos e, quando selecionada, a imagem em base64. A Lambda valida os campos e a assinatura de arquivo, salva a imagem no S3 e grava o registro no DynamoDB. GET /profile retorna os dados e uma URL assinada da foto, válida por 15 minutos; Recarregar dados salvos renova essa URL.

O API Gateway valida o JWT do Cognito e exige o escopo openid. A Lambda aceita access token do app client configurado e obtém userId das claims verificadas, nunca do corpo enviado. O bucket bloqueia acesso público. A imagem deve ser PNG, JPEG ou WebP, com até 1 MB. Cada alteração de foto cria um novo objeto; fotos anteriores são preservadas. O frontend contém apenas configuração pública.

## Validação

23 testes locais passaram. O build e a importação do handler passaram. GET /profile sem autenticação retornou HTTP 401. CloudFormation concluiu a criação e o Amplify concluiu o job 3. Salvamento real confirmado em 22/11/2026 às 18:51 (Fortaleza): foto JPEG no S3 e cadastro no DynamoDB. Recarregar dados salvos recuperou os campos e a foto pela API. Prints do perfil, S3 e DynamoDB foram salvos; o print manual do perfil com a barra de endereço visível permanece pendente, pois a captura automática registra apenas a página.

## Evidências da atividade

1. Salvar uma foto diferente da foto da conta Google em Meu perfil.
2. No S3, abrir rubens-profile-2026.2 e o objeto em profiles/<userId>/.
3. No DynamoDB, explorar rubens-message-2026.2 e mostrar o registro contendo os dados e photoKey.
4. No site, clicar Recarregar dados salvos, confirmar os campos e a foto e capturar com o endereço rubens.atchin.web.ufersa.dev.br visível.

Não incluir access tokens, senhas ou URLs assinadas completas nas evidências.

## Arquivos

- profile.js: tela e chamadas autenticadas.
- backend/profile.mjs: persistência e leitura.
- backend/profile-validation.mjs: validação de campos e imagem.
- infra/profile.yaml: infraestrutura reproduzível.
- tests/profile.test.js: validação de campos, isolamento dos campos de identidade, tipo e limite de imagem.

A configuração também permite o endereço padrão do Amplify como contingência. O domínio solicitado permanece o principal; sua delegação DNS foi restaurada em 22/11/2026.

