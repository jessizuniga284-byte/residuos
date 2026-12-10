// MobileNetV2 (ONNX) corriendo en el navegador, sin servidor.
import * as ort from "onnxruntime-web/wasm";
import wasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";

ort.env.wasm.wasmPaths = { wasm: wasmUrl };
ort.env.wasm.numThreads = 1;

const VERSION = "3"; // súbelo cuando cambies el modelo, para que el navegador no use el viejo
let promesa = null;

async function bajar(nombre) {
  const r = await fetch(import.meta.env.BASE_URL + nombre + "?v=" + VERSION);
  // Amplify puede devolver index.html en lugar del archivo si tiene una regla de redirección
  if (!r.ok || (r.headers.get("content-type") || "").includes("text/html"))
    throw new Error("No se encontró " + nombre + " en la carpeta public/");
  return r;
}

export function cargarModelo() {
  promesa ??= (async () => {
    const meta = await (await bajar("modelo.json")).json();
    const datos = new Uint8Array(await (await bajar("modelo.onnx")).arrayBuffer());
    const sesion = await ort.InferenceSession.create(datos, { executionProviders: ["wasm"] });
    return { meta, sesion };
  })().catch((e) => { promesa = null; throw e; });
  return promesa;
}

// Recorta el cuadro central (lo mismo que se ve en pantalla) y lo lleva a n x n.
// Se reduce a mitades para no perder detalle con fotos grandes de celular.
function recortar(src, w, h, n) {
  let l = Math.min(w, h), sx = (w - l) / 2, sy = (h - l) / 2, actual = src;
  for (;;) {
    const d = l / 2 > n ? Math.round(l / 2) : n;
    const c = document.createElement("canvas");
    c.width = c.height = d;
    const g = c.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(actual, sx, sy, l, l, 0, 0, d, d);
    if (d === n) return c;
    actual = c; l = d; sx = sy = 0;
  }
}

// Las mismas 4 vistas con las que se entrenó: normal, espejo, girada 90° y acercamiento.
function vistas(base, n) {
  const hacer = (f) => {
    const c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high";
    f(g);
    return g.getImageData(0, 0, n, n).data;
  };
  const m = n / 8;
  return [
    hacer((g) => g.drawImage(base, 0, 0)),
    hacer((g) => { g.translate(n, 0); g.scale(-1, 1); g.drawImage(base, 0, 0); }),
    hacer((g) => { g.translate(0, n); g.rotate(-Math.PI / 2); g.drawImage(base, 0, 0); }),
    hacer((g) => g.drawImage(base, m, m, n - 2 * m, n - 2 * m, 0, 0, n, n)),
  ];
}

// Devuelve las probabilidades en el orden de meta.classes
export async function predecir(src, w, h) {
  const { meta, sesion } = await cargarModelo();
  const n = meta.size, px = n * n, total = new Array(meta.classes.length).fill(0);
  const vs = vistas(recortar(src, w, h, n), n);
  for (const d of vs) {
    const x = new Float32Array(3 * px);
    for (let i = 0; i < px; i++) for (let c = 0; c < 3; c++)
      x[c * px + i] = (d[i * 4 + c] / 255 - meta.mean[c]) / meta.std[c];
    const out = await sesion.run({ input: new ort.Tensor("float32", x, [1, 3, n, n]) });
    const z = Array.from(out.logits.data, (v) => v / meta.temperature), mx = Math.max(...z);
    const e = z.map((v) => Math.exp(v - mx)), s = e.reduce((a, b) => a + b, 0);
    e.forEach((v, i) => { total[i] += v / s / vs.length; });
  }
  return total;
}
