# Game Vault Hub (Obsidian Plugin)

Hub visual de coleção de jogos para Obsidian, 100% **Markdown-first**, com Vitrine estilo Steam, organização em 2 níveis por família e console, filtro por época/década, estatísticas da coleção e integração com **RAWG**, **SteamGridDB** e **Steam Web API**.

## Recursos

- **Markdown-first:** cada jogo é uma nota `.md` com frontmatter YAML compatível com campos de coleção, progresso (incluindo suporte a **Live Service**), avaliação (`0–10`, passo `0.5`), múltiplas plataformas e controle financeiro.
- **Vitrine estilo Steam + 3 modos de biblioteca:** prateleiras horizontais (*Jogando Agora*, *Jogados Recentemente*, *Mais Jogados*, *Últimos Zerados*, *Platinas & Favoritos*) e visualizações em Pôster 2:3 (`600×900`), Cards Horizontais e Lista Compacta.
- **Barra de consoles em 2 níveis:** ícones das famílias (`PC`, `PlayStation`, `Nintendo`, `Xbox`, `Sega`, `Mobile`, `Emulador`) no topo e sub-consoles abaixo ao selecionar uma família.
- **Filtros completos:** busca instantânea, filtro por época/década (`1980s`–`2020s`) e ano zerado, filtros avançados (status, gêneros, modo, mídia, favoritos, platinados, Live Service, sem capa, sem nota, curtos ≤15h, nota mínima), franquias e tags.
- **Modal de detalhes em modo Leitura/Edição:** abre trancado para consulta limpa (com banner `hero` ou *backdrop blur* automático) e destranca todos os campos ao clicar em **Editar**.
- **RAWG + SteamGridDB:** busca metadados completos no RAWG (gêneros no padrão em inglês) e capas verticais `600×900` / banners `1920×620` no SteamGridDB com download local sem colisão entre notas de mesmo título.
- **Integração Steam Web API:** sincronização segura de horas jogadas, última sessão, conquistas 100% (`platinado: true`) e importação híbrida de jogos faltantes com capas diretas do CDN da Steam.

## Guias Extras

- [Extrair histórico de compras e preços individuais da Steam (`valor_pago` e `data_compra`)](./docs/steam-purchase-history.md) — passo a passo seguro via Console do navegador para preencher quanto você pagou em cada jogo, incluindo carrinhos múltiplos e pacotes.

## Desenvolvimento e Build

```bash
npm install
npm run typecheck
npm test
npm run build
```

Para desenvolvimento com watch mode (use com o plugin comunitário **Hot Reload**):

```bash
npm run dev
```

## Configuração no Obsidian

1. Coloque a pasta compilada (com `manifest.json`, `main.js` e `styles.css`) em `<Seu-Vault>/.obsidian/plugins/game-vault-hub/`.
2. Ative **Game Vault Hub** em **Configurações → Plugins da comunidade**.
3. Configure suas chaves **RAWG API Key** e **SteamGridDB API Key** em **Configurações → Game Vault Hub** (salvas localmente em `data.json`, ignorado pelo Git).

