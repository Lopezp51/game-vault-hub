import type {
	GameEditableFields,
	GameRecord,
	SteamAchievementSummary,
	SteamOwnedGame,
} from "../types/game";

const ROMAN_MAP: Record<string, string> = {
	ii: "2",
	iii: "3",
	iv: "4",
	vi: "6",
	vii: "7",
	viii: "8",
	ix: "9",
	xi: "11",
	xii: "12",
};

const PC_STEAM_PLATFORMS = new Set(["steam", "pc", "steam deck", "epic games", "gog"]);

export function normalizeTitleForMatch(title: string): string {
	const cleaned = (title ?? "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.replace(/[™®©]/g, "")
		.toLowerCase()
		.replace(/&/g, " and ")
		.replace(/['’`]/g, "")
		.replace(/[^a-z0-9]+/g, " ")
		.trim();

	if (!cleaned) return "";
	return cleaned
		.split(/\s+/)
		.map((tok) => ROMAN_MAP[tok] ?? tok)
		.join(" ");
}

function tokenizeTitle(normalized: string): string[] {
	if (!normalized) return [];
	return normalized.split(/\s+/).filter(Boolean);
}

/**
 * Only notes with PC/Steam platforms (or no platform set yet) are eligible for automatic Steam linking.
 * Strictly console-only notes (e.g. PS4, PS5, Xbox 360, Switch) are NEVER auto-linked.
 */
export function isSteamEligibleNote(
	game: Pick<GameRecord, "plataformas" | "steamAppId">
): boolean {
	if (game.steamAppId !== null && game.steamAppId > 0) return true;
	if (!game.plataformas || game.plataformas.length === 0) return true;
	return game.plataformas.some((p) => PC_STEAM_PLATFORMS.has(p.trim().toLowerCase()));
}

export interface SafePatchResult {
	patch: Partial<GameEditableFields>;
	changes: string[];
	hasChanges: boolean;
}

export function computeSafeSteamPatch(
	game: Pick<
		GameRecord,
		"steamAppId" | "tempoJogadoHoras" | "ultimaSessao" | "plataformas"
	>,
	owned: SteamOwnedGame,
	options?: { linkAppId?: boolean; ensureSteamPlatform?: boolean }
): SafePatchResult {
	const patch: Partial<GameEditableFields> = {};
	const changes: string[] = [];

	if (options?.linkAppId && game.steamAppId !== owned.appId) {
		patch.steamAppId = owned.appId;
		changes.push(`steam_appid: ${owned.appId}`);
	}

	if (options?.ensureSteamPlatform) {
		const hasSteam = game.plataformas.some((p) => p.trim().toLowerCase() === "steam");
		if (!hasSteam) {
			if (game.plataformas.length === 0) {
				patch.plataformas = ["PC", "Steam"];
				changes.push("plataforma: PC, Steam");
			} else {
				patch.plataformas = [...game.plataformas, "Steam"];
				changes.push("plataforma: +Steam");
			}
		}
	}

	const currentHours = Number.isFinite(game.tempoJogadoHoras) ? game.tempoJogadoHoras : 0;
	if (owned.playtimeHours > currentHours) {
		patch.tempoJogadoHoras = owned.playtimeHours;
		changes.push(`horas: ${currentHours}h → ${owned.playtimeHours}h`);
	}

	const currentLast = (game.ultimaSessao ?? "").trim();
	if (owned.lastPlayedIso && (!currentLast || owned.lastPlayedIso > currentLast)) {
		patch.ultimaSessao = owned.lastPlayedIso;
		changes.push(`última sessão: ${currentLast || "—"} → ${owned.lastPlayedIso}`);
	}

	return {
		patch,
		changes,
		hasChanges: changes.length > 0,
	};
}

export function computeAchievementPatch(
	game: Pick<GameRecord, "platinado" | "status">,
	summary: SteamAchievementSummary
): SafePatchResult {
	const patch: Partial<GameEditableFields> = {};
	const changes: string[] = [];

	if (!summary.isCompleted) {
		return { patch, changes, hasChanges: false };
	}

	if (!game.platinado) {
		patch.platinado = true;
		changes.push(`platinado: true (${summary.unlocked}/${summary.total})`);
	}

	if (!game.status.trim()) {
		patch.status = "Finalizado";
		changes.push("status: Finalizado");
	}

	return {
		patch,
		changes,
		hasChanges: changes.length > 0,
	};
}

export interface SteamSyncCandidate {
	kind: "linked-update" | "auto-match" | "review-match";
	game: GameRecord;
	owned: SteamOwnedGame;
	patch: Partial<GameEditableFields>;
	changes: string[];
	confidence: number;
}

export interface SteamSyncPlan {
	totalOwnedGames: number;
	alreadyLinkedCount: number;
	alreadyUpToDateCount: number;
	linkedUpdates: SteamSyncCandidate[];
	autoMatches: SteamSyncCandidate[];
	reviewMatches: SteamSyncCandidate[];
	missingFromVault: SteamOwnedGame[];
	ignoredFromVault: SteamOwnedGame[];
}

function computeTitleSimilarity(normA: string, normB: string): number {
	if (!normA || !normB) return 0;
	if (normA === normB) return 1;

	const tokensA = tokenizeTitle(normA);
	const tokensB = tokenizeTitle(normB);
	if (tokensA.length === 0 || tokensB.length === 0) return 0;

	const setA = new Set(tokensA);
	const setB = new Set(tokensB);
	let intersection = 0;
	for (const t of setA) {
		if (setB.has(t)) intersection++;
	}
	const union = new Set([...setA, ...setB]).size;
	const jaccard = union > 0 ? intersection / union : 0;

	// Containment boost for subtitle/edition variants (e.g. "Hollow Knight" vs "Hollow Knight: Voidheart")
	const shorter = normA.length <= normB.length ? normA : normB;
	const longer = normA.length <= normB.length ? normB : normA;
	let containment = 0;
	if (
		shorter.length >= 6 &&
		(longer.startsWith(`${shorter} `) || longer.endsWith(` ${shorter}`))
	) {
		containment = Math.min(0.92, shorter.length / longer.length + 0.25);
	}

	return Math.max(jaccard, containment);
}

/**
 * Computes a complete, deterministic Steam sync plan against the current Vault index.
 */
export function planSteamSync(
	vaultGames: GameRecord[],
	ownedGames: SteamOwnedGame[],
	ignoredAppIds: Iterable<number> = []
): SteamSyncPlan {
	const ignoredSet = new Set<number>(ignoredAppIds);
	const ownedByAppId = new Map<number, SteamOwnedGame>();
	for (const og of ownedGames) {
		ownedByAppId.set(og.appId, og);
	}

	const linkedUpdates: SteamSyncCandidate[] = [];
	const claimedAppIds = new Set<number>();
	const claimedFilePaths = new Set<string>();
	let alreadyLinkedCount = 0;
	let alreadyUpToDateCount = 0;

	// Pass 1: Process notes already explicitly linked via steam_appid
	for (const game of vaultGames) {
		if (game.steamAppId === null || game.steamAppId <= 0) continue;
		const owned = ownedByAppId.get(game.steamAppId);
		if (!owned) continue;

		alreadyLinkedCount++;
		claimedAppIds.add(owned.appId);
		claimedFilePaths.add(game.filePath);

		const res = computeSafeSteamPatch(game, owned, {
			linkAppId: false,
			ensureSteamPlatform: false,
		});
		if (res.hasChanges) {
			linkedUpdates.push({
				kind: "linked-update",
				game,
				owned,
				patch: res.patch,
				changes: res.changes,
				confidence: 1,
			});
		} else {
			alreadyUpToDateCount++;
		}
	}

	// Build candidate pool of unlinked, Steam-eligible vault notes
	const eligibleUnlinked = vaultGames
		.filter((g) => !claimedFilePaths.has(g.filePath) && isSteamEligibleNote(g))
		.map((game) => ({
			game,
			normTitle: normalizeTitleForMatch(game.title),
			hasSteamTag: game.plataformas.some((p) => p.trim().toLowerCase() === "steam"),
		}));

	const byExactNorm = new Map<string, typeof eligibleUnlinked>();
	for (const item of eligibleUnlinked) {
		if (!item.normTitle) continue;
		const bucket = byExactNorm.get(item.normTitle) ?? [];
		bucket.push(item);
		byExactNorm.set(item.normTitle, bucket);
	}

	const autoMatches: SteamSyncCandidate[] = [];
	const reviewMatches: SteamSyncCandidate[] = [];
	const remainingOwned: SteamOwnedGame[] = [];

	// Pass 2: Exact normalized title matches first (prefer notes already tagged Steam)
	for (const owned of ownedGames) {
		if (claimedAppIds.has(owned.appId)) continue;
		const normOwned = normalizeTitleForMatch(owned.name);
		const exactBucket = (byExactNorm.get(normOwned) ?? []).filter(
			(item) => !claimedFilePaths.has(item.game.filePath)
		);

		if (exactBucket.length > 0) {
			exactBucket.sort((a, b) => Number(b.hasSteamTag) - Number(a.hasSteamTag));
			const best = exactBucket[0];
			claimedAppIds.add(owned.appId);
			claimedFilePaths.add(best.game.filePath);

			const res = computeSafeSteamPatch(best.game, owned, {
				linkAppId: true,
				ensureSteamPlatform: true,
			});
			autoMatches.push({
				kind: "auto-match",
				game: best.game,
				owned,
				patch: res.patch,
				changes: res.changes,
				confidence: 1,
			});
		} else {
			remainingOwned.push(owned);
		}
	}

	// Pass 3: Fuzzy / approximate matches for manual review (unchecked by default in UI)
	const missingFromVault: SteamOwnedGame[] = [];
	const ignoredFromVault: SteamOwnedGame[] = [];

	for (const owned of remainingOwned) {
		if (ignoredSet.has(owned.appId)) {
			ignoredFromVault.push(owned);
			continue;
		}

		const normOwned = normalizeTitleForMatch(owned.name);
		let bestCandidate: { game: GameRecord; score: number } | null = null;

		if (normOwned.length >= 4) {
			for (const item of eligibleUnlinked) {
				if (claimedFilePaths.has(item.game.filePath) || !item.normTitle) continue;
				const score = computeTitleSimilarity(normOwned, item.normTitle);
				if (score >= 0.72 && (!bestCandidate || score > bestCandidate.score)) {
					bestCandidate = { game: item.game, score };
				}
			}
		}

		if (bestCandidate) {
			claimedAppIds.add(owned.appId);
			claimedFilePaths.add(bestCandidate.game.filePath);
			const res = computeSafeSteamPatch(bestCandidate.game, owned, {
				linkAppId: true,
				ensureSteamPlatform: true,
			});
			reviewMatches.push({
				kind: "review-match",
				game: bestCandidate.game,
				owned,
				patch: res.patch,
				changes: res.changes,
				confidence: Math.round(bestCandidate.score * 100) / 100,
			});
		} else {
			missingFromVault.push(owned);
		}
	}

	const sortByPlaytime = (a: SteamOwnedGame, b: SteamOwnedGame) => {
		if (b.playtimeMinutes !== a.playtimeMinutes) {
			return b.playtimeMinutes - a.playtimeMinutes;
		}
		return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });
	};

	linkedUpdates.sort((a, b) => sortByPlaytime(a.owned, b.owned));
	autoMatches.sort((a, b) => sortByPlaytime(a.owned, b.owned));
	reviewMatches.sort((a, b) => b.confidence - a.confidence);
	missingFromVault.sort(sortByPlaytime);
	ignoredFromVault.sort(sortByPlaytime);

	return {
		totalOwnedGames: ownedGames.length,
		alreadyLinkedCount,
		alreadyUpToDateCount,
		linkedUpdates,
		autoMatches,
		reviewMatches,
		missingFromVault,
		ignoredFromVault,
	};
}
