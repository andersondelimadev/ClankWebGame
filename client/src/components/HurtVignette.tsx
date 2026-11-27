/** Um clarão vermelho nas bordas quando quem está vendo se fere. Não recebe cliques. */
export function HurtVignette() {
  return <div aria-hidden="true" data-effect="hurt" className="effect-hurt pointer-events-none fixed inset-0 z-[71]" />;
}
