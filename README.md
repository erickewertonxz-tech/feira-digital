# Feira Digital Integrada

Marketplace web de feiras livres: o cliente monta uma sacola única com produtos de várias bancas, os feirantes separam, o Hub confere e embala, e a entrega é feita em casa no dia da feira.

## Como rodar

```bash
cp .env.example .env        # já existe um .env de exemplo; ajuste se precisar
docker compose up --build
```

- Front: http://localhost:8080
- API: http://localhost:3000/api/saude
- Banco: porta 5432 (usuário e senha no `.env`)

Para apagar o banco e recriar com os dados de exemplo: `docker compose down -v`.

## Usuários de teste (senha 123456)

| Perfil | E-mail |
| --- | --- |
| admin | admin@feira.com |
| cliente | cliente@feira.com |
| feirante | feirante1@feira.com, feirante2@feira.com |
| hub | hub@feira.com |
| entregador | entregador@feira.com |

## Estrutura

```text
backend/src/modulos/auth       Luis Alberto   (pronto)
backend/src/modulos/catalogo   Raoni          (TODO)
backend/src/modulos/pedidos    Vinícius       (TODO)
backend/src/modulos/hub        Lucas Heitor   (TODO)
backend/src/utils/status.js    Lucas Heitor   (pronto)
backend/src/utils/calculos.js  Vinícius       (TODO)
database/init.sql              Artur          (rascunho)
frontend/                      Eduarda        (provisório)
docs/                          Eduarda        (diagramas UML)
docker-compose.yml, Dockerfiles, README   Erick
```

Funções ainda não escritas respondem `501 ... ainda não implementado`. Procure por `TODO` e por `naoImplementado(` nos arquivos.

## Fluxo de trabalho

1. Um branch por tarefa (`catalogo/listar-produtos`), nunca commit direto na `main`.
2. Pull request para a `main`, revisado por outra pessoa.
3. `git pull` na `main` antes de começar o dia.
4. Segredos só no `.env`, nunca no GitHub.

## Testar a API

Use o arquivo `requests.http` com a extensão REST Client do VS Code.
