import { useState, useEffect, useRef } from 'react';
import { Chip, Icon, Sheet } from './ui.jsx';
import { CATS } from '../constants';
import { canvasToBlob, fileToCanvas, loadImage, removeBackground, urlOf, useTempURL } from '../lib/image';
import { cloneCanvas } from '../lib/brush';
import { BrushEditor } from './BrushEditor.jsx';

/* ---------- 내 옷장: 아이템 추가 ---------- */
export function AddSheet({ item, onClose, onSave }) {
  const editing = !!item;
  const [name, setName] = useState(item ? item.name : '');
  const [cat, setCat] = useState(item ? item.category : '상의');
  const [status, setStatus] = useState(item ? item.status : '보유중');
  const [cutout, setCutout] = useState(false);
  const [tol, setTol] = useState(38);
  const [holes, setHoles] = useState(true);
  const [ver, setVer] = useState(0);
  const srcRef = useRef(null);
  const alphaRef = useRef(false);
  const [picked, setPicked] = useState(!item);
  const [mainBlob, setMainBlob] = useState(item ? item.photo : null);
  const [proc, setProc] = useState(false);
  const [note, setNote] = useState('');
  const [shots, setShots] = useState(item ? item.shots : []);
  const [saving, setSaving] = useState(false);
  const previewURL = useTempURL(mainBlob);
  const cropRef = useRef({ x: 0, y: 0 });
  const origBlobRef = useRef(null); // 브러시 수정 전 결과 (수정 취소용)
  const [edited, setEdited] = useState(false);
  const [editor, setEditor] = useState(null); // { work, base }

  useEffect(() => {
    const src = srcRef.current;
    if (!src) return;
    let cancel = false;
    setProc(true);
    const t = setTimeout(async () => {
      try {
        let blob;
        const keepType = alphaRef.current ? 'image/png' : 'image/jpeg';
        if (cutout) {
          const r = removeBackground(src, tol, holes);
          if (!r.ok) {
            setNote('배경을 구분하기 어려워 원본을 쓰고 있어요. 민감도를 바꿔 보세요.');
            cropRef.current = { x: 0, y: 0 };
            blob = await canvasToBlob(src, keepType, 0.9);
          } else {
            setNote('');
            cropRef.current = r.crop || { x: 0, y: 0 };
            blob = await canvasToBlob(r.canvas, 'image/png');
          }
        } else {
          setNote('');
          cropRef.current = { x: 0, y: 0 };
          blob = await canvasToBlob(src, keepType, 0.9);
        }
        if (!cancel) setMainBlob(blob);
      } catch (e) { /* ignore */ }
      if (!cancel) setProc(false);
    }, 120);
    return () => { cancel = true; clearTimeout(t); };
  }, [ver, cutout, tol, holes]);

  const onMain = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      alphaRef.current = /png|webp|gif/.test(f.type);
      srcRef.current = await fileToCanvas(f, 1000);
      setEdited(false);
      origBlobRef.current = null;
      setPicked(true);
      setVer((v) => v + 1);
    } catch (err) { setNote('사진을 열 수 없어요.'); }
  };
  /* 브러시 편집기 열기: 현재 결과(work)와 되살리기용 원본(base)을 같은 크기로 준비 */
  const openEditor = async () => {
    if (!mainBlob) return;
    const url = URL.createObjectURL(mainBlob);
    try {
      const img = await loadImage(url);
      const work = document.createElement('canvas');
      work.width = img.naturalWidth; work.height = img.naturalHeight;
      work.getContext('2d').drawImage(img, 0, 0);
      let base;
      if (srcRef.current) {
        base = document.createElement('canvas');
        base.width = work.width; base.height = work.height;
        base.getContext('2d').drawImage(srcRef.current, -cropRef.current.x, -cropRef.current.y);
      } else {
        base = cloneCanvas(work);
      }
      setEditor({ work, base });
    } catch (err) { setNote('편집기를 열 수 없어요.'); }
    finally { URL.revokeObjectURL(url); }
  };
  const onEditorDone = (blob) => {
    if (!edited) origBlobRef.current = mainBlob;
    setMainBlob(blob);
    setEdited(true);
    setEditor(null);
  };
  const undoEdit = () => {
    if (origBlobRef.current) setMainBlob(origBlobRef.current);
    origBlobRef.current = null;
    setEdited(false);
  };
  const onShots = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    const out = [];
    for (const f of files) {
      try {
        const c = await fileToCanvas(f, 1200);
        out.push(await canvasToBlob(c, 'image/jpeg', 0.85));
      } catch (err) { /* skip */ }
    }
    setShots((s) => [...s, ...out]);
  };
  const save = async () => {
    if (!mainBlob || saving) return;
    setSaving(true);
    await onSave({ name: name.trim(), category: cat, status, photo: mainBlob, cutout: edited ? true : (picked && srcRef.current ? cutout : (item ? item.cutout : cutout)), shots });
    onClose();
  };

  return (
    <Sheet title={editing ? '옷 수정' : '옷 추가'} onClose={onClose}>
      <label className="block text-[12px] text-mute">이름</label>
      <input
        value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="예: 울 롱코트"
        className="mt-1 h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-[15px] outline-none focus:border-accent"
      />

      <div className="mt-4 text-[12px] text-mute">카테고리</div>
      <div className="mt-1 flex flex-wrap gap-2">
        {CATS.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}
      </div>

      <div className="mt-4 text-[12px] text-mute">상태</div>
      <div className="mt-1 flex gap-2">
        {['보유중', '고민중'].map((s) => <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{s}</Chip>)}
      </div>

      <div className="mt-4 text-[12px] text-mute">대표 사진</div>
      <label className="checker mt-1 flex aspect-[4/3] w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed border-line">
        {previewURL ? (
          <img src={previewURL} alt="미리보기" className="h-full w-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-[13px] text-mute"><Icon name="image" className="h-6 w-6" />사진 선택</span>
        )}
        <input type="file" accept="image/*" className="hidden" onChange={onMain} />
      </label>
      {previewURL && (
        <label className="mt-1 block text-center text-[12px] text-accent">
          <span className="cursor-pointer underline">다른 사진으로 바꾸기</span>
          <input type="file" accept="image/*" className="hidden" onChange={onMain} />
        </label>
      )}

      {previewURL && (
        <div className="mt-3 flex items-center gap-2">
          <button
            onClick={openEditor} disabled={proc}
            className="h-10 flex-1 rounded-full border border-ink text-[13px] text-ink disabled:opacity-35"
          >브러시로 다듬기</button>
          {edited && (
            <button onClick={undoEdit} className="h-10 flex-none rounded-full border border-line bg-white px-3 text-[12px] text-mute">브러시 수정 취소</button>
          )}
        </div>
      )}

      {editing && !srcRef.current && (
        <p className="mt-3 text-[11.5px] leading-relaxed text-mute">대표 사진을 바꾸면 배경 제거(누끼) 옵션을 다시 고를 수 있어요. 이미 처리한 사진은 원본이 없어 되돌릴 수 없어요.</p>
      )}
      {(!editing || srcRef.current) && (
      <div className="mt-4 rounded-xl border border-line bg-white p-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[14px]">배경 제거 (누끼)</div>
            <div className="text-[11px] text-mute">{cutout ? '투명 PNG로 저장' : '원본 그대로 사용'}</div>
          </div>
          <button
            onClick={() => setCutout((v) => !v)} role="switch" aria-checked={cutout} disabled={edited}
            className={'relative h-7 w-12 rounded-full transition-colors disabled:opacity-40 ' + (cutout ? 'bg-ink' : 'bg-line')}
          >
            <span className={'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ' + (cutout ? 'left-[22px]' : 'left-0.5')} />
          </button>
        </div>
        {cutout && (
          <div className="mt-3">
            <div className="flex justify-between text-[11px] text-mute"><span>민감도</span><span>{tol}</span></div>
            <input type="range" min="10" max="90" value={tol} disabled={edited} onChange={(e) => setTol(+e.target.value)} />
            <label className="mt-2 flex cursor-pointer items-start gap-2 text-[12px] text-ink">
              <input type="checkbox" checked={holes} disabled={edited} onChange={(e) => setHoles(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none" style={{ accentColor: '#8A6F52' }} />
              <span>안쪽 빈 공간도 지우기 <span className="text-mute">(다리 사이, 손잡이 안 등). 흰 옷이 같이 지워지면 끄세요.</span></span>
            </label>
            <p className="mt-1 text-[11px] leading-relaxed text-mute">
              가장자리 색을 배경으로 보고 지웁니다. 단색 배경에서 잘 되고, 옷이 같이 지워지면 값을 낮춰 보세요.
            </p>
          </div>
        )}
        {edited && <div className="mt-2 text-[11px] text-accent">브러시로 고친 상태예요. 자동 옵션을 다시 쓰려면 "브러시 수정 취소"를 누르세요.</div>}
        {proc && <div className="mt-2 text-[11px] text-accent">처리 중…</div>}
        {note && <div className="mt-2 text-[11px] text-accent">{note}</div>}
      </div>
      )}

      <div className="mt-4 flex items-center justify-between text-[12px] text-mute">
        <span>착샷 (착용 사진) {shots.length}장</span>
        <label className="cursor-pointer rounded-full border border-line bg-white px-3 py-1 text-[12px] text-ink">
          + 추가
          <input type="file" accept="image/*" multiple className="hidden" onChange={onShots} />
        </label>
      </div>
      {shots.length > 0 && (
        <div className="no-scrollbar mt-2 flex min-w-0 gap-2 overflow-x-auto">
          {shots.map((b, i) => (
            <div key={i} className="relative h-24 w-[72px] flex-none overflow-hidden rounded-lg border border-line bg-sand">
              <img src={urlOf(b)} alt="" className="h-full w-full object-cover" />
              <button
                onClick={() => setShots((s) => s.filter((_, j) => j !== i))}
                className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white" aria-label="착샷 삭제"
              ><Icon name="x" className="h-3 w-3" /></button>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={save} disabled={!mainBlob || saving || proc}
        className="mt-5 h-12 w-full rounded-full bg-ink text-[15px] text-white disabled:opacity-35"
      >{saving ? '저장 중…' : mainBlob ? (editing ? '변경 사항 저장' : '옷장에 추가') : '대표 사진을 먼저 선택해 주세요'}</button>
      {editor && (
        <BrushEditor work={editor.work} base={editor.base} limitedRestore={!srcRef.current}
          onCancel={() => setEditor(null)} onDone={onEditorDone} />
      )}
    </Sheet>
  );
}
