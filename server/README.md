# Hackertone Core Server

FastAPI 기반 서버 애플리케이션

## 요구사항

- Python 3.11+
- uv (Python 패키지 관리자)
- just (명령어 실행 도구)

## 설치

```bash
# uv 설치 (아직 설치되지 않은 경우)
curl -LsSf https://astral.sh/uv/install.sh | sh

# 프로젝트 초기화 및 의존성 설치
just init
```

## 개발

```bash
# 개발 서버 실행
just dev

# 타입 체킹
just typecheck

# 코드 포맷팅
just format

# 린트 체크
just lint

# 테스트 실행
just test
```

## 프로덕션

```bash
# 프로덕션 서버 실행
just serve
```

