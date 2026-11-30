// Cliente HTTP da API. O token JWT fica no localStorage.
export type Perfil = "cliente" | "feirante" | "hub" | "entregador" | "admin";
export interface Usuario { id: number; nome: string; email: string; perfil: Perfil }
export interface Feira { id: number; nome: string; local: string; dia_semana: number; horario_corte: string }
export interface Banca { id: number; feira_id: number; nome: string; historia?: string; origem?: string }
export interface Categoria { id: number; nome: string }
export interface Produto { id: number; banca_id: number; categoria_id: number; nome: string; preco: number; unidade: string; estoque: number }
export interface Endereco { id: number; rua: string; numero: string; bairro: string; cidade: string; complemento?: string | null }
export interface Item { id: number; produto_id?: number; produto_nome: string; unidade: string; quantidade: number; preco_unitario?: number; status: "ok" | "em_falta" }
export interface Subpedido { id: number; banca_id: number; banca_nome?: string; pedido_id?: number; status: string; subtotal?: number; data_feira?: string; itens: Item[] }
export interface Pedido { id: number; status: string; data_feira: string; taxa_entrega: number; total: number; subpedidos: Subpedido[] }
export interface PedidoResumo { id: number; status: string; data_feira: string; total: number }

const CHAVE = "feira.sessao";
export interface Sessao { token: string; usuario: Usuario }

export const sessao = {
  ler(): Sessao | null {
    try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch { return null; }
  },
  gravar(s: Sessao) { localStorage.setItem(CHAVE, JSON.stringify(s)); },
  limpar() { localStorage.removeItem(CHAVE); },
};

export async function api<T = unknown>(caminho: string, opcoes: { method?: string; body?: unknown } = {}): Promise<T> {
  const s = sessao.ler();
  const resp = await fetch(`/api${caminho}`, {
    method: opcoes.method || "GET",
    headers: {
      ...(opcoes.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(s ? { Authorization: `Bearer ${s.token}` } : {}),
    },
    body: opcoes.body !== undefined ? JSON.stringify(opcoes.body) : undefined,
  });
  if (resp.status === 204) return undefined as T;
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    if (resp.status === 401 && s) { sessao.limpar(); window.dispatchEvent(new Event("feira:sessao-expirada")); }
    throw new Error(dados.erro || `Erro ${resp.status}`);
  }
  return dados as T;
}

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const ROTULO_STATUS: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento", em_separacao: "Em separação", no_hub: "No Hub",
  embalado: "Embalado", em_entrega: "Em entrega", entregue: "Entregue", cancelado: "Cancelado",
  pendente: "Pendente", separado: "Separado", recebido_hub: "Recebido no Hub",
};
export const HOME_DO_PERFIL: Record<Perfil, string> = {
  cliente: "/", feirante: "/feirante", hub: "/hub", entregador: "/entregador", admin: "/",
};
