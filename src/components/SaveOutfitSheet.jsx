import { useState } from 'react';
import { Sheet } from './ui.jsx';

/* ---------- 탭 3: 저장한 코디 ---------- */
export function SaveOutfitSheet({ loaded, count, onClose, onSave }) {
  const [name, setName] = useState(loaded ? loaded.name || '' : '');
  return (
    <Sheet title="코디 저장" onClose={onClose}>
      <label className="block text-[12px] text-mute">코디명</label>
      <input
        value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoFocus
        placeholder={'예: 삿포로 첫째 날 (비우면 코디 ' + (count + 1) + ')'}
        className="mt-1 h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-[15px] outline-none focus:border-accent"
      />
      <button onClick={() => onSave(name.trim(), null)} className="mt-5 h-12 w-full rounded-full bg-ink text-[15px] text-white">
        {loaded ? '새 코디로 저장' : '저장'}
      </button>
      {loaded && (
        <>
          <button onClick={() => onSave(name.trim(), loaded.id)} className="mt-2 h-12 w-full rounded-full border border-ink text-[15px] text-ink">
            "{loaded.name || '코디'}" 덮어쓰기
          </button>
          <p className="mt-3 text-[11.5px] leading-relaxed text-mute">저장한 코디를 불러와 고친 경우, 덮어쓰면 원래 코디가 지금 모습으로 바뀌어요.</p>
        </>
      )}
    </Sheet>
  );
}
