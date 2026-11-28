-- RASCUNHO do Artur: ajuste nomes e campos conforme o DER final.
-- Roda automaticamente na primeira criação do banco. Para rodar de novo: docker compose down -v

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gera hash bcrypt compatível com o bcryptjs do back

CREATE TABLE usuario (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  senha_hash VARCHAR(100) NOT NULL,
  telefone VARCHAR(20),
  perfil VARCHAR(20) NOT NULL CHECK (perfil IN ('cliente','feirante','hub','entregador','admin'))
);

CREATE TABLE endereco (
  id SERIAL PRIMARY KEY,
  usuario_id INT NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  rua VARCHAR(160) NOT NULL,
  numero VARCHAR(20) NOT NULL,
  bairro VARCHAR(80) NOT NULL,
  cidade VARCHAR(80) NOT NULL,
  complemento VARCHAR(120)
);

CREATE TABLE feira (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  local VARCHAR(160) NOT NULL,
  dia_semana SMALLINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6), -- 0 = domingo
  horario_corte TIME NOT NULL -- hora limite para pedidos no dia anterior à feira (regra a definir pelo Vinícius)
);

CREATE TABLE banca (
  id SERIAL PRIMARY KEY,
  feira_id INT NOT NULL REFERENCES feira(id),
  feirante_id INT NOT NULL REFERENCES usuario(id),
  nome VARCHAR(120) NOT NULL,
  historia TEXT,
  origem VARCHAR(160)
);

CREATE TABLE categoria (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE produto (
  id SERIAL PRIMARY KEY,
  banca_id INT NOT NULL REFERENCES banca(id),
  categoria_id INT NOT NULL REFERENCES categoria(id),
  nome VARCHAR(120) NOT NULL,
  preco NUMERIC(10,2) NOT NULL CHECK (preco >= 0),
  unidade VARCHAR(20) NOT NULL,
  estoque INT NOT NULL DEFAULT 0 CHECK (estoque >= 0),
  ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE pedido (
  id SERIAL PRIMARY KEY,
  cliente_id INT NOT NULL REFERENCES usuario(id),
  endereco_id INT NOT NULL REFERENCES endereco(id),
  feira_id INT NOT NULL REFERENCES feira(id),
  data_feira DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'aguardando_pagamento'
    CHECK (status IN ('aguardando_pagamento','em_separacao','no_hub','embalado','em_entrega','entregue','cancelado')),
  taxa_entrega NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE subpedido (
  id SERIAL PRIMARY KEY,
  pedido_id INT NOT NULL REFERENCES pedido(id) ON DELETE CASCADE,
  banca_id INT NOT NULL REFERENCES banca(id),
  status VARCHAR(20) NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','separado','recebido_hub')),
  comissao NUMERIC(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE item_pedido (
  id SERIAL PRIMARY KEY,
  subpedido_id INT NOT NULL REFERENCES subpedido(id) ON DELETE CASCADE,
  produto_id INT NOT NULL REFERENCES produto(id),
  quantidade INT NOT NULL CHECK (quantidade > 0),
  preco_unitario NUMERIC(10,2) NOT NULL, -- copiado do produto no momento da compra
  status VARCHAR(10) NOT NULL DEFAULT 'ok' CHECK (status IN ('ok','em_falta'))
);

CREATE TABLE pagamento (
  id SERIAL PRIMARY KEY,
  pedido_id INT NOT NULL UNIQUE REFERENCES pedido(id),
  metodo VARCHAR(20) NOT NULL CHECK (metodo IN ('pix','cartao','dinheiro')),
  valor NUMERIC(10,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'aprovado',
  pago_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE entrega (
  id SERIAL PRIMARY KEY,
  pedido_id INT NOT NULL UNIQUE REFERENCES pedido(id),
  entregador_id INT NOT NULL REFERENCES usuario(id),
  status VARCHAR(20) NOT NULL DEFAULT 'em_entrega',
  saida_em TIMESTAMP,
  entregue_em TIMESTAMP
);

-- ===== Dados de exemplo (senha de todos os usuários: 123456) =====
INSERT INTO usuario (nome, email, senha_hash, telefone, perfil) VALUES
  ('Admin',        'admin@feira.com',      crypt('123456', gen_salt('bf')), NULL, 'admin'),
  ('Cliente Teste','cliente@feira.com',    crypt('123456', gen_salt('bf')), '82999990001', 'cliente'),
  ('Seu Zé',       'feirante1@feira.com',  crypt('123456', gen_salt('bf')), '82999990002', 'feirante'),
  ('Dona Maria',   'feirante2@feira.com',  crypt('123456', gen_salt('bf')), '82999990003', 'feirante'),
  ('Equipe Hub',   'hub@feira.com',        crypt('123456', gen_salt('bf')), '82999990004', 'hub'),
  ('Carlos Moto',  'entregador@feira.com', crypt('123456', gen_salt('bf')), '82999990005', 'entregador');

INSERT INTO endereco (usuario_id, rua, numero, bairro, cidade) VALUES
  (2, 'Rua das Flores', '120', 'Centro', 'São Miguel dos Campos');

INSERT INTO feira (nome, local, dia_semana, horario_corte) VALUES
  ('Feira Livre de São Miguel dos Campos', 'Centro', 6, '18:00');

INSERT INTO banca (feira_id, feirante_id, nome, historia, origem) VALUES
  (1, 3, 'Banca do Seu Zé',   'Há 30 anos vendendo verduras colhidas na própria horta.', 'Sítio Boa Vista'),
  (1, 4, 'Banca da Dona Maria','Frutas e farinha artesanal, receita de família.',          'Povoado Riacho Doce');

INSERT INTO categoria (nome) VALUES ('Hortifrúti'), ('Frutas'), ('Artesanato e típicos');

INSERT INTO produto (banca_id, categoria_id, nome, preco, unidade, estoque) VALUES
  (1, 1, 'Alface crespa',  3.50, 'unidade', 40),
  (1, 1, 'Tomate',         8.00, 'kg',      30),
  (1, 1, 'Coentro (maço)', 2.00, 'maço',    50),
  (2, 2, 'Banana prata',   6.00, 'kg',      25),
  (2, 2, 'Manga',          5.50, 'kg',      20),
  (2, 3, 'Farinha de mandioca', 9.00, 'kg', 15);
