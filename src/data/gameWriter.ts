import { App, TFile, normalizePath, requestUrl } from "obsidian";
import type { GameEditableFields, GameVaultSettings } from "../types/game";
import {
	applyEditableFieldsToFrontmatter,
	buildNewGameMarkdown,
	resolveGameTargetFolder,
	sanitizeFileName,
	slugifyFileName,
} from "./frontmatterNormalizer";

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
		kind: "cover" | "hero"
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
		const slug = slugifyFileName(title);
		const suffix = kind === "hero" ? "-hero" : "";
		const filePath = normalizePath(`${targetFolder}/${slug}${suffix}.${ext}`);

		await this.app.vault.adapter.writeBinary(filePath, response.arrayBuffer);
		return filePath;
	}

	async createGameNote(
		fields: GameEditableFields,
		description?: string
	): Promise<TFile> {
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

		const content = buildNewGameMarkdown(fields, description);
		return await this.app.vault.create(filePath, content);
	}

	async updateGame(
		filePath: string,
		fields: Partial<GameEditableFields>
	): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) {
			throw new Error(`Nota não encontrada: ${filePath}`);
		}
		await this.app.fileManager.processFrontMatter(file, (fm) => {
			applyEditableFieldsToFrontmatter(fm as Record<string, unknown>, fields);
		});
	}

	async trashGame(filePath: string): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) {
			throw new Error(`Nota não encontrada: ${filePath}`);
		}
		await this.app.fileManager.trashFile(file);
	}

	async openGameNote(filePath: string, newTab = true): Promise<void> {
		const file = this.app.vault.getAbstractFileByPath(filePath);
		if (!(file instanceof TFile)) return;
		const leaf = this.app.workspace.getLeaf(newTab ? "tab" : false);
		await leaf.openFile(file);
	}
}

