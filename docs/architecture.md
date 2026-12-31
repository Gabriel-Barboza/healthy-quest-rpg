# Arquitetura & Contratos — Healthy Quest RPG

Documento vivo com os contratos compartilhados entre **Web App**, **APIs Serverless (Vercel)**, **5 Web Widgets** e **App/Widgets Android**.

---

## 1. Contrato de Estado do Jogador (`src/storage.js`)

- **Chave local:** `localStorage` com salvamento automático a cada ação + sincronização por código pessoal (`cloudCode`) sem mesclagem destrutiva (troca explícita de save por código).
- **Campos críticos compartilhados com Widgets Android (`WidgetArt.kt` / `Widgets.kt`):**
  - `hero`: `name`, `level`, `xp`, `gold`, `energy`, `maxEnergy`, `streak`, `custom` (`gender`, `skin`, `hair`, `outfit`), `equipped` (`armor`, `weapon`, `amulet`), `terrain`, `frame`.
  - `mood`: calculado 1:1 por `getHeroMoodState()` em `src/data.js` e espelhado exatamente em `WidgetArt.computeHeroMood()` no Android.
  - `water`: `todayMl`, `goalMl`, `waterStreak`, `morningBonus`.
  - `workouts`: histórico diário (1 sessão combinável por dia via Treino Híbrido) + meta semanal configurável.
  - `royal`: `active`, `startWeight`, `currentWeight`, `targetWeight`, `targetDate`, `weighInDay`, `bossHp`, `barrierPct`.
  - `royalGroups`: array com até **3 grupos ativos simultâneos** (`code`, `name`, `role`, `activeGroupCode`).

---

## 2. Contratos de API Serverless (`api/`)

| Endpoint | Persistência | Contrato & Regra de Privacidade |
| :--- | :--- | :--- |
| `api/cloud-sync.js` | Vercel Blob | Salva e carrega o JSON completo do save associado ao `cloudCode` do usuário. |
| `api/royal-group.js` | Vercel Blob | Gerencia grupos Co-op (até 10 membros). **Privacidade:** peso em `kg` nunca é exposto aos amigos — apenas `%` da meta, avatar/sprite do herói e contribuição na barreira/HP do Dragão. Data limite do grupo = maior data escolhida entre os integrantes. |

---

## 3. Mapa de Paridade dos 5 Widgets (Web ↔ Android)

Todos os 5 widgets existem em **3 superfícies** (App, Web Widget e Android 4×4 + 4×2):
1. **Herói & Missões:** `widget-missions.html` ↔ `MissionsWidgetProvider` (`widget_missions*.xml`)
2. **Modo Royal (Solo):** `widget-royal.html` ↔ `RoyalWidgetProvider` (`widget_royal*.xml`)
3. **Guilda Royal (Co-op):** `widget-royal-group.html` ↔ `GroupRoyalWidgetProvider` (`widget_royal_group*.xml`)
4. **Treino Híbrido:** `widget-workout.html` ↔ `WorkoutWidgetProvider` (`widget_workout*.xml`)
5. **Água Diária:** `widget-water.html` ↔ `WaterWidgetProvider` (`widget_water*.xml`)

Qualquer alteração visual, de fórmula ou de terminologia em uma dessas telas ativa obrigatoriamente a skill `.agents/skills/sync-widgets/SKILL.md`.

---

## 4. Pipeline de Deploy & Releases

- **Web / API:** Push na branch `main` de `Gabriel-Barboza/healthy-quest-rpg` → deploy automático na Vercel (`https://healthy-quest-rpg.vercel.app`).
- **Android APK:** Push com alterações em `android/` → GitHub Actions compila APK + roda testes unitários Robolectric + publica na release `latest-apk`.
- **Atualização in-app:** `AppUpdater.kt` + toast clicável em `src/boot.js` detectam novo `versionCode` e disparam o download direto.
