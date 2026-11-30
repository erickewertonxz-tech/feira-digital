# Banco de dados

PostgreSQL 16. As tabelas e os dados de exemplo são criados pelo script [`database/init.sql`](../database/init.sql), que roda automaticamente na primeira vez que o container `db` é criado.

## Modelo entidade-relacionamento

```mermaid
erDiagram
  USUARIO ||--o{ ENDERECO : "possui"
  USUARIO ||--o{ BANCA : "é dono (feirante)"
  FEIRA ||--o{ BANCA : "reúne"
  BANCA ||--o{ PRODUTO : "vende"
  CATEGORIA ||--o{ PRODUTO : "classifica"
  USUARIO ||--o{ PEDIDO : "faz (cliente)"
  ENDERECO ||--o{ PEDIDO : "recebe a entrega"
  FEIRA ||--o{ PEDIDO : "vale para"
  PEDIDO ||--|{ SUBPEDIDO : "dividido por banca"
  BANCA ||--o{ SUBPEDIDO : "separa"
  SUBPEDIDO ||--|{ ITEM_PEDIDO : "contém"
  PRODUTO ||--o{ ITEM_PEDIDO : "é comprado em"
  PEDIDO ||--o| PAGAMENTO : "é pago por"
  PEDIDO ||--o| ENTREGA : "é levado por"
  USUARIO ||--o{ ENTREGA : "faz (entregador)"

  USUARIO {
    int id PK
    string nome
    string email UK
    string senha_hash
    string telefone
    string perfil "cliente, feirante, hub, entregador ou admin"
  }
  ENDERECO {
    int id PK
    int usuario_id FK
    string rua
    string numero
    string bairro
    string cidade
    string complemento
  }
  FEIRA {
    int id PK
    string nome
    string local
    int dia_semana "0 = domingo até 6 = sábado"
    time horario_corte "limite no dia anterior à feira"
  }
  BANCA {
    int id PK
    int feira_id FK
    int feirante_id FK
    string nome
    string historia "storytelling da banca"
    string origem
  }
  CATEGORIA {
    int id PK
    string nome UK
  }
  PRODUTO {
    int id PK
    int banca_id FK
    int categoria_id FK
    string nome
    decimal preco
    string unidade
    int estoque
    boolean ativo
  }
  PEDIDO {
    int id PK
    int cliente_id FK
    int endereco_id FK
    int feira_id FK
    date data_feira
    string status
    decimal taxa_entrega
    decimal total
    timestamp criado_em
  }
  SUBPEDIDO {
    int id PK
    int pedido_id FK
    int banca_id FK
    string status "pendente, separado ou recebido_hub"
    decimal comissao
  }
  ITEM_PEDIDO {
    int id PK
    int subpedido_id FK
    int produto_id FK
    int quantidade
    decimal preco_unitario "copiado do produto na compra"
    string status "ok ou em_falta"
  }
  PAGAMENTO {
    int id PK
    int pedido_id FK
    string metodo "pix, cartao ou dinheiro"
    decimal valor
    string status
    timestamp pago_em
  }
  ENTREGA {
    int id PK
    int pedido_id FK
    int entregador_id FK
    string status
    timestamp saida_em
    timestamp entregue_em
  }
```

## Como ler o modelo

- **Usuário** é uma única tabela para todos os perfis. Um feirante é dono de bancas, um cliente faz pedidos e um entregador faz entregas.
- **Pedido → Subpedido → Item**: o pedido do cliente é dividido em um subpedido por banca, e cada subpedido tem os itens daquela banca. Assim cada feirante enxerga só o que é seu.
- **Pagamento e Entrega** têm no máximo um registro por pedido (`pedido_id` é único).
- **`preco_unitario`** fica no item para registrar o valor no momento da compra.

## Valores de status

| Campo | Valores permitidos |
| --- | --- |
| `pedido.status` | `aguardando_pagamento`, `em_separacao`, `no_hub`, `embalado`, `em_entrega`, `entregue`, `cancelado` |
| `subpedido.status` | `pendente`, `separado`, `recebido_hub` |
| `item_pedido.status` | `ok`, `em_falta` |
| `usuario.perfil` | `cliente`, `feirante`, `hub`, `entregador`, `admin` |

A ordem permitida entre os status do pedido está em [fluxo-do-pedido.md](fluxo-do-pedido.md).

## Dados de exemplo

O `init.sql` cria uma feira, duas bancas com produtos, três categorias, um endereço e um usuário de cada perfil (senha `123456`): `admin@feira.com`, `cliente@feira.com`, `feirante1@feira.com`, `feirante2@feira.com`, `hub@feira.com` e `entregador@feira.com`.
