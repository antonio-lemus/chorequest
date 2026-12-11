let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === "suspended") {
    sharedAudioContext.resume().catch(() => undefined);
  }
  return sharedAudioContext;
}

function playTone(
  frequency: number,
  durationSec: number,
  options: {
    type?: OscillatorType;
    delaySec?: number;
    gain?: number;
    endFrequency?: number;
  } = {}
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const {
    type = "sine",
    delaySec = 0,
    gain = 0.09,
    endFrequency,
  } = options;

  const startTime = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);
  if (endFrequency) {
    osc.frequency.exponentialRampToValueAtTime(
      endFrequency,
      startTime + durationSec
    );
  }

  vol.gain.setValueAtTime(0.0001, startTime);
  vol.gain.exponentialRampToValueAtTime(gain, startTime + 0.015);
  vol.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(vol);
  vol.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.02);
}

export const soundFx = {
  choreComplete(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.12, { type: "triangle", gain: 0.1 }); // C5
    playTone(659.25, 0.14, { type: "triangle", delaySec: 0.07, gain: 0.1 }); // E5
    playTone(783.99, 0.22, { type: "triangle", delaySec: 0.14, gain: 0.11 }); // G5
  },

  levelUp(enabled: boolean) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(freq, 0.22, {
        type: "triangle",
        delaySec: idx * 0.08,
        gain: 0.11,
      });
    });
  },

  bossHit(enabled: boolean) {
    if (!enabled) return;
    playTone(180, 0.14, {
      type: "sawtooth",
      gain: 0.08,
      endFrequency: 72,
    });
  },

  bossDefeat(enabled: boolean) {
    if (!enabled) return;
    const fanfare = [523.25, 523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((freq, idx) => {
      playTone(freq, idx === fanfare.length - 1 ? 0.42 : 0.15, {
        type: "triangle",
        delaySec: idx * 0.1,
        gain: 0.12,
      });
    });
  },

  wheelTick(enabled: boolean) {
    if (!enabled) return;
    playTone(720, 0.04, { type: "square", gain: 0.03 });
  },

  wheelWin(enabled: boolean) {
    if (!enabled) return;
    playTone(587.33, 0.12, { type: "triangle", gain: 0.1 });
    playTone(880, 0.26, { type: "triangle", delaySec: 0.09, gain: 0.12 });
  },

  purchase(enabled: boolean) {
    if (!enabled) return;
    playTone(880, 0.08, { type: "sine", gain: 0.08 });
    playTone(1174.66, 0.18, { type: "sine", delaySec: 0.06, gain: 0.09 });
  },

  badgeUnlock(enabled: boolean) {
    if (!enabled) return;
    playTone(659.25, 0.12, { type: "sine", gain: 0.09 });
    playTone(987.77, 0.25, { type: "sine", delaySec: 0.08, gain: 0.1 });
  },
};
