# GRAFITO · web

Landing oficial de **GRAFITO**, un cuaderno local para Windows: notas, bases de datos con 11 vistas y un lienzo infinito para archivos e ideas. Sin cuentas, sin nube y sin telemetría.

- **Web en vivo:** https://grafito-a94j.netlify.app
- **Descargar GRAFITO (Windows):** https://github.com/pureform132/grafito-web/releases/download/v1.0.0/GRAFITO-Setup-1.0.0-x64.exe
- **Creador:** Cesar D. Ciprian · Pureform

## Qué hay aquí

```
public/            El sitio que se despliega
  index.html       La landing
  styles.css       El sistema visual (papel, grafito, notas)
  app.js           Demos interactivas y animaciones
  assets/          Tipografías, capturas reales de la app e iconos
  downloads/       Instalador (no se versiona en git)
tools/             Utilidades de desarrollo y QA
netlify.toml       Configuración del despliegue en Netlify
```

## Desarrollo local

```bash
node tools/serve.mjs "$(pwd)/public"
# http://127.0.0.1:4173
```

## Despliegue

El sitio se publica en Netlify con la carpeta `public/` como directorio de publicación:

```bash
netlify deploy --prod --dir public
```

## Notas

Las capturas de `public/assets/screenshots/` son de la aplicación real, no maquetas. Las demos de la página son una versión de bolsillo de GRAFITO y no guardan nada.
