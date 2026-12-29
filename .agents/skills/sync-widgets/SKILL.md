---
name: sync-widgets
description: >-
  Always activate this skill whenever modifying any screen, visual style, hero animation/mood,
  icon, terminology, formula, or layout in Healthy Quest RPG that has a corresponding widget
  (Herói/Missões, Modo Royal, Treinos/Treino Híbrido, or Saúde/Água). Ensures 1:1 parity
  across the main app, all 4 web widgets, and all 4 native Android widgets (both 4x4 full
  and 4x2 compact sizes), plus APK version bump and unit tests.
---

# Sync Widgets (Healthy Quest RPG)

Every change to a screen with a widget **MUST** be propagated to both the **Web Widget** and the **Native Android Widget** (4×4 full + 4×2 compact) in the same task before publishing.

## 1. Screen → Widget Parity Map

| App Screen (`index.html` / `src/app.js` / `src/sprites.js` / `extras.css`) | Web Widget | Android Widget Layouts (Full & Compact) | Android Code |
| :--- | :--- | :--- | :--- |
| **Herói & Missões** (`#tab-hero`, moods, 4-frame sprite, sky beam, quests) | `widget-missions.html` | `android/app/src/main/res/layout/widget_missions.xml`<br>`android/app/src/main/res/layout/widget_missions_compact.xml` | `MissionsWidgetProvider` in `Widgets.kt`<br>`drawHeroStageBitmap`, `drawRealHeroSprite32`, `questItemBitmap` in `WidgetArt.kt` |
| **Modo Royal** (`#tab-rank`, Persona 5 banner, weights, barrier, dragon) | `widget-royal.html` | `android/app/src/main/res/layout/widget_royal.xml`<br>`android/app/src/main/res/layout/widget_royal_compact.xml` | `RoyalWidgetProvider` in `Widgets.kt`<br>`royalBannerBitmap`, `statBoxBitmap`, `progressBarBitmap` in `WidgetArt.kt` |
| **Guilda Royal (Grupo Co-op)** (`#royal-group-container`, até 3 grupos, sprites dos amigos) | `widget-royal-group.html` | `android/app/src/main/res/layout/widget_royal_group.xml`<br>`android/app/src/main/res/layout/widget_royal_group_compact.xml` | `GroupRoyalWidgetProvider` in `Widgets.kt`<br>`groupHeroesStripBitmap` in `WidgetArt.kt` |
| **Treinos / Treino Híbrido** (`#tab-workouts`, hybrid combo, gains) | `widget-workout.html` | `android/app/src/main/res/layout/widget_workout.xml`<br>`android/app/src/main/res/layout/widget_workout_compact.xml` | `WorkoutWidgetProvider` in `Widgets.kt`<br>`workoutSelectBoxBitmap`, `durationSliderBitmap`, `xpPreviewBoxBitmap` in `WidgetArt.kt` |
| **Saúde / Água** (`#tab-health`, filling glass, wave, streak, presets) | `widget-water.html` | `android/app/src/main/res/layout/widget_water.xml`<br>`android/app/src/main/res/layout/widget_water_compact.xml` | `WaterWidgetProvider` in `Widgets.kt`<br>`drawWaterGlass`, `streakBadgeBitmap` in `WidgetArt.kt` |
| **Global Navigation & Pixel Icons** (`src/icons.js`, bottom nav) | `widget-*.html` (`data-px-icon` + `hydratePixelIcons`) | `android/app/src/main/res/layout/widget_nav_bar.xml` | `bindNavBar` in `Widgets.kt`<br>`navTileBitmap` in `WidgetArt.kt` |

## 2. Mandatory Sync Checklist

1. **Visual & Copy Parity:**
   - Keep labels, terminology (e.g., `TREINO HÍBRIDO`, `+ ADICIONAR`, `DRAGÃO DO SEDENTARISMO`), colors, borders, and pixel-art icons identical between the app, web widgets, and Android widgets.
   - Never add an `"Abrir App"` / `"Abrir Royal"` button back to widgets — tapping the widget header/card opens the target tab directly.
2. **Hero Animations & Moods Parity:**
   - Any new hero mood, expression, sky beam, or frame animation in `src/sprites.js` must be mirrored in `WidgetArt.kt` (`drawHeroStageBitmap` + `drawRealHeroSprite32`) for **both** `MissionsWidgetProvider` and `WorkoutWidgetProvider` (corner hero).
3. **Adaptive Sizes (4×2 Compact + 4×4 Full):**
   - Every Android widget must support resizing via `onAppWidgetOptionsChanged` using `AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT`:
     - `< 210dp` → `widget_*_compact.xml` (4×2 compact, essential controls only, zero squishing).
     - `>= 210dp` → `widget_*.xml` (4×4 full layout with nav bar).
4. **APK Version Bump & Tests:**
   - Whenever any file under `android/` changes:
     1. Increment `versionCode` (+1) and `versionName` in `android/app/build.gradle.kts` so `AppUpdater.kt` detects the update in-app.
     2. Update `android/app/src/test/java/com/healthyquest/rpg/WidgetVerificationTest.kt` (including expected version string/build code and both 4×4 & 4×2 layout checks).
     3. Push to GitHub `main` and verify the `Build Healthy Quest RPG Android APK` GitHub Actions run completes with `success` and updates release `latest-apk`.
5. **Service Worker Cache:**
   - Bump `CACHE_NAME` in `sw.js` whenever web widgets or app assets change.
