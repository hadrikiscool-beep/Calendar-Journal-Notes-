// Character positions inside a contenteditable: flat text <-> DOM positions.
// Used by Find in note (to highlight matches) and by undo/redo (to put the caret back).
// Lines (block elements) become "\n" in the flat text; zero-width spaces are skipped.

const BLOCK = /^(DIV|P|LI|UL|OL|H[1-6]|BLOCKQUOTE|PRE)$/;

export function flatten(root) {
  const segs = [];
  let text = '';
  let lastBlock = null;
  const enterBlock = block => {
    if (block !== lastBlock) { if (text.length) text += '\n'; lastBlock = block; }
  };
  const walk = (node, block) => {
    for (let i = 0; i < node.childNodes.length; i++) {
      const c = node.childNodes[i];
      if (c.nodeType === 3) {
        if (!c.data.length) continue;
        enterBlock(block);
        const map = [];
        let s = '';
        for (let j = 0; j < c.data.length; j++) {
          if (c.data[j] === '\u200b') continue;
          map.push(j);
          s += c.data[j];
        }
        segs.push({ node: c, start: text.length, len: s.length, map });
        text += s;
      } else if (c.nodeType === 1) {
        if (c.tagName === 'BR') {
          enterBlock(block);
          segs.push({ parent: node, index: i, start: text.length, len: 0 });
          continue;
        }
        walk(c, BLOCK.test(c.tagName) ? c : block);
      }
    }
  };
  walk(root, root);
  return { text, segs, root };
}

// DOM position {node, offset} for a flat-text offset.
export function posAt(flat, k) {
  for (const s of flat.segs) {
    if (s.node) {
      if (k >= s.start && k <= s.start + s.len) {
        if (k === s.start + s.len) return { node: s.node, offset: s.len ? s.map[s.len - 1] + 1 : 0 };
        return { node: s.node, offset: s.map[k - s.start] };
      }
    } else if (k === s.start) {
      return { node: s.parent, offset: s.index };
    }
  }
  // k sits on a line break: start of the next line, else the very end
  const next = flat.segs.find(s => s.start >= k);
  if (next) return next.node ? { node: next.node, offset: next.len ? next.map[0] : 0 } : { node: next.parent, offset: next.index };
  return { node: flat.root, offset: flat.root.childNodes.length };
}

// Flat-text offset of a DOM position (e.g. the caret).
export function offsetOf(flat, node, offset) {
  for (const s of flat.segs) {
    if (s.node === node) {
      let n = 0;
      while (n < s.len && s.map[n] < offset) n++;
      return s.start + n;
    }
  }
  const r = document.createRange();
  try { r.setStart(node, offset); } catch { return flat.text.length; }
  r.collapse(true);
  for (const s of flat.segs) {
    const cmp = s.node ? r.comparePoint(s.node, 0) : r.comparePoint(s.parent, s.index);
    if (cmp >= 0) return s.start;
  }
  return flat.text.length;
}

export function rangeFor(flat, a, b) {
  const p = posAt(flat, a), q = posAt(flat, b);
  const r = document.createRange();
  r.setStart(p.node, p.offset);
  r.setEnd(q.node, q.offset);
  return r;
}

// Where an edit ends in `next`, compared with `prev` (common prefix and suffix skipped).
// An edit like "one two three" -> "one three" can be lined up in more than one way,
// so try both and prefer the one that ends at the edge of a word.
export function changeEnd(prev, next) {
  const max = Math.min(prev.length, next.length);
  const prefix = lim => { let p = 0; while (p < lim && prev[p] === next[p]) p++; return p; };
  const suffix = lim => { let s = 0; while (s < lim && prev[prev.length - 1 - s] === next[next.length - 1 - s]) s++; return s; };
  const p1 = prefix(max), k1 = next.length - suffix(max - p1);
  const s2 = suffix(max), k2 = next.length - s2;
  const atEdge = k => k >= next.length || /[\s.,!?;:)\]}"'\n]/.test(next[k]);
  return !atEdge(k1) && atEdge(k2) ? k2 : k1;
}

// Every occurrence of `query` (case-insensitive) in flat text: [start, end] pairs.
export function findAll(text, query) {
  const q = lower(query);
  if (!q) return [];
  const t = lower(text);
  const out = [];
  let i = t.indexOf(q);
  while (i >= 0) { out.push([i, i + q.length]); i = t.indexOf(q, i + q.length); }
  return out;
}

// Lower-case one character at a time so offsets never shift.
function lower(s) {
  let out = '';
  for (const ch of s) {
    const l = ch.toLowerCase();
    out += l.length === ch.length ? l : ch;
  }
  return out;
}
