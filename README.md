# Game Vault Hub (Obsidian Plugin)

Hub visual de coleção de jogos para Obsidian, 100% **Markdown-first**, com organização em 2 níveis por família e console, filtro por época/década, estatísticas da coleção e integração com **RAWG** e **SteamGridDB**.

## Recursos

- **Markdown-first:** cada jogo é uma nota `.md` com frontmatter YAML compatível com campos de coleção, progresso, avaliação (`0–10`, passo `0.5`), múltiplas plataformas e controle financeiro.
- **Barra de consoles em 2 níveis:** ícones das famílias (`PC`, `PlayStation`, `Nintendo`, `Xbox`, `Sega`, `Emulador`) no topo e sub-consoles abaixo ao selecionar uma família.
- **Filtros completos:** busca instantânea, filtro dedicado por época/década (`1980s`–`2020s`), filtros avançados (status, gêneros, modo, mídia, favoritos, platinados, sem capa, nota mínima), franquias e tags.
- **3 modos de visualização:** Pôster 2:3 (`600×900`), Cards Horizontais e Lista Compacta.
- **Modal de detalhes e edição rápida:** cabeçalho com banner `hero` opcional ou *backdrop blur* automático do pôster e edição de todos os campos direto na interface.
- **RAWG + SteamGridDB:** busca metadados completos no RAWG (gêneros no padrão em inglês) e capas verticais `600×900` / banners `1920×620` no SteamGridDB com download local para o vault.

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

