import { useEffect, useRef, useState } from "react";
import { cargarModelo, predecir } from "./mlp.js";

const INFO = {
  cardboard: ["Cartón", "Azul", "#3b82f6"], glass: ["Vidrio", "Verde", "#22c55e"],
  metal: ["Metal", "Amarillo", "#eab308"], paper: ["Papel", "Azul", "#3b82f6"],
  plastic: ["Plástico", "Amarillo", "#eab308"], trash: ["Basura general", "Gris", "#9ca3af"],
};
const UMBRAL = 0.6;

export default function App() {
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState("");
  const [camara, setCamara] = useState(false);
  const [res, setRes] = useState(null);
  const [foto, setFoto] = useState(null);
  const video = useRef(null);
  const stream = useRef(null);

  useEffect(() => { cargarModelo().then((m) => setMeta(m.meta)).catch((e) => setError(e.message)); }, []);
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  const clasificar = (src, w, h) => {
    const p = predecir(src, w, h), i = p.indexOf(Math.max(...p));
    setRes({ clase: meta.classes[i], conf: p[i], todas: meta.classes.map((c, k) => [c, p[k]]).sort((a, b) => b[1] - a[1]) });
  };

  const abrirCamara = async () => {
    setError(""); setRes(null); setFoto(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      setCamara(true);
      setTimeout(() => { video.current.srcObject = stream.current; video.current.play(); }, 50);
    } catch { setError("No se pudo abrir la cámara. Permite el acceso o sube una foto."); }
  };
  const cerrarCamara = () => { stream.current?.getTracks().forEach((t) => t.stop()); setCamara(false); };
  const capturar = () => {
    const v = video.current, c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d").drawImage(v, 0, 0);
    setFoto(c.toDataURL("image/jpeg", 0.9)); clasificar(c, c.width, c.height); cerrarCamara();
  };
  const subir = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const im = new Image(); const url = URL.createObjectURL(f);
    im.onload = () => { setFoto(url); clasificar(im, im.naturalWidth, im.naturalHeight); };
    im.src = url; e.target.value = "";
  };

  const seguro = res && res.conf >= UMBRAL;
  const [nom, cont, col] = res ? INFO[res.clase] || [res.clase, "-", "#999"] : [];

  return (
    <main>
      <h1>♻️ Clasificador de residuos</h1>
      <p className="sub">Apunta a un objeto o sube una foto. Funciona en PC y celular.</p>
      {error && <div className="aviso">{error}</div>}
      {!meta && !error && <p>Cargando modelo…</p>}

      <div className="visor">
        {camara ? <video ref={video} playsInline muted /> : foto ? <img src={foto} alt="foto" /> : <div className="vacio">Sin imagen</div>}
      </div>

      <div className="botones">
        {camara ? (<>
          <button onClick={capturar}>📸 Capturar</button>
          <button className="sec" onClick={cerrarCamara}>Cancelar</button>
        </>) : (<>
          <button disabled={!meta} onClick={abrirCamara}>📷 Abrir cámara</button>
          <label className={"btn sec" + (meta ? "" : " off")}>🖼️ Subir foto
            <input type="file" accept="image/*" hidden disabled={!meta} onChange={subir} />
          </label>
        </>)}
      </div>

      {res && (
        <section className="res" style={{ borderColor: seguro ? col : "#f59e0b" }}>
          {seguro ? (<>
            <h2>{nom} <small>{(res.conf * 100).toFixed(0)}%</small></h2>
            <p>Contenedor: <b style={{ color: col }}>{cont}</b></p>
          </>) : (<>
            <h2>Incierto <small>{(res.conf * 100).toFixed(0)}%</small></h2>
            <p>Toma otra foto con mejor luz y fondo liso.</p>
          </>)}
          <ul>{res.todas.map(([c, p]) => (
            <li key={c}><span>{(INFO[c] || [c])[0]}</span>
              <div className="barra"><div style={{ width: p * 100 + "%" }} /></div><em>{(p * 100).toFixed(0)}%</em></li>
          ))}</ul>
        </section>
      )}
      <footer>Modelo MLP (TrashNet) ~54% de exactitud: puede equivocarse.</footer>
    </main>
  );
}
