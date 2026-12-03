import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import type GameVaultHubPlugin from "../main";
import type { CardClickAction, CardSize, SubfolderRule, ViewMode } from "../types/game";
import { DEFAULT_SETTINGS } from "../types/game";
import { testRawgConnection } from "../providers/rawgProvider";
import { testSteamGridDbConnection } from "../providers/steamGridDbProvider";

export class GameVaultSettingTab extends PluginSettingTab {
	plugin: GameVaultHubPlugin;

	constructor(app: App, plugin: GameVaultHubPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl).setName("APIs Externas (RAWG & SteamGridDB)").setHeading();

		// RAWG API Key
		new Setting(containerEl)
			.setName("RAWG API Key")
			.setDesc("Usada para buscar metadados dos jogos (título, lançamento, gêneros, desenvolvedora, publicadora e plataformas).")
			.addText((text) => {
				text.inputEl.type = "password";
				text
					.setPlaceholder("Cole sua RAWG API key...")
					.setValue(this.plugin.settings.rawgApiKey)
					.onChange(async (value) => {
						this.plugin.settings.rawgApiKey = value.trim();
						await this.plugin.saveSettings();
					});
			})
			.addButton((btn) =>
				btn.setButtonText("Testar").onClick(async () => {
					btn.setDisabled(true);
					btn.setButtonText("Testando...");
					const res = await testRawgConnection(this.plugin.settings.rawgApiKey);
					new Notice(res.message, 5000);
					btn.setDisabled(false);
					btn.setButtonText("Testar");
				})
			);

		// SteamGridDB API Key
		new Setting(containerEl)
			.setName("SteamGridDB API Key")
			.setDesc("Usada para buscar capas verticais 600×900 (pôsteres) e banners hero opcionais.")
			.addText((text) => {
				text.inputEl.type = "password";
				text
					.setPlaceholder("Cole sua SteamGridDB API key...")
					.setValue(this.plugin.settings.steamGridDbApiKey)
					.onChange(async (value) => {
						this.plugin.settings.steamGridDbApiKey = value.trim();
						await this.plugin.saveSettings();
					});
			})
			.addButton((btn) =>
				btn.setButtonText("Testar").onClick(async () => {
					btn.setDisabled(true);
					btn.setButtonText("Testando...");
					const res = await testSteamGridDbConnection(this.plugin.settings.steamGridDbApiKey);
					new Notice(res.message, 5000);
					btn.setDisabled(false);
					btn.setButtonText("Testar");
				})
			);

		new Setting(containerEl).setName("Pastas e Organização").setHeading();

		new Setting(containerEl)
			.setName("Pasta dos jogos")
			.setDesc("Pasta raiz no vault onde novas notas de jogos serão criadas.")
			.addText((text) =>
				text
					.setPlaceholder("Jogos")
					.setValue(this.plugin.settings.gamesFolder)
					.onChange(async (value) => {
						this.plugin.settings.gamesFolder = value.trim() || "Jogos";
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Organização em subpastas")
			.setDesc("Como novos jogos serão organizados dentro da pasta de jogos.")
			.addDropdown((dd) =>
				dd
					.addOption("decade", "Por década (ex.: Jogos/2020s/)")
					.addOption("family", "Por família de console (ex.: Jogos/PlayStation/)")
					.addOption("flat", "Pasta única (sem subpastas)")
					.setValue(this.plugin.settings.subfolderRule)
					.onChange(async (value) => {
						this.plugin.settings.subfolderRule = value as SubfolderRule;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Pasta de capas (pôsteres 600×900)")
			.setDesc("Onde as capas baixadas do SteamGridDB serão salvas no vault.")
			.addText((text) =>
				text
					.setPlaceholder("assets/covers")
					.setValue(this.plugin.settings.coversFolder)
					.onChange(async (value) => {
						this.plugin.settings.coversFolder = value.trim() || "assets/covers";
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Pasta de banners hero (opcional)")
			.setDesc("Onde banners horizontais opcionais baixados do SteamGridDB serão salvos.")
			.addText((text) =>
				text
					.setPlaceholder("assets/heroes")
					.setValue(this.plugin.settings.heroesFolder)
					.onChange(async (value) => {
						this.plugin.settings.heroesFolder = value.trim() || "assets/heroes";
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Indexar todas as notas com type: jogo")
			.setDesc("Quando ativo, inclui no hub qualquer nota do vault com 'type: jogo' no frontmatter, mesmo fora da pasta padrão.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.indexAllTypeJogo)
					.onChange(async (value) => {
						this.plugin.settings.indexAllTypeJogo = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl).setName("Aparência e Comportamento").setHeading();

		new Setting(containerEl)
			.setName("Cor de destaque (Accent)")
			.setDesc("Cor usada nos botões ativos, badges e bordas (padrão quente estilo Lorebase: #e4a47e).")
			.addColorPicker((cp) =>
				cp.setValue(this.plugin.settings.accentColor).onChange(async (value) => {
					this.plugin.settings.accentColor = value;
					await this.plugin.saveSettings();
				})
			)
			.addExtraButton((btn) =>
				btn
					.setIcon("rotate-ccw")
					.setTooltip("Restaurar cor padrão (#e4a47e)")
					.onClick(async () => {
						this.plugin.settings.accentColor = DEFAULT_SETTINGS.accentColor;
						await this.plugin.saveSettings();
						this.display();
					})
			);

		new Setting(containerEl)
			.setName("Abrir hub na Vitrine (estilo Steam)")
			.setDesc("Quando ativo, abre primeiro na tela de Vitrine com Jogando Agora, Recentes, Mais Jogados e Platinas.")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.openInShowcase)
					.onChange(async (value) => {
						this.plugin.settings.openInShowcase = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Visualização padrão")
			.setDesc("Modo inicial de exibição dos jogos ao abrir o hub.")
			.addDropdown((dd) =>
				dd
					.addOption("grid", "Pôsteres 2:3 (Estilo Lorebase)")
					.addOption("horizontal", "Cards Horizontais")
					.addOption("list", "Lista Compacta")
					.setValue(this.plugin.settings.defaultViewMode)
					.onChange(async (value) => {
						this.plugin.settings.defaultViewMode = value as ViewMode;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Tamanho dos cards (Grid)")
			.setDesc("Densidade das colunas no modo de pôsteres 2:3.")
			.addDropdown((dd) =>
				dd
					.addOption("compact", "Compacto (mais cards por linha)")
					.addOption("medium", "Médio (equilibrado)")
					.addOption("large", "Grande (pôsteres maiores)")
					.setValue(this.plugin.settings.cardSize)
					.onChange(async (value) => {
						this.plugin.settings.cardSize = value as CardSize;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Ação ao clicar no card")
			.setDesc("Define o que abre ao clicar em um jogo no hub.")
			.addDropdown((dd) =>
				dd
					.addOption("modal", "Abrir modal de Detalhes e Edição (Recomendado)")
					.addOption("note", "Abrir a nota Markdown (.md) diretamente")
					.setValue(this.plugin.settings.cardClickAction)
					.onChange(async (value) => {
						this.plugin.settings.cardClickAction = value as CardClickAction;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Ocultar sub-consoles sem jogos")
			.setDesc("Mostra apenas os sub-consoles que têm jogos na barra de nível 2 (com botão para exibir os demais).")
			.addToggle((toggle) =>
				toggle
					.setValue(this.plugin.settings.hideEmptySubConsoles)
					.onChange(async (value) => {
						this.plugin.settings.hideEmptySubConsoles = value;
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Exibir badge de Status no card")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.showStatusBadge).onChange(async (value) => {
					this.plugin.settings.showStatusBadge = value;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName("Exibir badge de Nota no card")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.showRatingBadge).onChange(async (value) => {
					this.plugin.settings.showRatingBadge = value;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName("Exibir badge de Plataforma no card")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.showPlatformBadge).onChange(async (value) => {
					this.plugin.settings.showPlatformBadge = value;
					await this.plugin.saveSettings();
				})
			);

		new Setting(containerEl)
			.setName("Exibir Horas Jogadas no card")
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.showHoursBadge).onChange(async (value) => {
					this.plugin.settings.showHoursBadge = value;
					await this.plugin.saveSettings();
				})
			);
	}
}

