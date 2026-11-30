import { useEffect, useState } from "react";
import { api, Banca, Categoria, Feira } from "../api";

// Transforma "Frutas e Verduras" em "frutas-e-verduras" (usado na URL /catalogo/:categoria).
export const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Imagem de capa: coloque arquivos em frontend/public/categorias/<slug>.jpg (ex.: frutas.jpg).
// Enquanto a imagem não existir, a capa mostra um fundo colorido com emoji.
export const capaDe = (nome: string) => `/categorias/${slug(nome)}.jpg`;
const EMOJIS: Record<string, string> = { frutas: "🍎", verduras: "🥬", legumes: "🥕" };
export const emojiDe = (nome: string) => EMOJIS[slug(nome)] ?? "🧺";

// Caches simples: Topo, Home e Catálogo usam os mesmos dados sem repetir requisições.
let cacheCategorias: Promise<Categoria[]> | null = null;
export function useCategorias() {
  const [cats, setCats] = useState<Categoria[]>([]);
  useEffect(() => {
    cacheCategorias ??= api<Categoria[]>("/categorias");
    cacheCategorias.then(setCats).catch(() => { cacheCategorias = null; });
  }, []);
  return cats;
}

interface DadosFeira { feira: Feira | null; bancas: Banca[] }
let cacheFeira: Promise<DadosFeira> | null = null;
export function useFeira() {
  const [d, setD] = useState<DadosFeira>({ feira: null, bancas: [] });
  useEffect(() => {
    cacheFeira ??= api<Feira[]>("/feiras").then(async (fs) =>
      fs[0] ? { feira: fs[0], bancas: await api<Banca[]>(`/feiras/${fs[0].id}/bancas`) } : { feira: null, bancas: [] });
    cacheFeira.then(setD).catch(() => { cacheFeira = null; });
  }, []);
  return d;
}
