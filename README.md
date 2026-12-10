# Clasificador de Residuos (React, web)

App web que corre el modelo **dentro del navegador** (PC y celular). No necesita servidor Python.

## 1. Modelo
MobileNetV2 en ONNX (`public/modelo.onnx` + `public/modelo.json`), ejecutado con `onnxruntime-web`.
Es el modelo entrenado con TrashNet, con la capa de decisión reentrenada con TrashNet y RealWaste.
Si reemplazas el modelo, sube `VERSION` en `src/modelo.js`.

Datos: [TrashNet](https://github.com/garythung/trashnet) (MIT) y
[RealWaste](https://github.com/sam-single/realwaste) (CC BY-NC-SA 4.0: uso no comercial y citando la fuente).

## 2. Probar en tu PC
```
npm install
npm run dev
```
Abre la URL que muestra (http://localhost:5173).

## 3. Subir a GitHub
```
git init
git add .
git commit -m "app web residuos"
git branch -M main
git remote add origin https://github.com/jessizuniga284-byte/residuos.git
git push -u origin main --force
```

## 4. Publicar en AWS Amplify
Amplify → Create new app → GitHub → repo `residuos`, rama `main`. Detecta Vite solo
(build: `npm run build`, carpeta: `dist`). Te da una URL https:// donde la cámara funciona.

