// MLP 3072 -> 256 -> 128 -> 6 corriendo en el navegador (sin servidor).
// Mismo pipeline del notebook: recorte central, 224x224, [0,1], 32x32 (promedio por bloques), (x-mu)/sd.
let M = null;

export async function cargarModelo() {
  if (M) return M;
  const base = import.meta.env.BASE_URL;
  const rm = await fetch(base + "modelo.json");
  const rb = await fetch(base + "modelo.bin");
  if (!rm.ok || !rb.ok) throw new Error("Falta modelo.json / modelo.bin en la carpeta public/");
  const meta = await rm.json();
  const f = new Float32Array(await rb.arrayBuffer());
  let o = 0;
  const take = (n) => { const a = f.subarray(o, o + n); o += n; return a; };
  const layers = meta.layers.map(([i, u]) => ({ i, u, W: take(i * u), b: take(u) }));
  const n = meta.layers[0][0];
  M = { meta, layers, mu: take(n), sd: take(n) };
  return M;
}

function entrada(src, w, h, img) {
  const l = Math.min(w, h), sx = (w - l) / 2, sy = (h - l) / 2;
  const c = document.createElement("canvas");
  c.width = c.height = 224;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(src, sx, sy, l, l, 0, 0, 224, 224);
  const d = g.getImageData(0, 0, 224, 224).data;
  const k = 224 / img, x = new Float32Array(img * img * 3);
  for (let y = 0; y < img; y++) for (let xx = 0; xx < img; xx++) {
    const s = [0, 0, 0];
    for (let dy = 0; dy < k; dy++) for (let dx = 0; dx < k; dx++) {
      const p = ((y * k + dy) * 224 + xx * k + dx) * 4;
      s[0] += d[p]; s[1] += d[p + 1]; s[2] += d[p + 2];
    }
    const q = (y * img + xx) * 3;
    for (let ch = 0; ch < 3; ch++) x[q + ch] = s[ch] / (k * k) / 255;
  }
  return x;
}

export function predecir(src, w, h) {
  const { meta, layers, mu, sd } = M;
  let x = entrada(src, w, h, meta.img);
  for (let i = 0; i < x.length; i++) x[i] = (x[i] - mu[i]) / sd[i];
  layers.forEach((L, li) => {
    const out = Float32Array.from(L.b);
    for (let i = 0; i < L.i; i++) {
      const v = x[i];
      if (v === 0) continue;
      const row = i * L.u;
      for (let j = 0; j < L.u; j++) out[j] += v * L.W[row + j];
    }
    if (li < layers.length - 1) for (let j = 0; j < L.u; j++) if (out[j] < 0) out[j] = 0;
    x = out;
  });
  const mx = Math.max(...x);
  const e = Array.from(x, (v) => Math.exp(v - mx));
  const t = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / t); // probabilidades en el orden de meta.classes
}
