# Healthy Quest RPG — Agent-Driven Development (ADD) Guide

Este repositório segue uma arquitetura **Agent-Driven Development (ADD)** com **SDLC em 6 fases**, onde cada alteração passa por regras invioláveis, skills sob demanda, orquestração paralela de especialistas e Quality Gates determinísticos.

---

## 1. Mapa do Projeto

| Módulo | Caminhos principais | Responsabilidade |
| :--- | :--- | :--- |
| **Web App & UI** | `index.html`, `styles.css`, `extras.css`, `src/app.js`, `src/boot.js` | Interface mobile-first (6 abas), loop do RPG, treinos, água, receitas, conquistas e toasts. |
| **Pixel Art & Áudio** | `src/sprites.js`, `src/icons.js`, `src/audio.js`, `icon.svg` | Sprites 32×32 (herói, mobs, itens), Dragão 64×64 (12 frames), 66 ícones 32×32 SVG e trilha/SFX. |
| **Dados & Sync** | `src/data.js`, `src/storage.js`, `src/group-royal.js`, `api/*.js` | Regras de balanceamento, persistência local/nuvem (Vercel Blob) e Modo Royal Co-op (até 3 grupos / 10 amigos). |
| **Web Widgets** | `widget-missions.html`, `widget-royal.html`, `widget-royal-group.html`, `widget-workout.html`, `widget-water.html`, `src/widget-cloud.js` | Versões web dos 5 widgets sincronizados 1:1 com o app. |
| **Android APK & Widgets** | `android/app/src/main/java/com/healthyquest/rpg/`, `android/app/src/main/res/layout/`, `android/app/src/test/` | App nativo WebView + 5 widgets Android (4×4 e 4×2), notificações nativas, `AppUpdater.kt` e testes Robolectric. |
| **PWA & CI/CD** | `sw.js`, `manifest.webmanifest`, `.github/workflows/` | Cache offline (bump obrigatório em `sw.js`) e build automático de APK (`latest-apk`) + deploy automático na Vercel. |

---

## 2. Customizações do Antigravity (`.agents/`)

### Rules (Guardrails sempre aplicados ou contextuais)
- `.agents/rules/vercel-deploy.md` — Deploy exclusivo via push na `main` do GitHub (Vercel auto-deploy). Proibido upload manual de arquivos via MCP.
- `.agents/rules/visual-32bit-zero-emoji.md` — Zero emojis de sistema em HTML/JS/Kotlin/XML; apenas ícones pixel art 32×32 (`src/icons.js` / `WidgetArt.kt`).
- `.agents/rules/mobile-first-ux.md` — Padrões de viewport `412×915` (Realme GT 7T e telas menores), espaçamento, toasts clicáveis e zero texto repetitivo.

### Skills (Carregadas sob demanda via progressive disclosure)
- `sync-widgets` (`.agents/skills/sync-widgets/SKILL.md`) — Paridade 1:1 entre app, 5 web widgets e 5 widgets Android (4×4 + 4×2) + bump de APK + testes.
- `pixel-art-sprites` (`.agents/skills/pixel-art-sprites/SKILL.md`) — Padrões de pixel art 32×32 e 64×64, multi-frame (4 e 12 frames) e paleta de alto contraste.
- `game-balance-sim` (`.agents/skills/game-balance-sim/SKILL.md`) — Simulação de progressão de 66 dias (casual, regular e hardcore) para evitar power creep.
- `mobile-qa-gate` (`.agents/skills/mobile-qa-gate/SKILL.md`) — Checklist de validação visual e funcional no `browser` subagent em `412×915`.
- `promo-video-studio` (`.agents/skills/promo-video-studio/SKILL.md`) — Pipeline reproduzível para gerar vídeos promocionais Full HD (`1080×1920`) com componentes nativos e voz neural PT-BR.

### Workflows & Quality Gates
- `.agents/workflows/feature-sdlc.py` — Orquestração multiagente em Python para `run_workflow` (Spec → Dev Paralelo → QA Gate → Resumo de Release).
- `scripts/checks/quality-gate.ps1` — Gate determinístico local (zero emojis OS, paridade de arquivos de widgets, consistência de `sw.js` e `versionCode` do APK).

---

## 3. Ciclo SDLC em 6 Fases

1. **Discovery (`/grill-me`):** Alinhar requisitos, regras de negócio e edge cases → registrar em `docs/specs/<slug>.md` usando `docs/specs/TEMPLATE.md`.
2. **Arquitetura & Plano (`/plan`):** Atualizar contratos em `docs/architecture.md` se houver mudança de estado, API ou paridade Web↔Android.
3. **Implementação Modular:**
   - Tarefa focada (1–2 módulos): executar diretamente carregando apenas a skill relevante.
   - Feature multi-módulo: orquestrar via `/teamwork` ou `run_workflow(ScriptPath=".../.agents/workflows/feature-sdlc.py")`.
4. **Quality Gate & QA Visual:**
   - Rodar `powershell -ExecutionPolicy Bypass -File scripts/checks/quality-gate.ps1`.
   - Validar visualmente em `412×915` seguindo `.agents/skills/mobile-qa-gate/SKILL.md`.
5. **Release & CI/CD:**
   - Atualizar `CACHE_NAME` em `sw.js` (sempre que houver alteração web).
   - Se `android/` mudou, incrementar `versionCode`/`versionName` e atualizar `WidgetVerificationTest.kt`.
   - Fazer push na `main` → validar deploy `READY` na Vercel e (se aplicável) workflow de APK no GitHub Actions.
6. **Retrospectiva (`/learn`):** Transformar qualquer bug recorrente ou decisão de design em nova regra em `.agents/rules/` ou melhoria em `.agents/skills/`.
