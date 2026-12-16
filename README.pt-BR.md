<div align="center">

# 🎮 Game Vault Hub

**Hub visual de coleção de jogos 100% Markdown-first para Obsidian**

[![Versão](https://img.shields.io/badge/vers%C3%A3o-1.1.0-e4a47e?style=flat-square)](./manifest.json)
[![Obsidian](https://img.shields.io/badge/Obsidian-1.7.0%2B-7c3aed?style=flat-square)](https://obsidian.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=flat-square)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square)](https://react.dev/)
[![Testes](https://img.shields.io/badge/testes%20unit%C3%A1rios-81%20passando-4ade80?style=flat-square)](#arquitetura--desenvolvimento)
[![Armazenamento](https://img.shields.io/badge/armazenamento-100%25%20Markdown%20Local-1a9fff?style=flat-square)](#estrutura-do-vault--esquema-yaml)

[🇺🇸 English](./README.md) · **🇧🇷 Português (BR)**

</div>

---

O **Game Vault Hub** transforma seu cofre local do Obsidian em um hub visual de jogos inspirado na **Steam** e no **Backloggd** — sem banco de dados proprietário nem *lock-in*. Cada jogo, lista curada e retrospectiva anual é uma **nota Markdown `.md` limpa com frontmatter YAML**, totalmente compatível com o Graph View, Backlinks, Canvas e Dataview do Obsidian.

## Sumário

- [Recursos Principais](#recursos-principais)
- [Instalação e Primeiros Passos](#instalação-e-primeiros-passos)
- [Como Usar no Dia a Dia](#como-usar-no-dia-a-dia)
  - [Comandos na Command Palette](#comandos-na-command-palette)
  - [Atalhos de Teclado](#atalhos-de-teclado)
- [APIs e Integrações Externas](#apis-e-integrações-externas)
  - [Comparativo Rápido das APIs](#comparativo-rápido-das-apis)
  - [Passo a Passo de Configuração (RAWG, IGDB, SteamGridDB, Steam)](#passo-a-passo-de-configuração)
  - [Privacidade e Segurança das Credenciais](#privacidade-e-segurança-das-credenciais)
- [Estrutura do Vault & Esquema YAML](#estrutura-do-vault--esquema-yaml)
  - [Estrutura de Pastas Recomendada](#estrutura-de-pastas-recomendada)
  - [Esquema Completo de Nota de Jogo (`type: jogo`)](#esquema-completo-de-nota-de-jogo-type-jogo)
  - [Notas de Lista Curada (`type: lista`) e Retrospectiva (`type: retrospectiva`)](#notas-de-lista-curada-e-retrospectiva)
  - [Famílias de Consoles, Plataformas e Status Suportados](#famílias-de-consoles-plataformas-e-status-suportados)
- [Configurações do Plugin (6 Abas)](#configurações-do-plugin-6-abas)
- [Arquitetura & Desenvolvimento](#arquitetura--desenvolvimento)
- [Decisões Conscientes de Escopo (Fora de Escopo)](#decisões-conscientes-de-escopo)
- [Créditos e Atribuição das APIs](#créditos-e-atribuição-das-apis)

---

## Recursos Principais

### 1. Vitrine Estilo Steam (*Home / Showcase*)
- **Hero Interativo (*Jogando Agora*):** destaca seus jogos em andamento com seletor rápido, banner `hero` full-bleed (ou *backdrop blur* automático da capa) e resumo de métricas da coleção.
- **Prateleiras Editoriais:**
  - *Jogando Agora* em cápsulas widescreen `16:9`.
  - *Mais Jogados* em Bento Grid assimétrico (Pódio Top 5 + faixa `#6–#10`).
  - *Jogados Recentemente* + *Últimos Zerados* em painel duplo editorial.
  - *Próximo do Backlog* (com botão *Sortear*) + *Explorar por Gênero* (tiles visuais clicáveis).
  - *Minhas Listas & Rankings* (faixa compacta com mosaico de capas, exibida automaticamente ao criar a 1ª lista).
  - *Hall da Fama* em grade `4×3` estilo *Colecionador de jogos* da Steam (com abas Destaques, Favoritos e Platinas).

### 2. Biblioteca em 3 Modos & Barra de Consoles em 2 Níveis
- Alterne com 1 clique entre **Pôsteres 2:3 (`600×900`)**, **Cards Horizontais** e **Lista Compacta**, com controle dinâmico de largura em px ou colunas fixas, espaçamento, arredondamento e toggles individuais de badges.
- **Navegação de Consoles em 2 Níveis:** dock superior por família (`PC`, `PlayStation`, `Nintendo`, `Xbox`, `Sega`, `Mobile`, `VR`, `Emulador & Retrô`, além de `Sem Plataforma`) e sub-consoles abaixo (ocultando automaticamente famílias/consoles com `0` jogos quando ativado).
- **Filtros e Ordenação Avançados:** busca instantânea sem acentos, popover de Época/Década (`1980s`–`2020s`) e Ano Zerado, 10 status com ícones SVG dedicados (incluindo **Live Service** `♾️` e **Biblioteca**), gêneros, modo, mídia física/digital, favoritos, platinados, **Quase platinados (`≥ 80%` na Steam)**, **Shame Pile (`Comprados 0h`)**, **Faixas de Duração (`≤ 10h` / `11–30h` / `> 30h`)**, controle de DLCs (`Incluir DLCs` / `Só DLCs`), franquia, estúdio, tags e coleções.

### 3. Identidade Visual de Platina Animada (Estilo Steam Replay)
- Jogos platinados exibem a medalha azul clássica da Steam (`#1A9FFF → #1465CF`) com **reflexo metálico diagonal mascarado** e **estrelinhas cintilantes**, acompanhada de bordas azul-platina, faixa superior luminosa (ou gradiente azul + coral quando também for Favorito) e barra de 100% conquistas na mesma paleta.
- 100% **SVG inline + CSS puro** (sem imagens externas) e otimizada com `IntersectionObserver` compartilhado (pausa cards fora da tela automaticamente), `React.memo` e pausa automática atrás de modais — garantindo scroll liso mesmo filtrando 80+ jogos platinados.

### 4. Ficha do Jogo Trancada (Visualização) ↔ Edição em 5 Abas
- Abre em **Modo Visualização limpo** (estilo vitrine da Steam), exibindo KPIs (avaliação, horas jogadas, progresso), barra de conquistas Steam, linha do tempo de datas, bloco de review, DLCs/Jogo Base vinculados, resumo financeiro, galeria e chips clicáveis na lateral.
- Ao clicar em **Editar**, destranca 5 abas completas:
  1. **Visão Geral:** título, franquia, status, modo, nota pessoal (`0–10` com passo `0.5` + atalhos rápidos do **`1` ao `10`**), horas, datas, zeradas e review.
  2. **Plataformas & Dados:** seleção múltipla de plataformas, **vínculo Jogo Base ↔ DLC / Expansão / Episódio**, gêneros (padrão RAWG em inglês), estúdios, Metacritic e duração estimada.
  3. **Coleção & Financeiro:** mídia Digital/Física, valor original, valor pago, data da compra e cálculo automático de economia/desconto.
  4. **Mídia (SteamGridDB):** busca e download local de pôsteres `600×900` e banners hero `1920×620` sem colisão de arquivos entre edições diferentes do mesmo jogo.
  5. **Manual & Galeria:** upload, *drag & drop* e colagem direta via `Ctrl+V` para manuais PDF/imagem, screenshots e vídeos locais ou YouTube/Twitch.

### 5. Manuais Clássicos, Galeria de Screenshots & Vídeos
- Anexe **manuais em PDF ou imagens digitalizadas** (ou links externos) em `assets/manuals/` e abra diretamente em nova aba nativa do Obsidian ou no leitor embutido.
- Monte uma **Galeria de Memórias** por jogo (`assets/gallery/<slug-do-jogo>/`) com Lightbox em tela cheia (`← →`, `Esc`, legendas), miniaturas automáticas para vídeos locais MP4/WebM (com captura lazy e cache limitado) e player embutido `youtube-nocookie`.

### 6. Caderno Vivo & Ponte com o Corpo `.md`
- Ativável por nota via switch **`Ativar caderno`** (`caderno: true` no YAML), mantendo fichas comuns limpas.
- Renderiza nativamente o corpo Markdown da nota dentro do modal via `MarkdownRenderer.render()` (evitando duplicar `## Minhas Observações` quando idêntico ao YAML) com `[[wikilinks]]` clicáveis.
- Traz composer inline **`+ Nota de sessão / Onde parei`** (anexando entradas datadas sob `## Diário de Campanha` e atualizando `ultima_sessao` opcionalmente), 3 templates idempotentes (*Diário de Campanha*, *Múltiplas Zeradas*, *Setup Técnico / Mods / Emulador*) e **`+ Criar Canvas do jogo`** para gerar e linkar um `.canvas`.

### 7. Visão de Franquia / Saga & Hierarquia Jogo Base ↔ DLCs
- Clicar em qualquer franquia abre o **Cabeçalho de Saga** no topo da Biblioteca com barra de progresso (`X/Y finalizados · %`), período de lançamento, platinas, horas totais, nota média, botão **Ordem Cronológica** em 1 clique e toggle para revelar/ocultar DLCs.
- Campos opcionais `tipo_entrada` (`dlc`, `expansao`, `episodio`) e `jogo_base: "[[Jogo Base]]"` organizam expansões sem poluir a grade:
  - A ficha do Jogo Base exibe o painel **`EXPANSÕES & DLCs (N)`** com troca instantânea para cada DLC.
  - A ficha da DLC exibe a barra clicável **`DLC de ← Abrir Jogo Base`**.
  - A opção global **`hideDlcsFromLibrary`** (ativa por padrão) mantém DLCs agrupadas dentro do jogo base sem inflar a grade principal, estatísticas nem a Retrospectiva.

### 8. Listas Curadas, Prateleiras & GOTY (Estilo Backloggd)
- Aba dedicada **`Listas`** (`Vitrine | Biblioteca | Listas`) baseada em notas Markdown limpas em `Listas/<Nome>.md` (`type: lista`) com `[[wikilinks]]` ordenados (`1. [[Jogo]] — comentário` ou `- [[Jogo]] — comentário`), integradas ao Graph View do Obsidian.
- Sincroniza automaticamente o campo opcional `colecoes` nas notas dos jogos com **diff mínimo** (reordenar posições ou editar comentários altera apenas o arquivo da lista, sem gerar diffs nas notas dos jogos).
- Alterna entre **Ranking Ordenado** (medalhas `#1` Ouro / `#2` Prata / `#3` Bronze) e **Prateleira Livre**, com reordenação via **Arrastar e Soltar (*Drag & Drop*)** ou `↑ / ↓`, **5 modelos prontos em 1 clique** (*Top 10 da Vida*, *GOTY*, *Para Zerar num Fim de Semana*, *Co-op com Amigos*, *Clássicos da Infância*) e botão rápido **`+ Lista`** no topo de qualquer ficha.

### 9. Retrospectiva Anual (*Gaming Wrapped*)
- Painel editorial anual (mais visão **Todos os Anos**) alimentado 100% pelas datas das suas notas (`data_fim`, `ultima_sessao`, `data_compra`).
- Exibe **Pódio GOTY Pessoal (Top 3)**, 5 KPIs, gráfico mensal interativo, **linha do tempo alternada estilo Steam Replay**, gráficos de consoles e gêneros, **4 Recordes** (*Mais longo*, *Zere rápido*, *Melhor `R$/h`*, *Clássico mais antigo*) e botão **`Salvar resumo .md`** gerando `Retrospectivas/Retrospectiva <ANO>.md`.

### 10. Analytics v2 (`StatsPanel` — 4 Abas)
- **Visão Geral:** contagens da coleção, horas totais, nota média, pendências de capa/nota e barras clicáveis por status e família.
- **Custo-Benefício:** média ponderada `R$/h`, Top 5 melhor retorno, card clicável **Comprados não iniciados (`0h` / Shame Pile)** e Top 5 comprados mais caros parados.
- **Saúde do Backlog:** soma real de horas estimadas do backlog (IGDB/RAWG), cobertura das estimativas, 3 faixas clicáveis (*Curtos ≤10h*, *Médios 11–30h*, *Longos >30h*) e sugestões *Zere Rápido*.
- **Conclusão & Padrões:** taxa de conclusão vs. drop (global, por gênero e por família) e histograma da sua curva de notas pessoais.

### 11. Triagem Rápida & Edição em Lote
- Modo híbrido **Fila Rápida (Flashcard)** com atalhos `1–9` para seus 9 consoles mais usados, `Shift+Clique` multi-console, auto-avanço e ajustes rápidos + **Seleção em Lote (Tabela)** com busca instantânea, `Shift+Clique` por intervalo e modos *Adicionar* vs. *Substituir*.
- Filas prontas (*Sem Plataforma*, *Sem Nota*, *Sem Status*, *Filtro Atual*) e pilha de **Desfazer (`Ctrl+Z`)** para ações individuais ou lotes inteiros.

---

## Instalação e Primeiros Passos

### Opção A — Instalação via BRAT (Recomendado)
1. Instale e ative o plugin comunitário **BRAT** no Obsidian.
2. Abra **BRAT → Add Beta Plugin**, informe **`Lopezp51/game-vault-hub`** e clique em **Add Plugin**.
3. Ative **Game Vault Hub** em **Configurações → Plugins da comunidade** — futuras atualizações chegam automaticamente pelo BRAT.

### Opção B — Instalação Manual (via Release do GitHub)
1. Baixe `manifest.json`, `main.js` e `styles.css` da [release mais recente](https://github.com/Lopezp51/game-vault-hub/releases/latest).
2. Crie a pasta `<Seu-Vault>/.obsidian/plugins/game-vault-hub/` e copie os 3 arquivos para dentro dela.
3. No Obsidian, abra **Configurações → Plugins da comunidade**, desative o Modo Restrito se necessário e ative **Game Vault Hub**.

### Opção C — Compilar do Código-Fonte
```bash
git clone https://github.com/Lopezp51/game-vault-hub.git
cd game-vault-hub
npm install
npm run build
```
Copie `manifest.json`, `main.js` e `styles.css` para `<Seu-Vault>/.obsidian/plugins/game-vault-hub/` (ou clone o repositório diretamente nessa pasta).

### Checklist de 5 Minutos para Começar
1. Abra o Hub clicando no **ícone de controle** na barra lateral esquerda ou via `Ctrl+P` → **`Abrir Game Vault Hub`**.
2. Clique no **ícone de engrenagem** → **Biblioteca** e revise suas pastas (padrão: `Jogos`, `Listas`, `assets/covers`, `assets/heroes`, `assets/manuals`, `assets/gallery`).
3. *(Opcional)* Vá em **Integrações** e adicione as chaves gratuitas das APIs que desejar (**RAWG**, **IGDB**, **SteamGridDB**, **Steam Web API**). Tudo fica salvo localmente em `data.json`.
4. Clique em **`+ Novo Jogo`** para cadastrar seu primeiro jogo com busca automática de metadados + capa — ou use o **Sync da Steam** para importar sua biblioteca de PC!

> **Dica para adicionar screenshots no futuro:** caso queira ilustrar o README com telas da sua coleção, basta salvar os prints em `docs/screenshots/` e inseri-los aqui com Markdown padrão (`![Vitrine](./docs/screenshots/vitrine.png)`).

---

## Como Usar no Dia a Dia

| Fluxo | Onde Começar | O que Acontece |
| --- | --- | --- |
| **Adicionar novo jogo** | Botão **`+ Novo Jogo`** (ou `Ctrl+P` → *Adicionar novo jogo*) | Busca na RAWG → preenche metadados, gêneros, Metacritic e tempos da IGDB → escolhe capa no SteamGridDB → cria a nota em `Jogos/<década>/` (ou por família/plana). |
| **Editar ficha do jogo** | Clique no card → **`Editar`** | Destranca as 5 abas; clique em **`Salvar`** para atualizar o frontmatter sem mexer no corpo da nota. |
| **Classificar consoles rápido** | Ícone de checklist na toolbar (ou banner em *Sem Plataforma*) | Abre a **Triagem Rápida** em Flashcard (teclas `1–9`) ou Tabela em Lote com `Ctrl+Z`. |
| **Criar Top 10 / GOTY** | Aba **`Listas`** → **`+ Nova Lista`** ou modelo pronto | Cria `Listas/<Nome>.md`, permite reordenar por Drag & Drop, comentar posições e sincroniza `colecoes` apenas nos jogos alterados. |
| **Incluir jogo numa lista** | Abra a ficha → botão **`+ Lista`** no topo | Marca/desmarca listas em 1 clique ou cria uma nova lista na hora, sem sair do Modo Visualização. |
| **Vincular DLC ao Jogo Base** | Abra a DLC → **`Editar`** → **Plataformas & Dados** | Escolha *Tipo de Entrada* (`DLC`, `Expansão`, `Episódio`) e selecione o Jogo Base no buscador. |
| **Usar Diário de Campanha** | Abra o jogo → **`Editar`** → ative **`Ativar caderno`** | Libera o bloco *Caderno & Diário (.md)* com `+ Nota de sessão / Onde parei`, templates e criação de `.canvas`. |
| **Ver Retrospectiva Anual** | Ícone **`✨`** na toolbar (ou *Estatísticas* → *Retrospectiva Anual*) | Abre o *Gaming Wrapped* com pódio GOTY, linha do tempo mensal, recordes e exportação `.md`. |

### Comandos na Command Palette

| ID do Comando | Nome no Obsidian | Ação |
| --- | --- | --- |
| `game-vault-hub:open-hub` | `Abrir Game Vault Hub` | Abre ou foca a aba principal do Game Vault Hub. |
| `game-vault-hub:add-game` | `Adicionar novo jogo` | Abre o Hub já disparando o assistente de cadastro de novo jogo. |
| `game-vault-hub:sync-steam` | `Sincronizar Steam (horas e última sessão)` | Executa sincronização segura de horas e última sessão da Steam. |
| `game-vault-hub:open-quick-triage` | `Triagem rápida e edição em lote` | Abre o modal híbrido de Triagem Rápida e Edição em Lote. |
| `game-vault-hub:open-annual-wrapped` | `Abrir Retrospectiva Anual (Gaming Wrapped)` | Abre o modal de Retrospectiva Anual. |
| `game-vault-hub:open-curated-lists` | `Abrir Listas Curadas / Prateleiras & GOTY` | Abre o Hub direto na aba de Listas Curadas. |

### Atalhos de Teclado

| Contexto | Atalho | Ação |
| --- | --- | --- |
| **Modais e Overlays** | `Esc` | Sai do Modo Edição (ou fecha Lightbox, Leitor de Manual ou Modal). |
| **Lightbox da Galeria** | `←` / `→` | Navega para a captura ou vídeo anterior / próximo. |
| **Aba Manual & Galeria** | `Ctrl+V` | Cola um print direto da área de transferência em `assets/gallery/<jogo>/`. |
| **Triagem (Flashcard)** | `1` – `9` | Aplica um dos seus 9 consoles mais usados (com auto-avanço opcional). |
| **Triagem (Flashcard)** | `Shift+Clique` | Marca múltiplos consoles no mesmo jogo sem auto-avançar. |
| **Triagem (Flashcard)** | `←` / `→` / `Enter` | Anterior / Pular / Confirmar e avançar. |
| **Triagem (Tabela Lote)** | `Shift+Clique` | Seleciona um intervalo contínuo de jogos. |
| **Triagem (Ambos modos)** | `Ctrl+Z` | Desfaz a última alteração individual ou o último lote aplicado. |

---

## APIs e Integrações Externas

Todas as integrações são **100% opcionais** — o plugin funciona completamente offline apenas com suas notas Markdown. Ativar as APIs gratuitas abaixo automatiza metadados, capas, tempos oficiais de duração e sincronização da Steam.

### Comparativo Rápido das APIs

| Serviço | Custo | Função no Game Vault Hub | Autenticação |
| --- | --- | --- | --- |
| **RAWG** | Gratuito | Busca de jogos, data de lançamento, Metacritic, nota RAWG, gêneros em inglês, estúdios e duração de fallback | API Key |
| **IGDB (Twitch)** | Gratuito | Tempos oficiais em 3 níveis (**Rápido / Normal / 100%**) via `game_time_to_beats` | Client ID + Client Secret (OAuth2) |
| **SteamGridDB** | Gratuito | Pôsteres verticais (`600×900`) e banners hero (`1920×620`) baixados localmente | API Key |
| **Steam Web API** | Gratuito | Horas jogadas, horas nos últimos 14d, detecção de Steam Deck, última sessão, conquistas `X/Y`, 100% platina, nota da comunidade e importação de jogos faltantes | Web API Key + SteamID / Vanity URL |

### Passo a Passo de Configuração

<details>
<summary><strong>1. RAWG Video Games Database (Metadados & Gêneros)</strong></summary>

1. Crie uma conta gratuita em [rawg.io/apidocs](https://rawg.io/apidocs) e copie sua **API Key**.
2. No Obsidian, acesse **Configurações → Game Vault Hub → Integrações → RAWG**.
3. Cole a chave e clique em **Testar conexão**.
4. **Campos preenchidos:** `rawg_id`, `rawg_slug`, `data_lançamento`, `generos` (padrão em inglês), `dev`, `pub`, `metacritic`, `rawg_rating`, `rawg_ratings_count`, `modo` inferido e `tempo_estimado_horas` (fallback).

</details>

<details>
<summary><strong>2. IGDB API via Twitch Developers (Tempos Oficiais em 3 Níveis)</strong></summary>

1. Acesse o [Twitch Developer Console](https://dev.twitch.tv/console/apps) (é necessário ter 2FA ativo na conta Twitch).
2. Clique em **Register Your Application**, escolha um nome (ex.: `Game Vault Hub`), defina OAuth Redirect URL como `http://localhost` e categoria **Application Integration**.
3. Copie o **Client ID** e gere o **Client Secret**.
4. No Obsidian, vá em **Configurações → Game Vault Hub → Integrações → IGDB**, cole as credenciais e clique em **Testar conexão** — o plugin obtém, faz cache e renova automaticamente o token OAuth2 `client_credentials`.
5. **Campos preenchidos:** `igdb_id`, `igdb_slug`, `tempo_estimado_rapido`, `tempo_estimado_horas` (Normal) e `tempo_estimado_100` (100%), com fallback automático para a RAWG quando o jogo não tiver registro na IGDB. Também inclui atualizador em lote na aba **Integrações → Sincronização**.

</details>

<details>
<summary><strong>3. SteamGridDB (Capas 600×900 & Banners Hero)</strong></summary>

1. Faça login em [steamgriddb.com/profile/preferences/api](https://www.steamgriddb.com/profile/preferences/api) e gere sua **API Key**.
2. Cole a chave em **Configurações → Game Vault Hub → Integrações → SteamGridDB**.
3. **Download local seguro:** salva as artes em `assets/covers/` e `assets/heroes/` usando nomes únicos baseados no arquivo da nota, evitando que edições distintas do mesmo jogo (ex.: `GTA V (PS4).md` e `GTA V (PC).md`) sobrescrevam a capa uma da outra.

</details>

<details>
<summary><strong>4. Steam Web API (Horas, Conquistas, Avaliações & Importador de Compras)</strong></summary>

1. Gere uma chave gratuita em [steamcommunity.com/dev/apikey](https://steamcommunity.com/dev/apikey) (qualquer domínio como `localhost` serve para uso pessoal).
2. Nas **Configurações de Privacidade** do seu perfil Steam, deixe **Meu perfil** e **Detalhes dos jogos** como **Público** (desmarque *"Manter sempre o meu tempo de jogo privado"*).
3. No Obsidian, acesse **Configurações → Game Vault Hub → Integrações → Steam**, informe sua **Steam Web API Key** e seu **SteamID64**, URL do perfil ou *vanity name*, e clique em **Testar conexão**.
4. **Proteções embutidas no Sync:**
   - **Nunca diminui** horas já registradas (`tempo_jogado_horas`) nem retrocede `ultima_sessao`.
   - **Proteção de notas de console:** ignora automaticamente notas exclusivas de console (PS4, PS5, Switch, Xbox etc.) para que dados da Steam nunca misturem campanhas de outras plataformas.
   - **Nunca inventa `data_fim`:** atingir 100% das conquistas marca `platinado: true` e preenche `data_inicio` vazia com a data da 1ª conquista desbloqueada, sem inventar data de zeramento.
   - **Popover seguro de 2 cliques:** o botão de Sync na toolbar abre primeiro o resumo de status, evitando disparos acidentais.
5. **Importador assistido de `valor_pago` e `data_compra`:**
   - Disponível em **Configurações → Game Vault Hub → Integrações → Compras & Recibos** (aceita extração da Steam e listas JSON genéricas de PSN, Epic, GOG, Nuuvem).
   - Siga o guia completo em [**`docs/steam-purchase-history.md`**](./docs/steam-purchase-history.md).

</details>

### Privacidade e Segurança das Credenciais
- Todas as chaves de API e tokens OAuth ficam gravados **exclusivamente no arquivo local `.obsidian/plugins/game-vault-hub/data.json`** (ignorado pelo Git).
- Ao exportar backup de configurações em **Configurações → Dados & Backup**, **todas as chaves de API e tokens da IGDB são omitidos por padrão**.
- Todas as requisições saem diretamente do seu Obsidian via `requestUrl` — sem servidor intermediário nem telemetria.

---

## Estrutura do Vault & Esquema YAML

### Estrutura de Pastas Recomendada

Todas as pastas podem ser personalizadas em **Configurações → Game Vault Hub → Biblioteca**:

```text
Seu-Vault-Obsidian/
├── Jogos/                       # Notas de jogos (type: jogo), por década, família ou pasta única
│   ├── 1990s/
│   ├── 2000s/
│   ├── 2010s/
│   └── 2020s/
├── Listas/                      # Listas Curadas e Rankings (type: lista)
│   ├── Top 10 da Vida.md
│   └── GOTY 2026.md
├── Retrospectivas/              # Resumos exportados da Retrospectiva Anual (type: retrospectiva)
│   └── Retrospectiva 2026.md
└── assets/
    ├── covers/                  # Capas verticais 2:3 (600x900)
    ├── heroes/                  # Banners hero opcionais (1920x620)
    ├── manuals/                 # Manuais em PDF ou imagem
    └── gallery/                 # Screenshots e vídeos por jogo (<slug-do-jogo>/)
```

### Esquema Completo de Nota de Jogo (`type: jogo`)

<details>
<summary><strong>Ver exemplo completo de nota e tabela de todos os campos YAML</strong></summary>

```markdown
---
type: jogo
title: Elden Ring
franquia: Elden Ring
generos:
  - Action
  - RPG
modo: Singleplayer
status: Finalizado
nota: 9.5
metacritic: 96
tempo_estimado_horas: 58
tempo_estimado_rapido: 46
tempo_estimado_100: 132
igdb_id: 119133
igdb_slug: elden-ring
rawg_id: 326243
rawg_slug: elden-ring
rawg_rating: 4.4
rawg_ratings_count: 4120
steam_appid: 1245620
steam_review_percent: 93
steam_review_desc: Muito Positivas
steam_review_count: 720000
steam_conquistas_desbloqueadas: 42
steam_conquistas_total: 42
data_lançamento: 2022-02-25
dev: FromSoftware
pub: Bandai Namco
tempo_jogado_horas: 124
data_inicio: 2024-01-10
data_fim: 2024-03-18
data_compra: 2023-12-20
tags:
  - jogo
colecoes:
  - Top 10 da Vida
plataforma:
  - PC
  - Steam
favorito: true
platinado: true
caderno: true
ultima_sessao: 2024-03-18
observacoes: Exploração impecável em mundo aberto com chefes memoráveis.
valor_jogo: 299.9
valor_pago: 199.9
vezes_que_zerei: 2
midia_jogo: Digital
cover: assets/covers/elden-ring.png
hero: assets/heroes/elden-ring-hero.jpg
manual: assets/manuals/elden-ring-manual.pdf | Guia de Colecionador
screenshots:
  - assets/gallery/elden-ring/malenia.png | Derrotando a Malenia
videos:
  - https://youtu.be/E3Huy2cdih0 | Trailer de Lançamento
---

# Elden Ring

## Diário de Campanha

- **2024-03-18** · 🏆 **Marco:** Todas as 42 conquistas desbloqueadas!
```

| Grupo | Campos YAML | Observações |
| --- | --- | --- |
| **Principais** | `type`, `title`, `franquia`, `generos`, `modo`, `status`, `plataforma`, `tags` | `type: jogo` ativa indexação global; `plataforma` aceita texto único ou lista. |
| **Avaliação e Progresso** | `nota`, `tempo_jogado_horas`, `vezes_que_zerei`, `favorito`, `platinado` | `nota` de `0` a `10` (passo `0.5`). |
| **Datas** | `data_lançamento`, `data_inicio`, `ultima_sessao`, `data_fim`, `data_compra` | Formato ISO `AAAA-MM-DD`; alimenta décadas, linha do tempo e Retrospectiva. |
| **Coleção e Financeiro** | `midia_jogo`, `valor_jogo`, `valor_pago`, `colecoes` | `colecoes` é omitido quando vazio e sincronizado automaticamente pelas Listas Curadas. |
| **Hierarquia de DLC** | `tipo_entrada`, `jogo_base` | Opcionais (omitidos em jogos normais). `tipo_entrada`: `dlc` / `expansao` / `episodio`; `jogo_base`: `"[[Nota Base]]"`. |
| **Mídia e Caderno** | `cover`, `hero`, `manual`, `screenshots`, `videos`, `caderno` | Omitidos quando vazios/false. Suporta sintaxe `caminho \| Legenda`. |
| **Metadados de APIs** | `metacritic`, `tempo_estimado_horas`, `tempo_estimado_rapido`, `tempo_estimado_100`, `rawg_*`, `igdb_*`, `steam_*` | Preenchidos automaticamente ao sincronizar com RAWG, IGDB ou Steam. |

</details>

### Notas de Lista Curada e Retrospectiva

<details>
<summary><strong>Ver formatos de <code>type: lista</code> e <code>type: retrospectiva</code></strong></summary>

#### Lista Curada (`Listas/Top 10 da Vida.md`)
```markdown
---
type: lista
title: Top 10 da Vida
descricao: Os jogos mais inesquecíveis que marcaram minha trajetória.
ranked: true
icone: 👑
destaque: true
updated_at: 2026-12-13
---

# 👑 Top 10 da Vida

Os jogos mais inesquecíveis que marcaram minha trajetória.

1. [[The Witcher 3 - Wild Hunt]] — Narrativa e mundo aberto impecáveis
2. [[Super Metroid]] — Level design atemporal
```
- Usa `type: lista` para **nunca** ser confundida com notas de jogos.
- Os `[[wikilinks]]` ordenados são a fonte única de verdade: você pode editar tanto visualmente no Hub quanto direto no editor Markdown do Obsidian.

#### Retrospectiva Anual (`Retrospectivas/Retrospectiva 2026.md`)
- Gerada pelo botão **Salvar resumo `.md`** no *Gaming Wrapped* com `type: retrospectiva`, KPIs, Pódio GOTY, linha do tempo mensal e `[[wikilinks]]` clicáveis para todos os jogos finalizados/jogados no período.

</details>

### Famílias de Consoles, Plataformas e Status Suportados

<details>
<summary><strong>Ver todas as 8 famílias (44 plataformas) e os 10 status</strong></summary>

#### Famílias e Consoles
| Família | Plataformas Reconhecidas (com aliases automáticos) |
| --- | --- |
| **PC** | `PC`, `Steam`, `Epic Games`, `GOG`, `Steam Deck` |
| **PlayStation** | `PS1`, `PS2`, `PS3`, `PS4`, `PS5`, `PSP`, `PS Vita` |
| **Nintendo** | `NES`, `SNES`, `Nintendo 64`, `GameCube`, `Wii`, `Wii U`, `Switch`, `Game Boy`, `Game Boy Color`, `Game Boy Advance`, `Nintendo DS`, `Nintendo 3DS` |
| **Xbox** | `Xbox`, `Xbox 360`, `Xbox One`, `Xbox Series`, `Xbox Game Pass` |
| **Sega** | `Sega Master System`, `Sega Mega Drive`, `Sega Saturn`, `Dreamcast` |
| **Mobile** | `Android`, `iOS` |
| **VR** | `Meta Quest`, `Meta Quest 2`, `Meta Quest 3`, `PC VR`, `PSVR`, `PSVR2` |
| **Emulador & Retrô** | `Emulador`, `Arcade`, `Atari` |

#### Status (10)
`Jogando` · `Finalizado` · `Backlog` · `Biblioteca` *(jogos da PSN Plus, Epic, GOG etc. fora do backlog ativo)* · `Live Service` (`♾️`) · `Rejogando` · `Rejogar` · `Infância | Incompleto` · `Dropado` · `Wishlist`

</details>

---

## Configurações do Plugin (6 Abas)

Acessível em **Configurações do Obsidian → Game Vault Hub** ou pelo ícone de engrenagem no Hub (com alternador de layout **Abas** ou **Lista Contínua**):

1. **Geral:** seletor de **Idioma e Região** (`Auto` / `Português (BR)` / `English` + moeda `Auto` / `BRL R$` / `USD $` / `EUR €`), cor de destaque (accent) com presets e seletor personalizado, toggle de **Tema Dinâmico por Plataforma** com faixa de preview (adaptando sutilmente o Hub, a Vitrine e o Modal para PlayStation, Xbox, Nintendo, PC, GameCube, SNES, PS5, Steam Deck, Dreamcast, VR, etc.), abrir na Vitrine ou Biblioteca, modo de visualização padrão, ação ao clicar no card (*Abrir Modal* vs. *Abrir Nota `.md`*), ocultar plataformas vazias, **ocultar DLCs da grade principal e estatísticas**, e restauração segura de padrões (preservando chaves de API).
2. **Cards & Grid:** preview ao vivo com um jogo real da sua coleção, dimensionamento dinâmico (**Largura em px** ou **Colunas fixas** com mini-wireframe), gap, arredondamento, toggles individuais de cada badge e destaque visual de Favoritos/Platinas.
3. **Biblioteca:** seletores com autocomplete de pastas para Jogos, Capas, Banners Hero, Manuais, Galeria e Listas Curadas, regra de subpasta para novos jogos (*Por década*, *Por família* ou *Pasta única*) e indexação global por `type: jogo`.
4. **Integrações:** sub-abas **APIs** (RAWG, IGDB, SteamGridDB e Steam com testes de conexão), **Sincronização** (preview de horas/conquistas Steam + importador de faltantes + atualizador em lote IGDB) e **Compras & Recibos** (importador assistido de gastos e datas).
5. **Dados & Backup:** resumo de saúde do Vault, exportação completa para **CSV (UTF-8 BOM)** ou **JSON**, e backup/restauração das configurações em JSON (sem chaves de API por padrão).
6. **Sobre:** versão instalada, arquitetura de armazenamento e atribuições das fontes de dados.

---

## Arquitetura & Desenvolvimento

```mermaid
flowchart LR
    Vault["Vault Local (.md + assets/)"] <--> Services["vaultIndex.ts & gameWriter.ts"]
    Services <--> Engines["Motores Puros e i18n (src/data/* & src/i18n/*)<br/>0 deps do Obsidian · 78 testes Node"]
    Providers["Provedores Externos (src/providers/*)<br/>RAWG · IGDB · SteamGridDB · Steam"] --> UI["UI React 18 (src/ui/* & src/settings/*)"]
    Engines <--> UI
```

<details>
<summary><strong>Árvore de Diretórios do Projeto</strong></summary>

```text
game-vault-hub/
├── .github/workflows/
│   └── release.yml              # Build, testes e publicação automática da Release para BRAT
├── src/
│   ├── main.ts                  # Ciclo de vida, ribbon, 6 comandos e listeners reativos do Vault
│   ├── types/game.ts            # Interfaces TypeScript e valores padrão
│   ├── i18n/                    # Motor bilíngue (PT-BR / EN), moedas/datas e hook React
│   ├── data/                    # Motores puros de domínio e serviços de leitura/escrita
│   │   ├── vaultIndex.ts        # Indexador via MetadataCache e resolvedor de mídia
│   │   ├── gameWriter.ts        # Escrita segura de YAML, Markdown, Canvas, Listas e Assets
│   │   ├── frontmatterNormalizer.ts
│   │   ├── consoles.ts          # 8 famílias, 44 plataformas, aliases, 10 status e gêneros RAWG
│   │   ├── platformTheme.ts     # Paletas do Tema Dinâmico por Plataforma e contraste WCAG
│   │   ├── filterAndSort.ts     # Filtros, ordenação, contagens e estatísticas base
│   │   ├── showcase.ts          # Montador da Vitrine estilo Steam
│   │   ├── collectionAnalytics.ts
│   │   ├── annualWrapped.ts
│   │   ├── curatedLists.ts      # Parser/serializer de type: lista e diff mínimo de colecoes
│   │   ├── franchiseAndDlc.ts   # Agregador de franquias e vínculo Jogo Base <-> DLC
│   │   ├── gameMedia.ts         # Classificador de manuais, prints e vídeos
│   │   ├── gameNotebook.ts      # Diário de campanha, deduplicação, templates e Canvas
│   │   ├── quickTriage.ts       # Fila Flashcard, top-9 consoles e diff/Undo em lote
│   │   ├── steamSync.ts & steamSyncService.ts
│   │   ├── purchaseImporter.ts  # Importador de histórico/recibos Steam e JSON genérico
│   │   └── settingsHelpers.ts
│   ├── providers/               # Clientes das 4 APIs (rawg, igdb, steamGridDb, steam)
│   ├── ui/                      # GameHubView, GameHubApp e 18 componentes React
│   └── settings/                # PluginSettingTab em React 18 (6 abas + preview ao vivo)
├── tests/                       # 18 suítes Node (78 testes unitários sem browser)
├── docs/                        # Guias práticos estendidos (ex.: steam-purchase-history.md)
├── styles.css                   # Estilos isolados e compatíveis com temas (.gvh-*)
├── manifest.json / versions.json
└── esbuild.config.mjs
```

</details>

### Scripts de Desenvolvimento

```bash
npm install          # Instala as dependências
npm run dev          # Watch mode (ideal com o plugin comunitário Hot Reload)
npm run typecheck    # Validação estrita de tipos (tsc -noEmit)
npm test             # Executa todos os 78 testes unitários via Node nativo
npm run build        # Typecheck + bundle de produção esbuild (gera main.js)
```

### Fluxo Git e Releases
- Segue **Gitflow (`main ← develop ← feat/* / fix/*`)**: `main` recebe apenas releases estáveis; `develop` integra funcionalidades e correções via `--no-ff`.
- Segue a **convenção SemVer do Obsidian** sem prefixo `v` nas tags (ex.: `1.0.0`), sincronizada entre `manifest.json`, `package.json` e `versions.json`, com publicação automática dos assets de Release pelo GitHub Actions.

---

## Decisões Conscientes de Escopo

Para manter o cofre como um hobby de **baixo atrito** em vez de virar trabalho de manutenção, o plugin intencionalmente **não** implementa:
- **Monitoramento em tempo real de tempo jogado via daemon de SO/launcher** (mantendo Steam Web API + atualizações pontuais).
- **Rastreamento granular troféu-a-troféu / raridade global** (melhor atendido por PSNProfiles, Exophase e Steam).
- **Monitoramento dinâmico de preços, promoções e wishlists gigantes** (melhor atendido por SteamDB, IsThereAnyDeal e DekuDeals).
- **Obrigatoriedade de wikis de lore ou templates em todos os jogos** (o Caderno Vivo é 100% opt-in por nota).

---

## Créditos e Atribuição das APIs

- Metadados fornecidos opcionalmente por **[RAWG Video Games Database](https://rawg.io/)**.
- Tempos oficiais de conclusão fornecidos opcionalmente por **[IGDB](https://www.igdb.com/)** via Twitch Developers.
- Pôsteres verticais e banners hero fornecidos opcionalmente por **[SteamGridDB](https://www.steamgriddb.com/)**.
- Horas jogadas, conquistas e avaliações da comunidade fornecidas opcionalmente pela **[Steam Web API](https://steamcommunity.com/dev)**.
- Todos os títulos, capas e marcas registradas pertencem aos seus respectivos proprietários.
