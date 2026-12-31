---
name: promo-video-studio
description: >-
  Use when creating or updating promotional/showcase videos (Reels/TikTok/Shorts
  9:16 Full HD 1080x1920) for Healthy Quest RPG with native pixel-art components,
  live sprites, 32-bit chiptune soundtrack, and expressive PT-BR neural voiceover.
---

# Promo Video Studio (Healthy Quest RPG)

Pipeline 100% reproduzível no Windows sem depender de FFmpeg ou Python instalado no sistema.

## Regras de Qualidade do Vídeo
1. **Resolução nativa Full HD (`1080×1920`, 30 FPS, 7.5 Mbps VP9 + 160 kbps Opus).**
2. **Componentes nativos em vez de prints borrados:** desenhar diretamente no `<canvas>` usando os sprites reais importados de `/src/sprites.js` (`drawHeroSprite`, `drawMobSprite`, `drawTerrainScene`, `drawArchipelagoMap`, `drawItemSprite`) + cards vetoriais nítidos. Zero barras de rolagem.
3. **Voz neural expressiva em PT-BR:** evitar vozes robóticas SAPI 5; gerar clipes `.mp3` via TTS neural PT-BR (`br_005`) e mixar no `AudioContext` com trilha chiptune 32-bit baixa (`gain ~0.085`) e legendas sincronizadas.

## Fluxo de Execução
1. Gerar os 6 clipes de narração PT-BR (`vo1.mp3`–`vo6.mp3`) na pasta `scratch/promo_assets/` ajustando o roteiro para ~25–26 segundos totais.
2. Subir o servidor local `HttpListener` (`promo_server.ps1`, `BypassSandbox: true`, `IsDaemon: true`) servindo o estúdio HTML, os `.mp3` e `/src/sprites.js`, com endpoint `POST /save-video`.
3. Abrir o estúdio no subagente `browser`, gravar com `canvas.captureStream(30)` + `MediaRecorder` e salvar o `.webm` na raiz do workspace.
4. Encerrar o servidor daemon (`manage_task` `kill`) e revisar frames + áudio do vídeo gerado com `read_file` (`VideoOptions`).
