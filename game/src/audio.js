// Sound only: tiny WebAudio bleeps, no audio files and no network. The context is created on
// the first real gesture (browsers block audio before one), so shot and self-test runs stay
// silent. Every sound is a short oscillator note with a quick fade; nothing here can throw.

function tone(context, frequency, duration, type, gainValue, when) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, context.currentTime + when);
  gain.gain.linearRampToValueAtTime(gainValue, context.currentTime + when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + when + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(context.currentTime + when);
  oscillator.stop(context.currentTime + when + duration + 0.05);
}

export function createAudio() {
  let context = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function play(notes) {
    const audio = ensure();
    if (audio === null) return;
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    notes.forEach(([frequency, duration, type, gainValue, when]) => {
      try {
        tone(audio, frequency, duration, type, gainValue, when);
      } catch {
        // A note that cannot play is skipped; the game never depends on sound.
      }
    });
  }

  return {
    /** Call from a real user gesture so the browser allows the context to start. */
    unlock() {
      ensure();
    },
    click() {
      play([[660, 0.07, 'sine', 0.08, 0]]);
    },
    pickup() {
      play([[523, 0.09, 'triangle', 0.1, 0], [784, 0.12, 'triangle', 0.1, 0.08]]);
    },
    pour() {
      play([[392, 0.16, 'sine', 0.07, 0], [330, 0.16, 'sine', 0.07, 0.12], [262, 0.2, 'sine', 0.07, 0.24]]);
    },
    unlockDoor() {
      play([[220, 0.1, 'square', 0.05, 0], [330, 0.14, 'square', 0.05, 0.1]]);
    },
    chime() {
      play([[523, 0.2, 'sine', 0.1, 0], [659, 0.2, 'sine', 0.1, 0.14], [784, 0.3, 'sine', 0.1, 0.28], [1047, 0.4, 'sine', 0.08, 0.42]]);
    },
    talk() {
      play([[440, 0.06, 'sine', 0.05, 0], [494, 0.06, 'sine', 0.05, 0.07]]);
    },
  };
}
