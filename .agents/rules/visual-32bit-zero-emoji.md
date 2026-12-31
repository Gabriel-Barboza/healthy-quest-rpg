# Regra Visual 32-Bit & Zero Emojis OS (Healthy Quest RPG)

1. **Estritamente ZERO emojis de sistema** em qualquer arquivo do projeto (`index.html`, `widget-*.html`, `src/*.js`, `android/**/*.kt`, `android/**/*.xml`).
2. **Ícones padronizados 32×32 pixel art:**
   - Na Web: usar exclusivamente `<span data-px-icon="..."></span>` + `hydratePixelIcons()` de `src/icons.js`.
   - No Android: usar exclusivamente `drawPixelIcon32(...)` de `WidgetArt.kt`.
3. **Estética RPG Maker 32-Bit Dark-Fantasy:**
   - Nunca usar gradientes genéricos "AI slop" ou cantos super-arredondados fora do padrão pixel-art do jogo.
   - Sempre usar `image-rendering: pixelated` e `ctx.imageSmoothingEnabled = false` ao desenhar sprites em canvas.
   - Manter alto contraste entre fundo, contorno (`#0b0710` / `#110c14`), asas, corpo e destaques.
4. **Terminologia oficial padronizada:**
   - `TREINO HÍBRIDO` (nunca "combo" solto na UI), `+ ADICIONAR` (nunca "add"), `DRAGÃO DO SEDENTARISMO`, `BARREIRA DO DRAGÃO`, `RECEITAS`.
