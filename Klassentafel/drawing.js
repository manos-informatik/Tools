const DrawingBoard = (() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const svg = name => document.createElementNS("http://www.w3.org/2000/svg", name);
  const ink = svg("svg");
  ink.id = "slideInk";
  ink.classList.add("slide-ink");
  const tools = byId("drawingTools");
  const palette = byId("inkPalette");
  const spectrum = byId("inkSpectrum");
  const swatches = [...byId("inkColors").children];
  const presets = [
    ["Schwarz", "#000000"], ["Weiß", "#ffffff"], ["Rot", "#d02030"], ["Blau", "#185dcc"],
    ["Grün", "#218344"], ["Gelb", "#ffd52a"], ["Violett", "#8d42bf"]
  ];
  const colors = [presets[0][1], presets[2][1], presets[3][1]];
  const toolButtons = { pen: byId("slidePen"), marker: byId("slideMarker"), eraser: byId("slideEraser") };
  const undo = byId("inkUndo");
  const redo = byId("inkRedo");
  const fix = byId("fixPaste");
  let activeColor = 0;
  let tool = "pen";
  let scene = null;
  let gesture = null;
  let placing = null;
  let strokeId = 0;

  function createScene() {
    return { layer: svg("g"), undo: [], redo: [] };
  }

  function show(paper, toolbar, nextScene, ratio) {
    if (scene !== nextScene) {
      finishPlacement();
      finishGesture();
      palette.hidePopover();
      scene = nextScene;
      ink.replaceChildren(scene.layer);
      paper.append(ink);
      toolbar.append(tools);
      tools.hidden = false;
      updateHistory();
    }
    ink.setAttribute("viewBox", `0 0 1000 ${1000 / ratio}`);
    paper.style.setProperty("--slide-ratio", ratio);
  }

  function hide() {
    finishPlacement();
    finishGesture();
    palette.hidePopover();
    scene = null;
    ink.replaceChildren();
    ink.remove();
    tools.hidden = true;
  }

  function fitWhiteboard(ratio) {
    if (!scene || !ink.clientWidth || !ink.clientHeight) return;
    const drawing = scene.layer.getBBox();
    const left = Math.min(0, drawing.x - 12);
    const top = Math.min(0, drawing.y - 12);
    const width = Math.max(1000, drawing.x + drawing.width + 12) - left;
    const height = Math.max(1000 / ratio, drawing.y + drawing.height + 12) - top;
    const viewportRatio = ink.clientWidth / ink.clientHeight;
    const viewWidth = Math.max(width, height * viewportRatio);
    const viewHeight = Math.max(height, width / viewportRatio);
    ink.setAttribute("viewBox", `${left - (viewWidth - width) / 2} ${top - (viewHeight - height) / 2} ${viewWidth} ${viewHeight}`);
    ink.style.setProperty("--resize-handle", `${26 * viewWidth / ink.clientWidth}px`);
  }

  function updateHistory() {
    undo.disabled = !placing && !scene.undo.length;
    redo.disabled = Boolean(placing) || !scene.redo.length;
  }

  function remember(before) {
    const after = [...scene.layer.children];
    if (before.length === after.length && after.every((node, index) => node === before[index])) return;
    scene.undo.push({ before, after });
    scene.redo.length = 0;
    updateHistory();
  }

  function stepHistory(forward) {
    if (!scene) return;
    finishPlacement();
    finishGesture();
    const source = forward ? scene.redo : scene.undo;
    const destination = forward ? scene.undo : scene.redo;
    const entry = source.pop();
    if (!entry) return;
    scene.layer.replaceChildren(...(forward ? entry.after : entry.before));
    destination.push(entry);
    updateHistory();
    if (document.activeElement === (forward ? redo : undo) && (forward ? redo : undo).disabled) {
      (forward ? undo : redo).focus();
    }
  }

  undo.addEventListener("click", () => stepHistory(false));
  redo.addEventListener("click", () => stepHistory(true));
  document.addEventListener("keydown", event => {
    if (!scene || event.defaultPrevented || document.querySelector("dialog[open], :popover-open") ||
        event.target.closest("input, textarea, select, [contenteditable]")) return;
    if (placing && (event.key === "Escape" || (event.key === "Enter" && event.target === ink.closest("section")))) {
      event.preventDefault();
      finishPlacement();
    } else if ((event.ctrlKey || event.metaKey) && !event.altKey && ["z", "y"].includes(event.key.toLowerCase())) {
      event.preventDefault();
      stepHistory(event.shiftKey || event.key.toLowerCase() === "y");
    }
  });

  function chooseTool(nextTool) {
    finishPlacement();
    finishGesture();
    tool = nextTool;
    ink.classList.toggle("is-erasing", tool === "eraser");
    for (const [name, button] of Object.entries(toolButtons)) {
      button.setAttribute("aria-pressed", String(name === tool));
    }
  }

  for (const [name, button] of Object.entries(toolButtons)) {
    button.addEventListener("click", () => chooseTool(name));
  }

  function renderColors() {
    swatches.forEach((button, index) => {
      const color = colors[index];
      const name = presets.find(([, value]) => value === color)?.[0] ?? color;
      button.style.setProperty("--ink-color", color);
      button.setAttribute("aria-label", `Farbe ${index + 1}, ${name}`);
      button.title = index === activeColor ? `${name} ändern` : name;
      button.setAttribute("aria-pressed", String(index === activeColor));
      button.setAttribute("aria-expanded", String(index === activeColor && palette.matches(":popover-open")));
    });
  }

  function useColor(color) {
    colors[activeColor] = color;
    if (tool === "eraser") chooseTool("pen");
    renderColors();
  }

  swatches.forEach((button, index) => button.addEventListener("click", () => {
    if (index !== activeColor) {
      palette.hidePopover();
      activeColor = index;
      useColor(colors[index]);
      return;
    }
    spectrum.value = colors[index];
    palette.togglePopover({ source: button });
    if (palette.matches(":popover-open")) byId("inkPresets").firstElementChild.focus();
    renderColors();
  }));
  for (const [name, color] of presets) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "button ink-color";
    button.style.setProperty("--ink-color", color);
    button.setAttribute("aria-label", name);
    button.title = name;
    button.addEventListener("click", () => {
      useColor(color);
      palette.hidePopover();
      swatches[activeColor].focus();
    });
    byId("inkPresets").append(button);
  }
  palette.addEventListener("toggle", renderColors);
  spectrum.addEventListener("input", () => useColor(spectrum.value));
  renderColors();

  function finishGesture() {
    if (!gesture) return;
    const { pointerId, before } = gesture;
    gesture = null;
    if (ink.hasPointerCapture(pointerId)) ink.releasePointerCapture(pointerId);
    if (before) remember(before);
  }

  function finishPlacement() {
    if (!placing) return;
    finishGesture();
    placing.node.classList.remove("placing");
    placing.handle?.remove();
    const { before } = placing;
    placing = null;
    remember(before);
    fix.hidden = true;
  }

  fix.addEventListener("click", () => {
    ink.closest("section").focus({ preventScroll: true });
    finishPlacement();
  });

  function place(content, width, height, { resizable = false } = {}) {
    finishPlacement();
    finishGesture();
    const bounds = ink.viewBox.baseVal;
    const initialScale = resizable ? Math.max(1, 100 / Math.max(width, height)) : 1;
    const scale = Math.min(initialScale, bounds.width * .76 / width, bounds.height * .76 / height);
    const node = svg("foreignObject");
    node.classList.add("board-item", "placing");
    node.setAttribute("x", bounds.x + (bounds.width - width * scale) / 2);
    node.setAttribute("y", bounds.y + (bounds.height - height * scale) / 2);
    const frame = document.createElement("div");
    frame.className = "board-item-frame";
    frame.style.width = `${width}px`;
    frame.style.height = `${height}px`;
    frame.append(content);
    node.append(frame);
    placing = { node, frame, width, height, before: [...scene.layer.children] };
    setPlacementScale(scale);
    if (resizable) {
      const handle = document.createElement("button");
      handle.type = "button";
      handle.className = "resize-paste";
      handle.textContent = "↘";
      handle.setAttribute("aria-label", "Bildgröße ändern");
      handle.title = "Bildgröße ändern";
      handle.addEventListener("keydown", event => {
        const larger = ["ArrowRight", "ArrowDown"].includes(event.key);
        if (!larger && !["ArrowLeft", "ArrowUp"].includes(event.key)) return;
        event.preventDefault();
        const current = node.width.baseVal.value / width;
        resizePlacement(current * (larger ? 1.1 : 1 / 1.1));
      });
      placing.handle = handle;
      node.append(handle);
    }
    scene.layer.append(node);
    fix.hidden = false;
    updateHistory();
    ink.closest("section").focus({ preventScroll: true });
  }

  function setPlacementScale(scale) {
    const { node, frame, width, height } = placing;
    node.setAttribute("width", width * scale);
    node.setAttribute("height", height * scale);
    frame.style.transform = `scale(${scale})`;
  }

  function resizePlacement(scale) {
    const { node, width, height } = placing;
    const bounds = ink.viewBox.baseVal;
    const maxScale = Math.min((bounds.x + bounds.width - node.x.baseVal.value) / width,
      (bounds.y + bounds.height - node.y.baseVal.value) / height);
    const minScale = Math.min(maxScale, 40 * bounds.width / ink.clientWidth / Math.max(width, height));
    setPlacementScale(Math.max(minScale, Math.min(scale, maxScale)));
  }

  function pointAt(event, inverse) {
    const point = ink.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(inverse);
  }

  function eraseTo(x, y) {
    const dx = x - gesture.x;
    const dy = y - gesture.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
    for (let i = 1; i <= steps; i++) {
      const hit = document.elementFromPoint(gesture.x + dx * i / steps, gesture.y + dy * i / steps);
      if (ink.contains(hit)) hit.closest(".ink-stroke")?.remove();
    }
    gesture.x = x;
    gesture.y = y;
  }

  ink.addEventListener("pointerdown", event => {
    if (!scene || gesture || event.button !== 0) return;
    event.preventDefault();
    ink.closest("section").focus({ preventScroll: true });
    const inverse = ink.getScreenCTM().inverse();
    const point = pointAt(event, inverse);
    const moving = placing?.node.contains(event.target) ? placing.node : null;
    if (!moving) finishPlacement();
    ink.setPointerCapture(event.pointerId);
    gesture = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    if (moving) {
      if (placing.handle?.contains(event.target)) {
        gesture.resize = { x: point.x, y: point.y, scale: moving.width.baseVal.value / placing.width };
      } else {
        gesture.move = { node: moving, dx: point.x - moving.x.baseVal.value, dy: point.y - moving.y.baseVal.value };
      }
      return;
    }

    gesture.before = [...scene.layer.children];
    if (tool === "eraser") {
      eraseTo(event.clientX, event.clientY);
      return;
    }
    const stroke = svg("g");
    stroke.classList.add("ink-stroke");
    stroke.setAttribute("stroke", colors[activeColor]);
    stroke.setAttribute("stroke-width", tool === "marker" ? "21" : "4");
    if (tool === "marker") stroke.setAttribute("opacity", ".28");
    const line = svg("polyline");
    line.id = `ink-stroke-${++strokeId}`;
    const hitArea = svg("use");
    hitArea.setAttribute("href", `#${line.id}`);
    stroke.append(line, hitArea);
    scene.layer.append(stroke);
    gesture.line = line;
    line.points.appendItem(point);
    line.points.appendItem(point); // Ein einzelnes Antippen ergibt einen Punkt.
  });

  function movePointer(event) {
    if (gesture?.pointerId !== event.pointerId) return;
    if (gesture.resize) {
      const { x, y, scale } = gesture.resize;
      const { width, height } = placing;
      const point = pointAt(event, ink.getScreenCTM().inverse());
      const change = ((point.x - x) * width + (point.y - y) * height) / (width ** 2 + height ** 2);
      resizePlacement(scale + change);
    } else if (gesture.move) {
      const { node, dx, dy } = gesture.move;
      const point = pointAt(event, ink.getScreenCTM().inverse());
      const bounds = ink.viewBox.baseVal;
      node.setAttribute("x", Math.max(bounds.x, Math.min(point.x - dx, bounds.x + bounds.width - node.width.baseVal.value)));
      node.setAttribute("y", Math.max(bounds.y, Math.min(point.y - dy, bounds.y + bounds.height - node.height.baseVal.value)));
    } else if (gesture.line) {
      const inverse = ink.getScreenCTM().inverse();
      const samples = event.getCoalescedEvents?.();
      for (const sample of samples?.length ? samples : [event]) {
        gesture.line.points.appendItem(pointAt(sample, inverse));
      }
    } else {
      eraseTo(event.clientX, event.clientY);
    }
  }

  ink.addEventListener("pointermove", movePointer);
  ink.addEventListener("pointerup", event => {
    if (gesture?.pointerId !== event.pointerId) return;
    movePointer(event);
    finishGesture();
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    ink.addEventListener(type, event => {
      if (gesture?.pointerId === event.pointerId) finishGesture();
    });
  }
  return { createScene, show, hide, place, finishGesture, fitWhiteboard };
})();
