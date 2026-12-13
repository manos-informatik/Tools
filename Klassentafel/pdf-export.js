(() => {
  "use strict";

  const download = document.getElementById("downloadBoard");
  const dialog = document.getElementById("pdfDialog");
  const prefixInput = document.getElementById("pdfPrefix");
  const filenamePreview = document.getElementById("pdfFilename");
  const status = document.getElementById("pdfStatus");
  const paperStyles = document.getElementById("paperStyles").textContent;
  const svg = name => document.createElementNS("http://www.w3.org/2000/svg", name);
  const serializer = new XMLSerializer();
  const margin = 14;
  const contentTop = 26;
  const pageWidth = 297 - 2 * margin;
  const pageHeight = 210 - margin - contentTop;
  const pixelWidth = 1600;
  const graphemes = new Intl.Segmenter("de");
  let dismissStatus;
  let pendingExport;

  function showStatus(message, duration) {
    clearTimeout(dismissStatus);
    status.textContent = message;
    status.hidden = !message;
    if (duration) dismissStatus = setTimeout(() => showStatus(""), duration);
  }

  function canvasOf(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    return { canvas, context };
  }

  function drawingSvg(layer, bounds) {
    const drawing = svg("svg");
    drawing.classList.add("slide-ink");
    const { left, top, width, height } = bounds;
    drawing.setAttribute("viewBox", `${left} ${top} ${width} ${height}`);
    drawing.append(layer);
    return drawing;
  }

  function boardBounds(layer, ratio) {
    const stage = svg("svg");
    stage.style.cssText = "position:fixed;left:-10000px;visibility:hidden";
    stage.setAttribute("aria-hidden", "true");
    stage.append(layer);
    document.body.append(stage);
    try {
      return DrawingBoard.whiteboardBounds(layer, ratio);
    } finally {
      stage.remove();
    }
  }

  async function embedSlideImages(artwork) {
    const sources = new Map();
    const attributes = Array.from(artwork.querySelectorAll("img, image"), node =>
      [...node.attributes].find(attribute => ["src", "href"].includes(attribute.localName) &&
        attribute.value.startsWith("blob:"))).filter(Boolean);
    await Promise.all(attributes.map(async attribute => {
      const source = attribute.value;
      if (!sources.has(source)) {
        sources.set(source, (async () => {
          const response = await fetch(source);
          if (!response.ok) throw new Error("Folienbild fehlt");
          return asDataUrl(await response.blob());
        })());
      }
      attribute.value = await sources.get(source);
    }));
  }

  async function toCanvas(content, ratio) {
    const width = Math.max(1, Math.min(pixelWidth, Math.round(pixelWidth * ratio)));
    const height = Math.max(1, Math.min(pixelWidth, Math.round(pixelWidth / ratio)));
    const wrapper = document.createElement("div");
    wrapper.style.cssText = `position:relative;width:${width}px;height:${height}px;overflow:hidden;background:white`;
    const style = document.createElement("style");
    style.textContent = `*{box-sizing:border-box}${paperStyles}`;
    wrapper.append(style, ...content);
    const foreign = svg("foreignObject");
    foreign.setAttribute("width", "100%");
    foreign.setAttribute("height", "100%");
    foreign.append(wrapper);
    const sheet = svg("svg");
    sheet.setAttribute("width", width);
    sheet.setAttribute("height", height);
    sheet.append(foreign);
    const image = new Image();
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serializer.serializeToString(sheet))}`;
    await image.decode();
    const { canvas, context } = canvasOf(width, height);
    context.drawImage(image, 0, 0);
    return canvas;
  }

  async function slideCanvas(slide, annotation) {
    const ratio = slide.width / slide.height;
    if (!Number.isFinite(ratio) || ratio <= 0) throw new Error("Ungültiges Folienformat");
    const { elements, background, urls } = BoardPresentation.makeSlide(slide);
    const artwork = document.createElement("div");
    artwork.className = "slide-content";
    artwork.style.background = background;
    artwork.append(elements);
    try {
      await embedSlideImages(artwork);
      const layers = [artwork];
      if (annotation) layers.push(drawingSvg(annotation, { left: 0, top: 0, width: 1000, height: 1000 / ratio }));
      return await toCanvas(layers, ratio);
    } finally {
      SlidePreview.revokeImageUrls(urls);
    }
  }

  function taskLines(text, context) {
    const lines = [];
    for (const paragraph of text.replace(/\t/g, "    ").split(/\r?\n/)) {
      let line = "";
      for (const token of paragraph.match(/\s+|\S+/g) ?? []) {
        if (context.measureText(line + token).width <= pixelWidth) {
          line += token;
          continue;
        }
        if (line.trim()) lines.push(line.trimEnd());
        line = "";
        if (!token.trim()) continue;
        if (context.measureText(token).width <= pixelWidth) {
          line = token;
          continue;
        }
        for (const { segment } of graphemes.segment(token)) {
          if (context.measureText(line + segment).width > pixelWidth) {
            lines.push(line);
            line = "";
          }
          line += segment;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function addTasks(tasks, addPage) {
    const lineHeight = 42;
    const height = Math.floor(pixelWidth * pageHeight / pageWidth);
    const maxLines = Math.floor(height / lineHeight);
    const { canvas, context } = canvasOf(pixelWidth, height);
    context.font = '32px "Segoe UI", Arial, sans-serif';
    context.textBaseline = "top";
    context.fillStyle = "#101b2c";
    tasks.forEach((text, index) => {
      if (!text.trim()) return;
      const lines = taskLines(text, context);
      for (let start = 0; start < lines.length; start += maxLines) {
        context.fillStyle = "#fff";
        context.fillRect(0, 0, pixelWidth, height);
        context.fillStyle = "#101b2c";
        lines.slice(start, start + maxLines).forEach((line, row) => context.fillText(line, 0, row * lineHeight));
        addPage(`Aufgabe ${index + 1}${start ? " (Fortsetzung)" : ""}`, canvas, true);
      }
    });
  }

  async function makePdf(tasks, { decks, boards, boardRatio }) {
    const pdf = new window.jspdf.jsPDF({
      orientation: "landscape", format: "a4", compress: true, putOnlyUsedFonts: true
    });
    pdf.setProperties({ title: "Tafelbild" });
    let pageCount = 0;
    function addPage(title, canvas, alignTop = false) {
      if (pageCount++) pdf.addPage();
      pdf.setTextColor("#132938");
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(15);
      pdf.text(title, margin, 17);
      pdf.setDrawColor("#c1d5dc");
      pdf.setLineWidth(.3);
      pdf.line(margin, 21, 297 - margin, 21);
      const scale = Math.min(pageWidth / canvas.width, pageHeight / canvas.height);
      const width = canvas.width * scale;
      const height = canvas.height * scale;
      const top = alignTop ? contentTop : contentTop + (pageHeight - height) / 2;
      pdf.addImage(canvas, "PNG", (297 - width) / 2, top, width, height, undefined, "FAST");
    }

    addTasks(tasks, addPage);
    for (const [deckIndex, deck] of decks.entries()) {
      for (const [slideIndex, { slide, annotation }] of deck.entries()) {
        const canvas = await slideCanvas(slide, annotation);
        addPage(`Präsentation ${deckIndex + 1} - Folie ${slideIndex + 1}`, canvas);
      }
    }
    for (const [index, board] of boards.entries()) {
      if (!board) continue;
      const bounds = boardBounds(board.layer, boardRatio);
      const drawing = drawingSvg(board.layer, bounds);
      DrawingBoard.renderBackground(drawing, board.background);
      const canvas = await toCanvas([drawing], bounds.width / bounds.height);
      addPage(`Whiteboard ${index + 1}`, canvas);
    }
    return pdf;
  }

  function filename() {
    const prefix = prefixInput.value.normalize("NFC")
      .replace(/[\u0000-\u001f<>:"/\\|?*]+/g, "-")
      .replace(/^[\s.-]+|[\s.-]+$/g, "");
    return `${prefix ? `${prefix}-` : ""}Tafelbild-${pendingExport.date}.pdf`;
  }

  function showFilename() {
    filenamePreview.textContent = filename();
  }

  prefixInput.addEventListener("input", showFilename);
  document.getElementById("cancelPdf").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (!dialog.open) pendingExport = null;
  });
  download.addEventListener("click", () => {
    if (download.disabled) return;
    const tasks = captureTasks();
    const lesson = BoardPresentation.capture();
    if (!tasks.some(task => task.trim()) && !lesson.decks.length && !lesson.boards.some(Boolean)) {
      showStatus("Das Tafelbild ist noch leer.", 4500);
      return;
    }
    pendingExport = { tasks, lesson, date: document.getElementById("clockDate").dateTime };
    prefixInput.value = "";
    showFilename();
    showStatus("");
    dialog.showModal();
  });

  document.getElementById("pdfForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (download.disabled || !pendingExport) return;
    const name = filename();
    const { tasks, lesson } = pendingExport;
    dialog.close();
    download.disabled = true;
    showStatus("Tafelbild wird als PDF erstellt …");
    try {
      const pdf = await makePdf(tasks, lesson);
      pdf.save(name);
      showStatus("Tafelbild als PDF heruntergeladen.", 3500);
    } catch (error) {
      console.error(error);
      showStatus("Das Tafelbild konnte nicht als PDF erstellt werden.", 7500);
    } finally {
      download.disabled = false;
    }
  });
})();
