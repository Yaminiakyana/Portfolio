"use strict";

(() => {
  const button = document.querySelector(".sound");
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) {
    button.hidden = true;
    return;
  }

  const beat = 60 / 104;
  const step = beat / 2;
  const chords = [[43, 55, 62, 67, 69], [39, 55, 58, 62, 67], [41, 57, 60, 65, 67], [38, 54, 57, 62, 66]];
  const melody = [1, 2, 3, 2, 4, 3, 2, 1];
  let context;
  let output;
  let track;
  let interval;
  let enabled = false;
  let chordIndex = 0;
  let nextBar = 0;

  function setup() {
    context = new AudioEngine();
    output = context.createGain();
    output.gain.value = 0;
    output.connect(context.destination);
    track = context.createBiquadFilter();
    track.type = "lowpass";
    track.frequency.value = 2600;
    track.connect(output);
  }

  function note(pitch, time, { fallTo = pitch, length = .24, peak = .04, shape = "triangle" } = {}) {
    const tone = context.createOscillator();
    const gain = context.createGain();
    const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);
    tone.type = shape;
    tone.frequency.setValueAtTime(frequency(pitch), time);
    if (fallTo !== pitch) tone.frequency.exponentialRampToValueAtTime(frequency(fallTo), time + length * .75);
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(peak, time + .013);
    gain.gain.exponentialRampToValueAtTime(.0001, time + length);
    tone.connect(gain).connect(track);
    tone.start(time);
    tone.stop(time + length + .025);
  }

  function scheduleBar(time) {
    const chord = chords[chordIndex++ % chords.length];
    for (const [index, degree] of melody.entries()) {
      const offbeat = index % 2 ? .024 : 0;
      note(chord[degree] + 12, time + index * step + offbeat, { peak: index % 2 ? .026 : .045, length: .34 });
    }

    for (const index of [0, 2]) {
      note(chord[0] - 4, time + index * beat, { length: .42, peak: .13, shape: "sine" });
      note(42, time + index * beat, { fallTo: 30, length: .17, peak: .061, shape: "sine" });
    }
    for (const index of [1, 3]) {
      note(chord[0] + 12, time + (index + .5) * beat, { length: .29, peak: .052, shape: "sine" });
      note(92, time + index * beat, { length: .075, peak: .018, shape: "triangle" });
    }
  }

  function schedule() {
    if (context.state !== "running" || document.hidden) return;
    if (nextBar < context.currentTime) nextBar = context.currentTime + .04;
    if (nextBar > context.currentTime + .18) return;
    scheduleBar(nextBar);
    nextBar += 4 * beat;
  }

  function updatePlayback() {
    clearInterval(interval);
    if (!context) return;
    const audible = enabled && !document.hidden;
    output.gain.setTargetAtTime(audible ? .8 : 0, context.currentTime, .055);
    if (audible) {
      schedule();
      interval = setInterval(schedule, 90);
    }
  }

  function accent(pitches) {
    if (!enabled || context?.state !== "running" || document.hidden) return;
    for (const [index, pitch] of pitches.entries()) {
      note(pitch, context.currentTime + .02 + index * .095, { length: .33, peak: .042 });
    }
  }

  button.addEventListener("click", async () => {
    enabled = !enabled;
    button.setAttribute("aria-pressed", String(enabled));
    try {
      if (!context) setup();
      if (enabled && context.state !== "running") await context.resume();
      updatePlayback();
    } catch {
      enabled = false;
      button.setAttribute("aria-pressed", "false");
    }
  });
  document.addEventListener("visibilitychange", updatePlayback);
  document.addEventListener("portfolio-orbit-change", (event) => {
    if (event.detail) accent([67, 74, 79]);
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest(".project")) accent([76, 71]);
  });
})();
