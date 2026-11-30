# Casos de uso

O sistema tem cinco perfis de usuário. As consultas do catálogo (feiras, bancas, categorias e produtos) são públicas e não exigem login.

```mermaid
flowchart LR
  cliente(["Cliente"])
  feirante(["Feirante"])
  hub(["Hub"])
  entregador(["Entregador"])
  admin(["Admin"])

  subgraph sistema["Feira Digital Integrada"]
    direction TB
    uc1("Cadastrar-se e entrar")
    uc2("Gerenciar endereços")
    uc3("Consultar feiras, bancas e produtos")
    uc4("Fazer o pedido (checkout)")
    uc5("Pagar o pedido (simulado)")
    uc6("Acompanhar e cancelar o pedido")
    uc7("Gerenciar produtos da banca")
    uc8("Editar a história da banca")
    uc9("Separar o subpedido e marcar item em falta")
    uc10("Receber as bancas no Hub")
    uc11("Conferir e embalar o pedido")
    uc12("Atribuir o entregador")
    uc13("Consultar as entregas")
    uc14("Confirmar a entrega")
    uc15("Criar usuários internos")
    uc16("Criar feiras e bancas")
  end

  cliente --- uc1
  cliente --- uc2
  cliente --- uc3
  cliente --- uc4
  cliente --- uc5
  cliente --- uc6
  feirante --- uc7
  feirante --- uc8
  feirante --- uc9
  hub --- uc10
  hub --- uc11
  hub --- uc12
  entregador --- uc13
  entregador --- uc14
  admin --- uc15
  admin --- uc16
```

## Atores e rotas da API

| Ator | Caso de uso | Rotas |
| --- | --- | --- |
| Público | Consultar feiras, bancas, categorias e produtos | `GET /api/feiras`, `/api/feiras/:id/bancas`, `/api/bancas/:id`, `/api/categorias`, `/api/produtos` |
| Cliente | Cadastrar-se e entrar | `POST /api/auth/cadastro`, `POST /api/auth/login` |
| Cliente | Gerenciar endereços | `GET`, `POST` e `DELETE /api/enderecos` |
| Cliente | Fazer o pedido | `POST /api/pedidos` |
| Cliente | Pagar | `POST /api/pedidos/:id/pagamento` |
| Cliente | Acompanhar e cancelar | `GET /api/pedidos`, `GET /api/pedidos/:id`, `POST /api/pedidos/:id/cancelar` |
| Feirante | Gerenciar produtos | `POST`, `PUT` e `DELETE /api/produtos` |
| Feirante | Editar a história da banca | `PUT /api/bancas/:id` |
| Feirante | Separar o subpedido | `GET /api/feirante/subpedidos`, `PUT /api/subpedidos/:id/itens/:itemId`, `PUT /api/subpedidos/:id/separado` |
| Hub | Receber as bancas | `GET /api/hub/pedidos`, `PUT /api/hub/subpedidos/:id/recebido` |
| Hub | Conferir e embalar | `PUT /api/hub/pedidos/:id/embalado` |
| Hub | Atribuir o entregador | `GET /api/hub/entregadores`, `PUT /api/hub/pedidos/:id/entregador` |
| Entregador | Consultar e confirmar entregas | `GET /api/entregador/entregas`, `PUT /api/entregador/entregas/:id/entregue` |
| Admin | Criar usuários internos | `POST /api/usuarios` (feirante, hub ou entregador) |
| Admin | Criar feiras e bancas | `POST /api/feiras`, `POST /api/bancas` |
| Qualquer logado | Ver e atualizar o próprio perfil | `GET /api/auth/eu`, `PUT /api/usuarios/eu` |
| Todos | Testar se a API está no ar | `GET /api/saude` |

Todas as rotas protegidas devolvem `401` sem token e `403` com o perfil errado.
