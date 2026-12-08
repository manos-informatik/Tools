"use strict";

importScripts("./vendor/slide-preview/slides.js");

self.onmessage = ({ data: { bytes, name, format } }) => {
  try {
    const parse = format === "odp" ? SlidePreview.parseOdp : SlidePreview.parsePptx;
    self.postMessage({ slides: parse(bytes, name).slides });
  } catch {
    self.postMessage({ error: true });
  }
};
