import { Notice, Plugin, TFolder, debounce, getLanguage, moment } from "obsidian";
import type { GameVaultSettings } from "./types/game";
import { DEFAULT_SETTINGS } from "./types/game";
import { normalizeSettings } from "./data/settingsHelpers";
import { configureI18n, t } from "./i18n";
import { GameIndexService } from "./data/vaultIndex";
import { GameWriterService } from "./data/gameWriter";
import { SteamSyncService } from "./data/steamSyncService";
import { GameHubView, VIEW_TYPE_GAME_HUB } from "./ui/GameHubView";
import { GameVaultSettingTab } from "./settings/SettingsTab";

export default class GameVaultHubPlugin extends Plugin {
	settings: GameVaultSettings = { ...DEFAULT_SETTINGS };
	indexService!: GameIndexService;
	writerService!: GameWriterService;
	steamSyncService!: SteamSyncService;
	scheduleRefreshAllViews!: () => void;

	async onload(): Promise<void> {
		await this.loadSettings();
		this.syncI18n();

		this.indexService = new GameIndexService(this.app, () => this.settings);
		this.writerService = new GameWriterService(this.app, () => this.settings);
		this.steamSyncService = new SteamSyncService(this);

		this.scheduleRefreshAllViews = debounce(
			() => {
				this.refreshAllViews();
			},
			200,
			true
		);

		this.registerView(VIEW_TYPE_GAME_HUB, (leaf) => new GameHubView(leaf, this));

		const ribbonEl = this.addRibbonIcon("gamepad-2", t("cmd.openHub"), () => {
			void this.activateHubView();
		});
		ribbonEl.addClass("gvh-ribbon-icon");

		this.addCommand({
			id: "open-hub",
			name: t("cmd.openHub"),
			callback: () => {
				void this.activateHubView();
			},
		});

		this.addCommand({
			id: "add-game",
			name: t("cmd.addGame"),
			callback: async () => {
				const view = await this.activateHubView();
				view?.triggerAddModal();
			},
		});

		this.addCommand({
			id: "sync-steam",
			name: t("cmd.syncSteam"),
			callback: () => {
				void this.runQuickSteamSyncWithNotice();
			},
		});

		this.addCommand({
			id: "open-quick-triage",
			name: t("cmd.openTriage"),
			callback: async () => {
				const view = await this.activateHubView();
				view?.triggerTriageModal();
			},
		});

		this.addCommand({
			id: "open-annual-wrapped",
			name: t("cmd.openWrapped"),
			callback: async () => {
				const view = await this.activateHubView();
				view?.triggerWrappedModal();
			},
		});

		this.addCommand({
			id: "open-curated-lists",
			name: t("cmd.openLists"),
			callback: async () => {
				const view = await this.activateHubView();
				view?.triggerListsTab();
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

	getObsidianLanguage(): string {
		try {
			if (typeof getLanguage === "function") {
				const lang = getLanguage();
				if (lang) return lang;
			}
		} catch {
			// Fallback below
		}
		try {
			const m = moment?.locale?.();
			if (m) return m;
		} catch {
			// Fallback below
		}
		try {
			const stored = window?.localStorage?.getItem("language");
			if (stored) return stored;
		} catch {
			// Fallback below
		}
		return "en";
	}

	syncI18n(): void {
		configureI18n(this.settings.language, this.settings.currency, this.getObsidianLanguage());
	}

	async loadSettings(): Promise<void> {
		const loaded = await this.loadData();
		this.settings = normalizeSettings(loaded);
		this.syncI18n();
	}

	async saveSettings(): Promise<void> {
		this.settings = normalizeSettings(this.settings);
		this.syncI18n();
		await this.saveData(this.settings);
		this.refreshAllViews();
	}

	async runQuickSteamSyncWithNotice(): Promise<void> {
		if (!this.steamSyncService.isConfigured()) {
			new Notice(t("notice.steamNotConfigured"), 5000);
			return;
		}
		new Notice(t("notice.steamSyncing"), 2500);
		try {
			const res = await this.steamSyncService.quickSyncLinkedGames();
			const parts: string[] = [];
			if (res.updatedCount > 0) {
				parts.push(t("notice.steamUpdatedCount", { count: res.updatedCount }));
			} else if (res.linkedTotal > 0) {
				parts.push(t("notice.steamUpToDateCount", { count: res.linkedTotal }));
			} else {
				parts.push(t("notice.steamNoLinked"));
			}
			if (res.autoMatchCount > 0) {
				parts.push(t("notice.steamAutoMatchHint", { count: res.autoMatchCount }));
			}
			new Notice(t("notice.steamSyncDone", { summary: parts.join(" · ") }), 5500);
		} catch (err) {
			new Notice(
				t("notice.steamSyncError", {
					error: err instanceof Error ? err.message : String(err),
				}),
				5500
			);
		}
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

