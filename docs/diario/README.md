# Diário de desenvolvimento — QuantificaBIM

Registro de tudo o que vai sendo criado no QuantificaBIM, para virar posts no LinkedIn
mostrando a evolução do site aos poucos.

**Como usar este arquivo**

- Cada entrada é um "capítulo" da evolução. Tem o que foi feito, por que isso importa para
  quem orça obra, um gancho para abrir o post e a imagem ideal para acompanhar.
- As imagens que já existem ficam em [`imagens/`](imagens/). Elas são capturas feitas
  durante os testes, em tamanho pequeno. Para o post, vale refazer a mesma cena em tela
  cheia (a lista está em [Imagens para capturar](#imagens-para-capturar)).
- Ao final há [ideias de série de posts](#ideias-de-série-de-posts) e
  [rascunhos prontos](#rascunhos-de-posts) para adaptar.
- O diário é atualizado a cada funcionalidade nova entregue.

**O site em uma frase:** você desenha a obra em 3D, como no Revit, e o orçamento vai se
montando sozinho, com composições, insumos e a explicação de cada quantidade.

---

## Números da evolução

| Data | Marco | Salvamentos no histórico |
|---|---|---|
| 29/09/2026 | Primeira versão e pacotes Arquitetura / Estrutural / Orçamento | 3 |
| 10/12/2026 | Assistente de orçamento e fundações | 10 |
| 11/12/2026 | Dia "Revit": planta de verdade, snaps, copiar, mover, bases em PDF | 29 |
| 14/12/2026 | Revestimentos por face, canteiro de obras completo, terraplenagem | 53 |

---

## Capítulo 1 — O começo (29 e 30/09/2026)

**O que foi feito**
- A primeira versão do editor: desenhar cômodos, paredes, portas e janelas e ver o
  orçamento.
- Separação em pacotes: **Arquitetura**, **Estrutural** e **Orçamento**.
- Composições de serviço com insumos (material, mão de obra e equipamento), no estilo de
  uma tabela de referência de custos.
- Portas e janelas que se arrastam ao longo da parede; laje de piso ou de teto.

**Por que importa:** o orçamento não é uma planilha à parte. Ele sai do desenho.

**Gancho:** "E se o orçamento se montasse enquanto você desenha?"

**Imagem ideal:** uma planta simples com paredes e portas, e o painel de orçamento ao lado
com o total.

---

## Capítulo 2 — O assistente de orçamento (10/12/2026)

**O que foi feito**
- **Assistente de orçamento:** ele deduz serviços que ninguém desenha, mas que a obra
  exige. Exemplos: escavação das sapatas, escoramento da laje, tapume do terreno. E explica
  o porquê de cada um, como um engenheiro falando.
- **Terreno** que delimita o lote, com tapume que liga e desliga por lado (por exemplo, o
  lado com muro do vizinho fica sem tapume).
- **Fundações:** sapata, sapata com cálice ligada ao pilar, formato triangular com chanfros,
  bloco sobre estacas hélice contínua (até 50 estacas por bloco).
- Laje nervurada.

**Por que importa:** é aqui que o site deixa de ser "quantitativo de desenho" e passa a
pensar como orçamentista. O que não está no projeto, mas vai custar dinheiro, aparece.

**Gancho:** "O item que mais some do orçamento é o que ninguém desenha."

**Imagem ideal:** o painel do assistente com a lista de serviços deduzidos e as frases de
"por quê", ao lado de um terreno com tapume no 3D.

---

## Capítulo 3 — O dia em que ficou com cara de Revit (11/12/2026)

**O que foi feito**
- **Estacas como elementos próprios**, orçadas à parte do bloco.
- **Pilar circular, inclinado e com revestimento** em camadas visíveis no 3D (chapisco,
  reboco, porcelanato).
- **Mover arrastando**, girar 90° com Espaço, e **conexões estruturais automáticas**: mexeu
  no pilar, a viga e a sapata vão junto.
- **Copiar** clicando ou em série; **Alinhar** (atalho AA, como o AL do Revit).
- **Planta baixa de verdade**, com câmera ortográfica olhando reto de cima.
- **Navegador de projeto**, como o Project Browser do Revit.
- **Bases em PDF ou imagem** para desenhar por cima, em escala 1:1 e com linhas vetoriais
  nítidas em qualquer zoom.
- **Seleção por janela**, **snaps** (quina, meio, centro), **trava de alinhamento**, **Mover**.
- Topo do pilar com altura fixa ou "até o próximo pavimento".

**Por que importa:** quem já usa Revit não precisa reaprender. Os atalhos e o jeito de
desenhar são os mesmos, só que no navegador e com orçamento ao vivo.

**Gancho:** "Ensinei o site a falar Revit: AA, CO, MV, Tab…"

**Imagem ideal:** antes e depois. Uma imagem da primeira versão e outra com a planta
ortográfica, os snaps e o navegador de projeto. Um GIF curto copiando pilares com snap
funciona muito bem.

---

## Capítulo 4 — Detalhe de quem orça de verdade (14/12/2026, manhã)

**O que foi feito**
- **Faixa da vista nas plantas** e **caixa de corte no 3D**, como no Revit.
- **Alças nas pontas** de paredes e vigas para esticar ou encurtar arrastando.
- **Aparência real dos materiais** (concreto, bloco cerâmico, bloco de concreto, tijolo,
  drywall), com a opção de voltar às cores de destaque.
- **Revestimento por face:** cada face do pilar (1 a 4), cada lado da parede (A e B) e da
  viga (A, B e fundo) pode ter o seu. Exemplo: porcelanato só na face que dá para o banheiro.
- **Paredes de drywall** padrão (ST), hidrofugante (RU) e **bloco de gesso**. Ao trocar o
  material, a espessura típica entra sozinha e o reboco sai.
- **Aba Completo:** todo o empreendimento junto, sem transparência.
- **Medidas digitadas durante o desenho:** aperta Tab, digita "4,50", Enter.

**Por que importa:** orçamento de acabamento erra muito por somar a parede inteira. Por
face, cada metro quadrado vai para o serviço certo.

**Gancho:** "Uma parede, dois orçamentos: o lado da sala e o lado do banheiro."

**Imagem ideal:** pilar com porcelanato numa face só, com as etiquetas das faces (1 a 4)
aparecendo no 3D; ao lado, o orçamento mostrando a linha "porcelanato — face 2".

---

## Capítulo 5 — O canteiro de obras ganha vida (14/12/2026, tarde)

**O que foi feito**
- A aba Terreno virou **Canteiro**, e surgiu a aba **Terraplenagem** com a **escavação**:
  área desenhada, profundidade, talude, empolamento, bota-fora ou reaterro, compactação do
  fundo. O volume é calculado como tronco de pirâmide.
- **Barracões** pré-prontos: refeitório, banheiros, escritório e almoxarifado. Podem ser
  de madeira, feitos na obra, ou **container** 20' ou 40' alugado, com meses de aluguel e
  caminhão munck.
- **Arruamento** desenhado como polilinha: alças nas pontas, trechos ligados que andam
  juntos e um "+" para continuar o caminho.
- **Locação da obra** (gabarito) desenhada.
- **Portão e porta no tapume:** clica em cima do tapume e o vão abre. O tapume passa a ser
  orçado sem a largura dos vãos.
- **Centrais** de concreto (betoneira), de formas (serra) e de armação (dobradeira), cada
  uma com telheiro.
- **Baias de agregados:** brita, areia fina, média e grossa.
- **Estacionamento** desenhado por retângulo, com piso de brita e **cobertura opcional**
  em madeira e telha metálica. Dentro dele, **vagas de carro, moto e bicicleta**: encostam
  umas nas outras, não sobrepõem e não saem da área.
- **Tapume separado do terreno:** agora se desenha trecho a trecho, como o arruamento
  (alças, pontas ligadas, "+" para continuar), em qualquer lugar: na divisa, só em parte
  do lote ou fechando uma frente de serviço. Ou um clique dentro do terreno cerca tudo.
  Cada trecho escolhe altura e material (compensado ou telha metálica).
- **Preparação do terreno:** o terreno passa a cuidar da área de serviço e do que ela pede:
  limpeza mecânica com trator, raspagem e limpeza manual, e **árvores** clicadas uma a uma,
  marcadas para retirar (X vermelho, orçada pelo porte do tronco) ou manter (anel verde).
- **Lembrar a última configuração:** a largura do último arruamento, a altura da última
  parede… o próximo já nasce igual.
- **Carros, motos e bicicletas em 3D** nas vagas: carroceria arredondada, vidros, faróis,
  lanternas e rodas com calota (cada carro de uma cor); motos com tanque, banco, garfo,
  farol e escapamento; bicicletas com quadro de tubos, rodas raiadas e paraciclo.
- **Balões de informação** com botão liga/desliga; o balão sob o mouse vem para a frente
  (ótimo quando vários objetos estão lado a lado) e um clique nele seleciona o objeto.
- Barra de ferramentas organizada em **grupos** (Barracões, Centrais, Estacionamento…).
- **Esc** para qualquer ação; **Apagar** apaga a seleção; **snap** nas quinas de tudo.

**Por que importa:** o canteiro é a parte do orçamento que mais se faz "no chute": uma
verba de instalações provisórias. Desenhando, aparece o custo real de cada barracão,
container, central e metro quadrado de brita.

**Gancho:** "Quanto custa o canteiro de obras? Parei de chutar e comecei a desenhar."

**Números do teste:**
- Refeitório de madeira de 24 m²: R$ 6.278,40.
- Container escritório por 12 meses: R$ 10.800,00, mais R$ 2.200,00 de munck.
- Estacionamento coberto de 15 × 10 m: R$ 3.033,75 de brita e R$ 18.690,00 de cobertura.

Os preços são valores de referência do catálogo de teste.

**Imagens que já temos (capturas dos testes):**

| Cena | Arquivo |
|---|---|
| Portão no tapume, no 3D | [portão no 3D](imagens/2026-12-14-portao-no-tapume-3d.jpg) |
| Portão e porta na planta | [planta](imagens/2026-12-14-portao-e-porta-planta.jpg) |
| Centrais de concreto, formas, armação e baia no 3D | [centrais](imagens/2026-12-14-centrais-e-baia-3d.jpg) |
| Estacionamento coberto no 3D | [estacionamento coberto](imagens/2026-12-14-estacionamento-coberto-3d.jpg) |
| Fileira de vagas encostadas | [vagas](imagens/2026-12-14-fileira-de-vagas.jpg) |
| Dois estacionamentos encaixados pela quina | [encaixe](imagens/2026-12-14-estacionamentos-encostados.jpg) |
| Arruamento: arrastando a ponta | [alças](imagens/2026-12-14-arruamento-alcas.jpg) |
| Arruamento como polilinha | [polilinha](imagens/2026-12-14-arruamento-polilinha.jpg) |
| Menu da barra: Barracões | [menu](imagens/2026-12-14-menu-barracoes.jpg) |
| Carros nas vagas, em 3D | [carros](imagens/2026-12-14-carros-3d.jpg) |
| Motos nas vagas, em 3D | [motos](imagens/2026-12-14-motos-3d.png) |
| Bicicletas e paraciclo, em 3D | [bicicletas](imagens/2026-12-14-bicicletas-3d.png) |
| Tapume livre, portão e árvores (retirar/manter) em 3D | [tapume e árvores](imagens/2026-12-14-tapume-livre-e-arvores-3d.jpg) |
| Tapume livre e portão na planta | [planta](imagens/2026-12-14-tapume-livre-planta.jpg) |
| Containers e centrais detalhados, em 3D | [containers e centrais](imagens/2026-12-14-containers-e-centrais-3d.jpg) |
| Barracões de compensado e tapume metálico, em 3D | [barracões](imagens/2026-12-14-barracoes-e-tapume-materiais-3d.jpg) |

---

## Capítulo 6 — Ver antes de clicar, e ver a obra de lado (14/12/2026, noite)

**O que entrou:**
- **Prévia translúcida:** ao escolher uma ferramenta, o objeto aparece meio transparente
  embaixo do cursor antes do clique. Vale para barracão, container, central, baia, vaga
  (já encostada na vizinha), portão, árvore, pilar e sapata, e para o próximo trecho de
  parede, viga, arruamento e tapume.
- **Pavimentos com nome e subsolos:** o "+ Pavimento" pede o nome. Nome com "−" (ou o botão
  "Abaixo do térreo") cria um subsolo, que desce a partir do térreo.
- **Escavação por níveis:** o topo é o pavimento + offset. O fundo pode ser uma
  profundidade, "até um pavimento + offset" (ex.: subsolo −0,50) ou uma cota absoluta. Se o
  pavimento muda de altura, a escavação e o orçamento acompanham.
- **Cortes no navegador de projeto:** Corte A (frente) e Corte B (lateral). O modelo aparece
  cortado ao meio, sem perspectiva, com uma linha tracejada e a cota de cada pavimento.

**Por que importa:** com subsolos e escavações, fica difícil entender alturas só pela
planta. O corte mostra de uma vez onde está cada pavimento e até onde vai a escavação.

**Gancho:** "Desenhar o subsolo é fácil. Difícil é enxergar onde ele termina."

| Cena | Arquivo |
|---|---|
| Corte A: térreo, 1º pavimento, subsolo e a escavação | [corte](imagens/2026-12-14-corte-pavimentos.jpg) |
| Refeitório translúcido no cursor, antes do clique | [prévia](imagens/2026-12-14-previa-translucida.jpg) |

---

## Capítulo 7 — Chegam as instalações (14/12/2026, noite)

**O que entrou:**
- **Pacote Instalações**, com 12 sistemas: elétrica, hidráulica (água fria e quente),
  sanitário, águas pluviais, climatização, CFTV, combate a incêndio, sonorização,
  telefonia e dados, SPDA e aterramento, gás, e alarme/interfone/controle de acesso.
- Cada sistema tem **trechos** (eletroduto, tubo, cabo), desenhados como parede e cobrados
  por metro, e **pontos** (tomada, registro, split, câmera, extintor, sprinkler…), com um
  clique e cobrados por unidade. Cada um tem sua altura do piso. Um trecho com altura
  diferente no fim vira prumada.
- **Abas na ordem da obra:** Canteiro, Terraplenagem, Estrutural, Arquitetura,
  Instalações.
- **Completo com chaves por pacote:** cada pacote pode ser desligado. O que está desligado
  some de verdade: não aparece, não é clicado e não atrai o snap.
- **Calçada / área de brita** no Arruamento do canteiro: retangular ou irregular, em brita
  compactada, lastro de brita, concreto ou terra compactada.

**Por que importa:** instalações costumam entrar no orçamento como porcentagem da obra.
Desenhando, cada tomada e cada metro de tubo vira quantidade.

**Gancho:** "Quantas tomadas tem a sua obra? O orçamento sabe, porque elas foram desenhadas."

**Números do teste:** tomada alta R$ 57,43; ponto de luz com luminária LED R$ 116,24;
3,89 m de eletroduto 25 mm com fiação R$ 62,06; calçada de brita de 4,39 m² R$ 88,79.

| Cena | Arquivo |
|---|---|
| Eletroduto no teto, ponto de luz e tomada, com o painel | [instalações](imagens/2026-12-14-instalacoes-eletrica.jpg) |
| Completo com as chaves de pacotes | [pacotes](imagens/2026-12-14-completo-pacotes.jpg) |

**Atualização: instalações com cara de produto de verdade.**
- **Trechos com o visual do mercado:** eletroduto corrugado amarelo/laranja com anéis;
  PVC marrom (água fria), PPR verde (água quente), esgoto branco, todos com luvas a cada
  barra de 3 m; aço galvanizado vermelho do incêndio; eletrocalha perfurada e duto de ar
  galvanizado com flanges, ambos presos por tirantes na laje; frigorígena preta isolada
  com as pontas de cobre; cabo de cobre nu do SPDA.
- **Pontos com modelo próprio:** tomada e interruptor 4×2 (tomada de 20 A vermelha),
  quadro de distribuição com disjuntores, padrão de entrada, registro, torneira, chuveiro,
  hidrômetro, caixa d'água, bacia com caixa acoplada, lavatório com coluna, ralos, caixas
  de inspeção, fossa e filtro, splits, cassete, condensadora, câmeras dome e bullet, NVR,
  extintores com placa, abrigo de hidrante com mangueira, sprinkler, detector, bomba de
  incêndio, caixas de som, rack de dados, captor do para-raios, abrigo de GLP, interfone…
- **Encosta sozinho na parede:** tomada, quadro, split, extintor e outros itens de parede
  colados perto de uma parede vão para a face dela, virados para fora.

| Cena | Arquivo |
|---|---|
| Parede com hidrante, extintor, split, câmera e quadro | [parede](imagens/2026-12-14-instalacoes-parede.jpg) |
| Banheiro: bacia, lavatório, torneira, registro, quadro | [banheiro](imagens/2026-12-14-instalacoes-banheiro.jpg) |
| Duto com flanges, bomba, caixa d'água e tubos | [dutos](imagens/2026-12-14-instalacoes-dutos.jpg) |
| Eletroduto corrugado, aço do incêndio com luva e frigorígena | [eletroduto](imagens/2026-12-14-eletroduto-corrugado.jpg) |

---

## Ideias de série de posts

1. **"Construindo um software de orçamento em público"** — post de abertura: o problema
   (orçamento separado do projeto), a ideia e a primeira imagem.
2. **"O orçamento que se monta sozinho"** — o assistente que deduz escavação, escoramento
   e tapume, com o "porquê" de cada item.
3. **"Falando Revit no navegador"** — atalhos, snaps e planta de verdade. Fica ótimo com GIF.
4. **"Uma parede, dois orçamentos"** — revestimento por face.
5. **"O canteiro deixou de ser verba"** — barracões, containers, centrais e estacionamento,
   cada um com seu custo.
6. **"Detalhes que ninguém vê"** — Esc, snap nas quinas, vagas que não se sobrepõem: o
   cuidado com a experiência de quem desenha o dia inteiro.
7. **"Antes e depois"** — de 3 para 50 salvamentos: a mesma obra na primeira versão e hoje.

Uma ideia que costuma engajar é contar os números do caminho, por exemplo: "50 versões em
3 meses", "de 6 para 20 ferramentas".

---

## Rascunhos de posts

### Rascunho 1 — O canteiro deixou de ser verba

> Quanto custa o canteiro de obras?
>
> Na maioria dos orçamentos que vejo, a resposta é uma linha só: "instalações
> provisórias — verba".
>
> No QuantificaBIM, o canteiro agora se desenha. Refeitório, banheiros, escritório e
> almoxarifado: de madeira ou container alugado. Centrais de concreto, formas e armação.
> Baias de brita e areia. Estacionamento com vagas e cobertura. Portão e porta no tapume.
>
> Cada coisa que entra no desenho entra no orçamento, com a composição e a quantidade
> explicadas. Um container escritório por 12 meses? Aluguel mais o munck de entrega e
> retirada. Um portão no tapume? O tapume já desconta os 4 m do vão.
>
> [imagem: o canteiro completo em 3D]
>
> O próximo passo é ligar tudo isso à EAP do orçamento.
>
> \#orçamentodeobras #BIM #construçãocivil #engenhariacivil

### Rascunho 2 — Uma parede, dois orçamentos

> Uma parede tem dois lados. O orçamento quase sempre esquece disso.
>
> De um lado, a sala com massa e pintura. Do outro, o banheiro com porcelanato até o teto.
> Se você soma a área da parede inteira e aplica um acabamento só, errou duas vezes.
>
> No QuantificaBIM, cada face tem o seu revestimento: faces A e B na parede, faces 1 a 4
> no pilar, laterais e fundo na viga. O 3D mostra as camadas e o orçamento separa linha
> por linha.
>
> [imagem: pilar com porcelanato numa face só e as etiquetas das faces]
>
> \#orçamento #revestimento #BIM #engenharia

---

## Imagens para capturar

As capturas dos testes servem de rascunho. Para o post, o ideal é refazer em tela cheia,
com uma obra de exemplo bonita (terreno, prédio e canteiro juntos).

- [ ] **Capa:** a obra completa na aba Completo, em 3D, com o canteiro em volta.
- [ ] **Canteiro em 3D:** barracões, containers, centrais, baias e estacionamento coberto
      com carros.
- [ ] **Tapume com portão:** de perto, no 3D.
- [ ] **Revestimento por face:** pilar com porcelanato numa face e as etiquetas 1 a 4.
- [ ] **Assistente de orçamento:** a lista de serviços deduzidos com os "porquês".
- [ ] **GIF desenhando parede com Tab:** digitando "4,50" e a parede aparecendo.
- [ ] **GIF do arruamento:** arrastando a alça e os trechos ligados acompanhando.
- [ ] **GIF das vagas:** cliques formando a fileira e a vaga parando encostada.
- [ ] **Antes e depois da limpeza:** o terreno com árvores marcadas (X vermelho e anel
      verde) e o orçamento mostrando o corte de cada árvore pelo porte.
- [ ] **Estacionamento cheio em 3D:** carros de várias cores, motos e bicicletas, visto de
      cima em ângulo. Boa imagem de capa para o post do canteiro.
- [ ] **Antes e depois:** a primeira versão (setembro) ao lado da atual.

---

## Registro de entregas

Lista cronológica de tudo, para consulta rápida.

| Data | Entrega |
|---|---|
| 29/09/2026 | Versão original do editor |
| 29/09/2026 | Melhorias no editor e no orçamento |
| 29/09/2026 | Pacotes Arquitetura / Estrutural / Orçamento; composições com insumos |
| 30/09/2026 | Portas e janelas arrastáveis na parede; laje de piso ou teto |
| 10/12/2026 | Assistente de orçamento; terreno; laje nervurada |
| 10/12/2026 | Terreno selecionável; tapume liga/desliga por lado |
| 10/12/2026 | Sapatas e elementos enterrados selecionáveis |
| 10/12/2026 | Sapata com cálice ligada ao pilar |
| 10/12/2026 | Fundações: tipos, formato triangular com chanfros, estacas hélice contínua |
| 10/12/2026 | Até 50 estacas por bloco |
| 11/12/2026 | Destaque de seleção pelas arestas |
| 11/12/2026 | Estacas como elementos próprios |
| 11/12/2026 | Pilar circular, inclinado e com revestimento |
| 11/12/2026 | Revestimento do pilar em camadas no 3D; porcelanato |
| 11/12/2026 | Revestimento na altura toda; reboco de gesso |
| 11/12/2026 | Mover arrastando; girar com Espaço; conexões estruturais automáticas |
| 11/12/2026 | Cópias clicando ou em série |
| 11/12/2026 | Visual e movimento estilo Revit |
| 11/12/2026 | Ferramenta Alinhar (AA) |
| 11/12/2026 | Planta baixa ortográfica |
| 11/12/2026 | Navegador de projeto |
| 11/12/2026 | Bases em PDF ou imagem, em 1:1 e vetoriais |
| 11/12/2026 | Seleção por janela |
| 11/12/2026 | Snaps, mira de tamanho fixo e Copiar (CO) |
| 11/12/2026 | Trava de alinhamento |
| 11/12/2026 | Ferramenta Mover (MV) |
| 11/12/2026 | Topo do pilar fixo ou até o próximo pavimento |
| 14/12/2026 | Faixa da vista nas plantas |
| 14/12/2026 | Caixa de corte no 3D |
| 14/12/2026 | Alças nas pontas de paredes e vigas |
| 14/12/2026 | Aparência real dos materiais |
| 14/12/2026 | Revestimento por face no pilar e na parede |
| 14/12/2026 | Drywall ST, drywall RU e bloco de gesso |
| 14/12/2026 | Aba Completo |
| 14/12/2026 | Revestimento por face na viga |
| 14/12/2026 | Medidas digitadas com Tab |
| 14/12/2026 | Escavação |
| 14/12/2026 | Canteiro de obras (barracões, containers, arruamento, locação) e aba Terraplenagem |
| 14/12/2026 | Ferramentas novas funcionando dentro do terreno |
| 14/12/2026 | Arruamento como polilinha |
| 14/12/2026 | Lembrar a última configuração |
| 14/12/2026 | Portão e porta no tapume |
| 14/12/2026 | Baias, centrais e estacionamento |
| 14/12/2026 | Estacionamento por retângulo, com cobertura opcional |
| 14/12/2026 | Vagas de carro, moto e bicicleta |
| 14/12/2026 | Barra do Canteiro em grupos |
| 14/12/2026 | Esc para tudo; Apagar a seleção; snap nas quinas |
| 14/12/2026 | Vagas arrastáveis, sem sobreposição |
| 14/12/2026 | Carros, motos e bicicletas detalhados em 3D |
| 14/12/2026 | Tapume desenhado à parte; preparação do terreno (limpeza, raspagem, árvores) |
| 14/12/2026 | Containers e centrais detalhados em 3D |
| 14/12/2026 | Botão Balões (liga/desliga) e balão sob o mouse vem para a frente |
| 14/12/2026 | Barracões detalhados, depósito de cimento, tapume/portões com aparência do material e portão arrastável |
| 14/12/2026 | Zoom que não trava de perto: a câmera avança na direção do cursor |
| 14/12/2026 | Prévia translúcida no cursor, pavimentos com nome e subsolo, escavação por níveis e cortes |
| 14/12/2026 | Pacote Instalações (12 sistemas), abas reordenadas, chaves de pacotes no Completo e calçada/área de brita |
| 14/12/2026 | Instalações com modelos 3D de mercado (tubos, eletrodutos, eletrocalha, dutos e equipamentos) e encaixe na parede |
