/** A fila de avisos na tela: no máximo três, cada um some sozinho. */
import type { EventPopup, NoticeContent } from "./notice";

const MAX_VISIBLE_NOTICES = 3;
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
