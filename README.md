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

## Pacotes

O topo do editor alterna entre três áreas de trabalho:

| Pacote | O que tem |
|--------|-----------|
| **Terreno** | Contorno do lote (retangular ou irregular), altura do tapume, portões |
| **Arquitetura** | Cômodo, piso, parede, forro, porta, janela |
| **Estrutural** | Fundação (bloco, bloco com cálice, bloco sobre estacas hélice contínua, sapata de topo trapezoidal — retangular ou triangular, com chanfros), pilar, viga, laje (maciça, treliçada ou nervurada; de piso ou de teto) |
| **Orçamento** | Orçamento geral: totais por pacote, serviços → insumos, curva ABC, BDI, relatório/CSV |

No pacote de modelagem ativo, os elementos do outro pacote aparecem translúcidos (referência) e não recebem clique. Cada elemento declara seu pacote (`package` no `ElementModule`).

O painel lateral tem duas abas: **Características** (dimensões, material, pavimento) e **Custo** (composições do elemento; cada uma abre nos insumos com coeficiente, quantidade e preço).

## Assistente de orçamento

Além do que cada elemento **é** (concreto, forma e aço do pilar; cerâmica do piso…), o programa
deduz o que o modelo **exige** — regras em `src/modules/rules.ts`, cada uma com o motivo:

| Você desenha | O assistente inclui |
|---|---|
| Terreno | Limpeza, tapume + portão, placa de obra, água e energia provisórias |
| Construção no térreo | Locação da obra (gabarito) |
| Sapatas | Escavação com folga, lastro, reaterro e bota-fora (empolamento 30%) |
| Estacas hélice contínua (elementos próprios, dentro dos blocos) | Mobilização da perfuratriz (uma vez por obra) e a terra das estacas no bota-fora; cada estaca orça execução, concreto, bomba, armadura, espaçadores e arrasamento na categoria Estacas |
| Laje suspensa | Escoramento |
| Laje de piso no térreo | Compactação, lastro de brita e lona (sem escoras) |
| Laje nervurada | Cubetas, tablado, tela soldada, forma de borda, concreto pela espessura média |
| Portas / janelas | Vergas, contravergas e peitoris |

No pacote **Orçamento → Assistente** cada dedução mostra motivo e valor e pode ser desligada para o
projeto. O assistente também aponta **pendências** (pilar sem sapata, laje sem apoio, construção fora
do terreno…); clicar leva ao elemento. Para criar uma regra nova, escreva um `BudgetRule` e
adicione-o à lista `RULES`.

## Uso rápido

1. Entre (qualquer e-mail no modo local) e crie um projeto
2. **Arquitetura → Cômodo (2)**: dois cliques criam piso + 4 paredes
3. **Parede (4)**: cliques encadeados; clicar no ponto inicial fecha; `Esc` termina
4. **Porta (6) / Janela (7)**: clique sobre uma parede — o vão é recortado e descontado
5. **Estrutural → Pilar (3)** nos cantos das paredes, **Viga (4)** ligando os pilares, **Laje (5)** pelos cantos, **Sapata (2)** sob os pilares
6. **Orçamento**: ajuste o BDI e o preço de insumos (aba Insumos); exporte CSV ou imprima/PDF

O cursor encaixa em vértices (verde) e no eixo de paredes/vigas (laranja), medido na tela. Pavimentos acima do ativo ficam translúcidos.

## Atalhos

| Atalho | Ação |
|--------|------|
| 1–9 | Ferramentas do pacote ativo (na ordem da barra lateral) |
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

Catálogo seed em `src/data/costCatalog.ts` (schema compatível SEINFRA/SINAPI, **preços fictícios**):

- `INSUMOS` — materiais, mão de obra e equipamentos com preço unitário
- `COMPOSICOES` — serviços com a lista de insumos × coeficiente; o preço da composição é calculado
- `CATEGORIES` — categoria → pacote (estrutural/arquitetura) e ordem no orçamento

Ajustes de preço do projeto são feitos **por insumo** e propagam para todas as composições que o usam; ficam salvos com o BDI em `document.budget`. Troque o `costCatalogService` para conectar à base real.

No Firestore o documento é gravado como JSON (`documentJson`), pois o Firestore não aceita arrays aninhados (os vértices).
