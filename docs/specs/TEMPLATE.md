# Spec: [Nome da Feature]

- **Data:** YYYY-MM-DD
- **Autor / Squad:** [Usuário + Agente]
- **Impacto em Widgets (`sync-widgets`):** [ ] Sim / [ ] Não
- **Impacto em APK Android:** [ ] Sim / [ ] Não

## 1. Problema & Objetivo
Descreva em 2–3 frases qual dor do jogador essa feature resolve e como ela aumenta motivação/retenção.

## 2. Regras de Negócio & Contratos
- Regra 1:
- Regra 2:
- Impacto no estado (`src/storage.js`) ou API (`api/*.js`):

## 3. Experiência Mobile (`412×915`) & Visual 32-Bit
- Telas afetadas:
- Sprites / ícones 32×32 necessários (zero emojis OS):
- Paridade com widgets (se aplicável):

## 4. Critérios de Aceite (Quality Gate)
- [ ] `scripts/checks/quality-gate.ps1` passa com 0 erros
- [ ] `0` erros de console e `0` emojis OS em `412×915`
- [ ] `sw.js` cache bump aplicado
- [ ] (Se Android mudou) `versionCode`/`versionName` incrementados e testes Robolectric verdes
- [ ] Deploy `READY` confirmado na Vercel
