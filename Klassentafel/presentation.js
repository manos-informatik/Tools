function asDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

const BoardPresentation = (() => {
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
  const whiteboard = byId("whiteboardPanel");
  const whiteboardArea = byId("whiteboardArea");
  const whiteboardButton = byId("whiteboardButton");
  const boardChoices = byId("boardChoices");
  const presentationButton = byId("presentationButton");
  const sizeButton = byId("slideSize");
  const previous = byId("slidePrev");
  const next = byId("slideNext");
  const slideError = byId("slideError");
  let deck = null;
  let slideIndex = 0;
  let expanded = false;
  let boardOpen = false;
  let boardDrawings = [DrawingBoard.createScene()];
  const lessonDecks = [];
  let activeBoard = 0;
  let boardRatio = null;
  let pasteRequest = 0;
  let imageUrls = [];
  let pendingRead = null;

  function updateLayout() {
    DrawingBoard.finishGestures();
    const withTasks = Boolean(deck?.withTasks && !expanded);
    panel.hidden = !deck || boardOpen;
    whiteboard.hidden = !boardOpen;
    byId("boardSwitcher").hidden = !boardOpen;
    taskPanel.hidden = boardOpen || Boolean(deck && !withTasks);
    byId("templatesButton").hidden = taskPanel.hidden;
    boardMain.classList.toggle("with-slide-tasks", withTasks && !boardOpen);
    document.body.classList.toggle("slides-expanded", expanded && !boardOpen);
    document.body.classList.toggle("whiteboard-open", boardOpen);
    whiteboardButton.setAttribute("aria-pressed", String(boardOpen));
    const presentationLabel = boardOpen && deck ? "Zur Präsentation wechseln" : "Präsentation öffnen";
    presentationButton.setAttribute("aria-label", presentationLabel);
    presentationButton.title = presentationLabel;
    if (boardOpen && deck) presentationButton.removeAttribute("aria-haspopup");
    else presentationButton.setAttribute("aria-haspopup", "dialog");

    if (boardOpen) {
      const boardPaper = byId("whiteboardPaper");
      const toolbar = byId("whiteboardTools");
      DrawingBoard.show(boardPaper, toolbar, boardDrawings[activeBoard], boardRatio ?? 16 / 9);
      const { clientWidth, clientHeight } = whiteboardArea;
      if (boardRatio === null && clientWidth && clientHeight) {
        boardRatio = clientWidth / clientHeight;
      }
      DrawingBoard.fitWhiteboard(boardRatio ?? 16 / 9);
    } else if (deck) {
      showSlideDrawing(deck, slideIndex);
    } else {
      DrawingBoard.hide();
    }

    const label = expanded ? "Folie verkleinern" : "Folie vergrößern";
    sizeButton.title = label;
    sizeButton.setAttribute("aria-label", label);
    sizeButton.setAttribute("aria-pressed", String(expanded));
    sizeButton.querySelector("use").setAttribute("href", expanded ? "#icon-exit-fullscreen" : "#icon-fullscreen");
  }

  function showSlideDrawing(presentation, index) {
    const slide = presentation.slides[index];
    const drawing = presentation.drawings[index] ??= DrawingBoard.createScene();
    DrawingBoard.show(paper, byId("slideTools"), drawing, slide.width / slide.height, presentation.navigation);
  }

  function slideContent(slide) {
    const elements = slide.elements ?? [];
    // Manche Exporte speichern Datum und Foliennummer als gewöhnliche Textfelder.
    // Die Paarung auf gleicher Höhe grenzt sie von Datumsangaben und Zahlen im Inhalt ab.
    const footer = elements.filter(element => element.kind === "text" && element.top >= slide.height * .85);
    const textOf = element => element.paragraphs
      .map(paragraph => paragraph.runs.map(run => run.text).join("")).join("\n").trim().replace(/^[•●]\s*/, "");
    const dates = footer.filter(element => element.left < slide.width * .5 &&
      /^(?:\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d{2}-\d{2})\.?$/.test(textOf(element)));
    const numbers = footer.filter(element => element.left >= slide.width * .5 && /^\d{1,4}$/.test(textOf(element)));
    const hidden = new Set();
    for (const date of dates) {
      for (const number of numbers) {
        if (Math.abs(date.top - number.top) <= slide.height * .04) {
          hidden.add(date);
          hidden.add(number);
        }
      }
    }
    return elements.filter(element => !hidden.has(element));
  }

  function makeSlide(slide) {
    const elements = document.createDocumentFragment();
    const urls = [];
    let background;
    try {
      background = slide.background ? SlidePreview.pptFillCss(slide.background) : "white";
      for (const element of slideContent(slide)) {
        elements.append(SlidePreview.renderPptxElement(element, slide, urls));
      }
      if (!slide.elements?.length) {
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
    return { elements, background, urls };
  }

  function displaySlide(presentation, index) {
    const slide = presentation.slides[index];
    const ratio = slide.width / slide.height;
    if (!Number.isFinite(ratio) || ratio <= 0) throw new Error("Ungültiges Folienformat");
    const { elements, background, urls } = makeSlide(slide);
    content.replaceChildren(elements);
    content.style.background = background;
    SlidePreview.revokeImageUrls(imageUrls);
    imageUrls = urls;
    slideIndex = index;
    previous.disabled = index === 0;
    next.disabled = index === presentation.slides.length - 1;
    slideError.hidden = true;
  }

  function turnPage(step) {
    const index = slideIndex + step;
    if (!deck || index < 0 || index >= deck.slides.length) return;
    try {
      displaySlide(deck, index);
      showSlideDrawing(deck, index);
    } catch {
      slideError.textContent = `Folie ${index + 1} konnte nicht angezeigt werden.`;
      slideError.hidden = false;
    }
  }

  function unload() {
    deck = null;
    expanded = false;
    content.replaceChildren();
    SlidePreview.revokeImageUrls(imageUrls);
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

  presentationButton.addEventListener("click", () => {
    if (boardOpen && deck) {
      boardOpen = false;
      pasteRequest++;
      updateLayout();
      return;
    }
    fileInput.value = "";
    tasksChoice.checked = deck?.withTasks ?? false;
    byId("closeDeck").hidden = !deck;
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
      const loaded = {
        slides, drawings: [], withTasks: tasksChoice.checked,
        navigation: { tool: "present", turnPage }
      };
      displaySlide(loaded, 0);
      deck = loaded;
      lessonDecks.push(loaded);
      expanded = false;
      boardOpen = false;
      pasteRequest++;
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
  whiteboardButton.addEventListener("click", () => {
    boardOpen = !boardOpen;
    pasteRequest++;
    showPasteStatus("");
    updateLayout();
  });
  function chooseBoard(index) {
    activeBoard = index;
    pasteRequest++;
    showPasteStatus("");
    for (const button of boardChoices.children) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.board) === index));
    }
    updateLayout();
  }

  boardChoices.addEventListener("click", event => {
    const option = event.target.closest("[data-board]");
    if (option && Number(option.dataset.board) !== activeBoard) chooseBoard(Number(option.dataset.board));
  });
  byId("addBoard").addEventListener("click", () => {
    const index = boardDrawings.length;
    boardDrawings.push(DrawingBoard.createScene());
    const button = document.createElement("button");
    button.type = "button";
    button.className = "task-number";
    button.dataset.board = String(index);
    button.textContent = String(index + 1);
    button.setAttribute("aria-label", `Tafel ${index + 1}`);
    boardChoices.append(button);
    chooseBoard(index);
    button.focus();
  });
  new ResizeObserver(() => {
    if (boardOpen && boardRatio) DrawingBoard.fitWhiteboard(boardRatio);
  }).observe(whiteboardArea);
  document.addEventListener("keydown", event => {
    if (!deck || boardOpen || document.querySelector("dialog[open], :popover-open") || event.defaultPrevented ||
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
  byId("resetButton").addEventListener("click", () => {
    boardDrawings = [DrawingBoard.createScene()];
    lessonDecks.length = 0;
    activeBoard = 0;
    const first = boardChoices.firstElementChild;
    first.setAttribute("aria-pressed", "true");
    boardChoices.replaceChildren(first);
    boardRatio = null;
    pasteRequest++;
    unload();
  });

  function showPasteStatus(message) {
    const output = byId("pasteStatus");
    output.textContent = message;
    output.hidden = !message;
  }

  const imageTypes = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/bmp"];

  async function readClipboard() {
    if (navigator.clipboard?.read) {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = imageTypes.find(candidate => item.types.includes(candidate));
        if (type) return { image: await item.getType(type) };
      }
      for (const item of items) {
        if (item.types.includes("text/plain")) return { text: await (await item.getType("text/plain")).text() };
      }
      return {};
    }
    return { text: await navigator.clipboard.readText() };
  }

  async function pasteFrom(read) {
    const request = ++pasteRequest;
    const available = () => request === pasteRequest && boardOpen;
    showPasteStatus("");
    try {
      const { image, text } = await read();
      if (!available()) return;
      if (image) {
        const element = new Image();
        element.alt = "Bild aus der Zwischenablage";
        element.draggable = false;
        element.src = await asDataUrl(image);
        await element.decode();
        if (available()) DrawingBoard.place(element, element.naturalWidth, element.naturalHeight, { resizable: true });
      } else if (text?.trim()) {
        const element = document.createElement("div");
        element.className = "board-paste-text measure-paste";
        element.textContent = text;
        document.body.append(element);
        const { width, height } = element.getBoundingClientRect();
        element.remove();
        element.classList.remove("measure-paste");
        DrawingBoard.place(element, Math.ceil(width), Math.ceil(height));
      } else {
        showPasteStatus("Die Zwischenablage enthält keinen Text und kein unterstütztes Bild.");
      }
    } catch {
      if (available()) showPasteStatus("Einfügen per Tastatur versuchen (Strg+V oder ⌘+V).");
    }
  }

  byId("pasteBoard").addEventListener("click", () => pasteFrom(readClipboard));
  document.addEventListener("paste", event => {
    if (!boardOpen || document.querySelector("dialog[open], :popover-open") ||
        event.target.closest("input, textarea, [contenteditable]")) return;
    event.preventDefault();
    const image = [...event.clipboardData.files].find(file => imageTypes.includes(file.type));
    const text = event.clipboardData.getData("text/plain");
    pasteFrom(() => ({ image, text }));
  });

  function capture() {
    return {
      decks: lessonDecks.map(({ slides, drawings }) => slides.map((slide, index) => ({
        slide, annotation: DrawingBoard.capture(drawings[index])
      }))),
      boards: boardDrawings.map(board => {
        const layer = DrawingBoard.capture(board);
        return layer && { layer, background: board.background };
      }),
      boardRatio: boardRatio ?? 16 / 9
    };
  }
  return { capture, makeSlide };
})();
