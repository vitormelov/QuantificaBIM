# QuantificaBIM

Modelagem simplificada para construção civil com quantitativos e orçamento preliminar em tempo real.

> O usuário não desenha linhas. O usuário desenha elementos construtivos.

## Stack

- React + TypeScript + Vite + Tailwind CSS
- Three.js / React Three Fiber / Drei
- Zustand
- Firebase Auth + Firestore (com fallback localStorage)

## Arquitetura

O núcleo é uma **Engine de Construção** baseada em plugins. Cada elemento (`floor`, `wall`, `ceiling`, `door`, `window`) registra geometria, ferramentas, propriedades e regras de quantitativo no registry — sem o núcleo conhecer tipos concretos.

```
src/
  engine/      # registry, snap, history, quantify, persistence
  modules/     # plugins de elementos
  geometry/    # utilitários geométricos puros
  components/  # UI + viewport
  services/    # auth, projects, cost catalog
  store/       # Zustand
```

## Desenvolvimento

```bash
npm install
cp .env.example .env   # opcional — sem Firebase usa localStorage
npm run dev
```

### Firebase (opcional)

Preencha no `.env`:

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Habilite Email/Password no Authentication e crie a collection `projects` no Firestore.

Sem configuração, o app funciona em **modo local** (auth mock + localStorage).

## Uso rápido

1. Entre (qualquer e-mail no modo local)
2. Crie um projeto
3. **Cômodo (2)**: dois cliques criam piso + 4 paredes (paredes compartilhadas com cômodos vizinhos não são duplicadas)
4. **Parede (4)**: cliques encadeados; clicar no ponto inicial fecha; `Esc` termina
5. **Porta (6) / Janela (7)**: clique sobre uma parede — o vão é recortado e descontado da área
6. **Forro (5)**: clique sobre um piso
7. Ajuste material/acabamento no painel **Propriedades** — o preço acompanha
8. Aba **Orçamento**: clique no preço unitário para ajustá-lo ao projeto; BDI no rodapé
9. **Relatório do orçamento**: imprimir/PDF ou exportar CSV (Excel)

O cursor encaixa em vértices (verde) e no eixo de paredes (laranja), medido na tela — funciona mesmo mirando o topo da parede. Pavimentos acima do ativo ficam translúcidos e não bloqueiam cliques.

## Atalhos

| Atalho | Ação |
|--------|------|
| 1–9 | Ferramentas (na ordem da barra lateral) |
| Ctrl+Z | Desfazer |
| Ctrl+Y / Ctrl+Shift+Z | Refazer |
| Delete | Apagar seleção |
| Ctrl+clique | Seleção múltipla |
| Esc | Termina o desenho atual; de novo, sai da ferramenta |
| F | Enquadrar tudo |
| Botão direito | Orbitar câmera |
| Botão do meio / Shift + arrastar | Pan |
| Scroll | Zoom |

## Custos

Catálogo seed em `src/data/costCatalog.ts` (schema compatível SEINFRA, **preços fictícios**). Cada material/acabamento tem seu item. Troque apenas o `costCatalogService` para conectar à base real.

Ajustes de preço e BDI ficam salvos por projeto (`document.budget`). No Firestore o documento é gravado como JSON (`documentJson`), pois o Firestore não aceita arrays aninhados (os vértices).
