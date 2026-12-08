# Clasificador de Residuos (React, web)

App web que corre el MLP **dentro del navegador** (PC y celular). No necesita servidor Python.

## 1. Exportar el modelo desde Colab
Pega `exportar_modelo_colab.py` en una celda nueva de tu notebook y ejecútala.
Se descargan `modelo.bin` y `modelo.json`. Cópialos a la carpeta `public/` de este proyecto.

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

