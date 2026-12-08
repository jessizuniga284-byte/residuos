# Pega esto en una celda NUEVA al final de tu notebook de Colab (despues de entrenar) y ejecutala.
import numpy as np, json
from google.colab import files
m = base                       # el mismo modelo que usa tu camara en Colab (usa bm para el "mejor")
Ws = [l.get_weights() for l in m.layers if l.get_weights()]
partes = []
for w, b in Ws:
    partes += [w.astype("float32").ravel(), b.astype("float32").ravel()]
partes += [mu.astype("float32").ravel(), sd.astype("float32").ravel()]
np.concatenate(partes).tofile("modelo.bin")
json.dump(dict(classes=[str(c) for c in classes], img=int(MLP_IMG),
               layers=[[int(w.shape[0]), int(w.shape[1])] for w, b in Ws]),
          open("modelo.json", "w"))
files.download("modelo.bin"); files.download("modelo.json")
