// Decode once. Each effect can overlap the engine without restarting it.
const sound = (() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return { play() {}, engine() {}, mount() {} };
  let context, motor, gain;
  const clips = {};
  function unlock() {
    if (!context) {
      context = new Context();
      gain = context.createGain();
      gain.connect(context.destination);
      for (const [name, data] of Object.entries(rocketClips)) {
        const bytes = Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0));
        context
          .decodeAudioData(bytes.buffer)
          .then((buffer) => (clips[name] = buffer))
          .catch(() => {});
      }
    }
    if (context.state === "suspended") context.resume().catch(() => {});
  }
  for (const event of ["pointerdown", "keydown", "click"])
    window.addEventListener(event, unlock, true);
  function play(name, level = 0.32, rate = 1) {
    if (!clips[name] || s.muted || document.hidden) return;
    let src = context.createBufferSource(),
      volume = context.createGain();
    src.buffer = clips[name];
    src.playbackRate.value = rate;
    volume.gain.value = level;
    src.connect(volume).connect(gain);
    src.start();
  }
  function engine(mode) {
    if (!clips.engine) return;
    if (!mode || s.muted || document.hidden) {
      if (motor) {
        motor.volume.gain.setTargetAtTime(0, context.currentTime, 0.02);
        motor.stop(context.currentTime + 0.1);
        motor = null;
      }
      return;
    }
    if (!motor) {
      motor = context.createBufferSource();
      motor.buffer = clips.engine;
      motor.loop = true;
      motor.volume = context.createGain();
      motor.volume.gain.value = 0;
      motor.connect(motor.volume).connect(gain);
      motor.start();
    }
    if (motor.mode === mode) return;
    motor.mode = mode;
    motor.playbackRate.setTargetAtTime(
      [0, 0.88, 1.1, 1.36][mode],
      context.currentTime,
      0.09,
    );
    motor.volume.gain.setTargetAtTime(
      [0, 0.1, 0.17, 0.23][mode],
      context.currentTime,
      0.05,
    );
  }
  const button = document.createElement("button");
  function render() {
    button.title = s.muted ? "Enable sound" : "Mute sound";
    button.setAttribute("aria-label", button.title);
    button.innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M2 9H6L12 4V20L6 15H2Z"/><path fill="none" stroke="currentColor" stroke-width="2" d="' +
      (s.muted
        ? "M15 9L22 16M22 9L15 16"
        : "M15 8Q19 12 15 16M18 5Q25 12 18 19") +
      '"/></svg>';
  }
  button.onclick = () => {
    s.muted = !s.muted;
    if (gain) gain.gain.value = s.muted ? 0 : 1;
    render();
    save();
    play("click");
  };
  document.addEventListener(
    "click",
    (e) => {
      if (
        e.target.closest("button") &&
        !button.contains(e.target) &&
        !e.target.closest("[data-key]")
      )
        play("click", 0.16);
    },
    true,
  );
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) engine(0);
    if (gain) gain.gain.value = document.hidden || s.muted ? 0 : 1;
  });
  return {
    play,
    engine,
    mount() {
      render();
      $("nav").prepend(button);
    },
  };
})();
