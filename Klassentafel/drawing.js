const DrawingBoard = (() => {
  "use strict";

  const byId = id => document.getElementById(id);
  const svg = name => document.createElementNS("http://www.w3.org/2000/svg", name);
  const ink = svg("svg");
  ink.id = "slideInk";
  ink.classList.add("slide-ink");
  const widthPreview = svg("circle");
  widthPreview.classList.add("ink-width-preview");
  widthPreview.setAttribute("aria-hidden", "true");
  const tools = byId("drawingTools");
  const palette = byId("inkPalette");
  const spectrum = byId("inkSpectrum");
  const widthPanel = byId("inkWidthPanel");
  const widthSlider = byId("inkWidth");
  const backgroundPanel = byId("backgroundPanel");
  const lineWidths = {
    pen: { value: 2, min: 1, max: 14, step: .5, label: "Stiftbreite" },
    marker: { value: 21, min: 6, max: 50, step: 1, label: "Markerbreite" }
  };
  const markerOpacity = .28;
  const swatches = [...byId("inkColors").children];
  const presets = [
    ["Schwarz", "#000000"], ["Weiß", "#ffffff"], ["Rot", "#d02030"], ["Blau", "#185dcc"],
    ["Grün", "#218344"], ["Gelb", "#ffd52a"], ["Violett", "#8d42bf"]
  ];
  const colors = [presets[0][1], presets[2][1], presets[3][1]];
  const toolButtons = {
    present: byId("slidePresent"), pen: byId("slidePen"),
    marker: byId("slideMarker"), eraser: byId("slideEraser")
  };
  const undo = byId("inkUndo");
  const redo = byId("inkRedo");
  const editItems = byId("editBoardItems");
  const removeItem = byId("removeBoardItem");
  let activeColor = 0;
  const whiteboardTools = { tool: "pen" };
  let controls = whiteboardTools;
  let scene = null;
  const gestures = new Map();
  let eraseBefore = null;
  let editing = false;
  let placing = null;
  let strokeId = 0;

  function createScene() {
    const layer = svg("g");
    const strokes = svg("g");
    strokes.classList.add("stroke-layer");
    layer.append(strokes);
    return {
      layer, strokes, items: [], undo: [], redo: [],
      background: { pattern: "plain", spacing: 28 }
    };
  }

  function show(paper, toolbar, nextScene, ratio, nextControls = whiteboardTools) {
    if (scene !== nextScene) {
      setEditing(false);
      palette.hidePopover();
      widthPanel.hidePopover();
      backgroundPanel.hidePopover();
      scene = nextScene;
      ink.replaceChildren(scene.layer, widthPreview);
      paper.append(ink);
      toolbar.append(tools);
      tools.hidden = false;
      controls = nextControls;
      if (controls === whiteboardTools) updateBackgroundChoices();
      renderTools();
      updateHistory();
    }
    setViewBox(0, 0, 1000, 1000 / ratio);
    paper.style.setProperty("--slide-ratio", ratio);
  }

  function hide() {
    setEditing(false);
    palette.hidePopover();
    widthPanel.hidePopover();
    backgroundPanel.hidePopover();
    scene = null;
    controls = whiteboardTools;
    ink.replaceChildren();
    ink.remove();
    tools.hidden = true;
  }

  function setViewBox(x, y, width, height) {
    ink.setAttribute("viewBox", `${x} ${y} ${width} ${height}`);
    widthPreview.setAttribute("cx", x + width / 2);
    widthPreview.setAttribute("cy", y + height / 2);
    if (controls === whiteboardTools) renderBackground(ink, scene.background);
  }

  function updateBackgroundChoices() {
    const { pattern, spacing } = scene.background;
    for (const button of backgroundPanel.querySelectorAll("[data-pattern]")) {
      button.setAttribute("aria-pressed", String(button.dataset.pattern === pattern));
    }
    for (const button of backgroundPanel.querySelectorAll("[data-spacing]")) {
      button.disabled = pattern === "plain";
      button.setAttribute("aria-pressed", String(!button.disabled && Number(button.dataset.spacing) === spacing));
    }
  }

  backgroundPanel.addEventListener("click", event => {
    const button = event.target.closest("[data-pattern], [data-spacing]");
    if (!button || !scene || controls !== whiteboardTools) return;
    const { pattern, spacing } = button.dataset;
    scene.background = {
      pattern: pattern ?? scene.background.pattern,
      spacing: spacing ? Number(spacing) : scene.background.spacing
    };
    updateBackgroundChoices();
    renderBackground(ink, scene.background);
  });

  // Das Muster liegt unter der Zeichnung und bleibt bei Größenwechsel und PDF-Export
  // an denselben Tafelkoordinaten ausgerichtet. Es gehört nicht zum Zeichenverlauf.
  function renderBackground(target, { pattern, spacing }) {
    target.querySelector(".board-guides")?.remove();
    if (pattern === "plain") return;
    const { x, y, width, height } = target.viewBox.baseVal;
    const left = Math.floor(x / spacing) * spacing;
    const top = Math.floor(y / spacing) * spacing;
    const paths = [];
    for (let row = top; row < y + height; row += spacing) {
      paths.push(`M${left} ${row}H${x + width}`);
    }
    if (pattern === "grid") {
      for (let column = left; column < x + width; column += spacing) {
        paths.push(`M${column} ${top}V${y + height}`);
      }
    }
    const guides = svg("path");
    guides.classList.add("board-guides");
    guides.setAttribute("pointer-events", "none");
    guides.setAttribute("d", paths.join(""));
    const dots = pattern === "dots";
    guides.setAttribute("stroke", dots ? "#88a3bf" : "#b9cde0");
    guides.setAttribute("stroke-width", dots ? 2.2 : .8);
    if (dots) guides.setAttribute("stroke-dasharray", `0 ${spacing}`);
    target.prepend(guides);
  }

  function whiteboardBounds(layer, ratio) {
    if (!layer.querySelector(".board-item, .ink-stroke")) return { left: 0, top: 0, width: 1000, height: 1000 / ratio };
    const drawing = layer.getBBox();
    const left = Math.min(0, drawing.x - 12);
    const top = Math.min(0, drawing.y - 12);
    const width = Math.max(1000, drawing.x + drawing.width + 12) - left;
    const height = Math.max(1000 / ratio, drawing.y + drawing.height + 12) - top;
    return { left, top, width, height };
  }

  function fitWhiteboard(ratio) {
    if (!scene || !ink.clientWidth || !ink.clientHeight) return;
    const { left, top, width, height } = whiteboardBounds(scene.layer, ratio);
    const viewportRatio = ink.clientWidth / ink.clientHeight;
    const viewWidth = Math.max(width, height * viewportRatio);
    const viewHeight = Math.max(height, width / viewportRatio);
    setViewBox(left - (viewWidth - width) / 2, top - (viewHeight - height) / 2, viewWidth, viewHeight);
    ink.style.setProperty("--resize-handle", `${26 * viewWidth / ink.clientWidth}px`);
  }

  function updateHistory() {
    undo.disabled = !placing?.before && !scene.undo.length;
    redo.disabled = Boolean(placing?.before) || !scene.redo.length;
    editItems.disabled = !scene.items.length;
    removeItem.disabled = !placing;
  }

  function setEditing(next) {
    finishGestures();
    clearSelection();
    if (editing === next) return;
    editing = next;
    widthPanel.hidePopover();
    palette.hidePopover();
    // Nur während der Bearbeitung liegen alle eingefügten Elemente über der Schrift.
    if (editing) scene.layer.prepend(scene.strokes);
    else scene.layer.append(scene.strokes);
    ink.classList.toggle("is-editing", editing);
    editItems.setAttribute("aria-pressed", String(editing));
    editItems.querySelector("use").setAttribute("href", editing ? "#icon-check" : "#icon-move");
    editItems.querySelector("span").textContent = editing ? "Fertig" : "Bearbeiten";
    editItems.title = editing ? "Bearbeitung beenden (Esc)" : "Eingefügte Texte und Bilder bearbeiten";
    removeItem.hidden = !editing;
    renderTools();
  }

  editItems.addEventListener("click", () => {
    setEditing(!editing);
    ink.closest("section").focus({ preventScroll: true });
  });

  function removeSelection() {
    if (!placing) return;
    const { node } = placing;
    clearSelection();
    const before = scene.items;
    scene.items = before.filter(item => item.node !== node);
    node.remove();
    record({ items: true, before, after: scene.items });
    if (!scene.items.length) setEditing(false);
    ink.closest("section").focus({ preventScroll: true });
  }

  removeItem.addEventListener("click", removeSelection);

  function record(entry) {
    scene.undo.push(entry);
    scene.redo.length = 0;
    updateHistory();
  }

  function stepHistory(forward) {
    if (!scene) return;
    finishGestures();
    clearSelection();
    const source = forward ? scene.redo : scene.undo;
    const destination = forward ? scene.undo : scene.redo;
    const entry = source.pop();
    if (!entry) return;
    const state = forward ? entry.after : entry.before;
    if (entry.item) {
      applyGeometry(entry.item, state);
    } else if (entry.items) {
      scene.items = state;
      scene.layer.replaceChildren(...state.map(item => item.node), scene.strokes);
      if (!state.length) setEditing(false);
      else if (editing) scene.layer.prepend(scene.strokes);
    } else {
      scene.strokes.replaceChildren(...state);
    }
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
    if (editing && (event.key === "Escape" || (event.key === "Enter" && event.target === ink.closest("section")))) {
      event.preventDefault();
      setEditing(false);
    } else if (placing && event.key === "Delete") {
      event.preventDefault();
      removeSelection();
    } else if (editing && !gestures.size && !event.altKey && ["ArrowRight", "ArrowLeft"].includes(event.key)) {
      event.preventDefault();
      cycleSelection(scene.items, event.key === "ArrowRight" ? 1 : -1);
    } else if ((event.ctrlKey || event.metaKey) && !event.altKey && ["z", "y"].includes(event.key.toLowerCase())) {
      event.preventDefault();
      stepHistory(event.shiftKey || event.key.toLowerCase() === "y");
    }
  });

  function chooseTool(nextTool) {
    widthPanel.hidePopover();
    setEditing(false);
    controls.tool = nextTool;
    renderTools();
  }

  function renderTools() {
    const tool = editing ? null : controls.tool;
    toolButtons.present.hidden = !controls.turnPage;
    ink.classList.toggle("is-presenting", tool === "present");
    ink.classList.toggle("is-erasing", tool === "eraser");
    for (const [name, button] of Object.entries(toolButtons)) {
      button.setAttribute("aria-pressed", String(name === tool));
    }
    toolButtons.pen.title = tool === "pen" ? "Stiftbreite einstellen" : "Stift";
    toolButtons.marker.title = tool === "marker" ? "Markerbreite einstellen" : "Marker";
    renderWidthPreview();
  }

  for (const [name, button] of Object.entries(toolButtons)) {
    button.addEventListener("click", () => {
      if (!editing && name === controls.tool && lineWidths[name]) {
        openWidthPanel(name, button);
      } else {
        chooseTool(name);
      }
    });
  }

  function openWidthPanel(tool, button) {
    const { value, min, max, step, label } = lineWidths[tool];
    widthSlider.min = min;
    widthSlider.max = max;
    widthSlider.step = step;
    widthSlider.value = value;
    byId("inkWidthLabel").textContent = label;
    widthPanel.togglePopover({ source: button });
    if (widthPanel.matches(":popover-open")) widthSlider.focus({ preventScroll: true });
    renderWidthPreview();
  }

  function renderWidthPreview() {
    const { tool } = controls;
    const width = lineWidths[tool];
    const open = Boolean(width && widthPanel.matches(":popover-open"));
    widthPreview.classList.toggle("is-visible", open);
    toolButtons.pen.setAttribute("aria-expanded", String(open && tool === "pen"));
    toolButtons.marker.setAttribute("aria-expanded", String(open && tool === "marker"));
    if (open) {
      widthPreview.setAttribute("r", width.value / 2);
      widthPreview.setAttribute("fill", colors[activeColor]);
      widthPreview.setAttribute("opacity", tool === "marker" ? markerOpacity : 1);
    }
  }

  widthPanel.addEventListener("toggle", renderWidthPreview);
  widthSlider.addEventListener("input", () => {
    const width = lineWidths[controls.tool];
    if (!width || !widthPanel.matches(":popover-open")) return;
    width.value = widthSlider.valueAsNumber;
    renderWidthPreview();
  });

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
    if (editing || controls.tool === "eraser") chooseTool("pen");
    renderColors();
    renderWidthPreview();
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

  function finishGestures() {
    for (const pointerId of gestures.keys()) finishGesture(pointerId);
  }

  function finishGesture(pointerId) {
    const gesture = gestures.get(pointerId);
    if (!gesture) return;
    gestures.delete(pointerId);
    if (ink.hasPointerCapture(pointerId)) ink.releasePointerCapture(pointerId);
    // Ein Verlaufsschritt pro Finger, auch wenn die Finger in anderer Reihenfolge abheben.
    if (gesture.stroke) {
      const active = new Set(Array.from(gestures.values(), item => item.stroke));
      const after = [...scene.strokes.children].filter(node => !active.has(node));
      record({ before: after.filter(node => node !== gesture.stroke), after });
    } else if (gesture.erased) {
      if (gesture.erased.size) {
        const after = eraseBefore.filter(node => !gesture.erased.has(node));
        record({ before: eraseBefore, after });
        eraseBefore = after;
      }
      if (!gestures.size) eraseBefore = null;
    } else if (gesture.point) {
      if (placing.pinch) {
        placing.pinch = null;
        const [remaining] = gestures.values();
        startDrag(remaining);
      } else if (placing.geometryBefore) {
        rememberItemEdit(placing.geometryBefore);
        placing.geometryBefore = null;
      }
    }
  }

  function clearSelection() {
    if (!placing) return;
    finishGestures();
    const { node, handle, nextSibling, before } = placing;
    node.classList.remove("placing");
    handle.remove();
    if (nextSibling) scene.layer.insertBefore(node, nextSibling);
    placing = null;
    if (before) record({ items: true, before, after: scene.items });
    else updateHistory();
  }

  function place(content, width, height) {
    setEditing(true);
    const bounds = ink.viewBox.baseVal;
    const initialScale = content instanceof HTMLImageElement ? Math.max(1, 100 / Math.max(width, height)) : 1;
    const scale = Math.min(initialScale, bounds.width * .76 / width, bounds.height * .76 / height);
    const node = svg("foreignObject");
    node.classList.add("board-item");
    node.setAttribute("x", bounds.x + (bounds.width - width * scale) / 2);
    node.setAttribute("y", bounds.y + (bounds.height - height * scale) / 2);
    const frame = document.createElement("div");
    frame.className = "board-item-frame";
    frame.style.width = `${width}px`;
    frame.style.height = `${height}px`;
    frame.append(content);
    node.append(frame);
    const item = { node, frame, width, height };
    const before = scene.items;
    scene.items = [...before, item];
    setItemScale(item, scale);
    scene.layer.append(node);
    selectItem(item, before);
    ink.closest("section").focus({ preventScroll: true });
  }

  function selectItem(item, before = null) {
    if (placing?.node === item.node) return;
    clearSelection();
    const { node, width } = item;
    const handle = document.createElement("button");
    placing = { ...item, before, handle, nextSibling: node.nextSibling };
    if (placing.nextSibling) scene.layer.append(node);
    node.classList.add("placing");
    handle.type = "button";
    handle.className = "resize-paste";
    handle.textContent = "↘";
    handle.setAttribute("aria-label", "Größe der Auswahl ändern");
    handle.title = "Größe ändern";
    handle.addEventListener("keydown", event => {
      const larger = ["ArrowRight", "ArrowDown"].includes(event.key);
      if (!larger && !["ArrowLeft", "ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      const original = readGeometry(item);
      resizePlacement(node.width.baseVal.value / width * (larger ? 1.1 : 1 / 1.1));
      rememberItemEdit(original);
    });
    node.append(handle);
    updateHistory();
  }

  function cycleSelection(items, step) {
    if (!items.length) return;
    let index = items.findIndex(item => item.node === placing?.node);
    if (index < 0 && step < 0) index = 0;
    selectItem(items[(index + step + items.length) % items.length]);
  }

  function setItemScale({ node, frame, width, height }, scale) {
    node.setAttribute("width", width * scale);
    node.setAttribute("height", height * scale);
    frame.style.transform = `scale(${scale})`;
  }

  function readGeometry({ node }) {
    return {
      x: node.getAttribute("x"), y: node.getAttribute("y"),
      width: node.getAttribute("width"), height: node.getAttribute("height")
    };
  }

  function applyGeometry(item, geometry) {
    for (const [attribute, value] of Object.entries(geometry)) item.node.setAttribute(attribute, value);
    item.frame.style.transform = `scale(${Number(geometry.width) / item.width})`;
  }

  function rememberItemEdit(before) {
    if (placing.before) return;
    const after = readGeometry(placing);
    if (Object.keys(before).every(attribute => Math.abs(Number(before[attribute]) - Number(after[attribute])) < .001)) {
      applyGeometry(placing, before);
      return;
    }
    const item = scene.items.find(item => item.node === placing.node);
    record({ item, before, after });
  }

  function movePlacement(x, y) {
    const { node } = placing;
    const bounds = ink.viewBox.baseVal;
    node.setAttribute("x", Math.max(bounds.x, Math.min(x, bounds.x + bounds.width - node.width.baseVal.value)));
    node.setAttribute("y", Math.max(bounds.y, Math.min(y, bounds.y + bounds.height - node.height.baseVal.value)));
  }

  function resizePlacement(scale, center = null) {
    const { node, width, height } = placing;
    const bounds = ink.viewBox.baseVal;
    const availableWidth = center ? bounds.width : bounds.x + bounds.width - node.x.baseVal.value;
    const availableHeight = center ? bounds.height : bounds.y + bounds.height - node.y.baseVal.value;
    const maxScale = Math.min(availableWidth / width, availableHeight / height);
    const minScale = Math.min(maxScale, 40 * bounds.width / ink.clientWidth / Math.max(width, height));
    const actual = Math.max(minScale, Math.min(scale, maxScale));
    setItemScale(placing, actual);
    if (center) movePlacement(center.x - placing.pinch.dx * actual, center.y - placing.pinch.dy * actual);
  }

  function startDrag(gesture) {
    gesture.resize = null;
    gesture.dx = gesture.point.x - placing.node.x.baseVal.value;
    gesture.dy = gesture.point.y - placing.node.y.baseVal.value;
  }

  function touchPair() {
    const [{ point: a }, { point: b }] = gestures.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  }

  function startPlacementGesture(gesture, point, event) {
    const { node, width } = placing;
    const scale = node.width.baseVal.value / width;
    gesture.point = point;
    gesture.touch = event.pointerType === "touch";
    if (gestures.size === 2) {
      // Der Punkt zwischen den Fingern bleibt beim Skalieren unter ihrer Mitte.
      const { x, y, distance } = touchPair();
      placing.pinch = {
        scale, distance, dx: (x - node.x.baseVal.value) / scale, dy: (y - node.y.baseVal.value) / scale
      };
      return;
    }
    if (!placing.before) placing.geometryBefore = readGeometry(placing);
    if (placing.handle.contains(event.target)) gesture.resize = { x: point.x, y: point.y, scale };
    else startDrag(gesture);
  }

  function movePlacementGesture(gesture, point) {
    gesture.point = point;
    if (placing.pinch) {
      const center = touchPair();
      resizePlacement(placing.pinch.scale * center.distance / placing.pinch.distance, center);
    } else if (gesture.resize) {
      const { x, y, scale } = gesture.resize;
      const { width, height } = placing;
      const change = ((point.x - x) * width + (point.y - y) * height) / (width ** 2 + height ** 2);
      resizePlacement(scale + change);
    } else {
      movePlacement(point.x - gesture.dx, point.y - gesture.dy);
    }
  }

  function pointAt(event, inverse) {
    const point = ink.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(inverse);
  }

  function eraseTo(gesture, x, y) {
    const dx = x - gesture.x;
    const dy = y - gesture.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
    for (let i = 1; i <= steps; i++) {
      const hit = document.elementFromPoint(gesture.x + dx * i / steps, gesture.y + dy * i / steps);
      const stroke = hit?.closest(".ink-stroke");
      if (stroke && ink.contains(stroke)) {
        gesture.erased.add(stroke);
        stroke.remove();
      }
    }
    gesture.x = x;
    gesture.y = y;
  }

  // Die Zeichenfläche verarbeitet Mehrfingerbewegungen selbst. Sonst kann der
  // Browser den ersten Tipp auf die Werkzeugleiste danach unterdrücken.
  ink.addEventListener("touchstart", event => {
    if (event.cancelable && event.touches.length > 1) event.preventDefault();
  }, { passive: false });

  ink.addEventListener("pointerdown", event => {
    const { pointerId, clientX: x, clientY: y } = event;
    if (!scene || gestures.has(pointerId) || event.button !== 0) return;
    event.preventDefault();
    ink.closest("section").focus({ preventScroll: true });
    if (backgroundPanel.matches(":popover-open")) {
      backgroundPanel.hidePopover();
      return;
    }
    if (widthPanel.matches(":popover-open")) {
      widthPanel.hidePopover();
      renderWidthPreview();
      return;
    }
    const { tool } = controls;
    const gesture = { x, y };
    if (editing) {
      const node = event.target.closest(".board-item");
      if (gestures.size) {
        const [first] = gestures.values();
        if (node !== placing.node || gestures.size > 1 || !first.touch || event.pointerType !== "touch") return;
        first.cycleOnTap = false;
      } else if (!node) {
        clearSelection();
        return;
      } else if (placing?.node === node) {
        gesture.cycleOnTap = !placing.handle.contains(event.target);
      } else {
        selectItem(scene.items.find(item => item.node === node));
      }
    }
    ink.setPointerCapture(pointerId);
    if (tool === "present") {
      // Mehrere gleichzeitige Kontakte sind kein Tippen zum Umblättern.
      for (const active of gestures.values()) active.dragged = true;
      gestures.set(pointerId, { x, y, presenting: true, dragged: gestures.size > 0 });
      return;
    }
    const point = pointAt(event, ink.getScreenCTM().inverse());
    gestures.set(pointerId, gesture);
    if (editing) {
      startPlacementGesture(gesture, point, event);
      return;
    }

    if (tool === "eraser") {
      eraseBefore ??= [...scene.strokes.children];
      gesture.erased = new Set();
      eraseTo(gesture, x, y);
      return;
    }
    const stroke = svg("g");
    stroke.classList.add("ink-stroke");
    stroke.setAttribute("stroke", colors[activeColor]);
    stroke.setAttribute("stroke-width", lineWidths[tool].value);
    if (tool === "marker") stroke.setAttribute("opacity", markerOpacity);
    const line = svg("polyline");
    line.id = `ink-stroke-${++strokeId}`;
    const hitArea = svg("use");
    hitArea.setAttribute("href", `#${line.id}`);
    stroke.append(line, hitArea);
    scene.strokes.append(stroke);
    gesture.stroke = stroke;
    gesture.line = line;
    line.points.appendItem(point);
    line.points.appendItem(point); // Ein einzelnes Antippen ergibt einen Punkt.
  });

  function movePointer(event) {
    const gesture = gestures.get(event.pointerId);
    if (!gesture) return;
    if (gesture.presenting) {
      if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 10) gesture.dragged = true;
    } else if (gesture.point) {
      if (gesture.cycleOnTap && Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) <= 4) return;
      gesture.cycleOnTap = false;
      movePlacementGesture(gesture, pointAt(event, ink.getScreenCTM().inverse()));
    } else if (gesture.line) {
      const inverse = ink.getScreenCTM().inverse();
      const samples = event.getCoalescedEvents?.();
      for (const sample of samples?.length ? samples : [event]) {
        gesture.line.points.appendItem(pointAt(sample, inverse));
      }
    } else {
      eraseTo(gesture, event.clientX, event.clientY);
    }
  }

  ink.addEventListener("pointermove", movePointer);
  ink.addEventListener("pointerup", event => {
    const gesture = gestures.get(event.pointerId);
    if (!gesture) return;
    movePointer(event);
    const navigate = gesture.presenting && !gesture.dragged;
    finishGesture(event.pointerId);
    // Erneutes Antippen erreicht auch vollständig verdeckte Texte und Bilder.
    if (gesture.cycleOnTap) {
      const hits = new Set(document.elementsFromPoint(event.clientX, event.clientY).map(el => el.closest(".board-item")));
      cycleSelection(scene.items.filter(item => hits.has(item.node)), -1);
    }
    if (navigate) {
      const bounds = ink.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (x >= 0 && x < bounds.width && y >= 0 && y < bounds.height) {
        controls.turnPage(x < bounds.width / 2 ? -1 : 1);
      }
    }
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    ink.addEventListener(type, event => finishGesture(event.pointerId));
  }

  function capture(drawing) {
    if (!drawing || (!drawing.items.length && !drawing.strokes.childElementCount)) return null;
    const layer = svg("g");
    // Auch im Bearbeitungsmodus exportieren wir die normale Ansicht.
    for (const item of drawing.items) layer.append(item.node.cloneNode(true));
    layer.append(drawing.strokes.cloneNode(true));
    layer.querySelectorAll(".ink-stroke > use, .resize-paste").forEach(element => element.remove());
    layer.querySelectorAll(".placing").forEach(element => element.classList.remove("placing"));
    return layer;
  }
  return { createScene, show, hide, place, finishGestures, fitWhiteboard, whiteboardBounds, renderBackground, capture };
})();
