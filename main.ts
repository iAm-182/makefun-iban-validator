import fs from 'node:fs';
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = fs.readdirSync(inDir);
let name = '';
for (let k = 0; k < files.length; k++) {
  const f = files[k];
  if (f.endsWith('.in')) { name = f; break; }
}
const buf = fs.readFileSync(inDir + '/' + name);
const MUL = new Uint8Array(256);
const VAL = new Uint8Array(256);
for (let b = 0; b < 256; b++) {
  const d = b - 48;
  if (d >= 0 && d < 10) { MUL[b] = 10; VAL[b] = d; }
  const v = (b | 32) - 97;
  if (v >= 0 && v < 26) { MUL[b] = 100; VAL[b] = v + 10; }
}
function run(buf) {
  const M = MUL, V = VAL;
  const n = buf.length;
  let cap = n * 2 + 64;
  let out = Buffer.allocUnsafe(cap);
  let o = 0;
  let i = 0;
  while (i < n) {
    let c0 = 88, c1 = 88, hv = 0, acc = 0, bad = 0, pos = 0, ended = 0;
    while (i < n && pos < 4) {
      const b = buf[i++];
      if (b === 10) { ended = 1; break; }
      if (b === 32) continue;
      if (pos < 2) {
        if (M[b] === 100) {
          if (pos === 0) { c0 = b & 223; hv = V[b]; } else { c1 = b & 223; hv = hv * 100 + V[b]; }
          pos++;
        } else { bad = 2; break; }
      } else {
        if (M[b] === 10) { hv = hv * 10 + V[b]; pos++; } else { bad = 1; break; }
      }
    }
    if (!bad && !ended && pos === 4) {
      let rem = 30;
      while (rem > 0) {
        if (i >= n) { ended = 1; break; }
        const b = buf[i++];
        const m = M[b];
        if (m !== 0) {
          if (acc > 21474836) acc %= 97;
          acc = (acc * m + V[b]) | 0;
          rem--;
        } else if (b === 32) {
          continue;
        } else if (b === 10) {
          ended = 1; break;
        } else {
          bad = 1; break;
        }
      }
      pos = 34 - rem;
      if (!bad && !ended) {
        while (i < n && buf[i] === 32) i++;
        if (i < n && buf[i] !== 10) bad = 1; else if (i < n) i++;
      }
    }
    let valid = 0;
    if (bad) {
      const j = buf.indexOf(10, i);
      i = j < 0 ? n : j + 1;
      if (bad === 2) { c0 = 88; c1 = 88; }
    } else if (pos >= 15) {
      acc %= 97;
      valid = ((acc * 1000000 + hv) % 97) === 1 ? 1 : 0;
    } else if (pos < 2) {
      c0 = 88; c1 = 88;
    }
    if (o + 11 > cap) {
      const nb = Buffer.allocUnsafe(cap * 2 + 64);
      out.copy(nb, 0, 0, o);
      out = nb; cap = nb.length;
    }
    out[o++] = c0; out[o++] = c1; out[o++] = 32;
    if (valid) {
      out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
    } else {
      out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
    }
  }
  return out.subarray(0, o);
}
fs.writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', run(buf));
