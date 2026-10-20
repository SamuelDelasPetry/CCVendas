# CCVendas

CRUD completo (Criar, Ler, Atualizar e Excluir) com **Node.js + Express + SQLite** e **HTML, CSS e JavaScript puro**. A entidade Item tem nome, descrição, quantidade e link opcional de imagem. A página principal apresenta um catálogo de itens fictícios. O painel de tratamento fica em `/admin`, com formulário e tabela. O visual é simples, em preto e vermelho.

## Estrutura

```text
backend/
├── src/
│   ├── config/database.js
│   ├── controllers/itemController.js
│   ├── models/itemModel.js
│   ├── routes/itemRoutes.js
│   └── app.js
├── server.js
├── package.json
└── package-lock.json
frontend/
├── css/styles.css
├── js/
│   ├── api.js
│   └── app.js
├── index.html
└── admin.html
tests/
└── regression.test.cjs
```

O arquivo `backend/database.sqlite` é criado automaticamente na primeira execução e não é versionado.

## Arquitetura em camadas

```mermaid
flowchart LR
  HTML[index.html / admin.html] --> UI[frontend/js/app.js]
  UI --> API[frontend/js/api.js]
  API -- HTTP + JSON --> APP[Express / src/app.js]
  SERVER[server.js] --> APP
  APP --> ROUTES[itemRoutes.js]
  ROUTES --> CTRL[itemController.js]
  CTRL --> MODEL[itemModel.js]
  MODEL --> DB[database.js]
  DB --> SQLITE[(database.sqlite)]
```

A interface captura os eventos e chama a camada de comunicação. O Express aplica os middlewares e encaminha a requisição às rotas. O controller valida a entrada por meio do model, chama a operação e decide o status HTTP. O model executa consultas SQL parametrizadas usando a conexão com SQLite. A resposta retorna ao frontend, que atualiza a tabela.

| Camada | Responsabilidade |
|---|---|
| `index.html`, `admin.html` e `styles.css` | Catálogo do cliente, painel de tratamento e aparência |
| `frontend/js/app.js` | DOM, formulário, cliques e mensagens |
| `frontend/js/api.js` | Único arquivo com Fetch; métodos HTTP e erros |
| `server.js` | Aguarda o banco e inicia o servidor |
| `src/app.js` | Express, CORS, JSON, logs e arquivos estáticos |
| `itemRoutes.js` | Mapeia endpoints e encaminha falhas assíncronas |
| `itemController.js` | Validação via model, respostas e status HTTP |
| `itemModel.js` | Regras da entidade e consultas SQL |
| `database.js` | Conexão SQLite e criação da tabela |

## Endpoints

| Método | Rota | Corpo | Sucesso | Erros |
|---|---|---|---|---|
| GET | `/api/itens` | — | 200 + lista | — |
| GET | `/api/itens/:id` | — | 200 + item | 400, 404 |
| POST | `/api/itens` | `{ nome, descricao, quantidade, imagem }` | 201 + item | 400 |
| PUT | `/api/itens/:id` | `{ nome, descricao, quantidade, imagem }` | 200 + item | 400, 404 |
| DELETE | `/api/itens/:id` | — | 204 sem corpo | 400, 404 |

Todos os erros seguem `{ "erro": "mensagem" }`. Falhas inesperadas retornam 500. IDs devem ser inteiros positivos. Nome obrigatório, com 2 a 100 caracteres após remover espaços nas pontas; descrição opcional, com até 500 caracteres; quantidade obrigatória, inteira, não negativa e representável com precisão pelo JavaScript. PUT substitui os campos do item; omitir a descrição a deixa vazia.

## Fluxo de cadastro

1. O usuário preenche o formulário e clica em **Cadastrar item**.
2. O `app.js` do frontend captura o submit e chama `api.criar(dados)`.
3. O `api.js` envia `POST /api/itens` com JSON.
4. O Express aplica CORS, registra a requisição e lê o JSON.
5. A rota chama o controller, que usa `Item.validar()` e responde 400 se a entrada for inválida.
6. O model executa INSERT e consulta o item criado no SQLite.
7. O controller responde 201 com o item.
8. O frontend limpa o formulário, recarrega a tabela e mostra **Item cadastrado**.

## Como rodar

Requisito: Node.js 18 ou superior e npm.

```bash
cd backend
npm install
npm start
```

Abra **http://localhost:3000** para o catálogo do cliente e **http://localhost:3000/admin** para cadastrar, editar e excluir itens. Não há link para o admin na página principal. O painel é demonstrativo, sem autenticação. O backend também serve o frontend. Para reiniciar automaticamente durante o desenvolvimento, use `npm run dev`.

O npm instala apenas Express, CORS e o driver SQLite. Não há framework de frontend ou etapa de build. O CORS permite também usar Live Server nas portas 5500 e 5501; a camada `api.js` aponta então para o backend na porta 3000.

## Testando a API sem o frontend

```bash
curl http://localhost:3000/api/itens
curl -X POST http://localhost:3000/api/itens -H 'Content-Type: application/json' \
  -d '{"nome":"Caneta azul","descricao":"Ponta fina","quantidade":10}'
curl -X PUT http://localhost:3000/api/itens/1 -H 'Content-Type: application/json' \
  -d '{"nome":"Caneta preta","quantidade":5}'
curl -X DELETE http://localhost:3000/api/itens/1
```

## Testes automatizados

Depois de instalar as dependências:

```bash
cd backend
npm test
```

Há testes de validação e de integração dos endpoints, incluindo status HTTP, CRUD, exclusão sem corpo e quantidade inválida. O teste de integração usa SQLite em memória e servidor em porta temporária; não modifica o banco da aplicação. Sem as dependências instaladas, os testes de banco e HTTP são omitidos. Em ambientes que bloqueiam portas locais, apenas o teste HTTP é omitido. Também é possível executar `node --test tests/regression.test.cjs` na raiz.

## Trocando o banco de dados

A conexão e o SQL ficam em `config/database.js` e `models/itemModel.js`. Para PostgreSQL, substitua o driver por `pg`, configure um Pool e adapte as consultas para parâmetros `$1`, `$2` etc. Para MongoDB, use `mongoose` e adapte as operações do model. Preserve os métodos, as promessas e o formato `{ id, nome, descricao, quantidade, imagem }` retornado ao controller. Rotas e frontend podem permanecer iguais; a validação numérica do ID em `itemRoutes.js` deve ser adaptada caso o novo banco utilize IDs textuais.

## Acessibilidade

- Campos com labels, limites de preenchimento e foco visível.
- Tabela com caption e cabeçalhos com scope.
- Mensagens em região aria-live.
- Botões com rótulos como **Editar Caneta azul** e **Excluir Caneta azul**.
- Foco retorna ao nome ao iniciar ou cancelar edição.

## Próximos passos sugeridos

1. Busca e paginação.
2. Configuração por arquivo `.env`.
3. Autenticação para rotas de escrita.

## Referências

[Express](https://expressjs.com/en/4x/api/) e [driver SQLite](https://github.com/TryGhost/node-sqlite3/wiki/API).

## Imagens dos produtos

No `/admin`, preencha **Link da imagem** com uma URL HTTP ou HTTPS direta para uma imagem. O campo é opcional e pode ser alterado ou apagado na edição. A imagem aparece no catálogo; se o link não carregar, o produto continua visível sem ela. Links ficam salvos no SQLite e não há upload de arquivos. Bancos existentes recebem automaticamente a coluna `imagem`, preservando os itens.
