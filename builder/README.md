# Builder App

React + Vite + TypeScript + Tailwind CSS 기반 클라이언트 애플리케이션

## 기술 스택

- **React 19**: UI 라이브러리
- **Vite 7**: 빌드 도구
- **TypeScript**: 타입 안정성
- **Tailwind CSS 4**: 유틸리티 기반 CSS 프레임워크
- **pnpm**: 패키지 매니저

## 디자인 토큰

디자인 토큰은 `from.ts` 파일을 기반으로 구성되었습니다. 자세한 내용은 `.temp/design-tokens.md`를 참조하세요.

## 시작하기

### 의존성 설치

```bash
pnpm install
```

### 개발 서버 실행

```bash
pnpm dev
```

### 빌드

```bash
pnpm build
```

### 미리보기

```bash
pnpm preview
```

## 프로젝트 구조

```
builder/
├── src/
│   ├── App.tsx          # 메인 앱 컴포넌트
│   ├── main.tsx         # 진입점
│   └── index.css        # 전역 스타일 및 Tailwind 설정
├── tailwind.config.js   # Tailwind CSS 설정
├── postcss.config.js    # PostCSS 설정
└── vite.config.ts       # Vite 설정
