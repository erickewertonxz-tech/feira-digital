# Arquitetura

A Feira Digital Integrada é um marketplace de feiras livres: o cliente monta uma **sacola única** com produtos de várias bancas, os feirantes separam, o Hub confere e embala, e um entregador leva à casa do cliente no dia da feira.

O sistema tem três partes, cada uma em um container Docker:

- **frontend**: a interface web (servida por Nginx), que também funciona no celular;
- **backend**: uma API REST em Node.js (Express) que guarda as regras do marketplace;
- **db**: um banco PostgreSQL com os dados.

## Containers

```mermaid
flowchart LR
  usuario["Navegador<br/>(computador ou celular)"]
  subgraph compose["docker compose (rede feira-digital_default)"]
    front["frontend<br/>Nginx<br/>porta 8080"]
    back["backend<br/>Node 20 + Express<br/>porta 3000"]
    db[("db<br/>PostgreSQL 16<br/>porta 5432")]
    volume[("volume pgdata")]
  end
  init["database/init.sql<br/>tabelas + dados de exemplo"]

  usuario -->|"HTTP"| front
  front -->|"/api/* (proxy)"| back
  back -->|"SQL (biblioteca pg)"| db
  db --- volume
  init -.->|"roda só na primeira criação do banco"| db
```

- O **Nginx** serve o front e repassa tudo que começa com `/api/` para o backend.
- O backend fala com o banco pelo nome `db` (nome do container), e só sobe depois que o banco estiver saudável (`healthcheck`).
- O volume `pgdata` guarda os dados. Para recriar o banco do zero com os dados de exemplo: `docker compose down -v`.
- As imagens `kinh0erick/feira-backend` e `kinh0erick/feira-frontend` estão publicadas no Docker Hub.

## Camadas do back-end

Cada módulo (auth, catálogo, pedidos, hub) tem a mesma estrutura de três arquivos, e cada um tem um papel fixo:

```mermaid
flowchart LR
  req["Requisição<br/>HTTP + JSON"] --> app["app.js<br/>CORS e JSON"]
  app --> routes["routes<br/>URL, método e<br/>middlewares"]
  routes --> mw["middlewares<br/>auth (JWT) e<br/>perfil"]
  mw --> controller["controller<br/>lê a requisição e<br/>devolve a resposta"]
  controller --> service["service<br/>regras de negócio<br/>e SQL"]
  service --> pg[("PostgreSQL")]
  service -. "erro" .-> erros["middleware erros<br/>responde erro + status"]
```

| Arquivo | Papel | Acessa o banco? |
| --- | --- | --- |
| `*.routes.js` | Define a URL, o método HTTP e quem pode chamar (login e perfil) | Não |
| `*.controller.js` | Lê a requisição, chama o service e devolve a resposta | Não |
| `*.service.js` | Regras de negócio e consultas SQL | Sim |

Essa separação deixa cada pessoa mexer só no seu módulo e mantém as regras de negócio fora dos controllers.

### Módulos

| Módulo | Responsabilidade | Responsável |
| --- | --- | --- |
| `auth` | Cadastro, login (JWT), perfis, endereços e criação de usuários pelo admin | Luis Alberto |
| `catalogo` | Feiras, bancas, categorias e produtos | Raoni |
| `pedidos` | Checkout, pagamento simulado, cancelamento e visão do feirante | Vinícius |
| `hub` | Status do pedido, fila do Hub, recebimento por banca, embalagem e entregas | Lucas Heitor |
| `utils` | Status oficiais e transições, cálculos em centavos, prazo de corte da feira | Lucas Heitor e Vinícius |
| Infraestrutura | Docker, Compose, GitHub e Docker Hub | Erick |
| `database` | Tabelas e dados de exemplo (`init.sql`) | Artur |

## Autenticação

O login devolve um token **JWT**, que o cliente envia em todas as chamadas no cabeçalho `Authorization: Bearer <token>`. As senhas são guardadas com **bcrypt**. Cada rota protegida confere o login (401 se faltar ou estiver inválido) e o perfil (403 se for o perfil errado).

```mermaid
sequenceDiagram
  actor U as Usuário
  participant API as API (Express)
  participant DB as PostgreSQL

  U->>API: POST /api/auth/login (e-mail e senha)
  API->>DB: busca o usuário pelo e-mail
  DB-->>API: usuário e hash da senha
  API->>API: confere a senha (bcrypt) e assina o JWT
  API-->>U: 200 com o token e os dados do usuário

  U->>API: GET /api/pedidos com Authorization: Bearer token
  API->>API: middleware auth valida o token (401 se inválido)
  API->>API: middleware perfil confere o perfil (403 se errado)
  API->>DB: consulta apenas os dados do próprio usuário
  API-->>U: 200 com a resposta
```

Perfis: `cliente`, `feirante`, `hub`, `entregador` e `admin`.

## Decisões técnicas

| Tema | Decisão | Por quê |
| --- | --- | --- |
| API | REST em JSON, prefixo `/api` | Simples de testar e de consumir pelo front web ou pelo celular |
| Banco | PostgreSQL 16 com a biblioteca `pg` e SQL escrito à mão | Fácil de explicar; SQL sempre com parâmetros (`$1`, `$2`), nunca concatenando texto, para evitar SQL injection |
| Checkout | Uma transação | Se um item falhar, nada é gravado; produtos são travados (`FOR UPDATE`) para dois pedidos não venderem o mesmo estoque |
| Dinheiro | Cálculos em centavos (inteiros) | Evita erros de ponto flutuante (como `0.1 + 0.2`) |
| Preço | `preco_unitario` copiado para o item no momento da compra | Mudanças futuras de preço não alteram pedidos antigos |
| Status do pedido | Todas as mudanças passam por `atualizarStatusPedido` (módulo hub) | Um único lugar confere a ordem permitida e devolve 409 se estiver fora de ordem |
| Prazo | Pedido aceito até o horário de corte do dia anterior à feira, no fuso da feira | Dá tempo de os feirantes separarem os produtos |
| Taxa e comissão | Variáveis de ambiente (`TAXA_ENTREGA`, `COMISSAO_PERCENTUAL`) | Não ficam fixas no código |
| Pagamento | Simulado: aprova e grava o registro | Sem gateway externo no escopo do projeto |
| Segredos | Só no `.env`, fora do GitHub | O repositório traz apenas o `.env.example` |
| Entrega | Imagens no Docker Hub e `docker-compose.yml` na raiz | Qualquer pessoa sobe tudo com `docker compose up` |

## Regras de negócio principais

- O pedido é dividido em **um subpedido por banca**, e cada banca vê e altera só o seu.
- A **taxa de entrega é única** por pedido, e a **comissão é calculada por subpedido** sobre os itens.
- Item marcado `em_falta` sai do total, e o pedido é recalculado.
- O estoque é descontado no checkout e devolvido se o pedido for cancelado (itens em falta não voltam).
- O cancelamento só vale antes do corte da feira.
- Cliente só vê os próprios pedidos, feirante só a própria banca e entregador só as próprias entregas.
