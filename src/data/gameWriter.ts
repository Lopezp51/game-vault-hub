import { App, TFile, normalizePath, requestUrl } from "obsidian";
import type {
	CuratedListDraft,
	CuratedListRecord,
	GameEditableFields,
	GameRecord,
	GameVaultSettings,
} from "../types/game";
import {
	buildCuratedListMarkdown,
	computeCollectionSyncDiff,
	getGameLinkStem,
	isGameInCuratedList,
	normalizeCuratedListItems,
	parseCuratedListMarkdown,
	resolveCuratedListFilePath,
} from "./curatedLists";
import { normalizeGameLinkKey } from "./franchiseAndDlc";
import { bi } from "../i18n";
import {
	applyEditableFieldsToFrontmatter,
	buildNewGameMarkdown,
	resolveGameTargetFolder,
	resolveUniqueMediaPath,
	sanitizeFileName,
	slugifyFileName,
} from "./frontmatterNormalizer";
import {
	buildGallerySlug,
	detectLocalAssetExtension,
	isExternalUrl,
	parseMediaEntry,
	stripFileExtension,
} from "./gameMedia";
import {
	appendCanvasLinkToMarkdown,
	appendDiaryEntryToMarkdown,
	buildInitialGameCanvasJson,
	insertTemplateSection,
	resolveGameCanvasPath,
	type DiaryEntryInput,
	type NotebookTemplateId,
} from "./gameNotebook";

export interface SaveLocalAssetOptions {
	kind: "manual" | "screenshot" | "video";
	title: string;
	noteFilePath?: string;
	originalFileName?: string;
	mimeType?: string;
}

export interface DownloadMediaOptions {
	noteFilePath?: string;
	usedByOtherNotes?: Iterable<string>;
	avoidOverwriteExisting?: boolean;
}

function detectExtension(url: string, contentType?: string): string {
	const ct = (contentType ?? "").toLowerCase();
	if (ct.includes("png")) return "png";
	if (ct.includes("webp")) return "webp";
	if (ct.includes("jpeg") || ct.includes("jpg")) return "jpg";
	const urlClean = url.split("?")[0].toLowerCase();
	if (urlClean.endsWith(".png")) return "png";
	if (urlClean.endsWith(".webp")) return "webp";
	if (urlClean.endsWith(".jpeg")) return "jpg";
	if (urlClean.endsWith(".jpg")) return "jpg";
	return "png";
}

export class GameWriterService {
	private app: App;
	private getSettings: () => GameVaultSettings;

	constructor(app: App, getSettings: () => GameVaultSettings) {
		this.app = app;
		this.getSettings = getSettings;
	}

	async ensureFolderExists(folderPath: string): Promise<void> {
		const normalized = normalizePath(folderPath);
		if (!normalized || normalized === ".") return;
		const segments = normalized.split("/");
		let current = "";
		for (const seg of segments) {
			current = current ? `${current}/${seg}` : seg;
			const exists = await this.app.vault.adapter.exists(current);
			if (!exists) {
				try {
					await this.app.vault.createFolder(current);
				} catch {
					// Ignore race condition if folder was just created
				}
			}
		}
	}

	async downloadImageToVault(
		imageUrl: string,
		title: string,
		kind: "cover" | "hero",
		options?: DownloadMediaOptions
	): Promise<string> {
		const settings = this.getSettings();
		const targetFolder = normalizePath(
			kind === "hero" ? settings.heroesFolder : settings.coversFolder
		);
		await this.ensureFolderExists(targetFolder);

		const response = await requestUrl({
			url: imageUrl,
			method: "GET",
		});

		if (response.status < 200 || response.status >= 300) {
			throw new Error(`Falha ao baixar imagem (HTTP ${response.status}).`);
		}

		const contentType =
			response.headers["content-type"] ?? response.headers["Content-Type"] ?? "";
		const ext = detectExtension(imageUrl, contentType);

		const blocked = new Set<string>(options?.usedByOtherNotes ?? []);
		let filePath = normalizePath(
			resolveUniqueMediaPath({
				targetFolder,
				title,
				noteFilePath: options?.noteFilePath,
				kind,
				ext,
				usedByOtherNotes: blocked,
			})
		);

		// For brand-new notes, also avoid overwriting any pre-existing unreferenced image on disk
		if (options?.avoidOverwriteExisting) {
			while (await this.app.vault.adapter.exists(filePath)) {
				blocked.add(filePath);
				filePath = normalizePath(
					resolveUniqueMediaPath({
						targetFolder,
						title,
						noteFilePath: options?.noteFilePath,
						kind,
						ext,
						usedByOtherNotes: blocked,
					})
				);
			}
		}

		const existing = this.app.vault.getAbstractFileByPath(filePath);
		if (existing instanceof TFile) {
			await this.app.vault.modifyBinary(existing, response.arrayBuffer);
		} else if (await this.app.vault.adapter.exists(filePath)) {
			await this.app.vault.adapter.writeBinary(filePath, response.arrayBuffer);
		} else {
			await this.app.vault.createBinary(filePath, response.arrayBuffer);
		}

		return filePath;
	}

	async resolveNewNotePath(fields: GameEditableFields): Promise<string> {
		const settings = this.getSettings();
		const folder = resolveGameTargetFolder(fields, settings);
		await this.ensureFolderExists(folder);

		const baseName = sanitizeFileName(fields.title);
		let filePath = normalizePath(`${folder}/${baseName}.md`);
		let counter = 2;
		while (await this.app.vault.adapter.exists(filePath)) {
			filePath = normalizePath(`${folder}/${baseName} (${counter}).md`);
			counter++;
		}
		return filePath;
	}

	async createGameNote(
		fields: GameEditableFields,
		description?: string,
		preResolvedPath?: string
	): Promise<TFile> {
		const filePath = preResolvedPath
			? normalizePath(preResolvedPath)
			: await this.resolveNewNotePath(fields);
		const content = buildNewGameMarkdown(fields, description);
		return await this.app.vault.create(filePath, content);
	}

	async updateGame(
		filePath: string,
		fields: Partial<GameEditableFields>
	): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) {
			throw new Error(bi(`Nota não encontrada: ${filePath}`, `Note not found: ${filePath}`));
		}
		await this.app.fileManager.processFrontMatter(file, (fm) => {
			applyEditableFieldsToFrontmatter(fm as Record<string, unknown>, fields);
		});
	}

	async trashGame(filePath: string): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) {
			throw new Error(bi(`Nota não encontrada: ${filePath}`, `Note not found: ${filePath}`));
		}
		await this.app.fileManager.trashFile(file);
	}

	async saveLocalAssetToVault(
		buffer: ArrayBuffer,
		options: SaveLocalAssetOptions
	): Promise<string> {
		const settings = this.getSettings();
		const ext = detectLocalAssetExtension(
			options.kind,
			options.originalFileName,
			options.mimeType
		);
		const gameSlug = buildGallerySlug(options.title, options.noteFilePath);

		let targetFolder: string;
		let baseName: string;

		if (options.kind === "manual") {
			targetFolder = normalizePath(settings.manualsFolder || "assets/manuals");
			const origStem = stripFileExtension(options.originalFileName);
			const origSlug = origStem ? slugifyFileName(origStem) : "";
			baseName =
				origSlug && origSlug !== "game-cover" && origSlug.includes(gameSlug)
					? origSlug
					: `${gameSlug}-manual`;
		} else {
			const galleryRoot = normalizePath(settings.galleryFolder || "assets/gallery");
			targetFolder = normalizePath(`${galleryRoot}/${gameSlug}`);
			const origStem = stripFileExtension(options.originalFileName);
			const rawSlug = origStem ? slugifyFileName(origStem) : "";
			const stamp = new Date()
				.toISOString()
				.replace(/[-:T]/g, "")
				.slice(0, 14);
			const prefix = options.kind === "video" ? "clip" : "shot";
			baseName =
				rawSlug && rawSlug !== "game-cover" && rawSlug !== "image"
					? `${stamp}-${rawSlug.slice(0, 48)}`
					: `${stamp}-${prefix}`;
		}

		await this.ensureFolderExists(targetFolder);

		let filePath = normalizePath(`${targetFolder}/${baseName}.${ext}`);
		let counter = 2;
		while (await this.app.vault.adapter.exists(filePath)) {
			filePath = normalizePath(`${targetFolder}/${baseName}-${counter}.${ext}`);
			counter += 1;
		}

		await this.app.vault.createBinary(filePath, buffer);
		return filePath;
	}

	async openVaultFileInTab(mediaRef: string, sourcePath: string): Promise<boolean> {
		const parsed = parseMediaEntry(mediaRef);
		if (!parsed.src) return false;

		if (isExternalUrl(parsed.src)) {
			window.open(parsed.src, "_blank", "noopener,noreferrer");
			return true;
		}

		const wikiMatch = parsed.src.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
		let file: TFile | null = null;
		if (wikiMatch) {
			const dest = this.app.metadataCache.getFirstLinkpathDest(wikiMatch[1], sourcePath);
			if (dest instanceof TFile) file = dest;
		} else {
			const normalized = normalizePath(parsed.src);
			const direct = this.app.vault.getAbstractFileByPath(normalized);
			if (direct instanceof TFile) {
				file = direct;
			} else {
				const dest = this.app.metadataCache.getFirstLinkpathDest(normalized, sourcePath);
				if (dest instanceof TFile) file = dest;
			}
		}

		if (!file) return false;
		const leaf = this.app.workspace.getLeaf("tab");
		await leaf.openFile(file);
		return true;
	}

	async openGameNote(filePath: string, newTab = true): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) return;
		const leaf = this.app.workspace.getLeaf(newTab ? "tab" : false);
		await leaf.openFile(file);
	}

	async saveWrappedNote(filePath: string, content: string, openAfter = true): Promise<TFile> {
		const normalized = normalizePath(filePath);
		const lastSlash = normalized.lastIndexOf("/");
		if (lastSlash > 0) {
			await this.ensureFolderExists(normalized.slice(0, lastSlash));
		}

		const existing = this.app.vault.getAbstractFileByPath(normalized);
		let file: TFile;
		if (existing instanceof TFile) {
			await this.app.vault.modify(existing, content);
			file = existing;
		} else {
			file = await this.app.vault.create(normalized, content);
		}

		if (openAfter) {
			const leaf = this.app.workspace.getLeaf("tab");
			await leaf.openFile(file);
		}
		return file;
	}

	async readGameNoteContent(filePath: string): Promise<string> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) return "";
		return await this.app.vault.cachedRead(file);
	}

	async appendDiaryEntry(
		filePath: string,
		entry: DiaryEntryInput,
		updateLastSession: boolean,
		currentLastSession?: string
	): Promise<string> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) {
			throw new Error(bi(`Nota não encontrada: ${filePath}`, `Note not found: ${filePath}`));
		}
		const updated = await this.app.vault.process(file, (content) =>
			appendDiaryEntryToMarkdown(content, entry)
		);
		if (
			updateLastSession &&
			entry.date &&
			(!currentLastSession || entry.date >= currentLastSession)
		) {
			await this.updateGame(filePath, { ultimaSessao: entry.date });
			return await this.app.vault.cachedRead(file);
		}
		return updated;
	}

	async insertNotebookTemplate(
		filePath: string,
		templateId: NotebookTemplateId
	): Promise<{ content: string; inserted: boolean; heading: string }> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) {
			throw new Error(bi(`Nota não encontrada: ${filePath}`, `Note not found: ${filePath}`));
		}
		let inserted = false;
		let heading = "";
		const updated = await this.app.vault.process(file, (content) => {
			const res = insertTemplateSection(content, templateId);
			inserted = res.inserted;
			heading = res.heading;
			return res.content;
		});
		return { content: updated, inserted, heading };
	}

	async createGameCanvas(
		gameFilePath: string,
		gameTitle: string
	): Promise<{ canvasPath: string; content: string; created: boolean }> {
		const gameFile = this.app.vault.getAbstractFileByPath(gameFilePath);
		if (!(gameFile instanceof TFile)) {
			throw new Error(bi(`Nota não encontrada: ${gameFilePath}`, `Note not found: ${gameFilePath}`));
		}
		const canvasPath = normalizePath(resolveGameCanvasPath(gameFilePath, gameTitle));
		let canvasFile = this.app.vault.getAbstractFileByPath(canvasPath);
		let created = false;

		if (!(canvasFile instanceof TFile)) {
			const lastSlash = canvasPath.lastIndexOf("/");
			if (lastSlash > 0) {
				await this.ensureFolderExists(canvasPath.slice(0, lastSlash));
			}
			canvasFile = await this.app.vault.create(
				canvasPath,
				buildInitialGameCanvasJson(gameTitle)
			);
			created = true;
		}

		const updatedNote = await this.app.vault.process(gameFile, (content) =>
			appendCanvasLinkToMarkdown(content, canvasPath, gameTitle)
		);

		if (canvasFile instanceof TFile) {
			const leaf = this.app.workspace.getLeaf("tab");
			await leaf.openFile(canvasFile);
		}

		return { canvasPath, content: updatedNote, created };
	}

	async loadAllCuratedLists(): Promise<CuratedListRecord[]> {
		const settings = this.getSettings();
		const listsFolder = normalizePath(settings.listsFolder?.trim() || "Listas");
		const files = this.app.vault.getMarkdownFiles();
		const lists: CuratedListRecord[] = [];

		for (const file of files) {
			const cache = this.app.metadataCache.getFileCache(file);
			const fm = cache?.frontmatter as Record<string, unknown> | undefined;
			const typeVal = typeof fm?.type === "string" ? fm.type.trim().toLowerCase() : "";
			const inListsFolder =
				listsFolder.length > 0 &&
				(file.path === listsFolder || file.path.startsWith(listsFolder + "/"));

			if (typeVal !== "lista" && !(inListsFolder && (!typeVal || typeVal === "lista"))) {
				continue;
			}

			try {
				const raw = await this.app.vault.cachedRead(file);
				const parsed = parseCuratedListMarkdown(raw, {
					filePath: file.path,
					fileName: file.name,
					mtime: file.stat.mtime,
					frontmatter: fm,
				});
				if (parsed) lists.push(parsed);
			} catch {
				// Ignore unreadable list files gracefully
			}
		}

		lists.sort((a, b) => {
			if (a.destaque !== b.destaque) return a.destaque ? -1 : 1;
			if (a.updatedAt !== b.updatedAt) return b.updatedAt.localeCompare(a.updatedAt);
			return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
		});

		return lists;
	}

	async saveCuratedList(
		draft: CuratedListDraft,
		allGames: GameRecord[],
		existingFilePath?: string | null
	): Promise<CuratedListRecord> {
		const settings = this.getSettings();
		const cleanTitle = draft.title.trim() || "Nova Lista";
		const normalizedDraft: CuratedListDraft = {
			title: cleanTitle,
			descricao: draft.descricao.trim(),
			ranked: Boolean(draft.ranked),
			icone: (draft.icone || (draft.ranked ? "🏆" : "📚")).trim(),
			destaque: Boolean(draft.destaque),
			items: normalizeCuratedListItems(draft.items),
		};

		let previousRecord: CuratedListRecord | null = null;
		let targetFile: TFile | null = null;

		if (existingFilePath) {
			const existing = this.app.vault.getAbstractFileByPath(existingFilePath);
			if (existing instanceof TFile) {
				targetFile = existing;
				const oldRaw = await this.app.vault.cachedRead(existing);
				const cache = this.app.metadataCache.getFileCache(existing);
				previousRecord = parseCuratedListMarkdown(oldRaw, {
					filePath: existing.path,
					fileName: existing.name,
					mtime: existing.stat.mtime,
					frontmatter: cache?.frontmatter as Record<string, unknown> | undefined,
				});
			}
		}

		const desiredPath = normalizePath(
			resolveCuratedListFilePath(settings.listsFolder || "Listas", cleanTitle)
		);
		const markdown = buildCuratedListMarkdown(normalizedDraft);

		if (targetFile) {
			if (targetFile.path !== desiredPath) {
				const collision = this.app.vault.getAbstractFileByPath(desiredPath);
				if (!collision) {
					const lastSlash = desiredPath.lastIndexOf("/");
					if (lastSlash > 0) {
						await this.ensureFolderExists(desiredPath.slice(0, lastSlash));
					}
					await this.app.fileManager.renameFile(targetFile, desiredPath);
				}
			}
			await this.app.vault.modify(targetFile, markdown);
		} else {
			let finalPath = desiredPath;
			const lastSlash = finalPath.lastIndexOf("/");
			if (lastSlash > 0) {
				await this.ensureFolderExists(finalPath.slice(0, lastSlash));
			}
			let counter = 2;
			while (this.app.vault.getAbstractFileByPath(finalPath)) {
				finalPath = desiredPath.replace(/\.md$/i, ` (${counter}).md`);
				counter += 1;
			}
			targetFile = await this.app.vault.create(finalPath, markdown);
		}

		// Sync `colecoes` ONLY on games whose membership changed (or if list was renamed)
		const diff = computeCollectionSyncDiff(
			previousRecord?.title ?? null,
			cleanTitle,
			previousRecord?.items ?? [],
			normalizedDraft.items,
			allGames
		);
		for (const upd of diff) {
			await this.updateGame(upd.filePath, { colecoes: upd.colecoes });
		}

		const saved = parseCuratedListMarkdown(markdown, {
			filePath: targetFile.path,
			fileName: targetFile.name,
			mtime: targetFile.stat.mtime,
		});
		return (
			saved ?? {
				...normalizedDraft,
				filePath: targetFile.path,
				fileName: targetFile.name,
				updatedAt: "",
				mtime: targetFile.stat.mtime,
			}
		);
	}

	async toggleGameInCuratedList(
		listFilePath: string,
		game: GameRecord,
		allGames: GameRecord[]
	): Promise<{ list: CuratedListRecord; included: boolean }> {
		const file = this.app.vault.getAbstractFileByPath(listFilePath);
		if (!(file instanceof TFile)) {
			throw new Error(bi(`Lista não encontrada: ${listFilePath}`, `List not found: ${listFilePath}`));
		}
		const raw = await this.app.vault.cachedRead(file);
		const cache = this.app.metadataCache.getFileCache(file);
		const parsed = parseCuratedListMarkdown(raw, {
			filePath: file.path,
			fileName: file.name,
			mtime: file.stat.mtime,
			frontmatter: cache?.frontmatter as Record<string, unknown> | undefined,
		});
		if (!parsed) {
			throw new Error(
				bi(
					"Não foi possível ler os dados desta lista.",
					"Could not read data from this list."
				)
			);
		}

		const currentlyIn = isGameInCuratedList(parsed, game);
		const stemKey = normalizeGameLinkKey(game.fileName);
		const titleKey = normalizeGameLinkKey(game.title);

		const nextItems = currentlyIn
			? parsed.items.filter((item) => {
					const k = normalizeGameLinkKey(item.linkTarget);
					return k !== stemKey && k !== titleKey;
				})
			: [...parsed.items, { linkTarget: getGameLinkStem(game), note: "" }];

		const saved = await this.saveCuratedList(
			{
				title: parsed.title,
				descricao: parsed.descricao,
				ranked: parsed.ranked,
				icone: parsed.icone,
				destaque: parsed.destaque,
				items: nextItems,
			},
			allGames,
			file.path
		);

		return { list: saved, included: !currentlyIn };
	}

	async trashCuratedList(listFilePath: string, allGames: GameRecord[]): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(listFilePath);
		if (!(file instanceof TFile)) return;

		const raw = await this.app.vault.cachedRead(file);
		const cache = this.app.metadataCache.getFileCache(file);
		const parsed = parseCuratedListMarkdown(raw, {
			filePath: file.path,
			fileName: file.name,
			mtime: file.stat.mtime,
			frontmatter: cache?.frontmatter as Record<string, unknown> | undefined,
		});

		if (parsed) {
			const diff = computeCollectionSyncDiff(
				parsed.title,
				parsed.title,
				parsed.items,
				[],
				allGames
			);
			for (const upd of diff) {
				await this.updateGame(upd.filePath, { colecoes: upd.colecoes });
			}
		}

		await this.app.vault.trash(file, true);
	}
}

