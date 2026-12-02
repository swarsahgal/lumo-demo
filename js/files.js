// Text extraction for uploaded course files (runs entirely in the browser).
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const MAMMOTH = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';

const loaded = {};
function loadScript(src) {
  if (!loaded[src]) {
    loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src));
      document.head.appendChild(s);
    });
  }
  return loaded[src];
}

export async function extractText(file) {
  const name = file.name;
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return { name, text: await pdfText(file) };
  if (ext === 'docx') return { name, text: await docxText(file) };
  if (['txt', 'md', 'csv', 'html', 'htm'].includes(ext)) return { name, text: await file.text() };
  if (ext === 'ics') return { name, text: await file.text() };
  throw new Error(`${name}: export it as PDF, Word (.docx) or text first.`);
}

async function pdfText(file) {
  await loadScript(PDFJS);
  const lib = window.pdfjsLib;
  lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    const t = tc.items.map((it) => it.str).join(' ').replace(/\s+/g, ' ').trim();
    out.push(`[p.${i}] ${t}`);
  }
  const text = out.join('\n\n');
  if (text.replace(/\[p\.\d+\]/g, '').trim().length < 200) {
    throw new Error(`${file.name}: no readable text (it may be scanned images). Try another version.`);
  }
  return text;
}

async function docxText(file) {
  await loadScript(MAMMOTH);
  const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return r.value;
}
