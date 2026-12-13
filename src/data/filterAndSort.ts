import type { ConsoleFamilyId, FilterState, GameRecord } from "../types/game";
import { CONSOLE_FAMILIES, getFamilyDef, isLiveServiceGame } from "./consoles";
import { UNKNOWN_DECADE } from "./frontmatterNormalizer";
import { isAlmostPlatinumGame } from "./steamSync";
import { classifyEstimatedBucket, isShamePileGame } from "./collectionAnalytics";
import { matchesDlcVisibility } from "./franchiseAndDlc";

function normalizeSearchText(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

export function countActiveAdvancedFilters(filter: FilterState): number {
	let count = 0;
	if (filter.statuses.length > 0) count++;
	if (filter.genres.length > 0) count++;
	if (filter.modo) count++;
	if (filter.midia) count++;
	if (filter.onlyFavorites) count++;
	if (filter.onlyPlatinum) count++;
	if (filter.onlyAlmostPlatinum) count++;
	if (filter.onlyLiveService) count++;
	if (filter.onlyMissingCover) count++;
	if (filter.onlyMissingRating) count++;
	if (filter.onlyShortGames) count++;
	if (filter.onlyShamePile) count++;
	if (filter.estimatedBucket !== null) count++;
	if (filter.minRating !== null) count++;
	if (filter.dlcFilter !== "default") count++;
	if (filter.collection) count++;
	return count;
}

export function matchesNonConsoleFilters(
	game: GameRecord,
	filter: FilterState,
	hideDlcsFromLibrary = false
): boolean {
	if (!matchesDlcVisibility(game, filter.dlcFilter, hideDlcsFromLibrary)) {
		return false;
	}

	if (filter.decade && game.decade !== filter.decade) {
		return false;
	}

	if (filter.finishedYear !== null && game.finishedYear !== filter.finishedYear) {
		return false;
	}

	if (filter.statuses.length > 0) {
		const gameStatus = game.status || "__empty__";
		if (!filter.statuses.includes(gameStatus)) {
			return false;
		}
	}

	if (filter.genres.length > 0) {
		const lowerGameGenres = game.generos.map((g) => g.toLowerCase());
		const hasAny = filter.genres.some((g) => lowerGameGenres.includes(g.toLowerCase()));
		if (!hasAny) return false;
	}

	if (filter.modo && game.modo.toLowerCase() !== filter.modo.toLowerCase()) {
		return false;
	}

	if (filter.midia && game.midiaJogo.toLowerCase() !== filter.midia.toLowerCase()) {
		return false;
	}

	if (filter.franquia && game.franquia.toLowerCase() !== filter.franquia.toLowerCase()) {
		return false;
	}

	if (filter.dev) {
		const target = filter.dev.toLowerCase();
		if (!game.dev.some((d) => d.toLowerCase() === target)) return false;
	}

	if (filter.pub) {
		const target = filter.pub.toLowerCase();
		if (!game.pub.some((p) => p.toLowerCase() === target)) return false;
	}

	if (filter.tag) {
		const tagLower = filter.tag.toLowerCase();
		if (!game.tags.some((t) => t.toLowerCase() === tagLower)) {
			return false;
		}
	}

	if (filter.collection) {
		const collLower = filter.collection.trim().toLowerCase();
		if (!game.colecoes.some((c) => c.trim().toLowerCase() === collLower)) {
			return false;
		}
	}

	if (filter.onlyFavorites && !game.favorito) return false;
	if (filter.onlyPlatinum && !game.platinado) return false;
	if (filter.onlyAlmostPlatinum && !isAlmostPlatinumGame(game)) return false;
	if (filter.onlyLiveService && !isLiveServiceGame(game)) return false;
	if (filter.onlyMissingCover && Boolean(game.coverUrl || game.cover)) return false;
	if (filter.onlyMissingRating && game.nota !== null) return false;
	if (filter.onlyShortGames) {
		if (game.tempoEstimadoHoras === null || game.tempoEstimadoHoras <= 0 || game.tempoEstimadoHoras > 15) {
			return false;
		}
	}
	if (filter.onlyShamePile && !isShamePileGame(game)) return false;
	if (filter.estimatedBucket !== null) {
		if (classifyEstimatedBucket(game.tempoEstimadoHoras) !== filter.estimatedBucket) {
			return false;
		}
	}

	if (filter.minRating !== null) {
		if (game.nota === null || game.nota < filter.minRating) return false;
	}

	if (filter.search.trim()) {
		const query = normalizeSearchText(filter.search.trim());
		const haystack = normalizeSearchText(
			[
				game.title,
				game.franquia,
				game.plataformas.join(" "),
				game.generos.join(" "),
				game.dev.join(" "),
				game.pub.join(" "),
				game.status,
				game.modo,
				game.observacoes,
				game.tags.join(" "),
			].join(" ")
		);
		if (!haystack.includes(query)) return false;
	}

	return true;
}

export function matchesConsoleFilter(game: GameRecord, filter: FilterState): boolean {
	if (filter.family !== "all") {
		if (!game.consoleFamilies.includes(filter.family)) {
			return false;
		}
	}
	if (filter.subConsole) {
		const target = filter.subConsole.toLowerCase();
		if (!game.plataformas.some((p) => p.toLowerCase() === target)) {
			return false;
		}
	}
	return true;
}

export function applyFiltersAndSort(
	games: GameRecord[],
	filter: FilterState,
	hideDlcsFromLibrary = false
): GameRecord[] {
	const filtered = games.filter(
		(g) =>
			matchesConsoleFilter(g, filter) &&
			matchesNonConsoleFilters(g, filter, hideDlcsFromLibrary)
	);

	const sorted = [...filtered];
	sorted.sort((a, b) => {
		switch (filter.sort) {
			case "title-asc":
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			case "title-desc":
				return b.title.localeCompare(a.title, "pt-BR", { sensitivity: "base" });
			case "rating-desc": {
				const ra = a.nota ?? -1;
				const rb = b.nota ?? -1;
				if (rb !== ra) return rb - ra;
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			}
			case "metacritic-desc": {
				const ma = a.metacritic ?? -1;
				const mb = b.metacritic ?? -1;
				if (mb !== ma) return mb - ma;
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			}
			case "hours-desc": {
				if (b.tempoJogadoHoras !== a.tempoJogadoHoras) {
					return b.tempoJogadoHoras - a.tempoJogadoHoras;
				}
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			}
			case "estimated-asc": {
				const ea = a.tempoEstimadoHoras && a.tempoEstimadoHoras > 0 ? a.tempoEstimadoHoras : 999999;
				const eb = b.tempoEstimadoHoras && b.tempoEstimadoHoras > 0 ? b.tempoEstimadoHoras : 999999;
				if (ea !== eb) return ea - eb;
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			}
			case "release-desc": {
				const da = a.dataLancamento || "0000-00-00";
				const db = b.dataLancamento || "0000-00-00";
				if (db !== da) return db.localeCompare(da);
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			}
			case "release-asc": {
				const da = a.dataLancamento || "9999-99-99";
				const db = b.dataLancamento || "9999-99-99";
				if (da !== db) return da.localeCompare(db);
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			}
			case "last-session-desc": {
				const sa = a.ultimaSessao || "0000-00-00";
				const sb = b.ultimaSessao || "0000-00-00";
				if (sb !== sa) return sb.localeCompare(sa);
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			}
			case "paid-desc": {
				const pa = a.valorPago ?? -1;
				const pb = b.valorPago ?? -1;
				if (pb !== pa) return pb - pa;
				return a.title.localeCompare(b.title, "pt-BR", { sensitivity: "base" });
			}
			case "recent-added":
				return b.ctime - a.ctime;
			default:
				return 0;
		}
	});

	return sorted;
}

export function computeFamilyCounts(
	games: GameRecord[],
	filter: FilterState,
	hideDlcsFromLibrary = false
): Record<ConsoleFamilyId, number> {
	const counts: Record<ConsoleFamilyId, number> = {
		all: 0,
		pc: 0,
		playstation: 0,
		nintendo: 0,
		xbox: 0,
		sega: 0,
		mobile: 0,
		vr: 0,
		emulator: 0,
		unassigned: 0,
	};

	for (const game of games) {
		if (!matchesNonConsoleFilters(game, filter, hideDlcsFromLibrary)) continue;
		counts.all++;
		for (const fam of game.consoleFamilies) {
			counts[fam] = (counts[fam] ?? 0) + 1;
		}
	}
	return counts;
}

export function computeSubConsoleCounts(
	games: GameRecord[],
	filter: FilterState,
	family: ConsoleFamilyId,
	hideDlcsFromLibrary = false
): Record<string, number> {
	const counts: Record<string, number> = {};
	const famDef = getFamilyDef(family);
	for (const c of famDef.consoles) {
		counts[c] = 0;
	}
	for (const game of games) {
		if (!matchesNonConsoleFilters(game, filter, hideDlcsFromLibrary)) continue;
		if (!game.consoleFamilies.includes(family)) continue;
		for (const p of game.plataformas) {
			if (famDef.consoles.includes(p)) {
				counts[p] = (counts[p] ?? 0) + 1;
			}
		}
	}
	return counts;
}

export interface DecadeCount {
	decade: string;
	count: number;
}

export function computeDecadeCounts(
	games: GameRecord[],
	filter: FilterState,
	hideDlcsFromLibrary = false
): DecadeCount[] {
	const withoutDecade: FilterState = { ...filter, decade: null };
	const map = new Map<string, number>();

	for (const g of games) {
		if (
			!matchesConsoleFilter(g, withoutDecade) ||
			!matchesNonConsoleFilters(g, withoutDecade, hideDlcsFromLibrary)
		) {
			continue;
		}
		map.set(g.decade, (map.get(g.decade) ?? 0) + 1);
	}

	const entries = Array.from(map.entries()).map(([decade, count]) => ({ decade, count }));
	entries.sort((a, b) => {
		if (a.decade === UNKNOWN_DECADE) return 1;
		if (b.decade === UNKNOWN_DECADE) return -1;
		return b.decade.localeCompare(a.decade);
	});
	return entries;
}

export interface FinishedYearCount {
	year: number;
	count: number;
}

export function computeFinishedYearCounts(
	games: GameRecord[],
	filter: FilterState,
	hideDlcsFromLibrary = false
): FinishedYearCount[] {
	const withoutYear: FilterState = { ...filter, finishedYear: null };
	const map = new Map<number, number>();

	for (const g of games) {
		if (g.finishedYear === null) continue;
		if (
			!matchesConsoleFilter(g, withoutYear) ||
			!matchesNonConsoleFilters(g, withoutYear, hideDlcsFromLibrary)
		) {
			continue;
		}
		map.set(g.finishedYear, (map.get(g.finishedYear) ?? 0) + 1);
	}

	return Array.from(map.entries())
		.map(([year, count]) => ({ year, count }))
		.sort((a, b) => b.year - a.year);
}

export interface CollectionStats {
	totalGames: number;
	finishedCount: number;
	playingCount: number;
	backlogCount: number;
	liveServiceCount: number;
	platinumCount: number;
	favoritesCount: number;
	missingCoverCount: number;
	missingRatingCount: number;
	totalHours: number;
	averageRating: number | null;
	ratedCount: number;
	totalMarketValue: number;
	totalPaidValue: number;
	totalSavings: number;
	byFamily: Array<{ id: ConsoleFamilyId; label: string; color: string; count: number }>;
	byStatus: Array<{ status: string; count: number }>;
}

export function computeCollectionStats(games: GameRecord[]): CollectionStats {
	let finishedCount = 0;
	let playingCount = 0;
	let backlogCount = 0;
	let liveServiceCount = 0;
	let platinumCount = 0;
	let favoritesCount = 0;
	let missingCoverCount = 0;
	let missingRatingCount = 0;
	let totalHours = 0;
	let ratingSum = 0;
	let ratedCount = 0;
	let totalMarketValue = 0;
	let totalPaidValue = 0;

	const famCounts = new Map<ConsoleFamilyId, number>();
	const statusCounts = new Map<string, number>();

	for (const g of games) {
		const statusLow = g.status.toLowerCase();
		if (statusLow === "finalizado") finishedCount++;
		else if (statusLow === "jogando" || statusLow === "rejogando") playingCount++;
		else if (statusLow === "backlog") backlogCount++;

		if (g.platinado) platinumCount++;
		if (isLiveServiceGame(g)) liveServiceCount++;
		if (g.favorito) favoritesCount++;
		if (!g.coverUrl && !g.cover) missingCoverCount++;
		if (g.nota === null) missingRatingCount++;

		totalHours += g.tempoJogadoHoras || 0;
		if (g.nota !== null) {
			ratingSum += g.nota;
			ratedCount++;
		}
		if (g.valorJogo !== null) totalMarketValue += g.valorJogo;
		if (g.valorPago !== null) totalPaidValue += g.valorPago;

		for (const f of g.consoleFamilies) {
			famCounts.set(f, (famCounts.get(f) ?? 0) + 1);
		}
		const statusKey = g.status || "Sem status";
		statusCounts.set(statusKey, (statusCounts.get(statusKey) ?? 0) + 1);
	}

	const byFamily = CONSOLE_FAMILIES.filter((f) => f.id !== "all")
		.map((f) => ({
			id: f.id,
			label: f.label,
			color: f.color,
			count: famCounts.get(f.id) ?? 0,
		}))
		.filter((f) => f.count > 0)
		.sort((a, b) => b.count - a.count);

	const byStatus = Array.from(statusCounts.entries())
		.map(([status, count]) => ({ status, count }))
		.sort((a, b) => b.count - a.count);

	return {
		totalGames: games.length,
		finishedCount,
		playingCount,
		backlogCount,
		liveServiceCount,
		platinumCount,
		favoritesCount,
		missingCoverCount,
		missingRatingCount,
		totalHours: Math.round(totalHours * 10) / 10,
		averageRating: ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 10) / 10 : null,
		ratedCount,
		totalMarketValue: Math.round(totalMarketValue * 100) / 100,
		totalPaidValue: Math.round(totalPaidValue * 100) / 100,
		totalSavings: Math.round((totalMarketValue - totalPaidValue) * 100) / 100,
		byFamily,
		byStatus,
	};
}
