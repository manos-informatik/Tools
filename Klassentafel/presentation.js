(() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const dialog = byId("presentationDialog");
  const fileInput = byId("presentationFile");
  const tasksChoice = byId("presentationTasks");
  const apply = byId("applyPresentation");
  const status = byId("importStatus");
  const panel = byId("presentationPanel");
  const boardMain = panel.parentElement;
  const taskPanel = boardMain.querySelector(".task-panel");
  const paper = byId("slidePaper");
  const content = byId("slideContent");
  const ink = byId("slideInk");
  const sizeButton = byId("slideSize");
  const previous = byId("slidePrev");
  const next = byId("slideNext");
  const pen = byId("slidePen");
  const eraser = byId("slideEraser");
  const color = byId("inkColor");
  const slideError = byId("slideError");
  const svgElement = name => document.createElementNS("http://www.w3.org/2000/svg", name);
  let deck = null;
  let slideIndex = 0;
  let expanded = false;
  let imageUrls = [];
  let pendingRead = null;
  let gesture = null;
  let strokeId = 0;

  function endGesture() {
    if (!gesture) return;
    const { pointerId } = gesture;
    gesture = null;
    if (ink.hasPointerCapture(pointerId)) ink.releasePointerCapture(pointerId);
  }

  function updateLayout() {
    endGesture();
    const withTasks = Boolean(deck?.withTasks && !expanded);
    panel.hidden = !deck;
    taskPanel.hidden = Boolean(deck && !withTasks);
    byId("templatesButton").hidden = taskPanel.hidden;
    boardMain.classList.toggle("with-slide-tasks", withTasks);
    document.body.classList.toggle("slides-expanded", expanded);
    const label = expanded ? "Folie verkleinern" : "Folie vergrößern";
    sizeButton.title = label;
    sizeButton.setAttribute("aria-label", label);
    sizeButton.setAttribute("aria-pressed", String(expanded));
    sizeButton.querySelector("use").setAttribute("href", expanded ? "#icon-exit-fullscreen" : "#icon-fullscreen");
  }

  function setEraser(active) {
    endGesture();
    ink.classList.toggle("is-erasing", active);
    pen.setAttribute("aria-pressed", String(!active));
    eraser.setAttribute("aria-pressed", String(active));
  }

  function displaySlide(presentation, index) {
    const slide = presentation.slides[index];
    const ratio = slide.width / slide.height;
    if (!Number.isFinite(ratio) || ratio <= 0) throw new Error("Ungültiges Folienformat");
    const elements = document.createDocumentFragment();
    const urls = [];
    let background;
    try {
      background = slide.background ? SlidePreview.pptFillCss(slide.background) : "white";
      for (const element of slide.elements ?? []) {
        elements.append(SlidePreview.renderPptxElement(element, slide, urls));
      }
      if (!elements.childElementCount) {
        for (const paragraph of slide.paragraphs) {
          const line = document.createElement("p");
          line.textContent = paragraph.runs.map(run => run.text).join("");
          elements.append(line);
        }
      }
    } catch (error) {
      SlidePreview.revokeImageUrls(urls);
      throw error;
    }

    endGesture();
    content.replaceChildren(elements);
    content.style.background = background;
    SlidePreview.revokeImageUrls(imageUrls);
    imageUrls = urls;
    paper.style.setProperty("--slide-ratio", ratio);
    ink.setAttribute("viewBox", `0 0 1000 ${1000 / ratio}`);
    const drawing = presentation.drawings[index] ??= svgElement("g");
    ink.replaceChildren(drawing);
    slideIndex = index;
    byId("slideNumber").textContent = `${index + 1} / ${presentation.slides.length}`;
    previous.disabled = index === 0;
    next.disabled = index === presentation.slides.length - 1;
    slideError.hidden = true;
  }

  function turnPage(step) {
    const index = slideIndex + step;
    if (!deck || index < 0 || index >= deck.slides.length) return;
    try {
      displaySlide(deck, index);
    } catch {
      slideError.textContent = `Folie ${index + 1} konnte nicht angezeigt werden.`;
      slideError.hidden = false;
    }
  }

  function unload() {
    deck = null;
    expanded = false;
    ink.replaceChildren();
    content.replaceChildren();
    SlidePreview.revokeImageUrls(imageUrls);
    setEraser(false);
    updateLayout();
  }

  async function readSlides(file, format, signal) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    signal.throwIfAborted();
    // Beim direkten Öffnen einer HTML-Datei erlauben Browser keine lokalen Worker-Skripte.
    if (location.protocol === "file:" || !window.Worker) {
      const parse = format === "odp" ? SlidePreview.parseOdp : SlidePreview.parsePptx;
      return parse(bytes, file.name).slides;
    }
    const worker = new Worker("./slide-reader.js");
    try {
      return await new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        worker.onmessage = ({ data }) => data.error ? reject(new Error("Lesefehler")) : resolve(data.slides);
        worker.onerror = () => reject(new Error("Lesefehler"));
        worker.postMessage({ bytes, name: file.name, format }, [bytes.buffer]);
      });
    } finally {
      worker.terminate();
    }
  }

  function updateImportButton() {
    const file = fileInput.files[0];
    apply.textContent = file || !deck ? "Laden" : "Übernehmen";
    apply.disabled = Boolean(pendingRead || (!file && !deck));
  }

  function cancelRead() {
    pendingRead?.abort();
    pendingRead = null;
    fileInput.disabled = false;
    updateImportButton();
  }

  byId("presentationButton").addEventListener("click", () => {
    fileInput.value = "";
    tasksChoice.checked = deck?.withTasks ?? false;
    byId("closeDeck").hidden = !deck;
    byId("currentDeck").hidden = !deck;
    byId("currentDeck").textContent = deck ? `Geöffnet: ${deck.name}` : "";
    status.textContent = "";
    updateImportButton();
    dialog.showModal();
  });
  fileInput.addEventListener("change", () => {
    status.textContent = "";
    updateImportButton();
  });
  dialog.addEventListener("close", cancelRead);
  byId("cancelImport").addEventListener("click", () => dialog.close());
  byId("closeDeck").addEventListener("click", () => {
    unload();
    dialog.close();
  });
  byId("presentationForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (pendingRead) return;
    const file = fileInput.files[0];
    if (!file) {
      if (!deck) return;
      deck.withTasks = tasksChoice.checked;
      updateLayout();
      dialog.close();
      return;
    }
    const format = file.name.split(".").pop().toLowerCase();
    if (!["odp", "pptx"].includes(format)) {
      status.textContent = "Bitte eine PPTX- oder ODP-Datei auswählen.";
      return;
    }
    const request = new AbortController();
    pendingRead = request;
    fileInput.disabled = true;
    updateImportButton();
    status.textContent = "Folien werden geladen …";
    try {
      const slides = await readSlides(file, format, request.signal);
      if (request.signal.aborted || !dialog.open) return;
      const loaded = { name: file.name, slides, drawings: [], withTasks: tasksChoice.checked };
      displaySlide(loaded, 0);
      deck = loaded;
      expanded = false;
      byId("slideTitle").textContent = file.name.replace(/\.(pptx|odp)$/i, "");
      byId("slideTitle").title = file.name;
      setEraser(false);
      updateLayout();
      dialog.close();
    } catch {
      if (!request.signal.aborted) {
        status.textContent = "Die Präsentation konnte nicht geöffnet werden. Prüfe, ob die Datei intakt und ohne Passwort lesbar ist.";
      }
    } finally {
      if (pendingRead === request) {
        pendingRead = null;
        fileInput.disabled = false;
        updateImportButton();
      }
    }
  });

  previous.addEventListener("click", () => turnPage(-1));
  next.addEventListener("click", () => turnPage(1));
  sizeButton.addEventListener("click", () => {
    expanded = !expanded;
    updateLayout();
  });
  document.addEventListener("keydown", event => {
    if (!deck || document.querySelector("dialog[open]") || event.defaultPrevented ||
        event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest("input, textarea, select, [contenteditable]")) return;
    if (event.key === "Escape" && expanded) {
      expanded = false;
      updateLayout();
      sizeButton.focus();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      turnPage(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  byId("resetButton").addEventListener("click", unload);
  pen.addEventListener("click", () => setEraser(false));
  eraser.addEventListener("click", () => setEraser(true));
  color.addEventListener("input", () => setEraser(false));

  function addPoint(event) {
    const point = ink.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    gesture.line.points.appendItem(point.matrixTransform(ink.getScreenCTM().inverse()));
  }

  function eraseTo(x, y) {
    // Auch zwischen zwei schnellen Zeigerereignissen jede gekreuzte Linie treffen.
    const dx = x - gesture.x;
    const dy = y - gesture.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
    for (let i = 1; i <= steps; i++) {
      const hit = document.elementFromPoint(gesture.x + dx * i / steps, gesture.y + dy * i / steps);
      if (hit && ink.contains(hit)) hit.closest(".ink-stroke")?.remove();
    }
    gesture.x = x;
    gesture.y = y;
  }

  ink.addEventListener("pointerdown", event => {
    if (!deck || gesture || event.button !== 0) return;
    event.preventDefault();
    panel.focus({ preventScroll: true });
    ink.setPointerCapture(event.pointerId);
    gesture = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    if (ink.classList.contains("is-erasing")) {
      eraseTo(event.clientX, event.clientY);
      return;
    }
    const stroke = svgElement("g");
    stroke.classList.add("ink-stroke");
    stroke.setAttribute("stroke", color.value);
    stroke.setAttribute("stroke-width", "3.5");
    const line = svgElement("polyline");
    line.id = `ink-stroke-${++strokeId}`;
    const hitArea = svgElement("use");
    hitArea.setAttribute("href", `#${line.id}`);
    stroke.append(line, hitArea);
    deck.drawings[slideIndex].append(stroke);
    gesture.line = line;
    addPoint(event);
    addPoint(event); // Ein einzelnes Antippen ergibt einen Punkt.
  });

  function movePointer(event) {
    if (gesture?.pointerId !== event.pointerId) return;
    if (gesture.line) {
      const samples = event.getCoalescedEvents?.();
      for (const sample of samples?.length ? samples : [event]) addPoint(sample);
    } else {
      eraseTo(event.clientX, event.clientY);
    }
  }
  ink.addEventListener("pointermove", movePointer);
  ink.addEventListener("pointerup", event => {
    if (gesture?.pointerId !== event.pointerId) return;
    movePointer(event);
    endGesture();
  });
  for (const name of ["pointercancel", "lostpointercapture"]) {
    ink.addEventListener(name, event => {
      if (gesture?.pointerId === event.pointerId) endGesture();
    });
  }
})();
