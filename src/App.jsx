import { useState, useEffect, useRef, useCallback } from 'react';
import { AddSheet } from './components/AddSheet.jsx';
import { BackupSheet } from './components/BackupSheet.jsx';
import { BoardTab } from './components/BoardTab.jsx';
import { ClosetTab } from './components/ClosetTab.jsx';
import { PreviewModal } from './components/PreviewModal.jsx';
import { SaveOutfitSheet } from './components/SaveOutfitSheet.jsx';
import { SavedTab } from './components/SavedTab.jsx';
import { Viewer } from './components/Viewer.jsx';
import { Icon } from './components/ui.jsx';
import { SplashGate } from './components/Splash.jsx';
import { DEFAULT_W, EMPTY_BOARD, MAX_PLACES } from './constants';
import { buildBackup, parseBackup } from './lib/backup';
import { dbAll, dbDel, dbOK, dbPut } from './lib/db';
import { canvasToBlob, composeBoard } from './lib/image';
import { saveFile } from './lib/saveFile';
import { clamp, uid } from './lib/util';

/* ---------- 앱 ---------- */
export default function App() {
  const [tab, setTab] = useState('board');
  const [items, setItems] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [places, setPlaces] = useState([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [board, setBoard] = useState(EMPTY_BOARD);
  const [sel, setSel] = useState(null);
  const [ready, setReady] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [bkBusy, setBkBusy] = useState(false);
  const [lastBackup, setLastBackup] = useState(0);
  const [persisted, setPersisted] = useState(false);
  const [toast, setToast] = useState('');
  const mainRef = useRef(null);
  const toastTimer = useRef(null);

  const say = useCallback((m) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [its, ots, kvs] = await Promise.all([dbAll('items'), dbAll('outfits'), dbAll('kv')]);
        setStorageOk(dbOK);
        setItems(its.sort((a, b) => b.createdAt - a.createdAt));
        setOutfits(ots.sort((a, b) => b.createdAt - a.createdAt));
        const saved = kvs.find((k) => k.key === 'board');
        const pl = kvs.find((k) => k.key === 'places');
        let plist = pl && Array.isArray(pl.value) ? pl.value : [];
        let bd = saved && saved.value ? { ...EMPTY_BOARD, ...saved.value } : null;
        // 예전에 올린 배경 사진 1장이 있으면 장소 사진으로 옮긴다
        if (!pl && bd && bd.photo) {
          const p = { id: uid(), name: '내 사진', blob: bd.photo, createdAt: Date.now() };
          plist = [p];
          bd = { ...bd, placeId: p.id };
          dbPut('kv', { key: 'places', value: plist });
        }
        setPlaces(plist);
        if (bd) setBoard(bd);
        const lb = kvs.find((k) => k.key === 'lastBackup');
        if (lb && lb.value) setLastBackup(lb.value);
      } catch (e) { setStorageOk(false); }
      try {
        if (navigator.storage && navigator.storage.persisted) setPersisted(await navigator.storage.persisted());
        if (navigator.storage && navigator.storage.persist) setPersisted(await navigator.storage.persist());
      } catch (e) { /* ignore */ }
      setReady(true);
    })();
  }, []);

  // 보드 자동 저장
  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => { dbPut('kv', { key: 'board', value: board }); }, 600);
    return () => clearTimeout(t);
  }, [board, ready]);

  useEffect(() => { if (mainRef.current) mainRef.current.scrollTop = 0; }, [tab]);

  const persistPlaces = async (next) => {
    setPlaces(next);
    await dbPut('kv', { key: 'places', value: next });
  };
  const addPlace = async ({ name, blob }) => {
    if (places.length >= MAX_PLACES) { say('장소 사진은 최대 ' + MAX_PLACES + '개까지 등록할 수 있어요'); return; }
    const p = { id: uid(), name: name || '장소 ' + (places.length + 1), blob, createdAt: Date.now() };
    await persistPlaces([...places, p]);
    setBoard((b) => ({ ...b, bgType: 'photo', photo: blob, placeId: p.id }));
    say('장소 사진을 추가했어요');
  };
  const renamePlace = (id, name) => persistPlaces(places.map((p) => (p.id === id ? { ...p, name } : p)));
  const deletePlace = async (id) => {
    await persistPlaces(places.filter((p) => p.id !== id));
    setBoard((b) => (b.placeId === id ? { ...b, placeId: null } : b));
  };

  const addLayer = (blob, w) => {
    const id = uid();
    setBoard((b) => {
      const n = b.layers.length % 5;
      return { ...b, layers: [...b.layers, { uid: id, blob, x: clamp(0.5 + (n - 2) * 0.05, 0.1, 0.9), y: clamp(0.45 + (n - 2) * 0.05, 0.1, 0.9), w }] };
    });
    setSel(id);
  };

  const saveItem = async (data) => {
    const count = items.filter((i) => i.category === data.category).length;
    const item = {
      id: uid(), name: data.name || data.category + ' ' + (count + 1), category: data.category, status: data.status,
      photo: data.photo, cutout: data.cutout, shots: data.shots, createdAt: Date.now(),
    };
    setItems((s) => [item, ...s]);
    const ok = await dbPut('items', item);
    say(ok || !dbOK ? '옷장에 추가했어요' : '저장 공간이 부족할 수 있어요');
  };
  const updateItem = async (id, data) => {
    const old = items.find((x) => x.id === id);
    if (!old) return;
    const count = items.filter((i) => i.category === data.category && i.id !== id).length;
    const n = {
      ...old, name: data.name || data.category + ' ' + (count + 1), category: data.category, status: data.status,
      photo: data.photo, cutout: data.cutout, shots: data.shots,
    };
    setItems((s) => s.map((x) => (x.id === id ? n : x)));
    const ok = await dbPut('items', n);
    say(ok || !dbOK ? '수정했어요' : '저장 공간이 부족할 수 있어요');
  };
  const toggleStatus = async (it) => {
    const n = { ...it, status: it.status === '보유중' ? '고민중' : '보유중' };
    setItems((s) => s.map((x) => (x.id === it.id ? n : x)));
    await dbPut('items', n);
  };
  const deleteItem = async (it) => {
    setItems((s) => s.filter((x) => x.id !== it.id));
    await dbDel('items', it.id);
    say('삭제했어요');
  };

  const openSave = () => {
    if (board.layers.length === 0) { say('캔버스가 비어 있어요'); return; }
    setSaveOpen(true);
  };
  const saveOutfit = async (name, overwriteId) => {
    setBusy(true);
    try {
      const c = await composeBoard(board, 360, 480);
      const thumb = await canvasToBlob(c, 'image/jpeg', 0.85);
      const prev = overwriteId ? outfits.find((x) => x.id === overwriteId) : null;
      const o = {
        id: prev ? prev.id : uid(), name: name || (prev && prev.name) || '코디 ' + (outfits.length + 1),
        bgType: board.bgType, bgColor: board.bgColor, photo: board.photo,
        layers: board.layers.map(({ blob, x, y, w }) => ({ blob, x, y, w })), thumb, createdAt: prev ? prev.createdAt : Date.now(),
      };
      setOutfits((s) => (prev ? s.map((x) => (x.id === o.id ? o : x)) : [o, ...s]));
      const ok = await dbPut('outfits', o);
      if (!ok && dbOK) {
        // 기기에 실제로 저장되지 않았다: 목록을 원래대로 되돌리고 알린다
        setOutfits((s) => (prev ? s.map((x) => (x.id === o.id ? prev : x)) : s.filter((x) => x.id !== o.id)));
        say('저장하지 못했어요. 앱을 닫았다가 다시 열고 한 번 더 눌러 주세요');
      } else {
        setBoard((b) => ({ ...b, outfitId: o.id }));
        say(prev ? '코디를 덮어썼어요' : '저장한 코디에 담았어요');
      }
    } catch (e) { say('저장하지 못했어요'); }
    setBusy(false);
  };
  const renameOutfit = async (id, name) => {
    const old = outfits.find((x) => x.id === id);
    if (!old) return;
    const n = { ...old, name };
    setOutfits((s) => s.map((x) => (x.id === id ? n : x)));
    await dbPut('outfits', n);
    say('이름을 바꿨어요');
  };
  const loadOutfit = (o) => {
    setBoard({ bgType: o.bgType, bgColor: o.bgColor, photo: o.photo || null, placeId: null, outfitId: o.id, layers: o.layers.map((l) => ({ ...l, uid: uid() })) });
    setSel(null);
    setTab('board');
    say('보드에 불러왔어요');
  };
  const deleteOutfit = async (o) => {
    setOutfits((s) => s.filter((x) => x.id !== o.id));
    await dbDel('outfits', o.id);
  };

  const exportPng = async () => {
    if (board.layers.length === 0) { say('캔버스가 비어 있어요'); return; }
    setBusy(true);
    try {
      const c = await composeBoard(board, 1080, 1440);
      const blob = await canvasToBlob(c, 'image/png');
      const d = new Date();
      const p = (n) => String(n).padStart(2, '0');
      const name = 'coordi-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.png';
      const r = await saveFile(blob, name);
      if (r === 'saved') say('이미지를 저장했어요');
      else if (r !== 'declined') setPreview(blob);
    } catch (e) { say('이미지를 만들지 못했어요'); }
    setBusy(false);
  };

  const [bkReady, setBkReady] = useState(null);
  const exportBackup = async () => {
    if (bkBusy) return;
    setBkBusy(true);
    setBkReady(null);
    try {
      const blob = await buildBackup(items, outfits, places);
      const d = new Date();
      const p = (n) => String(n).padStart(2, '0');
      const name = 'closet-backup-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.json';
      setBkReady({ blob, name });
    } catch (e) { say('백업 파일을 만들지 못했어요 (' + ((e && (e.name || e.message)) || '오류') + ')'); }
    setBkBusy(false);
  };
  /* 사용자가 직접 누른 순간에 공유/저장을 호출해야 iOS가 막지 않음 */
  const saveBackupFile = async () => {
    if (!bkReady) return;
    try {
      const r = await saveFile(bkReady.blob, bkReady.name);
      if (r === 'saved') {
        const ts = Date.now();
        setLastBackup(ts);
        await dbPut('kv', { key: 'lastBackup', value: ts });
        say('백업 파일을 저장했어요');
        setBkReady(null);
      } else if (r !== 'declined') say('이 환경에서는 파일을 저장할 수 없어요');
    } catch (e) { say('저장하지 못했어요 (' + ((e && (e.name || e.message)) || '오류') + ')'); }
  };
  const importBackup = async (file) => {
    if (bkBusy) return;
    setBkBusy(true);
    try {
      const d = parseBackup(await file.text());
      const haveI = new Set(items.map((i) => i.id));
      const haveO = new Set(outfits.map((o) => o.id));
      const newI = d.items.filter((i) => !haveI.has(i.id));
      const newO = d.outfits.filter((o) => !haveO.has(o.id));
      const haveP = new Set(places.map((p) => p.id));
      const freshP = d.places.filter((p) => !haveP.has(p.id));
      const newP = freshP.slice(0, Math.max(0, MAX_PLACES - places.length));
      for (const it of newI) await dbPut('items', it);
      for (const o of newO) await dbPut('outfits', o);
      if (newP.length) await persistPlaces([...places, ...newP]);
      setItems((s) => [...newI, ...s].sort((a, b) => b.createdAt - a.createdAt));
      setOutfits((s) => [...newO, ...s].sort((a, b) => b.createdAt - a.createdAt));
      say('옷 ' + newI.length + '개, 코디 ' + newO.length + '개, 장소 ' + newP.length + '개를 불러왔어요' + (freshP.length > newP.length ? ' (장소 사진은 최대 ' + MAX_PLACES + '개까지만)' : ''));
    } catch (e) { say('백업 파일을 읽지 못했어요'); }
    setBkBusy(false);
  };

  const useViewerPhoto = (blob, isMain) => {
    const it = viewing;
    addLayer(blob, isMain ? (DEFAULT_W[it.category] || 0.4) : 0.85);
    setViewing(null);
    setTab('board');
  };

  const TABS = [
    { id: 'board', label: '코디 보드', icon: 'board' },
    { id: 'closet', label: '내 옷장', icon: 'closet' },
    { id: 'saved', label: '저장한 코디', icon: 'saved' },
  ];

  return (
    <div className="relative mx-auto flex h-full w-full max-w-[480px] flex-col overflow-hidden border-x border-line bg-paper text-ink" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <SplashGate ready={ready} />
      <header className="flex flex-none items-end justify-between px-5 pb-2 pt-4">
        <div className="min-w-0">
          <div className="text-[10px] tracking-[0.28em] text-mute">MY LOOKBOOK</div>
          <h1 className="text-[21px] font-medium leading-tight">{TABS.find((t) => t.id === tab).label}</h1>
        </div>
        <button onClick={() => setBackupOpen(true)} className="flex h-9 flex-none items-center gap-1 rounded-full border border-line bg-white px-3 text-[12px] text-ink">
          <Icon name="download" className="h-3.5 w-3.5" />백업
        </button>
      </header>
      {!storageOk && (
        <div className="mx-4 mb-2 flex-none rounded-lg bg-sand px-3 py-2 text-[11.5px] leading-relaxed text-mute">
          이 환경에서는 브라우저 저장소를 쓸 수 없어요. 새로고침하면 데이터가 사라질 수 있어요. 백업을 자주 해 두세요.
        </div>
      )}
      <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 pb-6" style={{ overscrollBehaviorY: 'contain' }}>
        {!ready ? null : tab === 'board' ? (
          <BoardTab items={items} board={board} setBoard={setBoard} sel={sel} setSel={setSel} addLayer={addLayer}
            onSave={openSave} onExport={exportPng} busy={busy} goCloset={() => setTab('closet')}
            places={places} onAddPlace={addPlace} onRenamePlace={renamePlace} onDeletePlace={deletePlace} say={say} />
        ) : tab === 'closet' ? (
          <ClosetTab items={items} lastBackup={lastBackup} onBackup={() => setBackupOpen(true)} onAdd={() => setAdding(true)} onEdit={setEditing} onToggle={toggleStatus} onDelete={deleteItem} onOpen={setViewing} />
        ) : (
          <SavedTab outfits={outfits} onLoad={loadOutfit} onDelete={deleteOutfit} onRename={renameOutfit} />
        )}
      </main>
      <nav className="flex flex-none border-t border-line bg-paper" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={'relative flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 ' + (tab === t.id ? 'text-ink' : 'text-mute')}>
            {tab === t.id && <span className="absolute left-1/2 top-0 h-[2px] w-8 -translate-x-1/2 bg-ink" />}
            <Icon name={t.icon} className="h-[22px] w-[22px]" />
            <span className="text-[11px]">{t.label}</span>
          </button>
        ))}
      </nav>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-6">
          <div className="rounded-full bg-ink px-4 py-2 text-[13px] text-white shadow-lg">{toast}</div>
        </div>
      )}
      {saveOpen && (
        <SaveOutfitSheet
          loaded={outfits.find((x) => x.id === board.outfitId) || null} count={outfits.length}
          onClose={() => setSaveOpen(false)}
          onSave={(name, overwriteId) => { setSaveOpen(false); saveOutfit(name, overwriteId); }}
        />
      )}
      {backupOpen && (
        <BackupSheet itemCount={items.length} outfitCount={outfits.length} placeCount={places.length} lastBackup={lastBackup} persisted={persisted} busy={bkBusy} ready={bkReady} onSaveReady={saveBackupFile}
          onExport={exportBackup} onImport={importBackup} onClose={() => { setBackupOpen(false); setBkReady(null); }} />
      )}
      {adding && <AddSheet onClose={() => setAdding(false)} onSave={saveItem} />}
      {editing && <AddSheet key={editing.id} item={editing} onClose={() => setEditing(null)} onSave={(d) => updateItem(editing.id, d)} />}
      {viewing && <Viewer item={viewing} onClose={() => setViewing(null)} onUse={useViewerPhoto} />}
      {preview && <PreviewModal blob={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
