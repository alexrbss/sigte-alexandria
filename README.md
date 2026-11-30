# SIGTE Alexandria

Projeto acadêmico de gestão do transporte escolar de Alexandria (RN). O sistema reúne um painel de operação, cadastros de alunos, motoristas, veículos e rotas, perfil autenticado e um agente de IA que lembra mensagens da conversa e consulta a hora atual no Brasil.

[Abrir o SIGTE Alexandria](https://rubens.atchin.web.ufersa.dev.br/) · [Endereço alternativo no Amplify](https://main.doe626c8qm0sc.amplifyapp.com/)

## O que o sistema faz

- **Transporte escolar.** Cadastros demonstrativos com busca, filtros e exportação. O sistema verifica duplicidades, vínculos, capacidade e disponibilidade antes de alocar veículos e motoristas.
- **Login e perfil.** O Amazon Cognito autentica o usuário via Authorization Code com PKCE. As rotas `GET /profile` e `PUT /profile` recuperam e salvam o perfil. O DynamoDB guarda os campos cadastrais e um bucket privado no S3 guarda a foto.
- **Chat com IA.** A tela **Chat com IA** envia perguntas para `POST /chat` no stage `v1` de uma API REST do API Gateway. A Lambda `sigte-alexandria-agent-chat` executa o agente Strands com Gemini. A API exige um token de acesso do Cognito com o escopo `openid`.

O frontend usa HTML, CSS e JavaScript e navega por fragmentos de URL como `#dashboard` e `#chat`. Os cadastros de transporte usam `localStorage` e ficam no navegador e no domínio em que foram criados. Use dados fictícios na demonstração.

## Demonstrar o agente Strands

1. Entre no [SIGTE](https://rubens.atchin.web.ufersa.dev.br/) com uma conta do Cognito e abra **Chat com IA**.
2. Envie `Meu codinome é Farol Azul. Diga só OK.`
3. Na mesma conversa, pergunte `Qual é meu codinome e que horas são agora em Brasília? Inclua os segundos e cite o NTP.br.`
4. Confira se o agente recupera **Farol Azul** e retorna a hora de Brasília no momento do teste. Use o mesmo fuso ao comparar com o [relógio de referência do NTP.br](https://relogio.ntp.br/horacerta/glight.php).

A Lambda carrega até oito pares de pergunta e resposta do DynamoDB a cada solicitação. O histórico fica separado pelo `sub` autenticado no Cognito e pelo identificador da conversa. Após 24 horas de inatividade, a Lambda deixa de usar esse histórico. Um novo login na interface inicia outra conversa. Para consultar a hora, a ferramenta `consultar_hora_brasil` usa o mesmo serviço que alimenta o relógio de referência e converte a resposta para o fuso solicitado. O padrão é o horário de Brasília.

Para registrar a entrega, capture as duas perguntas e a resposta final na tela do SIGTE. No API Gateway, **Stages** mostra `POST /chat` no stage `v1` e **Resources → Integration request** mostra o vínculo com a Lambda.

## Rodar e testar localmente

Com Node.js 22 ou superior, inicie o servidor na raiz do projeto.

```sh
npm run dev
```

O servidor abre em `http://127.0.0.1:5180`. A configuração padrão em [`config.js`](config.js) usa os callbacks HTTPS do site. Para testar o fluxo autenticado com essa configuração, use um dos endereços publicados.

Os comandos abaixo verificam o código JavaScript e geram os arquivos estáticos em `dist/`.

```sh
npm ci --prefix backend
npm test
npm run build
```

Use Python 3.12 para testar o histórico, a autenticação do handler e a ferramenta de horário do agente.

```sh
python3.12 -m venv work/strands-venv
work/strands-venv/bin/python -m pip install -r agent-chat/requirements.txt
work/strands-venv/bin/python -m unittest discover -s agent-chat -p 'test_*.py'
```

Os testes Python simulam o armazenamento, o modelo e o serviço de horário. O roteiro de demonstração no site publicado verifica a integração com os serviços reais.

## Publicação na AWS

O ambiente do projeto usa o AWS Academy Learner Lab em `us-east-1`. O frontend e o backend são publicados separadamente.

### Backend do agente

1. Monte um ZIP com `handler.py`, `clock_tool.py` e as dependências de [`agent-chat/requirements.txt`](agent-chat/requirements.txt) na raiz. Use dependências compatíveis com Python 3.12 e Linux x86-64 da Lambda.
2. Envie o ZIP ao bucket de artefatos. Use uma nova chave de objeto para cada versão do pacote.
3. Implante ou atualize a stack `sigte-alexandria-agent-chat` com [`infra/agent-chat.yaml`](infra/agent-chat.yaml). Informe o bucket e a chave do pacote (`CodeBucket`, `CodeKey`), os identificadores do Cognito (`UserPoolId`, `ClientId`), o ARN do segredo (`GeminiSecretArn`), o modelo (`GeminiModel`) e o ARN da role de execução (`ExecutionRoleArn`). O parâmetro `FrontendOrigin` define o domínio principal permitido pelo CORS.
4. Use a saída `ChatEndpoint` da stack como `chatApiUrl` em [`config.js`](config.js) e valide o chat pelo site após publicar o frontend.

A chave do Gemini fica no Secrets Manager. A Lambda recebe o ARN do segredo e lê seu valor em execução.

### Frontend no Amplify Hosting

O app `sigte-alexandria` (`doe626c8qm0sc`) usa a branch de hospedagem `main` com publicação manual. Gere o build e compacte o conteúdo de `dist/` com `index.html` na raiz do ZIP.

```sh
npm run build
(cd dist && zip -r ../sigte-amplify.zip .)
```

Envie o ZIP por **Deploy updates** no Amplify. O push para o GitHub atualiza o código-fonte. O ZIP enviado ao Amplify atualiza o site publicado.

## Arquivos e etapas anteriores

- [`app.js`](app.js), [`model.js`](model.js) e [`style.css`](style.css) — telas, regras de negócio e estilos.
- [`auth.js`](auth.js), [`profile.js`](profile.js) e [`chat.js`](chat.js) — login, perfil e integração do chat REST no navegador.
- [`agent-chat/`](agent-chat/) — agente Strands, ferramenta de horário, dependências e testes Python.
- [`infra/`](infra/) — templates AWS para o agente, o perfil e os recursos das etapas anteriores.
- [Avaliação 11](AVALIACAO-11.md) — perfil com S3 e DynamoDB.
- [Avaliações 08 e 09](AVALIACOES-08-09.md) — histórico do login e do chat via WebSocket. A tela atual usa a API REST descrita neste README.
