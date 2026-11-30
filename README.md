# SIGTE Alexandria

Sistema acadêmico de gestão do transporte escolar, construído a partir das telas de referência. Projeto independente do Smartlab, sem dependências de execução no navegador.

## Executar

Requisito: Node.js 22 ou superior.

```sh
npm run dev
```

Acesse http://127.0.0.1:5180.

O acesso usa Amazon Cognito. Configure os identificadores públicos em `config.js` após implantar o backend. O login fica desabilitado enquanto essa configuração estiver vazia. A conta demonstrativa antiga não dá acesso à nova versão.

Veja [AVALIACOES-08-09.md](AVALIACOES-08-09.md) para implantação, configuração do Gemini e roteiro dos prints.

Veja [AVALIACAO-11.md](AVALIACAO-11.md) para o perfil com S3 e DynamoDB.

## Funcionalidades

- Login Cognito com PKCE, access token em memória e saída.
- Perfil autenticado com foto privada no S3 e dados persistidos no DynamoDB por GET/PUT /profile.
- Chat autenticado pelo Cognito, com agente Strands e Gemini na Lambda, histórico por conversa no DynamoDB e consulta ao relógio NTP.br pela API REST `POST /v1/chat`.
- Dashboard com indicadores calculados a partir dos cadastros, progresso das rotas e alertas de alocação.
- Alunos, motoristas, veículos e rotas: cadastro, edição, detalhes, exclusão confirmada e proteção de vínculos.
- Busca, filtros, paginação, estados vazios, exportação CSV dos resultados e cópia JSON.
- Validação de matrícula, CNH e placa duplicadas, telefone, campos obrigatórios, validade de CNH e capacidade.
- Bloqueio de veículo em manutenção, motorista indisponível e alocação duplicada no mesmo horário.
- Menu para celular, foco de teclado, campos identificados, mensagens de erro e diálogos com Escape.
- Notificações geradas a partir de alunos sem rota, lotação e CNHs vencidas ou próximas do vencimento.

## Arquitetura e limites

HTML, CSS e JavaScript em módulos ES. A navegação usa URLs com fragmentos (`#dashboard`, `#alunos` etc.), permitindo recarregar e compartilhar os endereços no Amplify sem regras de reescrita.

Os cadastros são fictícios e persistidos em `localStorage`, isolados por navegador e domínio. Não inserir dados pessoais reais. O chat usa backend AWS e autenticação Cognito; os cadastros de transporte continuam locais e não são compartilhados entre usuários. Não há rastreamento GPS. Os horários de rotas não incluem duração: a validação de conflitos cobre saídas no mesmo horário. Os tokens do login ficam em memória e um recarregamento exige nova autenticação; apenas o verificador temporário de PKCE é salvo em `sessionStorage` durante o redirecionamento.

Para uso operacional, substituir também a persistência local dos cadastros por API autenticada com autorização e banco compartilhado. O login Cognito protege o acesso ao chat, mas não transforma os cadastros locais em uma base de dados operacional.

## Verificar e compilar

```sh
npm test
npm run build
```

Antes dos testes, execute `npm ci --prefix backend`. O build gera `dist/`. Os testes verificam regras de negócio, integridade dos vínculos, mensagens do chat, limites de resposta, validação criptográfica de tokens e validação do perfil e da foto. A demonstração na AWS precisa ser validada separadamente.

## Agente Strands

O chat em `#chat` usa o endereço `ChatEndpoint` da stack `infra/agent-chat.yaml` na propriedade `chatApiUrl` de `config.js`. A stack usa o Cognito, a LabRole, o segredo Gemini e o bucket de artefatos do SIGTE. O ZIP da Lambda deve conter `agent-chat/handler.py`, `agent-chat/clock_tool.py` e as dependências de `agent-chat/requirements.txt` na raiz. Instale as dependências para Python 3.12 e Linux x86-64 no pacote da Lambda.

Cada sessão iniciada após o login envia um identificador de conversa nas requisições. A Lambda combina esse identificador com o `sub` validado no Cognito e reapresenta ao agente até oito interações recentes. Os registros expiram após 24 horas sem atividade. A ferramenta de horário consulta o mesmo serviço usado pelo [relógio NTP.br](https://relogio.ntp.br/horacerta/glight.php), usa Brasília por padrão e informa o fuso da resposta.

Com as dependências de `agent-chat/requirements.txt` instaladas, execute `python -m unittest discover -s agent-chat -p 'test_*.py'`. Para demonstrar no SIGTE, envie um nome fictício, depois pergunte qual nome você informou e que horas são agora no horário de Brasília. Compare com o relógio de referência no mesmo fuso.

## Publicação no AWS Amplify

Aplicação criada no Learner Lab, região `us-east-1`:

- Nome: `sigte-alexandria`
- App ID: `doe626c8qm0sc`
- Branch: `main`
- Endereço: https://main.doe626c8qm0sc.amplifyapp.com
- Domínio solicitado: `rubens.atchin.web.ufersa.dev.br`

Publicação manual: executar o build, compactar **os arquivos de dentro de `dist/`**, abrir a aplicação no Amplify e usar **Deploy updates** para enviar o ZIP. O pacote local `sigte-amplify.zip` contém `index.html` na raiz. Não enviar a pasta do projeto inteiro.

Publicação por Git: usar esta pasta como raiz de um repositório separado; `amplify.yml` executa os testes, compila e publica `dist/`. A hospedagem manual atual não acompanha automaticamente alterações locais.

A disponibilidade e o custo dos recursos AWS dependem das regras e do saldo do Learner Lab. Não armazenar chaves AWS em arquivos públicos ou no front-end.

Documentação oficial:

- https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html
- https://docs.aws.amazon.com/amplify/latest/userguide/to-add-a-custom-domain-managed-by-amazon-route-53.html

## Estrutura

- `index.html`: documento de entrada.
- `style.css`: identidade visual e layout responsivo.
- `app.js`: telas, navegação e interações.
- `model.js`: dados de exemplo, validação e regras de negócio.
- `server.js`: servidor local de desenvolvimento.
- `build.js`: empacotamento estático.
- `tests/model.test.js`: testes automatizados.
- `amplify.yml`: configuração para build pelo Amplify.
