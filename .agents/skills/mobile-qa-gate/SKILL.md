---
name: mobile-qa-gate
description: >-
  Use after deploying web changes to https://healthy-quest-rpg.vercel.app or
  before closing any UI/sprite/layout task. Defines the exact mobile 412x915
  verification checklist for the browser subagent and local quality gate.
---

# Mobile QA Gate (Healthy Quest RPG)

Nenhuma mudança de UI, sprite, layout ou fluxo principal deve ser dada como concluída sem passar por este gate.

## 1. Gate Determinístico Local (Rodar antes do push)
```powershell
powershell -ExecutionPolicy Bypass -File scripts/checks/quality-gate.ps1
```
Confirme saída com `QUALITY_GATE_PASS` (zero emojis OS, `sw.js` presente, todos os 5 widgets Web + Android presentes).

## 2. Verificação de Deploy na Vercel
- Após push na `main`, use `list_deployments` / `get_deployment` e confirme que o deploy de produção referente ao novo SHA está `READY`.

## 3. Verificação Visual no `browser` Subagent (`Model: "flash"`)
Delegue ao subagente `browser` com:
- **URL:** `https://healthy-quest-rpg.vercel.app/?v=<versao>` (forçando atualização de cache).
- **Viewport:** `412×915` (referência Realme GT 7T).
- **Checklist obrigatório:**
  1. `0` erros de console (`console.error` / `pageerror`).
  2. `0` emojis de sistema no texto visível.
  3. Sem overflow horizontal (`scrollWidth <= clientWidth`) e formulários/botões alinhados sem sobreposição.
  4. Captura de screenshot da(s) tela(s) modificada(s).

## 4. Inspeção de Evidência
- Sempre confira `BROWSER_HOST_FACTS` e abra o `latest_screenshot` com `read_file` antes de responder ao usuário.
- Se detectar regressão visual ou cache antigo, corrija e repita o gate antes de concluir.
