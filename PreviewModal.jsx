import { Sheet } from './ui.jsx';
import { useTempURL } from '../lib/image';

export function PreviewModal({ blob, onClose }) {
  const url = useTempURL(blob);
  return (
    <Sheet title="코디 이미지" onClose={onClose}>
      <p className="mb-3 text-[12.5px] leading-relaxed text-mute">이 환경에서는 바로 저장할 수 없어요. 이미지를 길게 눌러 사진에 저장하거나 공유하세요.</p>
      {url && <img src={url} alt="합성된 코디" className="w-full rounded-xl border border-line" />}
    </Sheet>
  );
}
