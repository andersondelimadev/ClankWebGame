import { motion } from "framer-motion";
import { Icon } from "./Icon";

/**
 * Modal de boas-vindas / tutorial — pedido de playtest ("precisa de historinha o
 * jogo... um tutorialzinho"). Mostra uma vez (guardado em localStorage) na primeira
 * partida, e pode ser reaberto a qualquer momento pelo botão "?" no topo.
 */
export function WelcomeModal({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 px-4"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-2xl bg-slate-900 p-5 shadow-2xl ring-1 ring-white/10"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="text-xl font-bold text-slate-100">
            <Icon name="dragon" className="mr-1.5 h-7 w-7" />
            Fuja da Masmorra!
          </p>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="shrink-0 rounded-full bg-slate-800 px-2.5 py-1 text-sm text-slate-400 active:bg-slate-700"
          >
            <Icon name="close" className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-slate-300">
          Explore a masmorra, junte um <strong className="text-amber-400">Artefato</strong> e volte
          pra Entrada antes que o Dragão acorde. Quanto mais fundo, mais valioso — mas também mais
          perigoso.
        </p>
        <div className="rounded-xl bg-slate-800/60 p-3">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-widest text-slate-400">No seu turno</p>
          <ul className="space-y-1 text-sm text-slate-300">
            <li>
              <Icon name="cards" className="mr-1.5 h-5 w-5" />
              Jogue cartas da mão pra ganhar Habilidade, Espadas, Botas e Ouro.</li>
            <li>
              <Icon name="cart" className="mr-1.5 h-5 w-5" />
              Use Habilidade pra comprar cartas da Fileira da Masmorra ou da Reserva.</li>
            <li>
              <Icon name="swords" className="mr-1.5 h-5 w-5" />
              Use Espadas pra derrotar monstros.</li>
            <li>
              <Icon name="boots" className="mr-1.5 h-5 w-5" />
              Use Botas pra se mover pelos túneis do mapa.</li>
          </ul>
        </div>
        <div className="rounded-xl bg-red-950/40 p-3 ring-1 ring-red-500/20">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-widest text-red-300/80">Cuidado com o Clank!</p>
          <p className="text-sm text-slate-300">
            Várias cartas geram Clank! (barulho) — os cubos coloridos que aparecem no seu perfil.
            De vez em quando o Dragão ataca e sorteia cubos de um saco; se sair o SEU cubo, você
            leva dano. Quanto mais Clank! você tiver, mais chance de ser atingido.
          </p>
        </div>
        <div className="rounded-xl bg-emerald-950/30 p-3 ring-1 ring-emerald-500/20">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-widest text-emerald-300/80">Fim de jogo</p>
          <p className="text-sm text-slate-300">
            Volte pra Entrada carregando um Artefato pra escapar (e ganhar um bônus de pontos). Se
            todo mundo escapar ou ser nocauteado, a partida acaba — quem tiver mais pontos vence.
          </p>
        </div>
        <button
          onClick={onClose}
          className="mt-1 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-amber-950 active:scale-[0.98]"
        >
          Entendi, vamos lá!
        </button>
      </motion.div>
    </motion.div>
  );
}
