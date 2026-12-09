/* 다운로드: Artifact downloads 기능 → 없으면 일반 다운로드 */
export async function saveFile(blob, filename) {
  const inArtifact = !!(window.claude && window.claude.use);
  if (inArtifact) {
    let dl = null;
    try { dl = await window.claude.use('downloads'); } catch (e) { dl = null; }
    if (dl) {
      try { await dl.save({ filename, data: blob }); return 'saved'; }
      catch (e) { if (e && e.code === 'declined') return 'declined'; }
    }
  }
  // 터치 기기: 공유 시트(이미지 저장 / 파일에 저장)
  try {
    if (navigator.canShare && window.matchMedia('(pointer:coarse)').matches) {
      const f = new File([blob], filename, { type: blob.type });
      if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return 'saved'; }
    }
  } catch (e) { if (e && e.name === 'AbortError') return 'declined'; }
  if (inArtifact) return 'unavailable';
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    return 'saved';
  } catch (e) { return 'failed'; }
}
