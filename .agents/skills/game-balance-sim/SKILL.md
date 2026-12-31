---
name: game-balance-sim
description: >-
  Use when modifying XP formulas, workout/hybrid gains, water bonus, level curves,
  shop prices, armor/weapon stats, dungeon/boss HP, or Royal Co-op scaling in
  Healthy Quest RPG. Runs a 66-day habit-formation balance check across player profiles.
---

# Game Balance Simulation — Regra dos 66 Dias

O jogo é projetado em torno do ciclo de **66 dias para formação de hábito**, sem teto final (Torre Infinita). Qualquer mudança em `src/data.js`, `src/app.js` ou `api/royal-group.js` deve manter o jogo desafiador e motivador sem virar "easy mode" nem impossível.

## Perfis Obrigatórios de Simulação (66 dias)

| Perfil | Rotina Semanal | O que validar |
| :--- | :--- | :--- |
| **Casual / Irregular** | 2 treinos/sem (30m) + água 60% dos dias | Não pode travar no nível 1–3 nem perder toda motivação; deve derrotar as 2–3 primeiras ilhas em 66 dias. |
| **Regular (Alvo Ideal)** | 4 treinos/sem (45m) + meta de água + receitas | Deve progredir pelas 7 ilhas próximo aos ~55–66 dias e chegar competitivo contra o Dragão do Sedentarismo. |
| **Hardcore (Treino Híbrido + Bônus Matinal)** | 6 treinos híbridos/sem + água 100% antes das 12:30 | Não pode zerar todas as 7 ilhas em menos de ~35–40 dias nem comprar toda a loja na 1ª semana; deve encontrar desafio contínuo na Torre Infinita. |

## Regras de Ouro de Balanceamento
1. **Água:** bônus proporcional à meta diária (cap em 100% da meta; beber 4L+ não pode farmar XP infinito).
2. **Treino Híbrido:** 1 sessão combinável por dia; bônus de combinação moderado para recompensar esforço sem quebrar a curva de XP.
3. **Modo Royal Co-op:** HP do Dragão escala com o número de membros ativos (1 a 10); barreira enfraquece proporcionalmente à média de aderência do grupo (se 1 pessoa falha, o grupo sente o peso e se motiva junto).
4. **Energia:** limitar fases diárias (ex.: 2–4 energia) para o progresso real de treino continuar sendo o motor do RPG.
