---
name: pixel-art-sprites
description: >-
  Use when creating, redesigning, or animating 32-bit/64-bit pixel-art sprites,
  bosses, hero tiers, moods, terrains, or 32x32 RPG Maker icons in Healthy Quest RPG
  (src/sprites.js, src/icons.js, and Android WidgetArt.kt mirror).
---

# Pixel Art Sprites & Icons (Healthy Quest RPG)

## 1. Grades e Resolução
- **Herói, Mobs regulares e Ícones:** grade lógica `32×32` (`scale = canvas.width / 32`).
- **Super Chefe (`hydra3` — Dragão do Sedentarismo):** grade lógica `64×64` (`s = canvas.width / 64`) com **12 frames reais** (`f12 = 0..11`).
- **Terrenos:** grade lógica `160×100` (`drawTerrainScene`).
- **Mapa das 7 Ilhas:** grade lógica `160×120` (`drawArchipelagoMap`).
- **Itens da Loja:** grade lógica `16×16` (`drawItemSprite`).

## 2. Regras de Silhueta e Contraste
1. **Nunca use blocos retangulares preguiçosos** para asas, caudas ou chifres — desenhe curvas/diagonais coluna por coluna com pontas afiadas e recortes côncavos.
2. **Separação de paleta:** asas e corpo/cabeças devem ter paletas contrastantes (ex.: Dragão com asas roxo-obsidiana + ossos `#cbd5e1` e cabeças escarlate `#dc2626` + chifres `#facc15`).
3. **Contorno escuro consistente:** `#0b0710` ou `#110c14` em 1px lógico ao redor da silhueta.
4. **Limpeza de transformações:** sempre chamar `ctx.setTransform(1, 0, 0, 1, 0, 0)` e `ctx.clearRect(...)` no início do frame para evitar acúmulo de escala/translação.

## 3. Animação Multi-Frame
- **Herói & Mobs regulares:** 4 frames (`0..3`) a ~200–250ms, cobrindo estados de humor (`supercharged` com raio do céu, `pumped`, `normal`, `dehydrated`, `sluggish`).
- **Dragão do Sedentarismo (`hydra3`):** 12 frames (`0..11`) a `200ms` com batida completa das asas pontudas, movimento independente das 3 cabeças, sopro de fogo alternado e brasas subindo.

## 4. Paridade Obrigatória
- Se alterar o Herói ou ícones, ative `sync-widgets` para espelhar em `WidgetArt.kt`.
- Após publicar, inspecione visualmente o sprite renderizado em `412×915` antes de encerrar a tarefa.
