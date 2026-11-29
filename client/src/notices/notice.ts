import type { IconName } from "../game/iconNames";

export type PopupKind = "dragon" | "damage" | "knockout" | "secret" | "idol" | "artifact" | "heal" | "escape" | "gameEnd";

/** O que um aviso mostra; a sessão acrescenta o `id`. */
export interface NoticeContent {
  kind: PopupKind;
  icon: IconName;
  text: string;
}

export interface EventPopup extends NoticeContent {
  id: number;
}
