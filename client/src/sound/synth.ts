/** Transforma as vozes de um som em nós da Web Audio. Não conhece o jogo. */
import type { Voice } from "./recipes";

/** Subida curta, para o som não estalar ao começar. */
const ATTACK = 0.008;
/** Volume "zero" aceito pela rampa exponencial, que não chega a 0. */
const SILENCE = 0.0001;

function noiseBuffer(context: BaseAudioContext, length: number): AudioBuffer {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** A fonte do som e o parâmetro que desliza de `from` até `to`. */
function source(context: BaseAudioContext, voice: Voice) {
  if (voice.wave !== "noise") {
    const oscillator = context.createOscillator();
    oscillator.type = voice.wave;
    return { start: oscillator, pitch: oscillator.frequency, output: oscillator as AudioNode };
  }
  const noise = context.createBufferSource();
  noise.buffer = noiseBuffer(context, voice.length);
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  noise.connect(filter);
  return { start: noise, pitch: filter.frequency, output: filter as AudioNode };
}

export function synthesize(context: BaseAudioContext, voices: Voice[], volume: number) {
  for (const voice of voices) {
    const begin = context.currentTime + (voice.at ?? 0);
    const end = begin + voice.length;
    const { start, pitch, output } = source(context, voice);
    pitch.setValueAtTime(voice.from, begin);
    if (voice.to) pitch.exponentialRampToValueAtTime(voice.to, end);

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(SILENCE, begin);
    envelope.gain.linearRampToValueAtTime(voice.gain * volume, begin + ATTACK);
    envelope.gain.exponentialRampToValueAtTime(SILENCE, end);

    output.connect(envelope).connect(context.destination);
    start.start(begin);
    start.stop(end);
  }
}
