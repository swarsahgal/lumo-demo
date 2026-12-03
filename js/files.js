// Text extraction for uploaded course files (runs entirely in the browser).
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const MAMMOTH = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';
const JSZIP = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';

// What the upload buttons accept for course files and syllabi.
export const ACCEPT = '.pdf,.docx,.pptx,.xlsx,.odt,.odp,.ods,.rtf,.txt,.md,.csv,.html,.htm';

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
  if (ext === 'docx') return { name, text: markParts(await docxText(file)) };
  if (ext === 'pptx') return { name, text: needText(name, await pptxText(file)) };
  if (ext === 'xlsx') return { name, text: needText(name, markParts(await xlsxText(file))) };
  if (ext === 'odp') return { name, text: needText(name, await odfText(file, true)) };
  if (ext === 'odt' || ext === 'ods') return { name, text: needText(name, markParts(await odfText(file, false))) };
  if (ext === 'rtf') return { name, text: needText(name, markParts(rtfText(await file.text()))) };
  if (ext === 'html' || ext === 'htm') return { name, text: markParts(htmlText(await file.text())) };
  if (['txt', 'md', 'csv'].includes(ext)) return { name, text: markParts(await file.text()) };
  if (ext === 'ics') return { name, text: await file.text() };
  if (['ppt', 'doc', 'xls', 'key', 'pages', 'numbers'].includes(ext)) throw new Error(`${name}: this older or Apple format can't be read in the browser. Save it as .pptx, .docx or PDF first.`);
  throw new Error(`${name}: use PDF, PowerPoint (.pptx), Word (.docx), Excel (.xlsx), OpenDocument or text.`);
}

function needText(name, text) {
  if (text.replace(/\[(?:p\.|part )\d+\]/g, '').trim().length < 50) throw new Error(`${name}: no readable text found in it.`);
  return text;
}

// ---------- Office Open XML and OpenDocument (zip files of XML) ----------
async function unzip(file) {
  await loadScript(JSZIP);
  return window.JSZip.loadAsync(await file.arrayBuffer());
}
const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
const byTag = (doc, tag) => [...doc.getElementsByTagName('*')].filter((e) => e.localName === tag);
const read = async (zip, path) => (zip.file(path) ? zip.file(path).async('string') : '');

// Paragraph text of a slide or notes page: <a:p> runs joined, one line per paragraph.
function drawingText(doc) {
  return byTag(doc, 'p').map((p) => byTag(p, 't').map((t) => t.textContent).join('')).filter((s) => s.trim()).join('\n');
}

// Each slide becomes [p.N], like a PDF page, with its speaker notes after it.
async function pptxText(file) {
  const zip = await unzip(file);
  const rels = xml(await read(zip, 'ppt/_rels/presentation.xml.rels'));
  const target = Object.fromEntries(byTag(rels, 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')]));
  let slides = byTag(xml(await read(zip, 'ppt/presentation.xml')), 'sldId')
    .map((s) => target[s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')])
    .filter(Boolean).map((t) => 'ppt/' + t.replace(/^\/?ppt\//, '').replace(/^\.\.\//, ''));
  if (!slides.length) slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
  const out = [];
  for (let i = 0; i < slides.length; i++) {
    const body = drawingText(xml(await read(zip, slides[i])));
    // The slide's notes page is listed in the slide's own relationships.
    const relPath = slides[i].replace(/slides\/(slide\d+\.xml)$/, 'slides/_rels/$1.rels');
    const note = byTag(xml(await read(zip, relPath) || '<r/>'), 'Relationship').find((r) => /notesSlide/.test(r.getAttribute('Type')));
    const notes = note ? drawingText(xml(await read(zip, 'ppt/' + note.getAttribute('Target').replace(/^\.\.\//, '')))).replace(/^\d+$/m, '').trim() : '';
    out.push(`[p.${i + 1}] ${body}${notes ? `\nSpeaker notes: ${notes}` : ''}`);
  }
  return out.join('\n\n');
}

// Every sheet, one row per line, cells separated by " | ".
async function xlsxText(file) {
  const zip = await unzip(file);
  const shared = byTag(xml(await read(zip, 'xl/sharedStrings.xml') || '<sst/>'), 'si').map((si) => byTag(si, 't').map((t) => t.textContent).join(''));
  const wb = xml(await read(zip, 'xl/workbook.xml'));
  const rels = xml(await read(zip, 'xl/_rels/workbook.xml.rels'));
  const target = Object.fromEntries(byTag(rels, 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const out = [];
  for (const s of byTag(wb, 'sheet')) {
    const t = target[s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id')];
    if (!t) continue;
    const doc = xml(await read(zip, 'xl/' + t.replace(/^\/?xl\//, '')));
    const rows = byTag(doc, 'row').map((row) => byTag(row, 'c').map((c) => {
      const v = byTag(c, 'v')[0]?.textContent ?? '';
      if (c.getAttribute('t') === 's') return shared[+v] ?? '';
      if (c.getAttribute('t') === 'inlineStr') return byTag(c, 't').map((x) => x.textContent).join('');
      return v;
    }).filter((x) => x !== '').join(' | ')).filter(Boolean);
    if (rows.length) out.push(`Sheet: ${s.getAttribute('name')}\n${rows.join('\n')}`);
  }
  return out.join('\n\n');
}

// OpenDocument text, sheets and slides. Slides (draw:page) become [p.N].
async function odfText(file, slides) {
  const doc = xml(await read(await unzip(file), 'content.xml'));
  const paras = (root) => [...root.getElementsByTagName('*')].filter((e) => e.localName === 'p' || e.localName === 'h')
    .map((p) => p.textContent).filter((s) => s.trim()).join('\n');
  if (slides) return byTag(doc, 'page').map((pg, i) => `[p.${i + 1}] ${paras(pg)}`).join('\n\n');
  return paras(doc);
}

function rtfText(s) {
  return s.replace(/\{\\(?:fonttbl|colortbl|stylesheet|info)(?:[^{}]|\{[^{}]*\})*\}/g, '').replace(/\\par[d]?\b/g, '\n').replace(/\{\\\*[^{}]*\}/g, '').replace(/\\'([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

function htmlText(s) {
  const d = new DOMParser().parseFromString(s, 'text/html');
  d.querySelectorAll('script,style,noscript').forEach((e) => e.remove());
  d.querySelectorAll('p,div,li,tr,h1,h2,h3,h4,h5,h6,br,section,article').forEach((e) => e.after('\n'));
  return (d.body?.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
}

// Files without pages get [part N] markers about every 3,000 characters, at paragraph breaks,
// so a file that covers several sessions can be split the same way as a PDF.
export function markParts(text, size = 3000) {
  if (/\[(?:p\.|part )\d+\]/.test(text) || text.length <= size) return text;
  const paras = text.split(/\n\s*\n/); const out = []; let cur = '';
  for (const para of paras) {
    if (cur && cur.length + para.length > size) { out.push(cur); cur = ''; }
    cur += (cur ? '\n\n' : '') + para;
  }
  if (cur) out.push(cur);
  return out.map((t, i) => `[part ${i + 1}] ${t}`).join('\n\n');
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
