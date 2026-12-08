# Folienvorschau

`slides.js` enthält die Präsentationsparser und Zeichenfunktionen aus [Universal File Preview 0.6.0](https://www.npmjs.com/package/@dukeofwest/universal-file-preview/v/0.6.0). Die Lizenz liegt unter `LICENSE`.

Der lokale Patch `odp-layout.patch` löst das Seitenformat und die Hintergrundfarbe über die jeweilige Masterfolie auf. Damit können LibreOffice-Dateien getrennte Formate für Notizen und Folien verwenden. Eine leere Präsentation meldet einen Importfehler.

`slide-footer.patch` blendet Datums- und Foliennummernfelder in Präsentationen aus.

Für einen Neubau das npm-Paket entpacken und im Paketverzeichnis `git apply /pfad/zu/odp-layout.patch /pfad/zu/slide-footer.patch` ausführen. Dort eine `entry.js` mit diesen Exporten anlegen.

```js
export { parsePptx } from "./dist/parsers/ooxml.js";
export { parseOdp } from "./dist/parsers/odf/odp.js";
export { renderPptxElement, pptFillCss } from "./dist/renderers/drawingml-renderer.js";
export { revokeImageUrls } from "./dist/renderers/image-url.js";
```

```sh
npx esbuild@0.28.2 entry.js --bundle --minify --target=es2022 --format=iife --global-name=SlidePreview --outfile=slides.js
```
