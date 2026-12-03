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

## 3. Integração com a Steam API (a definir arquitetura)
- [ ] Avaliar e desenhar integração usando **Steam Web API Key** (+ `SteamID`) para importar/sincronizar jogos da conta, **horas jogadas** (`tempo_jogado_horas`), **última sessão** (`ultima_sessao`) e status de **100% conquistas / platina**.
- [ ] Definir estratégia de armazenamento/cache (ex.: campo `steam_appid` no frontmatter + cache/banco local auxiliar vs. sincronização incremental direta nas notas `.md`).

