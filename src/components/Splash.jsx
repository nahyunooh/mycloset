import { useState, useEffect } from 'react';

const MIN_MS = 700;   // 너무 번쩍 사라지지 않도록 최소 표시 시간
const FADE_MS = 300;

/* index.html 의 첫 화면(#root 안 정적 마크업)과 똑같은 모양 */
export function Splash({ out }) {
  return (
    <div className={'splash' + (out ? ' splash-out' : '')} aria-hidden="true">
      <svg className="splash-hanger" viewBox="84 104 344 250" fill="none" stroke="#3A3631" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round">
        <path d="M256 180 A34 34 0 1 1 282.05 167.86" />
        <path d="M256 180 V238" />
        <path d="M92 346 L256 238 L420 346 Z" />
      </svg>
      <div className="splash-title">CLOSET</div>
      <div className="splash-sub">MY LOOKBOOK</div>
    </div>
  );
}

/* 앱 데이터가 준비되고 최소 시간이 지나면 부드럽게 사라진다 */
export function SplashGate({ ready }) {
  const [minDone, setMinDone] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMinDone(true), MIN_MS);
    return () => clearTimeout(t);
  }, []);
  const out = ready && minDone;
  useEffect(() => {
    if (!out) return;
    const t = setTimeout(() => setGone(true), FADE_MS);
    return () => clearTimeout(t);
  }, [out]);
  if (gone) return null;
  return <Splash out={out} />;
}
