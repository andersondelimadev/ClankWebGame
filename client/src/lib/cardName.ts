import { getCard } from "@clank/engine";

/** Nome em português quando disponível (ver `descriptionPt`/`nomePt` em engine/src/cards.ts) — cai pro nome oficial (inglês) se a carta for desconhecida. */
export function cardName(id: string): string {
  if (!id) return "";
  try {
    return getCard(id).nomePt;
  } catch {
    return id;
  }
}
