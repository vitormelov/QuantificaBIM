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
3. Desenhe pisos (cliques no grid, feche no primeiro ponto)
4. Desenhe paredes (dois pontos)
5. Insira portas/janelas clicando na parede
6. Selecione um piso → **Criar forro**
7. Acompanhe quantitativos e orçamento no painel direito

## Atalhos

| Atalho | Ação |
|--------|------|
| Ctrl+Z | Desfazer |
| Ctrl+Y / Ctrl+Shift+Z | Refazer |
| Delete | Apagar seleção |
| Esc | Cancelar ferramenta |
| Botão direito | Orbitar câmera |
| Botão do meio | Pan |
| Scroll | Zoom |
| Shift + arrastar | Pan |

## Custos

Catálogo seed em `src/data/costCatalog.ts` (schema compatível SEINFRA). Troque apenas o `costCatalogService` para conectar à base real.
