import { useState } from 'react';
import { Sheet } from './ui.jsx';
import { useTempURL } from '../lib/image';

/* ---------- 장소 사진 (배경) ---------- */
export function PlaceAddSheet({ blob, count, onClose, onSave }) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const url = useTempURL(blob);
  const save = async () => {
    if (saving) return;
    setSaving(true);
    await onSave({ name: name.trim(), blob });
    onClose();
  };
  return (
    <Sheet title="장소 사진 추가" onClose={onClose}>
      <div className="mx-auto w-full max-w-[220px] overflow-hidden rounded-xl border border-line bg-sand" style={{ aspectRatio: '3 / 4' }}>
        {url && <img src={url} alt="장소 사진" className="h-full w-full object-cover" />}
      </div>
      <label className="mt-4 block text-[12px] text-mute">장소명</label>
      <input
        value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder={'예: 삿포로 오타루 운하 (비우면 장소 ' + (count + 1) + ')'}
        className="mt-1 h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-[15px] outline-none focus:border-accent"
      />
      <button onClick={save} disabled={saving} className="mt-5 h-12 w-full rounded-full bg-ink text-[15px] text-white disabled:opacity-35">
        {saving ? '저장 중…' : '배경으로 추가'}
      </button>
    </Sheet>
  );
}
