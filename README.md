# 나만의 옷장 & 코디 보드 (Vite 버전)

React + Tailwind + vite-plugin-pwa. 저장은 브라우저 IndexedDB(`closet-lookbook`)만 사용합니다.

## 배포 (처음 한 번)

1. GitHub 저장소의 기존 파일(index.html, sw.js, manifest.webmanifest, 아이콘 등)을 모두 지웁니다.
2. 이 폴더의 파일 전체를 저장소에 올립니다. `.github` 폴더(숨김 폴더)가 꼭 포함돼야 합니다.
3. 저장소 Settings → Pages → Build and deployment → Source 를 **GitHub Actions** 로 바꿉니다.
4. Actions 탭에서 "Deploy to GitHub Pages"가 초록색이 되면 기존 주소로 반영됩니다.

이후에는 파일을 push 하면 자동으로 다시 배포됩니다.

## 로컬 실행

```
npm install
npm run dev
```

## 구조

- `src/lib/` : db, image(누끼·합성), backup, saveFile
- `src/components/` : 화면별 컴포넌트
- `src/App.jsx` : 상태와 핸들러

## 지켜야 할 것

IndexedDB 이름 `closet-lookbook`, 버전 1, 저장소 `items` / `outfits` / `kv`, kv 키 `board` / `lastBackup` / `places`, 백업 JSON 형식(`app:'closet-lookbook'`, `version:1`)은 바꾸지 마세요. 바꾸면 이미 저장된 옷이 보이지 않게 됩니다.
