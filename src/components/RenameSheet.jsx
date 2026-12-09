import { useState } from 'react';
import { Sheet } from './ui.jsx';

export function RenameSheet({ title, initial, onClose, onSave }) {
  const [name, setName] = useState(initial || '');
  const ok = name.trim().length > 0;
  return (
    <Sheet title={title} onClose={onClose}>
      <input
        value={name} onChange={(e) => setName(e.target.value)} maxLength={30} autoFocus
        className="h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3 text-[15px] outline-none focus:border-accent"
      />
      <button onClick={() => { onSave(name.trim()); onClose(); }} disabled={!ok} className="mt-5 h-12 w-full rounded-full bg-ink text-[15px] text-white disabled:opacity-35">저장</button>
    </Sheet>
  );
}
