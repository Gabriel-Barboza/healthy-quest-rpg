# Regra de UX Mobile-First (Healthy Quest RPG)

1. **Viewport de referência:** toda tela e modal deve encaixar perfeitamente em `412×915` (Realme GT 7T) e telas menores (`360×800`) sem overflow horizontal, sem textos quebrados e sem botões sobrepostos.
2. **Alinhamento de formulários:** em grids de 2 colunas (`.persona-form-grid`, `.group-join-row`), alinhar labels/inputs pela base (`flex-direction: column; justify-content: flex-end`) para evitar desalinhamento vertical.
3. **Copy direto e sem repetição:**
   - Manter a tela principal limpa e objetiva; explicações longas de mecânicas vão dentro do modal de ajuda (`?`).
   - Mostrar `Bônus Matinal` apenas quando o horário estiver ativo (antes das 12:30); fora do horário, ocultar completamente.
4. **Toasts e Feedback Tátil:**
   - Evitar spam de toasts em cliques repetidos (debounce/replace do toast ativo).
   - Toasts interativos (como atualização de APK) devem ter `pointer-events: auto` mesmo quando o container tiver `pointer-events: none`.
5. **Privacidade no Modo Royal Co-op:**
   - Nunca exibir o peso em `kg` de um jogador para outros membros do grupo — exibir somente `%` da meta, streak e contribuição na barreira/HP do Dragão.
