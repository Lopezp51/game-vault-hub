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
- [ ] Integrar a **IGDB API** (Twitch OAuth2) usando o endpoint oficial `game_time_to_beats` para puxar tempos estimados mais precisos (`hastily`, `normally` e `completely` / 100%) com fallback automático para o `playtime` da RAWG quando um jogo não tiver registro na IGDB.
- [ ] Adicionar o provedor **IGDB** na aba **Integrações** das Configurações (com bolinha de status, credenciais Client ID / Client Secret e teste de conexão) e exibir os 3 tempos estimados no bloco *Crítica & Duração* do modal.

## 5. Categoria / Suporte a Jogos Live Service (Contínuos / Sem Fim)
- [x] Definir modelagem no frontmatter para jogos **Live Service / Contínuos** (novo `status: Live Service` + nova opção `modo: Live Service` ao lado de `Singleplayer`/`Multiplayer`, sem criar campos extras no YAML e com detecção unificada via `isLiveServiceGame`).
- [x] Adicionar filtro rápido (`♾️ Live Service`), badge discreto nos cards/vitrine/modal (sem duplicar quando o status já for `Live Service`), toggle `Badge de Live Service` nas Configurações e rótulo `Contínuo` na linha do tempo do modal quando não houver `data_fim`.

## 6. Ícones e Badges Visuais para os Demais Status (estilo `♾️ Live Service`)
- [x] Substituir a bolinha genérica por ícones SVG minimalistas dedicados para cada status (*Jogando*, *Finalizado*, *Backlog*, *Rejogando*, *Rejogar*, *Infância | Incompleto*, *Dropado* e *Wishlist*) nas pílulas dos cards, vitrine, modal, filtros e estatísticas, seguindo o padrão visual do `♾️` de *Live Service*.
- [x] Avaliar selos/badges opcionais similares para outros modos/categorias relevantes — decisão: manter cards limpos focados nos 9 status + Platina, Favorito e Live Service.

## 7. Expansão Steam API (Comunidade, Conquistas & Compras)
- [ ] **Nota da Comunidade Steam (`appreviews`):** exibir o percentual e classificação clássica da Steam (ex.: *Extremamente Positivas · 96%*) no bloco *Crítica & Duração* do modal, ao lado do Metacritic.
- [ ] **Progresso de conquistas (`X/Y · %`) + fallback de `data_inicio`:** exibir barra de progresso de conquistas no modal, filtro *"Quase platinados (≥ 80%)"* e preencher `data_inicio` vazia usando a data da 1ª conquista desbloqueada (`min(unlocktime)`).
- [ ] **Extras de atividade e metadados:** usar `playtime_2weeks` para sugerir `status: Jogando` / mostrar horas dos últimos 14 dias na Vitrine, detectar `Steam Deck` via `playtime_deck_forever`, e usar `appdetails?l=portuguese` (descrição PT-BR, suporte a controle, categorias) como complemento/fallback à RAWG.
- [ ] **Importador assistido de `valor_pago` e `data_compra`:** suporte a importar JSON exportado do histórico de compras da Steam (`store.steampowered.com/account/history/`) ou recibos de lojas (Steam, PSN, Nuuvem, Epic) para preencher gastos reais sem expor senha.
- *(Descartados pelo usuário: preços oficiais automáticos em `valor_jogo` — recibo manual de cada compra já basta — e sincronização da Wishlist da Steam por ter 1.000+ itens.)*

## 8. Redesign da Home / Vitrine (Estilo Steam / Storefront de Jogos)
- [x] **Manter o Hero do topo** (arte em destaque do jogo atual, banner de fundo e cards de resumo à direita — layout aprovado) evoluído com seletor interativo entre jogos em andamento, e **repensar completamente as seções abaixo**.
- [x] **Variedade de layouts estilo Steam / PS Store / Backloggd (quebrar a monotonia):**
  - *Jogando Agora* em **cápsulas horizontais widescreen (`16:9` / estilo Steam & PS5)** com suporte a `hero` full-bleed e modo blur + mini-pôster quando só houver `cover`.
  - *Mais Jogados* em **Bento Grid / Pódio Top 5** (`#1` em destaque + `#2–#5` grade 2×2 + faixa compacta `#6–#10`).
  - *Jogados Recentemente* + *Últimos Zerados* em **painel duplo editorial** (lista de sessões + timeline vertical de conclusões).
  - Bloco de descoberta com **Próximo do Backlog** (com botão *Sortear*) + **Explorar por Gênero** (tiles clicáveis estilo Steam) e **Hall da Fama** em grade `4×3` estilo *Colecionador de jogos* da Steam (sem scroll lateral, com abas Destaques / Favoritos / Platinas e barra de métricas).
- [x] **Curadoria visual e limpeza de ruído:** deduplicação inteligente entre Hero, *Jogando Agora* e *Jogados Recentemente*, card editorial colorido por console + botão discreto *"Adicionar capa"* no hover para jogos sem capa.




