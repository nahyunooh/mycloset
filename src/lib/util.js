export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
