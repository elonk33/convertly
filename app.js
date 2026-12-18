const state = { category: "image", files: [] };
let pdfLibPromise;

const dropzone = document.querySelector("#dropzone");
const fileInput = document.querySelector("#fileInput");
const browseButton = document.querySelector("#browseButton");
const fileList = document.querySelector("#fileList");
const formatSelect = document.querySelector("#formatSelect");
const qualityControl = document.querySelector("#qualityControl");
const qualityRange = document.querySelector("#qualityRange");
const qualityValue = document.querySelector("#qualityValue");
const convertButton = document.querySelector("#convertButton");
const fileHint = document.querySelector("#fileHint");
const toast = document.querySelector("#toast");

const categoryConfig = {
  image: {
    hint: "Supports JPG, PNG, and WebP",
    formats: [["jpg", "JPG"], ["png", "PNG"], ["webp", "WebP"]],
    accept: "image/jpeg,image/png,image/webp"
  },
  document: {
    hint: "Supports TXT, MD, JSON, and CSV",
    formats: [["txt", "TXT"], ["md", "Markdown"], ["json", "JSON"], ["csv", "CSV"], ["pdf", "PDF"]],
    accept: ".txt,.md,.json,.csv,text/plain,text/csv,application/json"
  },
  audio: {
    hint: "Supports MP3, WAV, M4A, and OGG",
    formats: [["wav", "WAV"]],
    accept: "audio/*"
  },
  pdf: {
    hint: "Add at least two PDFs to combine, or choose one or more to compress",
    formats: [["merge", "Combine PDFs"], ["compress", "Compress PDFs"]],
    accept: ".pdf,application/pdf"
  }
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / (1024 ** i)).toFixed(i ? 1 : 0)} ${units[i]}`;
}

function escapeName(name) {
  return name.replace(/[<>]/g, "");
}

function setCategory(category) {
  state.category = category;
  state.files = [];
  document.querySelectorAll(".category").forEach(button => {
    button.classList.toggle("active", button.dataset.category === category);
  });
  const config = categoryConfig[category];
  fileHint.textContent = config.hint;
  fileInput.accept = config.accept;
  formatSelect.innerHTML = config.formats.map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
  document.querySelector('label[for="formatSelect"]').textContent = category === "pdf" ? "PDF action" : "Convert to";
  qualityControl.style.display = category === "document" || category === "pdf" || category === "audio" ? "none" : "block";
  renderFiles();
}

function renderFiles() {
  fileList.innerHTML = "";
  state.files.forEach((file, index) => {
    const item = document.createElement("div");
    item.className = "file-item";
    const isImage = file.type.startsWith("image/");
    const thumb = document.createElement("span");
    thumb.className = "file-thumb";
    if (isImage) {
      const img = document.createElement("img");
      img.src = URL.createObjectURL(file);
      thumb.appendChild(img);
    } else {
      thumb.innerHTML = `<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>`;
    }
    item.innerHTML = `<div class="file-info"><div class="file-name"></div><div class="file-size"></div></div>
      <button class="remove-file" aria-label="Remove file"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>`;
    item.prepend(thumb);
    item.querySelector(".file-name").textContent = escapeName(file.name);
    item.querySelector(".file-size").textContent = formatBytes(file.size);
    item.querySelector(".remove-file").addEventListener("click", () => {
      state.files.splice(index, 1);
      renderFiles();
    });
    fileList.appendChild(item);
  });
  const needsMultiplePdfs = state.category === "pdf" && formatSelect.value === "merge";
  convertButton.disabled = state.files.length === 0 || (needsMultiplePdfs && state.files.length < 2);
  if (state.category === "pdf") {
    convertButton.childNodes[0].textContent = formatSelect.value === "merge"
      ? state.files.length < 2 ? "Add another PDF " : `Combine ${state.files.length} PDFs `
      : `Compress ${state.files.length} PDF${state.files.length === 1 ? "" : "s"} `;
  } else {
    convertButton.childNodes[0].textContent = state.files.length > 1 ? `Convert ${state.files.length} files ` : "Convert file ";
  }
}

function addFiles(files) {
  const incoming = Array.from(files);
  const allowed = incoming.filter(file => {
    if (state.category === "image") return /^image\/(jpeg|png|webp)$/.test(file.type);
    if (state.category === "audio") return file.type.startsWith("audio/");
    if (state.category === "pdf") return /\.pdf$/i.test(file.name) || file.type === "application/pdf";
    return /\.(txt|md|json|csv)$/i.test(file.name);
  });
  if (allowed.length !== incoming.length) showToast(`Some files aren't supported in ${state.category} mode`);
  if (state.files.length + allowed.length > 10) showToast("Maximum 10 files at once");
  state.files = [...state.files, ...allowed].slice(0, 10);
  renderFiles();
}

browseButton.addEventListener("click", () => fileInput.click());
dropzone.addEventListener("click", event => {
  if (event.target === browseButton) return;
  fileInput.click();
});
fileInput.addEventListener("change", () => {
  addFiles(fileInput.files);
  fileInput.value = "";
});
["dragenter", "dragover"].forEach(name => dropzone.addEventListener(name, event => {
  event.preventDefault();
  dropzone.classList.add("dragging");
}));
["dragleave", "drop"].forEach(name => dropzone.addEventListener(name, event => {
  event.preventDefault();
  dropzone.classList.remove("dragging");
}));
dropzone.addEventListener("drop", event => addFiles(event.dataTransfer.files));

document.querySelectorAll(".category").forEach(button => {
  button.addEventListener("click", () => setCategory(button.dataset.category));
});
formatSelect.addEventListener("change", renderFiles);
qualityRange.addEventListener("input", () => qualityValue.textContent = `${qualityRange.value}%`);
document.querySelector("#themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function convertImage(file) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  const format = formatSelect.value;
  if (format === "jpg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0);
  const mime = format === "jpg" ? "image/jpeg" : `image/${format}`;
  const quality = Number(qualityRange.value) / 100;
  const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, quality));
  const base = file.name.replace(/\.[^.]+$/, "");
  downloadBlob(blob, `${base}.${format}`);
}

async function convertDocument(file) {
  const text = await file.text();
  const target = formatSelect.value;
  const base = file.name.replace(/\.[^.]+$/, "");

  if (target === "pdf") {
    downloadBlob(createTextPdf(text), `${base}.pdf`);
    return;
  }
  if (target === "json") {
    let data;
    try { data = JSON.parse(text); }
    catch { data = text.split(/\r?\n/).filter(Boolean).map(line => ({ text: line })); }
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), `${base}.json`);
    return;
  }
  if (target === "csv") {
    let data;
    try { data = JSON.parse(text); } catch { data = null; }
    let csv;
    if (Array.isArray(data) && data.length && typeof data[0] === "object") {
      const keys = [...new Set(data.flatMap(Object.keys))];
      csv = [keys.join(","), ...data.map(row => keys.map(key => `"${String(row[key] ?? "").replaceAll('"', '""')}"`).join(","))].join("\n");
    } else {
      csv = text.split(/\r?\n/).map(line => `"${line.replaceAll('"', '""')}"`).join("\n");
    }
    downloadBlob(new Blob([csv], { type: "text/csv" }), `${base}.csv`);
    return;
  }
  let output = text;
  if (target === "md" && !/\n[#>*]/.test(text)) output = text.split(/\r?\n/).map(line => line.trim()).join("\n\n");
  downloadBlob(new Blob([output], { type: "text/plain" }), `${base}.${target}`);
}

function loadPdfLib() {
  if (window.PDFLib) return Promise.resolve(window.PDFLib);
  if (!pdfLibPromise) {
    pdfLibPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "./vendor/pdf-lib.min.js";
      script.onload = () => window.PDFLib ? resolve(window.PDFLib) : reject(new Error("PDF tools failed to load."));
      script.onerror = () => {
        pdfLibPromise = null;
        reject(new Error("Couldn't load PDF tools. Check your internet connection and try again."));
      };
      document.head.appendChild(script);
    });
  }
  return pdfLibPromise;
}

async function convertPdf(files, action) {
  const { PDFDocument } = await loadPdfLib();
  if (action === "merge") {
    if (files.length < 2) throw new Error("Select at least two PDFs to combine.");
    const merged = await PDFDocument.create();
    for (const file of files) {
      const source = await PDFDocument.load(await file.arrayBuffer());
      const pages = await merged.copyPages(source, source.getPageIndices());
      pages.forEach(page => merged.addPage(page));
    }
    const bytes = await merged.save({ useObjectStreams: true });
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), "combined.pdf");
    return `Combined ${files.length} PDFs`;
  }

  let totalSaved = 0;
  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const bytes = await source.save({ useObjectStreams: true });
    const output = new Blob([bytes], { type: "application/pdf" });
    totalSaved += file.size - output.size;
    const base = file.name.replace(/\.pdf$/i, "");
    downloadBlob(output, `${base}-compressed.pdf`);
  }
  if (totalSaved > 0) {
    const percent = Math.round((totalSaved / files.reduce((total, file) => total + file.size, 0)) * 100);
    return `Compressed ${files.length} PDFs (${percent}% smaller)`;
  }
  return "No size reduction; downloaded optimized copies";
}

function createTextPdf(text) {
  const lines = text.replace(/[^\x20-\x7E\n]/g, "").split(/\r?\n/).slice(0, 900);
  const escaped = lines.map(line => line.replace(/([\\()])/g, "\\$1").slice(0, 95));
  const stream = `BT /F1 11 Tf 50 790 Td 14 TL\n${escaped.map((line, i) => i ? `T* (${line}) Tj` : `(${line}) Tj`).join("\n")}\nET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

async function convertAudio(file) {
  if (formatSelect.value !== "wav") throw new Error("Only WAV export is supported");
  const context = new (window.AudioContext || window.webkitAudioContext)();
  const data = await file.arrayBuffer();
  const buffer = await context.decodeAudioData(data);
  const channels = buffer.numberOfChannels;
  const length = buffer.length * channels * 2;
  const wav = new ArrayBuffer(44 + length);
  const view = new DataView(wav);
  const write = (offset, text) => { for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i)); };
  write(0, "RIFF"); view.setUint32(4, 36 + length, true); write(8, "WAVE"); write(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true); view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true); write(36, "data"); view.setUint32(40, length, true);
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let channel = 0; channel < channels; channel++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  await context.close();
  const base = file.name.replace(/\.[^.]+$/, "");
  downloadBlob(new Blob([wav], { type: "audio/wav" }), `${base}.wav`);
}

convertButton.addEventListener("click", async () => {
  convertButton.disabled = true;
  convertButton.childNodes[0].textContent = "Converting... ";
  let count = 0;
  try {
    if (state.category === "pdf") {
      const message = await convertPdf(state.files, formatSelect.value);
      showToast(message);
      return;
    }
    for (const file of state.files) {
      if (state.category === "image") await convertImage(file);
      else if (state.category === "document") await convertDocument(file);
      else await convertAudio(file);
      count++;
    }
    showToast(`${count} file${count === 1 ? "" : "s"} converted`);
  } catch (error) {
    showToast(error.message || "Conversion failed");
  } finally {
    renderFiles();
  }
});
