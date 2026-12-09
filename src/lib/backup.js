/* 백업: 옷 + 저장한 코디 <-> JSON */
export const blobToDataURL = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
export function dataURLToBlob(u) {
  if (!u) return null;
  const i = u.indexOf(',');
  const mime = u.slice(5, i).split(';')[0] || 'application/octet-stream';
  const bin = atob(u.slice(i + 1));
  const arr = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) arr[k] = bin.charCodeAt(k);
  return new Blob([arr], { type: mime });
}
export async function buildBackup(items, outfits, places) {
  const parts = ['{"app":"closet-lookbook","version":1,"exportedAt":' + Date.now() + ',"items":['];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const o = {
      id: it.id, name: it.name, category: it.category, status: it.status, cutout: !!it.cutout, createdAt: it.createdAt,
      photo: await blobToDataURL(it.photo), shots: await Promise.all(it.shots.map(blobToDataURL)),
    };
    parts.push((i ? ',' : '') + JSON.stringify(o));
  }
  parts.push('],"outfits":[');
  for (let i = 0; i < outfits.length; i++) {
    const f = outfits[i];
    const o = {
      id: f.id, name: f.name || '', bgType: f.bgType, bgColor: f.bgColor, createdAt: f.createdAt,
      photo: f.photo ? await blobToDataURL(f.photo) : null, thumb: await blobToDataURL(f.thumb),
      layers: await Promise.all(f.layers.map(async (l) => ({ x: l.x, y: l.y, w: l.w, blob: await blobToDataURL(l.blob) }))),
    };
    parts.push((i ? ',' : '') + JSON.stringify(o));
  }
  parts.push('],"places":[');
  const pl = places || [];
  for (let i = 0; i < pl.length; i++) {
    const p = pl[i];
    parts.push((i ? ',' : '') + JSON.stringify({ id: p.id, name: p.name, createdAt: p.createdAt, blob: await blobToDataURL(p.blob) }));
  }
  parts.push(']}');
  return new Blob(parts, { type: 'application/json' });
}
export function parseBackup(text) {
  const d = JSON.parse(text);
  if (!d || d.app !== 'closet-lookbook' || !Array.isArray(d.items)) throw new Error('bad backup');
  const items = d.items.map((o) => ({
    id: String(o.id), name: o.name, category: o.category, status: o.status, cutout: !!o.cutout, createdAt: o.createdAt || Date.now(),
    photo: dataURLToBlob(o.photo), shots: (o.shots || []).map(dataURLToBlob),
  })).filter((o) => o.photo);
  const outfits = (d.outfits || []).map((o) => ({
    id: String(o.id), name: o.name || '', bgType: o.bgType, bgColor: o.bgColor, createdAt: o.createdAt || Date.now(),
    photo: o.photo ? dataURLToBlob(o.photo) : null, thumb: dataURLToBlob(o.thumb),
    layers: (o.layers || []).map((l) => ({ x: l.x, y: l.y, w: l.w, blob: dataURLToBlob(l.blob) })).filter((l) => l.blob),
  })).filter((o) => o.thumb);
  const places = (d.places || []).map((o) => ({
    id: String(o.id), name: o.name || '장소', createdAt: o.createdAt || Date.now(), blob: dataURLToBlob(o.blob),
  })).filter((o) => o.blob);
  return { items, outfits, places };
}
