# Fluxo do pedido

O status do pedido é a espinha do sistema. Todas as mudanças passam pela função `atualizarStatusPedido` (módulo `hub`), que confere a ordem permitida e devolve **409** se a transição estiver fora de ordem.

## Estados do pedido

```mermaid
stateDiagram-v2
  [*] --> aguardando_pagamento: checkout concluído
  aguardando_pagamento --> em_separacao: pagamento aprovado (cliente)
  aguardando_pagamento --> cancelado: cancelamento antes do corte
  em_separacao --> no_hub: Hub recebeu todas as bancas
  em_separacao --> cancelado: cancelamento antes do corte
  no_hub --> embalado: Hub conferiu e embalou
  embalado --> em_entrega: entregador atribuído
  em_entrega --> entregue: entregador confirmou
  entregue --> [*]
  cancelado --> [*]
```

Cada subpedido (a parte de uma banca) tem os seus próprios estados:

```mermaid
stateDiagram-v2
  [*] --> pendente: criado no checkout
  pendente --> separado: feirante separou os itens
  separado --> recebido_hub: Hub conferiu a banca
  recebido_hub --> [*]
```

Quando **todos** os subpedidos de um pedido chegam a `recebido_hub`, o pedido passa sozinho para `no_hub`.

## Diagrama de sequência

```mermaid
sequenceDiagram
  actor C as Cliente
  actor F as Feirante
  actor H as Hub
  actor E as Entregador
  participant API as API (Express)
  participant DB as PostgreSQL

  C->>API: POST /api/pedidos (endereço, feira e itens)
  API->>DB: transação: valida prazo e estoque, cria pedido, subpedidos e itens
  API-->>C: 201 pedido (aguardando_pagamento)

  C->>API: POST /api/pedidos/:id/pagamento
  API->>DB: grava o pagamento e muda o status
  API-->>C: 201 pedido (em_separacao)

  F->>API: PUT /api/subpedidos/:id/itens/:itemId (em_falta, se faltar)
  API->>DB: recalcula comissão e total do pedido
  F->>API: PUT /api/subpedidos/:id/separado
  API->>DB: subpedido vira separado

  H->>API: PUT /api/hub/subpedidos/:id/recebido (uma vez por banca)
  API->>DB: subpedido vira recebido_hub
  Note over API,DB: na última banca o pedido vira no_hub

  H->>API: PUT /api/hub/pedidos/:id/embalado
  API->>DB: pedido vira embalado
  H->>API: PUT /api/hub/pedidos/:id/entregador
  API->>DB: cria a entrega e o pedido vira em_entrega

  E->>API: PUT /api/entregador/entregas/:id/entregue
  API->>DB: entrega e pedido ficam entregue
  C->>API: GET /api/pedidos/:id
  API-->>C: status entregue
```

## Etapas do checkout

O checkout (`POST /api/pedidos`) roda **inteiro em uma transação**: se qualquer passo falhar, nada é gravado.

```mermaid
flowchart TD
  inicio(["POST /api/pedidos"]) --> v1{"Corpo válido?<br/>(itens, quantidades)"}
  v1 -- não --> e400["400"]
  v1 -- sim --> v2{"Endereço é do<br/>cliente e a feira existe?"}
  v2 -- não --> e404["404"]
  v2 -- sim --> v3{"Dentro do prazo?<br/>(corte do dia anterior)"}
  v3 -- não --> e409a["409 pedidos encerrados"]
  v3 -- sim --> v4["Trava os produtos<br/>FOR UPDATE"]
  v4 --> v5{"Produtos existem, estão<br/>ativos e são da feira?"}
  v5 -- não --> e4xx["404, 409 ou 400"]
  v5 -- sim --> v6{"Estoque suficiente?"}
  v6 -- não --> e409b["409 estoque insuficiente"]
  v6 -- sim --> g1["Agrupa os itens por banca"]
  g1 --> g2["Calcula subtotal e comissão<br/>de cada banca e o total<br/>(itens + taxa única)"]
  g2 --> g3["Grava pedido, subpedidos e itens<br/>copiando o preço unitário"]
  g3 --> g4["Desconta o estoque"]
  g4 --> ok(["COMMIT e 201"])
```

## Regras do cancelamento

- Só vale para pedidos em `aguardando_pagamento` ou `em_separacao`, e **antes do corte** da feira daquele pedido.
- Devolve o estoque dos itens que não faltaram e, se o pedido já estava pago, marca o pagamento como estornado.
- Depois de `no_hub`, cancelar devolve **409**.
