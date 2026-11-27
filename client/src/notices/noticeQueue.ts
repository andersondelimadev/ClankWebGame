/** A fila de avisos na tela: no máximo dois, cada um some sozinho. */
import type { EventPopup, NoticeContent } from "./notice";

/** Três empilhados cobriam o mapa e a mão, principalmente no celular. */
const MAX_VISIBLE_NOTICES = 2;
const NOTICE_TTL_MS = 2800;

export function createNoticeQueue(update: (change: (current: EventPopup[]) => EventPopup[]) => void) {
  let nextId = 0;
  return (contents: NoticeContent[]) => {
    if (contents.length === 0) return;
    const spawned = contents.map((content) => ({ ...content, id: nextId++ }));
    update((current) => [...current, ...spawned].slice(-MAX_VISIBLE_NOTICES));
    for (const { id } of spawned) {
      setTimeout(() => update((current) => current.filter((notice) => notice.id !== id)), NOTICE_TTL_MS);
    }
  };
}
