# Feira Digital Integrada

Marketplace web de feiras livres: o cliente monta uma sacola única com produtos de várias bancas, os feirantes separam, o Hub confere e embala, e a entrega é feita em casa no dia da feira.

## Como rodar

```bash
# o .env não vem no repositório: crie a partir do exemplo
copy .env.example .env      # Windows (no Linux/macOS: cp .env.example .env)
docker compose up --build
```

- Front: http://localhost:8080
- API: http://localhost:3000/api/saude
- Banco: porta 5432 (usuário e senha no `.env`)

Para apagar o banco e recriar com os dados de exemplo: `docker compose down -v`.

## Imagens no Docker Hub

- `kinh0erick/feira-backend:1.1`
- `kinh0erick/feira-frontend:1.1`

Para rodar sem construir o código: `docker compose pull` e depois `docker compose up`.

## Variáveis de ambiente (`.env`)

| Variável | Para que serve |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Conexão com o PostgreSQL (no Docker, o host é `db`) |
| `JWT_SECRET` | Segredo dos tokens de login. **Troque o valor do exemplo** |
| `JWT_EXPIRA` | Validade do token (ex.: `8h`) |
| `TAXA_ENTREGA` | Taxa única de entrega por pedido, em reais (ex.: `8.00`) |
| `COMISSAO_PERCENTUAL` | Comissão da plataforma sobre o subtotal de cada banca (ex.: `10`) |
| `PORTA` | Porta da API (padrão `3000`) |
| `FUSO_HORARIO` | Opcional. Fuso usado no prazo das feiras (padrão `America/Maceio`) |

## Usuários de teste (senha 123456)

| Perfil | E-mail |
| --- | --- |
| admin | admin@feira.com |
| cliente | cliente@feira.com |
| feirante | feirante1@feira.com, feirante2@feira.com |
| hub | hub@feira.com |
| entregador | entregador@feira.com |

## Fluxo do pedido

```text
aguardando_pagamento -> em_separacao -> no_hub -> embalado -> em_entrega -> entregue
          \                  \
           +------------------+--> cancelado (só antes do corte da feira)
```

1. **Cliente** monta a sacola e faz o checkout (`POST /api/pedidos`). O pedido vale para a próxima feira e só é aceito até o horário de corte do dia anterior; depois disso a API responde `409`.
2. **Cliente** paga (`POST /api/pedidos/:id/pagamento`, pagamento simulado) e o pedido vai para `em_separacao`.
3. **Feirante** separa os itens da sua banca, pode marcar itens como `em_falta` (o total é recalculado) e marca o subpedido como `separado`.
4. **Hub** confirma o recebimento de cada banca. Quando todas chegam, o pedido vai para `no_hub`; depois o Hub marca `embalado` e atribui um entregador (`em_entrega`).
5. **Entregador** confirma a entrega e o pedido fica `entregue`.

As mudanças de status passam todas por `atualizarStatusPedido` (módulo hub), que confere a ordem permitida e devolve `409` se estiver fora de ordem.

## Estrutura

```text
backend/src/modulos/auth       Luis Alberto   (pronto)  cadastro, login, perfis, endereços
backend/src/modulos/catalogo   Raoni          (pronto)  feiras, bancas, categorias, produtos
backend/src/modulos/pedidos    Vinícius       (pronto)  checkout, pagamento simulado, cancelamento, visão do feirante
backend/src/modulos/hub        Lucas Heitor   (pronto)  fila do Hub, embalagem, entregas
backend/src/utils/status.js    Lucas Heitor   (pronto)  status oficiais e transições
backend/src/utils/calculos.js  Vinícius       (pronto)  subtotal, comissão e total (em centavos)
backend/src/utils/prazoFeira.js Vinícius      (pronto)  prazo de corte no fuso da feira
database/init.sql              Artur          (pronto)  tabelas e dados de exemplo
frontend/                      Eduarda        (provisório)
docs/                          Eduarda        (diagramas UML, a fazer)
docker-compose.yml, Dockerfiles, README   Erick
```

Cada módulo segue o padrão `routes` -> `controller` -> `service`: as rotas definem quem pode acessar (JWT + perfil), o controller lê a requisição e o service guarda as regras de negócio e o SQL.

## Testes

- **Testes automatizados** (cálculos e prazo da feira), na pasta `backend`:

  ```bash
  npm install
  node --test
  ```

- **Testes da API**: use o arquivo `requests.http` com a extensão REST Client do VS Code. Rode primeiro os logins; os tokens são guardados sozinhos.

## Limitações conhecidas (MVP)

- O estoque é baixado no checkout, antes do pagamento, e não há expiração de pedidos em `aguardando_pagamento`: um pedido abandonado mantém o estoque reservado até ser cancelado.
- Quando um item é marcado como `em_falta`, o total do pedido é recalculado, mas o valor do pagamento já registrado não é ajustado (não há estorno parcial).
- O pagamento é simulado: sempre aprova.
- O feirante não tem listagem dos próprios produtos inativos ou sem estoque, e o admin não tem listagem de usuários.
- As listagens não têm paginação.
- O frontend é provisório.

## Fluxo de trabalho

1. Um branch por tarefa (`catalogo/listar-produtos`), nunca commit direto na `main`.
2. Pull request para a `main`, revisado por outra pessoa.
3. `git pull` na `main` antes de começar o dia.
4. Segredos só no `.env`, nunca no GitHub.
