import type {
	DlcFilterMode,
	GameEntryType,
	GameRecord,
} from "../types/game";

export const GAME_ENTRY_TYPE_OPTIONS: Array<{ value: GameEntryType; label: string }> = [
	{ value: "", label: "Jogo Principal" },
	{ value: "dlc", label: "DLC" },
	{ value: "expansao", label: "Expansão" },
	{ value: "episodio", label: "Episódio" },
];

export interface FranchiseSummary {
	name: string;
	games: GameRecord[];
	totalCount: number;
	finishedCount: number;
	playingCount: number;
	platinumCount: number;
	completionPercent: number;
	totalHours: number;
	averageRating: number | null;
	ratedCount: number;
	yearRange: { min: number; max: number } | null;
	dlcCount: number;
	backdropUrl: string | null;
}

export function isDlcEntry(
	game: Pick<GameRecord, "tipoEntrada" | "jogoBase">
): boolean {
	return Boolean(game.tipoEntrada) || game.jogoBase.trim().length > 0;
}

export function getEntryTypeLabel(tipoEntrada: GameEntryType | string): string {
	switch (tipoEntrada) {
		case "expansao":
			return "Expansão";
		case "episodio":
			return "Episódio";
		case "dlc":
			return "DLC";
		default:
			return "DLC";
	}
}

/**
 * Normalizes a wikilink (`[[Path/Note|Alias]]`), file path (`Jogos/2010s/Fallout 4 - PC.md`),
 * note stem, or title into a comparable lowercase key.
 */
export function normalizeGameLinkKey(ref: string): string {
	let s = String(ref ?? "").trim();
	if (!s) return "";
	const wiki = s.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
	if (wiki) s = wiki[1].trim();
	s = s.replace(/\\/g, "/");
	if (s.includes("/")) {
		s = s.split("/").pop() ?? s;
	}
	s = s.replace(/\.md$/i, "").trim();
	return s
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/\s+/g, " ");
}

export function formatBaseGameWikilink(game: Pick<GameRecord, "fileName" | "title">): string {
	const stem = game.fileName.replace(/\.md$/i, "").trim() || game.title.trim();
	return stem ? `[[${stem}]]` : "";
}

export function resolveBaseGame(
	dlc: Pick<GameRecord, "jogoBase" | "filePath">,
	allGames: GameRecord[]
): GameRecord | null {
	const targetKey = normalizeGameLinkKey(dlc.jogoBase);
	if (!targetKey) return null;

	// Pass 1: exact match on note stem (fileName without .md)
	for (const g of allGames) {
		if (g.filePath === dlc.filePath) continue;
		if (normalizeGameLinkKey(g.fileName) === targetKey) {
			return g;
		}
	}

	// Pass 2: exact match on title
	for (const g of allGames) {
		if (g.filePath === dlc.filePath) continue;
		if (normalizeGameLinkKey(g.title) === targetKey) {
			return g;
		}
	}

	return null;
}

export function getDlcsForBaseGame(
	baseGame: Pick<GameRecord, "filePath" | "fileName" | "title">,
	allGames: GameRecord[]
): GameRecord[] {
	const stemKey = normalizeGameLinkKey(baseGame.fileName);
	const titleKey = normalizeGameLinkKey(baseGame.title);
	if (!stemKey && !titleKey) return [];

	return allGames
		.filter((candidate) => {
			if (candidate.filePath === baseGame.filePath) return false;
			if (!candidate.jogoBase.trim()) return false;
			const refKey = normalizeGameLinkKey(candidate.jogoBase);
			return refKey === stemKey || (titleKey.length > 0 && refKey === titleKey);
		})
		.sort((a, b) => {
			const da = a.dataLancamento || "9999-99-99";
			const db = b.dataLancamento || "9999-99-99";
			if (da !== db) return da.localeCompare(db);
			return a.title.localeCompare(b.title, "pt-BR");
		});
}

export function matchesDlcVisibility(
	game: Pick<GameRecord, "tipoEntrada" | "jogoBase">,
	dlcFilter: DlcFilterMode,
	hideDlcsFromLibrary: boolean
): boolean {
	const isDlc = isDlcEntry(game);
	if (dlcFilter === "only") return isDlc;
	if (dlcFilter === "include") return true;
	// "default"
	return hideDlcsFromLibrary ? !isDlc : true;
}

export function computeFranchiseSummary(
	franchiseName: string,
	allGames: GameRecord[],
	excludeDlcs: boolean
): FranchiseSummary {
	const targetLower = franchiseName.trim().toLowerCase();
	const allInFranchise = allGames.filter(
		(g) => g.franquia.trim().toLowerCase() === targetLower
	);

	let dlcCount = 0;
	for (const g of allInFranchise) {
		if (isDlcEntry(g)) dlcCount += 1;
	}

	const games = (
		excludeDlcs ? allInFranchise.filter((g) => !isDlcEntry(g)) : [...allInFranchise]
	).sort((a, b) => {
		const da = a.dataLancamento || "9999-99-99";
		const db = b.dataLancamento || "9999-99-99";
		if (da !== db) return da.localeCompare(db);
		return a.title.localeCompare(b.title, "pt-BR");
	});

	let finishedCount = 0;
	let playingCount = 0;
	let platinumCount = 0;
	let totalHours = 0;
	let ratingSum = 0;
	let ratedCount = 0;
	let minYear: number | null = null;
	let maxYear: number | null = null;

	for (const g of games) {
		const st = g.status.trim().toLowerCase();
		if (st === "finalizado") finishedCount += 1;
		else if (st === "jogando" || st === "rejogando") playingCount += 1;
		if (g.platinado) platinumCount += 1;
		totalHours += g.tempoJogadoHoras || 0;
		if (g.nota !== null) {
			ratingSum += g.nota;
			ratedCount += 1;
		}
		if (g.releaseYear !== null) {
			if (minYear === null || g.releaseYear < minYear) minYear = g.releaseYear;
			if (maxYear === null || g.releaseYear > maxYear) maxYear = g.releaseYear;
		}
	}

	const heroCandidate =
		[...games]
			.sort((a, b) => (b.nota ?? -1) - (a.nota ?? -1) || b.tempoJogadoHoras - a.tempoJogadoHoras)
			.find((g) => g.heroUrl || g.coverUrl) ?? null;

	const totalCount = games.length;
	return {
		name: franchiseName.trim(),
		games,
		totalCount,
		finishedCount,
		playingCount,
		platinumCount,
		completionPercent: totalCount > 0 ? Math.round((finishedCount / totalCount) * 100) : 0,
		totalHours: Math.round(totalHours * 10) / 10,
		averageRating: ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 10) / 10 : null,
		ratedCount,
		yearRange: minYear !== null && maxYear !== null ? { min: minYear, max: maxYear } : null,
		dlcCount,
		backdropUrl: heroCandidate?.heroUrl ?? heroCandidate?.coverUrl ?? null,
	};
}
