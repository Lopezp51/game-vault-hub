import { Plugin, TFolder, debounce } from "obsidian";
import type { GameVaultSettings } from "./types/game";
import { DEFAULT_SETTINGS } from "./types/game";
import { normalizeSettings } from "./data/settingsHelpers";
import { GameIndexService } from "./data/vaultIndex";
import { GameWriterService } from "./data/gameWriter";
import { GameHubView, VIEW_TYPE_GAME_HUB } from "./ui/GameHubView";
import { GameVaultSettingTab } from "./settings/SettingsTab";

export default class GameVaultHubPlugin extends Plugin {
	settings: GameVaultSettings = { ...DEFAULT_SETTINGS };
	indexService!: GameIndexService;
	writerService!: GameWriterService;
	scheduleRefreshAllViews!: () => void;

	async onload(): Promise<void> {
		await this.loadSettings();

		this.indexService = new GameIndexService(this.app, () => this.settings);
		this.writerService = new GameWriterService(this.app, () => this.settings);

		this.scheduleRefreshAllViews = debounce(
			() => {
				this.refreshAllViews();
			},
			200,
			true
		);

		this.registerView(VIEW_TYPE_GAME_HUB, (leaf) => new GameHubView(leaf, this));

		const ribbonEl = this.addRibbonIcon("gamepad-2", "Abrir Game Vault Hub", () => {
			void this.activateHubView();
		});
		ribbonEl.addClass("gvh-ribbon-icon");

		this.addCommand({
			id: "open-hub",
			name: "Abrir Game Vault Hub",
			callback: () => {
				void this.activateHubView();
			},
		});

		this.addCommand({
			id: "add-game",
			name: "Adicionar novo jogo",
			callback: async () => {
				const view = await this.activateHubView();
				view?.triggerAddModal();
			},
		});

		this.addSettingTab(new GameVaultSettingTab(this.app, this));

		// Register reactive Vault & MetadataCache listeners after workspace is ready
		this.app.workspace.onLayoutReady(() => {
			this.registerEvent(
				this.app.metadataCache.on("changed", () => {
					this.scheduleRefreshAllViews();
				})
			);
			this.registerEvent(
				this.app.metadataCache.on("resolved", () => {
					this.scheduleRefreshAllViews();
				})
			);
			this.registerEvent(
				this.app.vault.on("create", () => {
					this.scheduleRefreshAllViews();
				})
			);
			this.registerEvent(
				this.app.vault.on("delete", () => {
					this.scheduleRefreshAllViews();
				})
			);
			this.registerEvent(
				this.app.vault.on("rename", () => {
					this.scheduleRefreshAllViews();
				})
			);
			this.refreshAllViews();
		});
	}

	onunload(): void {
		// Seguindo as diretrizes oficiais do Obsidian: não chamamos detachLeavesOfType aqui
		// para preservar o layout das abas do usuário durante recargas e atualizações.
	}

	async loadSettings(): Promise<void> {
		const loaded = await this.loadData();
		this.settings = normalizeSettings(loaded);
	}

	async saveSettings(): Promise<void> {
		this.settings = normalizeSettings(this.settings);
		await this.saveData(this.settings);
		this.refreshAllViews();
	}

	openSettings(): void {
		const settingManager = (
			this.app as unknown as {
				setting?: { open?: () => void; openTabById?: (id: string) => void };
			}
		).setting;
		settingManager?.open?.();
		settingManager?.openTabById?.(this.manifest.id);
	}

	getVaultFolderPaths(): string[] {
		const folders = new Set<string>();
		for (const f of this.app.vault.getAllLoadedFiles()) {
			if (f instanceof TFolder && f.path && f.path !== "/" && !f.path.startsWith(".")) {
				folders.add(f.path);
			}
		}
		return Array.from(folders).sort((a, b) => a.localeCompare(b, "pt-BR"));
	}

	refreshAllViews(): void {
		const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_GAME_HUB);
		for (const leaf of leaves) {
			if (leaf.view instanceof GameHubView) {
				leaf.view.refresh();
			}
		}
	}

	async activateHubView(): Promise<GameHubView | null> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_GAME_HUB)[0];
		if (!leaf) {
			leaf = workspace.getLeaf("tab");
			await leaf.setViewState({
				type: VIEW_TYPE_GAME_HUB,
				active: true,
			});
		}
		workspace.revealLeaf(leaf);
		return leaf.view instanceof GameHubView ? leaf.view : null;
	}
}

