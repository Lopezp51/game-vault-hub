import type { GameEditableFields, GameRecord } from "../types/game";
import { CONSOLE_FAMILIES, normalizePlatformName } from "./consoles";

export type TriagePresetId =
	| "unassigned"
	| "missing-rating"
	| "missing-status"
	| "current-filter";

export type TriageMode = "flashcard" | "bulk";
export type BulkPlatformMode = "add" | "replace";

export interface TriagePresetCounts {
	unassigned: number;
	missingRating: number;
	missingStatus: number;
	currentFilter: number;
}

export interface BulkEditDraft {
	platforms: string[];
	platformMode: BulkPlatformMode;
	status: string | null; // null = do not change, "" = clear
	nota: number | "" | null; // null = do not change, "" = clear, number = set
	midiaJogo: string | null; // null = do not change, "" = clear
	favorito: boolean | null; // null = do not change
	platinado: boolean | null; // null = do not change
}

export interface TriageUndoItem {
	filePath: string;
	before: Partial<GameEditableFields>;
}

export interface TriageUndoEntry {
	id: string;
	label: string;
	items: TriageUndoItem[];
}

export interface PlannedGamePatch {
	filePath: string;
	title: string;
	before: Partial<GameEditableFields>;
	after: Partial<GameEditableFields>;
}

const DEFAULT_FALLBACK_QUICK_CONSOLES = [
	"PC",
	"PS5",
	"PS4",
	"PS2",
	"PS1",
	"Nintendo Switch",
	"SNES",
	"Wii",
	"Xbox 360",
];

function arraysEqual(a: string[], b: string[]): boolean {
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i += 1) {
		if (a[i] !== b[i]) return false;
	}
	return true;
}

export function isGameUnassigned(game: Pick<GameRecord, "plataformas">): boolean {
	return game.plataformas.length === 0;
}

export function computeTriagePresetCounts(
	allGames: GameRecord[],
	filteredGames: GameRecord[]
): TriagePresetCounts {
	let unassigned = 0;
	let missingRating = 0;
	let missingStatus = 0;

	for (const g of allGames) {
		if (g.plataformas.length === 0) unassigned += 1;
		if (g.nota === null) missingRating += 1;
		if (!g.status.trim()) missingStatus += 1;
	}

	return {
		unassigned,
		missingRating,
		missingStatus,
		currentFilter: filteredGames.length,
	};
}

export function buildTriageQueue(
	allGames: GameRecord[],
	filteredGames: GameRecord[],
	preset: TriagePresetId,
	search = "",
	skippedPaths?: Set<string>
): GameRecord[] {
	let source: GameRecord[];
	switch (preset) {
		case "unassigned":
			source = allGames.filter((g) => g.plataformas.length === 0);
			break;
		case "missing-rating":
			source = allGames.filter((g) => g.nota === null);
			break;
		case "missing-status":
			source = allGames.filter((g) => !g.status.trim());
			break;
		case "current-filter":
			source = filteredGames;
			break;
	}

	const term = search.trim().toLowerCase();
	const filtered = term
		? source.filter(
				(g) =>
					g.title.toLowerCase().includes(term) ||
					g.franquia.toLowerCase().includes(term) ||
					g.plataformas.some((p) => p.toLowerCase().includes(term)) ||
					g.decade.toLowerCase().includes(term) ||
					g.dev.some((d) => d.toLowerCase().includes(term))
			)
		: [...source];

	filtered.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));

	if (skippedPaths && skippedPaths.size > 0) {
		const active: GameRecord[] = [];
		const skipped: GameRecord[] = [];
		for (const g of filtered) {
			if (skippedPaths.has(g.filePath)) skipped.push(g);
			else active.push(g);
		}
		return [...active, ...skipped];
	}

	return filtered;
}

/**
 * Returns the user's most-used consoles across their vault (up to `limit`),
 * padded with sensible defaults if the vault is still small.
 */
export function computeTopQuickConsoles(allGames: GameRecord[], limit = 9): string[] {
	const counts = new Map<string, number>();
	for (const game of allGames) {
		for (const raw of game.plataformas) {
			const canonical = normalizePlatformName(raw);
			if (!canonical) continue;
			// Skip storefront-only tags like Steam when suggesting primary hardware consoles
			if (canonical === "Steam" || canonical === "Epic") continue;
			counts.set(canonical, (counts.get(canonical) ?? 0) + 1);
		}
	}

	const ranked = Array.from(counts.entries())
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"))
		.map(([name]) => name);

	const out: string[] = [];
	const seen = new Set<string>();
	for (const name of [...ranked, ...DEFAULT_FALLBACK_QUICK_CONSOLES]) {
		if (seen.has(name)) continue;
		seen.add(name);
		out.push(name);
		if (out.length >= limit) break;
	}
	return out;
}

export function getSelectableConsoleFamilies() {
	return CONSOLE_FAMILIES.filter((f) => f.id !== "all" && f.id !== "unassigned");
}

export function buildPlatformPatch(
	currentPlatforms: string[],
	selectedConsoles: string[],
	mode: BulkPlatformMode
): string[] {
	const normalizedSelected: string[] = [];
	const seenSelected = new Set<string>();
	for (const raw of selectedConsoles) {
		const c = normalizePlatformName(raw);
		if (c && !seenSelected.has(c)) {
			seenSelected.add(c);
			normalizedSelected.push(c);
		}
	}

	if (mode === "replace") {
		return normalizedSelected;
	}

	const out: string[] = [];
	const seen = new Set<string>();
	for (const raw of [...currentPlatforms, ...normalizedSelected]) {
		const c = normalizePlatformName(raw);
		if (c && !seen.has(c)) {
			seen.add(c);
			out.push(c);
		}
	}
	return out;
}

export function createEmptyBulkDraft(): BulkEditDraft {
	return {
		platforms: [],
		platformMode: "add",
		status: null,
		nota: null,
		midiaJogo: null,
		favorito: null,
		platinado: null,
	};
}

export function hasBulkDraftChanges(draft: BulkEditDraft): boolean {
	return (
		draft.platforms.length > 0 ||
		draft.status !== null ||
		draft.nota !== null ||
		draft.midiaJogo !== null ||
		draft.favorito !== null ||
		draft.platinado !== null
	);
}

/**
 * Computes minimal per-game frontmatter patches (plus exact `before` snapshots for Undo)
 * for a Bulk Edit operation. Untouched fields are never included.
 */
export function computeBulkUpdatePlan(
	selectedGames: GameRecord[],
	draft: BulkEditDraft
): PlannedGamePatch[] {
	if (!hasBulkDraftChanges(draft)) return [];

	const plan: PlannedGamePatch[] = [];

	for (const game of selectedGames) {
		const before: Partial<GameEditableFields> = {};
		const after: Partial<GameEditableFields> = {};

		if (draft.platforms.length > 0) {
			const nextPlatforms = buildPlatformPatch(
				game.plataformas,
				draft.platforms,
				draft.platformMode
			);
			if (!arraysEqual(game.plataformas, nextPlatforms)) {
				before.plataformas = [...game.plataformas];
				after.plataformas = nextPlatforms;
			}
		}

		if (draft.status !== null && game.status !== draft.status) {
			before.status = game.status;
			after.status = draft.status;
		}

		if (draft.nota !== null) {
			const nextNota = draft.nota === "" ? null : draft.nota;
			if (game.nota !== nextNota) {
				before.nota = game.nota;
				after.nota = nextNota;
			}
		}

		if (draft.midiaJogo !== null && game.midiaJogo !== draft.midiaJogo) {
			before.midiaJogo = game.midiaJogo;
			after.midiaJogo = draft.midiaJogo;
		}

		if (draft.favorito !== null && game.favorito !== draft.favorito) {
			before.favorito = game.favorito;
			after.favorito = draft.favorito;
		}

		if (draft.platinado !== null && game.platinado !== draft.platinado) {
			before.platinado = game.platinado;
			after.platinado = draft.platinado;
		}

		if (Object.keys(after).length > 0) {
			plan.push({
				filePath: game.filePath,
				title: game.title,
				before,
				after,
			});
		}
	}

	return plan;
}

export function describeBulkDraft(draft: BulkEditDraft, count: number): string {
	const parts: string[] = [];
	if (draft.platforms.length > 0) {
		parts.push(draft.platforms.join(" + "));
	}
	if (draft.status !== null) {
		parts.push(draft.status || "Sem status");
	}
	if (draft.nota !== null) {
		parts.push(draft.nota === "" ? "Limpar nota" : `★ ${draft.nota}`);
	}
	if (draft.midiaJogo !== null) {
		parts.push(draft.midiaJogo ? `Mídia ${draft.midiaJogo}` : "Sem mídia");
	}
	if (draft.favorito !== null) {
		parts.push(draft.favorito ? "Favorito" : "Remover favorito");
	}
	if (draft.platinado !== null) {
		parts.push(draft.platinado ? "Platinado" : "Remover platina");
	}
	const target = count === 1 ? "1 jogo" : `${count} jogos`;
	return `${target} → ${parts.join(" · ")}`;
}
