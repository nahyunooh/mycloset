import { useState, useEffect } from 'react';

/* ---------- 이미지 유틸 ---------- */
export const urlCache = new WeakMap();
export function urlOf(blob) {
  if (!blob) return '';
  let u = urlCache.get(blob);
  if (!u) { u = URL.createObjectURL(blob); urlCache.set(blob, u); }
  return u;
}
export function useTempURL(blob) {
  const [u, setU] = useState('');
  useEffect(() => {
    if (!blob) { setU(''); return; }
    const x = URL.createObjectURL(blob);
    setU(x);
    return () => URL.revokeObjectURL(x);
  }, [blob]);
  return u;
}
export function loadImage(src) {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}
export async function fileToCanvas(file, max) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * s));
    c.height = Math.max(1, Math.round(img.naturalHeight * s));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
export const canvasToBlob = (c, type = 'image/png', q = 0.9) => new Promise((res) => c.toBlob((b) => res(b), type, q));

/* 경량 누끼: 가장자리 배경색 기준 flood-fill */
export function removeBackground(src, tol, holes) {
  const w = src.width, h = src.height;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const rs = [], gs = [], bs = [];
  const sample = (x, y) => { const i = (y * w + x) * 4; rs.push(d[i]); gs.push(d[i + 1]); bs.push(d[i + 2]); };
  for (let x = 0; x < w; x += 2) { sample(x, 0); sample(x, h - 1); }
  for (let y = 0; y < h; y += 2) { sample(0, y); sample(w - 1, y); }
  const med = (a) => { a.sort((p, q) => p - q); return a[a.length >> 1]; };
  const br = med(rs), bg = med(gs), bb = med(bs);
  const t2 = tol * tol;
  const bgm = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const near = (p) => {
    const i = p * 4;
    const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb;
    return dr * dr + dg * dg + db * db <= t2;
  };
  const tryPush = (p) => { if (!bgm[p] && near(p)) { bgm[p] = 1; stack[sp++] = p; } };
  for (let x = 0; x < w; x++) { tryPush(x); tryPush((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { tryPush(y * w); tryPush(y * w + w - 1); }
  while (sp > 0) {
    const p = stack[--sp];
    const x = p % w;
    if (x > 0) tryPush(p - 1);
    if (x < w - 1) tryPush(p + 1);
    if (p >= w) tryPush(p - w);
    if (p < w * (h - 1)) tryPush(p + w);
  }
  // 안쪽에 갇힌 배경(다리 사이, 가방 손잡이 안 등): 배경색과 비슷한 큰 덩어리를 추가로 지운다
  if (holes) {
    const lt = Math.min(tol * 1.6, 160), lt2 = lt * lt;
    const minArea = Math.max(200, Math.round(w * h * 0.0015));
    const seen = new Uint8Array(w * h);
    const comp = new Int32Array(w * h);
    const nearL = (p) => {
      const i = p * 4;
      const dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb;
      return dr * dr + dg * dg + db * db <= lt2;
    };
    const pushL = (q) => { if (!bgm[q] && !seen[q] && nearL(q)) { seen[q] = 1; stack[sp++] = q; } };
    for (let s = 0; s < w * h; s++) {
      if (bgm[s] || seen[s] || !nearL(s)) continue;
      let n = 0;
      sp = 0; stack[sp++] = s; seen[s] = 1;
      while (sp > 0) {
        const p = stack[--sp];
        comp[n++] = p;
        const x = p % w;
        if (x > 0) pushL(p - 1);
        if (x < w - 1) pushL(p + 1);
        if (p >= w) pushL(p - w);
        if (p < w * (h - 1)) pushL(p + w);
      }
      if (n >= minArea) for (let k = 0; k < n; k++) bgm[comp[k]] = 1;
    }
  }
  let bgCount = 0;
  for (let p = 0; p < w * h; p++) if (bgm[p]) bgCount++;
  if (bgCount === 0 || bgCount > w * h * 0.985) return { ok: false };
  // 가장자리 부드럽게
  const edge = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (bgm[p]) continue;
      if ((x > 0 && bgm[p - 1]) || (x < w - 1 && bgm[p + 1]) || (y > 0 && bgm[p - w]) || (y < h - 1 && bgm[p + w])) edge[p] = 1;
    }
  }
  let minx = w, miny = h, maxx = 0, maxy = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (bgm[p]) { d[p * 4 + 3] = 0; continue; }
      if (edge[p]) d[p * 4 + 3] = 150;
      if (x < minx) minx = x; if (x > maxx) maxx = x;
      if (y < miny) miny = y; if (y > maxy) maxy = y;
    }
  }
  ctx.putImageData(img, 0, 0);
  const pad = 4;
  minx = Math.max(0, minx - pad); miny = Math.max(0, miny - pad);
  maxx = Math.min(w - 1, maxx + pad); maxy = Math.min(h - 1, maxy + pad);
  const cw = maxx - minx + 1, ch = maxy - miny + 1;
  const out = document.createElement('canvas');
  out.width = cw; out.height = ch;
  out.getContext('2d').drawImage(c, minx, miny, cw, ch, 0, 0, cw, ch);
  return { ok: true, canvas: out, crop: { x: minx, y: miny } };
}

/* 보드를 Canvas로 합성 */
export async function composeBoard(board, W, H) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  if (board.bgType === 'photo' && board.photo) {
    const img = await loadImage(urlOf(board.photo));
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = board.bgColor;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.imageSmoothingQuality = 'high';
  for (const l of board.layers) {
    const img = await loadImage(urlOf(l.blob));
    const w = l.w * W;
    const h = w * (img.naturalHeight / img.naturalWidth);
    ctx.drawImage(img, l.x * W - w / 2, l.y * H - h / 2, w, h);
  }
  return c;
}
