import { ItemView, MarkdownRenderer, WorkspaceLeaf } from "obsidian";
import React from "react";
import { createRoot, type Root } from "react-dom/client";
import type GameVaultHubPlugin from "../main";
import type { CuratedListDraft, GameEditableFields, GameRecord } from "../types/game";
import type { SaveLocalAssetOptions } from "../data/gameWriter";
import type { DiaryEntryInput, NotebookTemplateId } from "../data/gameNotebook";
import { GameHubApp } from "./GameHubApp";
import { I18nProvider } from "../i18n/react";

export const VIEW_TYPE_GAME_HUB = "game-vault-hub-view";

export class GameHubView extends ItemView {
	private plugin: GameVaultHubPlugin;
	private root: Root | null = null;
	private addTrigger = 0;
	private triageTrigger = 0;
	private wrappedTrigger = 0;
	private listsTrigger = 0;
	private renderRevision = 0;

	constructor(leaf: WorkspaceLeaf, plugin: GameVaultHubPlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return VIEW_TYPE_GAME_HUB;
	}

	getDisplayText(): string {
		return "Game Vault Hub";
	}

	getIcon(): string {
		return "gamepad-2";
	}

	async onOpen(): Promise<void> {
		this.contentEl.empty();
		this.contentEl.addClass("gvh-view-content");
		this.root = createRoot(this.contentEl);
		this.renderApp();
	}

	async onClose(): Promise<void> {
		if (this.root) {
			this.root.unmount();
			this.root = null;
		}
		this.contentEl.empty();
	}

	refresh(): void {
		this.renderApp();
	}

	triggerAddModal(): void {
		this.addTrigger += 1;
		this.renderApp();
	}

	triggerTriageModal(): void {
		this.triageTrigger += 1;
		this.renderApp();
	}

	triggerWrappedModal(): void {
		this.wrappedTrigger += 1;
		this.renderApp();
	}

	triggerListsTab(): void {
		this.listsTrigger += 1;
		this.renderApp();
	}

	private collectOtherGamesMediaPaths(excludeFilePath?: string): string[] {
		const used: string[] = [];
		for (const g of this.plugin.indexService.getAllGames()) {
			if (excludeFilePath && g.filePath === excludeFilePath) continue;
			if (g.cover) used.push(g.cover);
			if (g.hero) used.push(g.hero);
		}
		return used;
	}

	private renderApp(): void {
		if (!this.root) return;
		this.renderRevision += 1;
		const games = this.plugin.indexService.getAllGames();

		this.root.render(
			React.createElement(
				I18nProvider,
				{
					language: this.plugin.settings.language,
					currency: this.plugin.settings.currency,
					systemLanguage: this.plugin.getObsidianLanguage(),
				},
				React.createElement(GameHubApp, {
				games,
				settings: this.plugin.settings,
				externalAddTrigger: this.addTrigger,
				externalTriageTrigger: this.triageTrigger,
				externalWrappedTrigger: this.wrappedTrigger,
				externalListsTrigger: this.listsTrigger,
				listsRevision: this.renderRevision,
				onLoadCuratedLists: async () => {
					return await this.plugin.writerService.loadAllCuratedLists();
				},
				onSaveCuratedList: async (
					draft: CuratedListDraft,
					existingFilePath?: string | null
				) => {
					const all = this.plugin.indexService.getAllGames();
					const saved = await this.plugin.writerService.saveCuratedList(
						draft,
						all,
						existingFilePath
					);
					this.plugin.scheduleRefreshAllViews();
					return saved;
				},
				onToggleGameInList: async (listFilePath: string, game: GameRecord) => {
					const all = this.plugin.indexService.getAllGames();
					const res = await this.plugin.writerService.toggleGameInCuratedList(
						listFilePath,
						game,
						all
					);
					this.plugin.scheduleRefreshAllViews();
					return res;
				},
				onTrashCuratedList: async (filePath: string) => {
					const all = this.plugin.indexService.getAllGames();
					await this.plugin.writerService.trashCuratedList(filePath, all);
					this.plugin.scheduleRefreshAllViews();
				},
				onOpenListNote: (filePath: string) => {
					void this.plugin.writerService.openGameNote(filePath, true);
				},
				onSaveGame: async (filePath: string, fields: Partial<GameEditableFields>) => {
					await this.plugin.writerService.updateGame(filePath, fields);
					this.plugin.scheduleRefreshAllViews();
				},
				onBatchSaveGames: async (
					updates: Array<{ filePath: string; fields: Partial<GameEditableFields> }>
				) => {
					for (const item of updates) {
						await this.plugin.writerService.updateGame(item.filePath, item.fields);
					}
					this.plugin.scheduleRefreshAllViews();
				},
				onCreateGame: async (
					fields: GameEditableFields,
					coverDownloadUrl: string | null,
					description?: string
				) => {
					const finalFields: GameEditableFields = { ...fields };
					const targetNotePath =
						await this.plugin.writerService.resolveNewNotePath(finalFields);
					if (coverDownloadUrl) {
						const coverPath = await this.plugin.writerService.downloadImageToVault(
							coverDownloadUrl,
							finalFields.title,
							"cover",
							{
								noteFilePath: targetNotePath,
								usedByOtherNotes: this.collectOtherGamesMediaPaths(),
								avoidOverwriteExisting: true,
							}
						);
						finalFields.cover = coverPath;
					}
					await this.plugin.writerService.createGameNote(
						finalFields,
						description,
						targetNotePath
					);
					this.plugin.scheduleRefreshAllViews();
				},
				onDownloadMedia: async (
					filePath: string,
					url: string,
					title: string,
					kind: "cover" | "hero"
				) => {
					const savedPath = await this.plugin.writerService.downloadImageToVault(
						url,
						title,
						kind,
						{
							noteFilePath: filePath,
							usedByOtherNotes: this.collectOtherGamesMediaPaths(filePath),
							avoidOverwriteExisting: false,
						}
					);
					await this.plugin.writerService.updateGame(filePath, {
						[kind]: savedPath,
					});
					this.plugin.scheduleRefreshAllViews();
					return savedPath;
				},
				onOpenNote: (game: GameRecord) => {
					void this.plugin.writerService.openGameNote(game.filePath, true);
				},
				onTrashGame: async (filePath: string) => {
					await this.plugin.writerService.trashGame(filePath);
					this.plugin.scheduleRefreshAllViews();
				},
				onOpenSettings: () => {
					this.plugin.openSettings();
				},
				onQuickSteamSync: async () => {
					await this.plugin.runQuickSteamSyncWithNotice();
				},
				onSyncGameSteam: async (game: GameRecord, explicitAppId?: number | null) => {
					return await this.plugin.steamSyncService.syncSingleGame(game, explicitAppId);
				},
				resolveMediaUrl: (mediaRef: string, sourcePath: string) => {
					return this.plugin.indexService.resolveMediaUrl(mediaRef, sourcePath);
				},
				onSaveLocalAsset: async (buffer: ArrayBuffer, options: SaveLocalAssetOptions) => {
					return await this.plugin.writerService.saveLocalAssetToVault(buffer, options);
				},
				onOpenVaultFile: async (mediaRef: string, sourcePath: string) => {
					return await this.plugin.writerService.openVaultFileInTab(mediaRef, sourcePath);
				},
				onSaveWrappedNote: async (filePath: string, content: string) => {
					await this.plugin.writerService.saveWrappedNote(filePath, content, true);
				},
				onReadNoteContent: async (filePath: string) => {
					return await this.plugin.writerService.readGameNoteContent(filePath);
				},
				onAppendDiaryEntry: async (
					filePath: string,
					entry: DiaryEntryInput,
					updateLastSession: boolean,
					currentLastSession?: string
				) => {
					const updated = await this.plugin.writerService.appendDiaryEntry(
						filePath,
						entry,
						updateLastSession,
						currentLastSession
					);
					if (updateLastSession) {
						this.plugin.scheduleRefreshAllViews();
					}
					return updated;
				},
				onInsertNotebookTemplate: async (
					filePath: string,
					templateId: NotebookTemplateId
				) => {
					return await this.plugin.writerService.insertNotebookTemplate(filePath, templateId);
				},
				onCreateGameCanvas: async (gameFilePath: string, gameTitle: string) => {
					return await this.plugin.writerService.createGameCanvas(gameFilePath, gameTitle);
				},
				onRenderMarkdown: async (
					markdown: string,
					containerEl: HTMLElement,
					sourcePath: string
				) => {
					containerEl.empty();
					await MarkdownRenderer.render(this.app, markdown, containerEl, sourcePath, this);
				},
			})
			)
		);
	}
}

