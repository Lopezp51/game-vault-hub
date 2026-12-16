# TODO — Game Vault Hub

Pendências e próximas etapas planejadas para o projeto:

## 1. Fase 3 — Migração dos jogos da vault antiga (`D:\Obsidian\Jogos`)
- [x] Criar script CLI `scripts/migrate-jogos.mjs` (somente leitura na origem, com `--dry-run`, `--apply`, `--verify` e `--rollback`).
- [x] Migrar as **696 notas** de `D:\Obsidian\Jogos\Databases\Jogos\` para `Jogos/<década>/`, limpando espaços sobrando nos nomes de arquivo e preservando os 25 campos + eventuais anotações extras.
- [x] Copiar as capas existentes (`assets/media/m-games/`, 171 capas `600×900`, incluindo 11 auto-vinculadas por nome exato) para `assets/covers/` atualizando o campo `cover`.
- [x] Traduzir/padronizar automaticamente os gêneros antigos em português para o padrão RAWG em inglês (`Ação` → `Action`, `Terror` → `Horror`, etc.).
- [x] Gerar relatório final de curadoria e validar round-trip (`697/697` notas válidas, `0` capas quebradas, `0` gêneros PT remanescentes).

## 2. Ajustes visuais nos Cards & Modal (Feedback UX/Design)
- [x] **Alinhamento das horas jogadas (`🕒 49h`) no rodapé do card:** hoje `.gvh-card-corner-actions` fica invisível (`opacity: 0`) mas continua reservando espaço na direita do flex, empurrando o texto de horas para a esquerda; deixar as horas alinhadas rente à direita fora do hover e mostrar os micro-ícones sem deslocar o layout.
- [x] **Maior destaque visual para Favoritos e Platinados:** criar tratamento visual mais marcante nos cards de jogos marcados como **Favorito** ❤️ (ex.: selo/borda coral suave) e **Platinado** 🏆 (ex.: borda/brilho dourado ou efeito especial estilo troféu), incluindo estado combinado quando o jogo for ambos.
- [x] **Modo Visualização Trancado (Display estilo Steam) vs. Modo Edição (`✏️ Editar`) no Modal:** abrir o jogo somente em modo leitura exibindo apenas campos preenchidos (sem inputs/sliders abertos) e destrancar edição apenas ao clicar em `Editar`.
- [x] **Vitrine / Dashboard inicial estilo Steam (após Fase 3):** botão/aba de Vitrine no hub mostrando prateleiras com *Jogando Agora*, *Jogados Recentemente* (`ultima_sessao`), *Mais Jogados* (`tempo_jogado_horas`), *Últimos Zerados* (`data_fim`) e *Destaques/Platinas*.
- [x] **Menu de Configurações customizado estilo Lorebase (React 18 em `PluginSettingTab`):** 6 abas (`Geral`, `Cards & Grid`, `Biblioteca`, `Integrações`, `Dados & Backup`, `Sobre`), alternador `[Abas | Lista]`, Preview ao vivo com card real da coleção, grid dinâmico (Largura em px / Colunas fixas + mini-wireframe + gap + arredondamento), autocomplete de pastas, backup JSON, exportação CSV/JSON da biblioteca, botão de engrenagem no Hub e arquitetura modular pronta para futuras mídias.

## 3. Integração com a Steam API (a definir arquitetura)
- [x] Avaliar e desenhar integração usando **Steam Web API Key** (+ `SteamID` / Vanity URL) para importar/sincronizar jogos da conta, **horas jogadas** (`tempo_jogado_horas` com 1 casa decimal), **última sessão** (`ultima_sessao`) e status de **100% conquistas / platina** (`platinado: true`, sem inventar `data_fim`).
- [x] Implementar estratégia Obsidian-native com campo opcional `steam_appid` no frontmatter, proteção de notas de console, preview interativo de auto-vínculo/atualizações/conquistas, importação híbrida rápida (RAWG + Steam CDN 600×900/hero + fallback SteamGridDB), botão rápido na barra do Hub, comando `Sincronizar Steam` e sync individual no modal.

## 4. Integração com a IGDB API (Tempo estimado oficial + fallback RAWG)
- [x] Integrar a **IGDB API** (Twitch OAuth2 `client_credentials` com cache e renovação automática de token) usando o endpoint oficial `game_time_to_beats` para puxar tempos estimados precisos (`hastily` / Rápido, `normally` / Normal e `completely` / 100%) com fallback automático para o `playtime` da RAWG quando um jogo não tiver registro na IGDB.
- [x] Adicionar o provedor **IGDB** na aba **Integrações** das Configurações (com bolinha de status, credenciais Client ID / Client Secret ocultas de backups, teste de conexão e atualizador em lote na sub-aba Sincronização), exibir os 3 tempos estimados no bloco *Crítica & Duração* do modal, linha *IGDB* em *Fonte de Metadados* e consulta automática no *Novo Jogo* / *Importação Steam*.

## 5. Categoria / Suporte a Jogos Live Service (Contínuos / Sem Fim)
- [x] Definir modelagem no frontmatter para jogos **Live Service / Contínuos** (novo `status: Live Service` + nova opção `modo: Live Service` ao lado de `Singleplayer`/`Multiplayer`, sem criar campos extras no YAML e com detecção unificada via `isLiveServiceGame`).
- [x] Adicionar filtro rápido (`♾️ Live Service`), badge discreto nos cards/vitrine/modal (sem duplicar quando o status já for `Live Service`), toggle `Badge de Live Service` nas Configurações e rótulo `Contínuo` na linha do tempo do modal quando não houver `data_fim`.

## 6. Ícones e Badges Visuais para os Demais Status (estilo `♾️ Live Service`)
- [x] Substituir a bolinha genérica por ícones SVG minimalistas dedicados para cada status (*Jogando*, *Finalizado*, *Backlog*, *Rejogando*, *Rejogar*, *Infância | Incompleto*, *Dropado* e *Wishlist*) nas pílulas dos cards, vitrine, modal, filtros e estatísticas, seguindo o padrão visual do `♾️` de *Live Service*.
- [x] Avaliar selos/badges opcionais similares para outros modos/categorias relevantes — decisão: manter cards limpos focados nos 9 status + Platina, Favorito e Live Service.

## 7. Expansão Steam API (Comunidade, Conquistas & Compras)
- [x] **Nota da Comunidade Steam (`appreviews`):** exibir o percentual e classificação clássica da Steam em PT-BR (ex.: *Extremamente Positivas · 96%*) no bloco *Crítica & Duração* do modal, ao lado do Metacritic.
- [x] **Progresso de conquistas (`X/Y · %`) + fallback de `data_inicio`:** exibir barra de progresso de conquistas no modal, filtro *"Quase platinados (≥ 80%)"* e preencher `data_inicio` vazia usando a data da 1ª conquista desbloqueada (`min(unlocktime)`).
- [x] **Extras de atividade:** sincronizar `playtime_2weeks` (horas dos últimos 14 dias exibidas no modal, sync e Vitrine) e detectar automaticamente `Steam Deck` via `playtime_deck_forever`.
- [x] **Importador assistido de `valor_pago` e `data_compra`:** nova sub-aba *Compras & Recibos* em **Configurações → Integrações** aceitando `steam_purchase_history.json`, `steam_receipts.json` e listas JSON genéricas (PSN, Nuuvem, Epic, GOG), com filtro automático de reembolsos/presentes/mercado, proteção de notas de console, snippets copiáveis em 1 clique e preview interativo antes de gravar.
- *(Descartados pelo usuário: preços oficiais automáticos em `valor_jogo` — recibo manual de cada compra já basta — e sincronização da Wishlist da Steam por ter 1.000+ itens.)*

## 8. Redesign da Home / Vitrine (Estilo Steam / Storefront de Jogos)
- [x] **Manter o Hero do topo** (arte em destaque do jogo atual, banner de fundo e cards de resumo à direita — layout aprovado) evoluído com seletor interativo entre jogos em andamento, e **repensar completamente as seções abaixo**.
- [x] **Variedade de layouts estilo Steam / PS Store / Backloggd (quebrar a monotonia):**
  - *Jogando Agora* em **cápsulas horizontais widescreen (`16:9` / estilo Steam & PS5)** com suporte a `hero` full-bleed e modo blur + mini-pôster quando só houver `cover`.
  - *Mais Jogados* em **Bento Grid / Pódio Top 5** (`#1` em destaque + `#2–#5` grade 2×2 + faixa compacta `#6–#10`).
  - *Jogados Recentemente* + *Últimos Zerados* em **painel duplo editorial** (lista de sessões + timeline vertical de conclusões).
  - Bloco de descoberta com **Próximo do Backlog** (com botão *Sortear*) + **Explorar por Gênero** (tiles clicáveis estilo Steam) e **Hall da Fama** em grade `4×3` estilo *Colecionador de jogos* da Steam (sem scroll lateral, com abas Destaques / Favoritos / Platinas e barra de métricas).
- [x] **Curadoria visual e limpeza de ruído:** deduplicação inteligente entre Hero, *Jogando Agora* e *Jogados Recentemente*, card editorial colorido por console + botão discreto *"Adicionar capa"* no hover para jogos sem capa.

## 9. Reorganização da Barra de Menus & Filtros de Plataforma (UX)
- [x] **Corrigir crash de tela vazia em famílias/filtros com 0 jogos (ex.: Mobile na Home):** movidos os hooks `useMemo` do `ShowcaseView` para antes do early return `games.length === 0`.
- [x] **Redesenhar os menus da barra superior (toolbar):** abas segmentadas claras **`Vitrine | Biblioteca`** à esquerda, filtros agrupados com divisor, controles exclusivos da Biblioteca (*Ordenar* e *Grid/Lista*) ocultos na Vitrine, utilitários (`Estatísticas`, `Sync`, `Configurações`) agrupados à direita e **Popover seguro de Sincronização (2 cliques)** impedindo disparo acidental da Steam.
- [x] **Famílias de console vazias (ex.: `Mobile` com 0 jogos):** ocultadas automaticamente por padrão quando `hideEmptySubConsoles` está ativo (com botão discreto `+N` no dock para revelar temporariamente e texto atualizado em *Configurações → Geral*).
- [x] **Atualizar aba `Sobre` (`AboutTab.tsx`):** removido o selo **`EM BREVE`** de *Steam Web API*, adicionada a atribuição da **IGDB API / Twitch** em *Fontes de dados e atribuição* e incluída na nota de *Direitos sobre materiais*.

## 10. Manuais Clássicos, Galeria de Screenshots & Vídeos por Jogo
- [x] **Manuais dos jogos (estilo encarte / livreto clássico):**
  - Modelagem opcional no frontmatter (`manual: assets/manuals/...pdf | Legenda` ou link externo) e upload/drag-and-drop direto no modal do jogo com pasta configurável (`assets/manuals`).
  - **View de Leitura de Manual (`ManualReaderOverlay`):** selo/botão **"Manual do Jogo"** na ficha (coluna esquerda + chip no banner superior) abrindo leitor PDF/imagem embutido amplo no Hub + botão **"Abrir em aba do Obsidian"** (leitor nativo de PDF do Obsidian) / **"Abrir no navegador"** para links externos.
- [x] **Galeria pessoal de Screenshots & Vídeos (Memórias do Jogo):**
  - Suporte a anexar **screenshots** (PNG/JPG/WebP/GIF via *drag & drop*, botão ou colar **`Ctrl+V`** direto na aba) e **vídeos/clipes** híbridos (arquivos locais MP4/WebM/MOV com player `<video controls>` + YouTube com miniatura automática e embed `youtube-nocookie`, Twitch e URLs) salvos em `assets/gallery/<slug-do-jogo>/` com legendas opcionais (`screenshots`, `videos`).
  - **View de Galeria na ficha do jogo (`GalleryLightbox` + `ManualGalleryEditorTab`):** bloco *GALERIA & MEMÓRIAS* no Modo Visualização (oculto quando vazio), **Lightbox em tela cheia** (`← →`, `Esc`, faixa de miniaturas, legenda e botão *Abrir no Obsidian*) e 5ª aba *Manual & Galeria* no Modo Edição.

## 11. Triagem Rápida / Edição Interativa em Lote (Jogos Sem Console & Curadoria)
- [x] **Modo interativo híbrido (`QuickTriageModal`):** alternador entre **Fila Rápida (Flashcard)** (1 a 1 com capa, seus 9 consoles mais usados em atalhos `1`–`9`, auto-avanço, `Shift+Clique` multi-console, todos os consoles por família e ajustes rápidos de status/nota/mídia/favorito/platinado) e **Seleção em Lote (Tabela)** (busca instantânea, `Shift+Clique` por intervalo, modos *Adicionar* vs *Substituir* e barra de aplicação em massa).
- [x] **Segurança, Presets e Dupla Entrada:** filas prontas (*Sem Plataforma*, *Sem Nota*, *Sem Status*, *Filtro Atual*), salvamento imediato + pilha de **Desfazer (`Ctrl+Z`)** para ações individuais ou lotes inteiros, banner contextual ao abrir `Sem Plataforma`, botão na barra de utilitários e comando **`Triagem rápida e edição em lote`** na Command Palette.
- [x] **Família `VR` dedicada:** adicionada a família **VR** com ícone próprio de headset e consoles `Meta Quest`, `Meta Quest 2`, `Meta Quest 3`, `PC VR`, `PSVR` e `PSVR2` (com aliases automáticos).

---

# Ciclo Final de Evoluções (Feature Freeze após conclusão)

> **Diretriz:** Após concluir as **Seções 12 a 16** abaixo (priorizadas por **baixo atrito de manutenção** e **alto valor a longo prazo**), o projeto entra em **Feature Freeze** — passando apenas para correção de bugs e manutenção pontual.

## 12. Retrospectiva Anual (*Gaming Wrapped* por Ano) — Zero Atrito
- [x] Criar view/modal **Retrospectiva Anual (`AnnualWrappedModal`)** com seletor de ano (`2026`, `2025`, `2024`... + **`Todos os Anos`**), alimentada 100% pelos campos já existentes (`data_fim`, `ultima_sessao`, `data_compra`, `nota`, `tempo_jogado_horas`, `valor_pago`, `generos`, `plataformas`), além de botão **`Salvar resumo .md`** gerando `Retrospectivas/Retrospectiva <ANO>.md` com `[[wikilinks]]`.
- [x] Exibir painel editorial completo: Hero atmosférico + **Pódio GOTY pessoal (Top 3)**, 5 KPIs, **Linha do Tempo Mensal (Jan–Dez)** clicável (e evolução anual em *Todos*), gráficos de consoles e gêneros dominantes, **4 Recordes** (*Mais longo*, *Zere rápido*, *Melhor `R$/h`*, *Clássico mais antigo*), jogos em andamento (`ultima_sessao`) e compras do ano (`data_compra`).

## 13. Analytics v2 (`StatsPanel` — Custo-Benefício & Saúde do Backlog) — Zero Atrito
- [x] **Custo por Hora (`R$/h`) & *Shame Pile*:** nova aba *Custo-Benefício* no `StatsPanel` com média global `R$/h`, Top 5 melhor retorno, card clicável de **Comprados não iniciados (`0h`)** com filtro dedicado (`onlyShamePile` / `💸 Comprados 0h`) e Top 5 comprados mais caros parados.
- [x] **Tamanho Real do Backlog em Horas:** nova aba *Saúde do Backlog* somando `tempo_estimado_horas` (IGDB/RAWG), cobertura de estimativas, 3 faixas clicáveis (**Curtos ≤10h**, **Médios 11–30h**, **Longos >30h** com `estimatedBucket`) e sugestões **Zere Rápido** (Top 5 mais curtos).
- [x] **Taxa de Conclusão vs. Drop & Padrões:** nova aba *Conclusão & Padrões* com taxa global (`Finalizados / (Finalizados + Dropados)`), barras clicáveis por gênero e família de console e histograma da curva das notas pessoais.

## 14. Caderno Vivo & Ponte com o Corpo `.md` ("Onde Parei", Diário & Templates Leves)
- [x] **Preview do corpo Markdown na ficha (`GameNotebookPanel`):** ativável por nota via switch **`Ativar caderno`** (`caderno: true` no YAML, oculto por padrão para manter fichas comuns limpas), com renderização nativa via `MarkdownRenderer.render()` (omitindo duplicata de `## Minhas Observações` quando idêntica ao YAML, links `[[wikilink]]` clicáveis e botão expandir/recolher).
- [x] **Atalho `+ Nota de sessão / Onde parei`:** composer inline direto na ficha com marcadores (`📍 Onde parei`, `📝 Sessão`, `🏆 Marco`), anexando `- **YYYY-MM-DD** · ...` sob `## Diário de Campanha` no `.md`, destaque fixo do último registro e opção (marcada por padrão) de atualizar `ultima_sessao` para hoje.
- [x] **Templates opcionais em 1 clique & Canvas:** menu discreto inserindo de forma idempotente *Diário de Campanha*, *Múltiplas Zeradas (Runs)* e *Setup Técnico / Mods / Emulador*, além do botão **`+ Criar Canvas do jogo`** gerando `<Jogo> - Mapa.canvas` já linkado na nota.

## 15. Visão de Franquia / Saga & Hierarquia Jogo Base ↔ DLCs
- [x] **Cabeçalho de Saga / Franquia (`FranchiseBanner`):** ao filtrar por uma franquia (clicando na franquia no topo ou na sidebar do modal), exibe barra de progresso (`X/Y finalizados · %`, período, platinas, horas totais, nota média e contagem de DLCs), atalho 1-clique **Ordem Cronológica** (`release-asc`) e toggle rápido para revelar/ocultar DLCs da saga.
- [x] **Vínculo opcional Jogo Base ↔ DLC / Expansão / Episódio (`franchiseAndDlc.ts`):** suporte a `tipo_entrada` (`dlc`, `expansao`, `episodio`) e `jogo_base: "[[Nota Base]]"` (omitidos em jogos normais), seletor pesquisável na aba *Plataformas & Dados*, painel **`EXPANSÕES & DLCs`** na ficha do jogo base com troca instantânea entre fichas, faixa clicável **`🧩 DLC de ← Jogo Base`** na DLC, configuração **`hideDlcsFromLibrary`** (padrão `true`) e chips **`🧩 Incluir DLCs` / `🧩 Só DLCs`** nos Filtros Avançados.

## 16. Listas Curadas / Prateleiras & GOTY (estilo Backloggd)
- [x] Criar suporte a **Listas / Prateleiras personalizadas** armazenadas como notas Markdown em `Listas/<Nome>.md` (`type: lista`, pasta configurável `listsFolder` + `[[wikilinks]]` ordenados com comentário curto opcional por posição) + sincronização automática e mínima do campo opcional `colecoes` no YAML dos jogos (`src/data/curatedLists.ts`, `gameWriter.ts`, `frontmatterNormalizer.ts` e 5 novas suítes em `tests/curatedLists.test.mjs`).
- [x] Adicionar aba dedicada **`Listas`** (`Vitrine | Biblioteca | Listas`) com galeria em mosaico, 5 modelos prontos em 1 clique, modo **Ranking Ordenado** (medalhas `#1` ouro / `#2` prata / `#3` bronze) vs. **Prateleira Livre**, reordenação via **Drag & Drop** e `↑ / ↓`, faixa **"Minhas Listas & Rankings"** na Vitrine, botão rápido **`+ Lista`** na ficha do jogo e comando **`Abrir Listas Curadas`** na Command Palette.

---

## Ajustes & Polimentos Pontuais (Pós-Roadmap)
- [x] **Atalhos rápidos de Nota Pessoal (0 a 10):** ampliados os botões rápidos de nota no modal de edição (`GameDetailModal`) e na Triagem Rápida (`QuickTriageModal`) para começar desde o **`1`** (`1, 2, 3, 4, 5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10`).
- [x] **Tema dinâmico atmosférico por plataforma (família + sub-consoles icônicos):** adaptação automática de `--gvh-accent`, contraste WCAG (`--gvh-accent-fg`) e brilho ambiental sutil no header, Vitrine e ficha do jogo (`GameDetailModal`) com retorno ao padrão em *Todos*/*Listas* e toggle + faixa de preview em **Configurações → Geral**.
- [x] **Internacionalização (i18n) com seletor de idioma (`PT-BR` / `English`):** adicionar seletor de idioma em **Configurações → Geral** (com opção automática seguindo o idioma do Obsidian ou seleção manual PT-BR / EN) e seletor de moeda (`Auto` / `BRL R$` / `USD $` / `EUR €`) para traduzir toda a interface, menus, abas, rótulos de status, comandos, notificações e geradores `.md`, preservando 100% a compatibilidade com o esquema YAML existente das notas (com leitura bilíngue de status e mídia).

## Ideias Futuras (Pós-1.0.0)
- [ ] **Navegação interna Voltar / Avançar no Hub (estilo Ink Vault Hub):** pilha de histórico (`back`/`forward`) salvando aba, filtros e modal aberto (`GameDetailModal`), com suporte aos botões laterais do mouse (`button 3`/`4`), `Alt + ←` / `Alt + →` e botões discretos `←` `→` na toolbar (restaurando o modal ao voltar de um filtro de Franquia/Dev/Tag e devolvendo o controle ao Voltar nativo do Obsidian quando a pilha esvaziar).
- [ ] **Integração com RetroAchievements API (jogos retrô, emuladores & romhacks):** avaliar provedor opcional em **Configurações → Integrações** (usuário + Web API Key gratuita do RetroAchievements) com campo opcional `ra_game_id` no frontmatter, sincronizando progresso de conquistas (`X/Y · %` Softcore/Hardcore), **Mastery / Beaten** (`platinado: true` em 100%, barra de progresso na ficha no mesmo estilo da Steam), suporte a romhacks/subsets (ex.: *Super Metroid Redux*) e data de última sessão (`ultima_sessao`).

---

### Explicitamente Fora de Escopo (Decisão Consciente — Não Implementar)
- Tempo de jogo em tempo real via daemon/launcher de SO (consoles, emuladores, multi-loja) — manter Steam API + imports pontuais.
- Rastreamento granular troféu-a-troféu / raridade global — deixar para PSNProfiles, Exophase e Steam.
- Monitoramento dinâmico de preços, promoções e Wishlist gigante — deixar para SteamDB / IsThereAnyDeal / DekuDeals.
- Metadados enciclopédicos infinitos ou obrigatoriedade de grafo/lore em todos os jogos.






