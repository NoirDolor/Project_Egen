// Short filtered foley transients. The same AudioContext and sound switch
// handle the title, footsteps, calls and combat.
let noise;
export function foley(
  ctx,
  hz,
  end,
  length,
  volume,
  pan = 0,
  resonance = 1.4,
  delay = 0,
) {
  if (!ctx || ctx.state !== "running") return;
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const a = noise.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + delay,
    src = ctx.createBufferSource(),
    band = ctx.createBiquadFilter(),
    gain = ctx.createGain();
  band.type = "bandpass";
  band.Q.value = resonance;
  band.frequency.setValueAtTime(hz, t);
  band.frequency.exponentialRampToValueAtTime(end, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(
    volume,
    t + Math.min(length * 0.12, 0.052),
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.buffer = noise;
  src.connect(band).connect(gain);
  if (ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    gain.connect(stereo).connect(ctx.destination);
  } else gain.connect(ctx.destination);
  src.start(t, Math.random() * 0.4);
  src.stop(t + length);
}
export function direction(p, o) {
  const dx = o.x - p.x,
    dz = o.z - p.z;
  return (
    (0.86 * (dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw))) /
    (Math.hypot(dx, dz) || 1)
  );
}
export function creatureSound(ctx, p, e, event) {
  const pan = direction(p, e),
    d = Math.hypot(p.x - e.x, p.z - e.z);
  const v = Math.min(1, 6 / (1 + d)),
    pitch = [425, 1260, 146, 235][e.type];
  if (event === "strike" || event === "land") {
    const heavy = e.type >= 2;
    foley(ctx, heavy ? 360 : 1400, 95, heavy ? 0.54 : 0.23, v * 0.37, pan);
    if (heavy) foley(ctx, 130, 66, 0.8, v * 0.4, pan, 1, 0.05);
  } else {
    const far = event === "call",
      len = far ? 1.24 : 0.46;
    foley(
      ctx,
      pitch * 0.74,
      pitch * (far ? 0.39 : 1.65),
      len,
      v * (far ? 0.24 : 0.32),
      pan,
      4,
    );
    foley(ctx, pitch * 2.16, pitch * 0.82, len * 0.78, v * 0.12, pan, 7, 0.08);
    if (far) foley(ctx, pitch, pitch * 0.38, 1.02, 0.055 * v, -pan, 3, 0.29);
  }
}
