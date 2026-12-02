import { App, TFile, normalizePath } from "obsidian";
import type { GameRecord, GameVaultSettings } from "../types/game";
import { normalizeFrontmatterToGame } from "./frontmatterNormalizer";

export class GameIndexService {
	private app: App;
	private getSettings: () => GameVaultSettings;

	constructor(app: App, getSettings: () => GameVaultSettings) {
		this.app = app;
		this.getSettings = getSettings;
	}

	resolveMediaUrl(mediaRef: string, sourcePath: string): string | null {
		const trimmed = mediaRef.trim();
		if (!trimmed) return null;
		if (/^https?:\/\//i.test(trimmed)) return trimmed;

		// Handle [[wikilink]] syntax
		const wikiMatch = trimmed.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
		if (wikiMatch) {
			const dest = this.app.metadataCache.getFirstLinkpathDest(wikiMatch[1], sourcePath);
			if (dest instanceof TFile) {
				return this.app.vault.adapter.getResourcePath(dest.path);
			}
			return null;
		}

		const normalized = normalizePath(trimmed);
		const abstractFile = this.app.vault.getAbstractFileByPath(normalized);
		if (abstractFile instanceof TFile) {
			return this.app.vault.adapter.getResourcePath(abstractFile.path);
		}

		// Fallback: try linkpath lookup in case file is nested elsewhere
		const dest = this.app.metadataCache.getFirstLinkpathDest(normalized, sourcePath);
		if (dest instanceof TFile) {
			return this.app.vault.adapter.getResourcePath(dest.path);
		}

		return null;
	}

	private isGameFile(file: TFile, fm: Record<string, unknown> | undefined): boolean {
		if (!fm) return false;
		const settings = this.getSettings();
		const typeVal = typeof fm.type === "string" ? fm.type.trim().toLowerCase() : "";

		if (settings.indexAllTypeJogo && typeVal === "jogo") {
			return true;
		}

		const gamesFolder = normalizePath(settings.gamesFolder.trim());
		if (gamesFolder && (file.path.startsWith(gamesFolder + "/") || file.path === gamesFolder)) {
			// Inside configured games folder: accept if type is jogo or has game-like fields
			if (!typeVal || typeVal === "jogo" || fm.title || fm.plataforma || fm.status) {
				return true;
			}
		}

		return false;
	}

	getAllGames(): GameRecord[] {
		const files = this.app.vault.getMarkdownFiles();
		const games: GameRecord[] = [];

		for (const file of files) {
			const cache = this.app.metadataCache.getFileCache(file);
			const fm = cache?.frontmatter as Record<string, unknown> | undefined;
			if (!this.isGameFile(file, fm)) continue;

			const rawCover = typeof fm?.cover === "string" ? fm.cover : "";
			const rawHero = typeof fm?.hero === "string" ? fm.hero : "";

			const record = normalizeFrontmatterToGame(fm ?? {}, {
				filePath: file.path,
				fileName: file.name,
				mtime: file.stat.mtime,
				ctime: file.stat.ctime,
				coverUrl: this.resolveMediaUrl(rawCover, file.path),
				heroUrl: this.resolveMediaUrl(rawHero, file.path),
			});
			games.push(record);
		}

		return games;
	}

	getGameByPath(filePath: string): GameRecord | null {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) return null;
		const cache = this.app.metadataCache.getFileCache(file);
		const fm = cache?.frontmatter as Record<string, unknown> | undefined;
		if (!fm) return null;

		const rawCover = typeof fm.cover === "string" ? fm.cover : "";
		const rawHero = typeof fm.hero === "string" ? fm.hero : "";

		return normalizeFrontmatterToGame(fm, {
			filePath: file.path,
			fileName: file.name,
			mtime: file.stat.mtime,
			ctime: file.stat.ctime,
			coverUrl: this.resolveMediaUrl(rawCover, file.path),
			heroUrl: this.resolveMediaUrl(rawHero, file.path),
		});
	}
}

