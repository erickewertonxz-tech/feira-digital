import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Produto } from "./api";

// A sacola guarda o produto inteiro (nome/preço só para exibir); o servidor recalcula tudo no checkout.
export interface LinhaSacola { produto: Produto; quantidade: number }
interface Ctx {
  linhas: LinhaSacola[];
  total: number;
  qtd: number;
  adicionar(p: Produto): void;
  alterar(id: number, quantidade: number): void;
  limpar(): void;
}
const SacolaCtx = createContext<Ctx>(null!);
export const useSacola = () => useContext(SacolaCtx);
const CHAVE = "feira.sacola";

export function SacolaProvider({ children }: { children: ReactNode }) {
  const [linhas, setLinhas] = useState<LinhaSacola[]>(() => {
    try { return JSON.parse(localStorage.getItem(CHAVE) || "[]"); } catch { return []; }
  });
  useEffect(() => localStorage.setItem(CHAVE, JSON.stringify(linhas)), [linhas]);

  const adicionar = (p: Produto) => setLinhas((ls) => {
    const l = ls.find((x) => x.produto.id === p.id);
    if (!l) return [...ls, { produto: p, quantidade: 1 }];
    return ls.map((x) => x.produto.id === p.id ? { ...x, quantidade: Math.min(x.quantidade + 1, p.estoque, 999) } : x);
  });
  const alterar = (id: number, q: number) =>
    setLinhas((ls) => q <= 0 ? ls.filter((x) => x.produto.id !== id) : ls.map((x) => x.produto.id === id ? { ...x, quantidade: Math.min(q, x.produto.estoque, 999) } : x));
  const limpar = () => setLinhas([]);
  const total = linhas.reduce((s, l) => s + l.produto.preco * l.quantidade, 0);
  const qtd = linhas.reduce((s, l) => s + l.quantidade, 0);

  return <SacolaCtx.Provider value={{ linhas, total, qtd, adicionar, alterar, limpar }}>{children}</SacolaCtx.Provider>;
}
