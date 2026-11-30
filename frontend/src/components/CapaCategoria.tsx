import { useState } from "react";
import { capaDe, emojiDe, slug } from "../lib/categorias";

export function CapaCategoria({ nome, prioridade }: { nome: string; prioridade?: boolean }) {
  const [falhou, setFalhou] = useState(false);
  if (falhou) return <div className={`capa capa-vazia capa-${slug(nome)}`} aria-hidden="true">{emojiDe(nome)}</div>;
  return <img className="capa" src={capaDe(nome)} alt={nome} loading={prioridade ? "eager" : "lazy"} onError={() => setFalhou(true)} />;
}
