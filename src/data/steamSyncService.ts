import type GameVaultHubPlugin from "../main";
import { bi } from "../i18n";
import type {
	GameEditableFields,
	GameRecord,
	IgdbLookupResult,
	SteamAchievementSummary,
	SteamOwnedGame,
	SteamReviewSummary,
} from "../types/game";
import { createEmptyEditableFields } from "./frontmatterNormalizer";
import {
	computeIgdbTimeToBeatPatch,
	lookupIgdbGameWithTimeToBeat,
	type IgdbCredentials,
} from "../providers/igdbProvider";
import {
	getSteamAppReviews,
	getSteamCdnCoverUrls,
	getSteamCdnHeroUrl,
	getSteamOwnedGames,
	getSteamPlayerAchievements,
	resolveSteamId64,
} from "../providers/steamProvider";
import { getRawgGameDetails, searchRawgGames } from "../providers/rawgProvider";
import {
	getSteamGridDbVerticalGrids,
	searchSteamGridDbGames,
} from "../providers/steamGridDbProvider";
import {
	computeAchievementPatch,
	computeSafeSteamPatch,
	computeSteamReviewPatch,
	normalizeTitleForMatch,
	planSteamSync,
	type SteamSyncCandidate,
	type SteamSyncPlan,
} from "./steamSync";
import type { PurchaseImportCandidate } from "./purchaseImporter";

const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export interface SteamAnalyzeResult {
	steamId64: string;
	ownedGames: SteamOwnedGame[];
	plan: SteamSyncPlan;
}

export interface SteamQuickSyncResult {
	updatedCount: number;
	linkedTotal: number;
	autoMatchCount: number;
	missingCount: number;
}

export interface SteamSingleSyncResult {
	appId: number;
	updated: boolean;
	changes: string[];
	playtimeHours: number;
	playtime2WeeksHours: number | null;
	lastPlayedIso: string;
	detectedSteamDeck: boolean;
	achievements: SteamAchievementSummary | null;
	review: SteamReviewSummary | null;
}

export interface SteamAchievementCandidate {
	game: GameRecord;
	summary: SteamAchievementSummary | null;
	review: SteamReviewSummary | null;
	patch: Partial<GameEditableFields>;
	changes: string[];
}

export interface SteamImportItemResult {
	appId: number;
	name: string;
	ok: boolean;
	filePath?: string;
	error?: string;
}

export interface IgdbBatchCandidate {
	game: GameRecord;
	lookup: IgdbLookupResult;
	patch: Partial<GameEditableFields>;
	changes: string[];
}

export class SteamSyncService {
	private plugin: GameVaultHubPlugin;

	constructor(plugin: GameVaultHubPlugin) {
		this.plugin = plugin;
	}

	isConfigured(): boolean {
		const s = this.plugin.settings;
		return Boolean(s.steamApiKey.trim() && (s.steamResolvedId64.trim() || s.steamId.trim()));
	}

	isIgdbConfigured(): boolean {
		const s = this.plugin.settings;
		return Boolean(s.igdbClientId.trim() && s.igdbClientSecret.trim());
	}

	getIgdbCredentials(): IgdbCredentials {
		return {
			clientId: this.plugin.settings.igdbClientId,
			clientSecret: this.plugin.settings.igdbClientSecret,
			accessToken: this.plugin.settings.igdbAccessToken,
			tokenExpiresAt: this.plugin.settings.igdbTokenExpiresAt,
			onTokenRefreshed: async (token, expiresAt) => {
				this.plugin.settings.igdbAccessToken = token;
				this.plugin.settings.igdbTokenExpiresAt = expiresAt;
				await this.plugin.saveSettings();
			},
		};
	}

	async checkIgdbTimeToBeatsBatch(
		onProgress?: (current: number, total: number, currentTitle: string) => void,
		shouldCancel?: () => boolean,
		options?: { onlyMissingIgdb?: boolean }
	): Promise<{ checked: number; candidates: IgdbBatchCandidate[]; cancelled: boolean }> {
		if (!this.isIgdbConfigured()) {
			throw new Error(
				bi(
					"Configure IGDB Client ID e Client Secret em Configurações → Integrações → Provedores.",
					"Configure IGDB Client ID and Client Secret in Settings → Integrations → Providers."
				)
			);
		}
		const onlyMissing = options?.onlyMissingIgdb !== false;
		const creds = this.getIgdbCredentials();
		const eligible = this.plugin.indexService
			.getAllGames()
			.filter((g) => {
				if (!onlyMissing) return true;
				return g.tempoEstimadoRapido === null && g.tempoEstimado100 === null;
			})
			.sort((a, b) => b.tempoJogadoHoras - a.tempoJogadoHoras);

		const candidates: IgdbBatchCandidate[] = [];
		let checked = 0;
		let cancelled = false;

		for (let i = 0; i < eligible.length; i++) {
			if (shouldCancel?.()) {
				cancelled = true;
				break;
			}
			const game = eligible[i];
			onProgress?.(i + 1, eligible.length, game.title);
			try {
				const lookup = await lookupIgdbGameWithTimeToBeat(game.title, creds, {
					existingIgdbId: game.igdbId,
					releaseYear: game.releaseYear,
				});
				if (lookup && lookup.ttb) {
					const res = computeIgdbTimeToBeatPatch(game, lookup);
					if (res.hasChanges) {
						candidates.push({
							game,
							lookup,
							patch: res.patch,
							changes: res.changes,
						});
					}
				}
			} catch {
				// Stay resilient per game
			}
			checked++;
			// IGDB rate limit is 4 req/sec (2 calls per game -> ~550ms spacing keeps comfortably under limit)
			if (i < eligible.length - 1 && !shouldCancel?.()) {
				await sleep(550);
			}
		}

		return { checked, candidates, cancelled };
	}

	async applyIgdbCandidates(candidates: IgdbBatchCandidate[]): Promise<number> {
		let updated = 0;
		for (const item of candidates) {
			if (Object.keys(item.patch).length === 0) continue;
			await this.plugin.writerService.updateGame(item.game.filePath, item.patch);
			updated++;
		}
		this.plugin.refreshAllViews();
		return updated;
	}

	getVaultGames(): GameRecord[] {
		return this.plugin.indexService.getAllGames();
	}

	async applyPurchaseCandidates(candidates: PurchaseImportCandidate[]): Promise<number> {
		let updated = 0;
		for (const item of candidates) {
			if (Object.keys(item.patch).length === 0) continue;
			await this.plugin.writerService.updateGame(item.game.filePath, item.patch);
			updated++;
		}
		this.plugin.refreshAllViews();
		return updated;
	}

	private collectAllUsedMediaPaths(excludeFilePath?: string): string[] {
		const used: string[] = [];
		for (const g of this.plugin.indexService.getAllGames()) {
			if (excludeFilePath && g.filePath === excludeFilePath) continue;
			if (g.cover) used.push(g.cover);
			if (g.hero) used.push(g.hero);
		}
		return used;
	}

	async ensureSteamId64(): Promise<string> {
		const s = this.plugin.settings;
		if (!s.steamApiKey.trim()) {
			throw new Error(
				bi(
					"Configure sua Steam Web API Key em Configurações → Integrações.",
					"Configure your Steam Web API Key in Settings → Integrations."
				)
			);
		}
		if (s.steamResolvedId64.trim() && /^\d{17}$/.test(s.steamResolvedId64.trim())) {
			return s.steamResolvedId64.trim();
		}
		const resolved = await resolveSteamId64(s.steamId, s.steamApiKey);
		this.plugin.settings.steamResolvedId64 = resolved;
		await this.plugin.saveSettings();
		return resolved;
	}

	async analyzeLibrary(): Promise<SteamAnalyzeResult> {
		const steamId64 = await this.ensureSteamId64();
		const { games: ownedGames, seemsPrivate } = await getSteamOwnedGames(
			steamId64,
			this.plugin.settings.steamApiKey
		);
		if (seemsPrivate) {
			throw new Error(
				bi(
					'A biblioteca Steam retornou vazia. Verifique se "Detalhes do jogo" está como Público na sua conta Steam.',
					'Your Steam library returned empty. Verify that "Game details" is set to Public in your Steam account settings.'
				)
			);
		}
		const vaultGames = this.plugin.indexService.getAllGames();
		const plan = planSteamSync(
			vaultGames,
			ownedGames,
			this.plugin.settings.steamIgnoredAppIds
		);
		return { steamId64, ownedGames, plan };
	}

	async applySyncCandidates(candidates: SteamSyncCandidate[]): Promise<number> {
		let updated = 0;
		for (const item of candidates) {
			if (Object.keys(item.patch).length === 0) continue;
			await this.plugin.writerService.updateGame(item.game.filePath, item.patch);
			updated++;
		}
		this.plugin.settings.steamLastSyncAt = new Date().toISOString();
		await this.plugin.saveSettings();
		this.plugin.refreshAllViews();
		return updated;
	}

	async quickSyncLinkedGames(): Promise<SteamQuickSyncResult> {
		const { plan } = await this.analyzeLibrary();
		const updatedCount = await this.applySyncCandidates(plan.linkedUpdates);
		return {
			updatedCount,
			linkedTotal: plan.alreadyLinkedCount,
			autoMatchCount: plan.autoMatches.length,
			missingCount: plan.missingFromVault.length,
		};
	}

	async syncSingleGame(
		game: GameRecord,
		explicitAppId?: number | null
	): Promise<SteamSingleSyncResult> {
		const steamId64 = await this.ensureSteamId64();
		const apiKey = this.plugin.settings.steamApiKey;
		const { games: ownedGames, seemsPrivate } = await getSteamOwnedGames(steamId64, apiKey);
		if (seemsPrivate) {
			throw new Error(
				bi(
					'Não foi possível ler sua biblioteca Steam ("Detalhes do jogo" pode estar privado).',
					'Could not read your Steam library ("Game details" may be set to private).'
				)
			);
		}

		let targetAppId = explicitAppId ?? game.steamAppId;
		let owned = targetAppId
			? ownedGames.find((g) => g.appId === targetAppId)
			: undefined;

		if (!owned && !targetAppId) {
			const norm = normalizeTitleForMatch(game.title);
			owned = ownedGames.find((g) => normalizeTitleForMatch(g.name) === norm);
			if (owned) targetAppId = owned.appId;
		}

		if (!targetAppId) {
			throw new Error(
				bi(
					`Não encontrei "${game.title}" na sua biblioteca Steam. Vincule o Steam AppID manualmente no modo Edição.`,
					`Could not find "${game.title}" in your Steam library. Link the Steam AppID manually in Edit mode.`
				)
			);
		}

		const combinedPatch: Partial<GameEditableFields> = {};
		const changes: string[] = [];

		if (owned) {
			const baseRes = computeSafeSteamPatch(game, owned, {
				linkAppId: game.steamAppId !== owned.appId,
				ensureSteamPlatform: true,
			});
			Object.assign(combinedPatch, baseRes.patch);
			changes.push(...baseRes.changes);
		} else if (game.steamAppId !== targetAppId) {
			combinedPatch.steamAppId = targetAppId;
			changes.push(`steam_appid: ${targetAppId}`);
		}

		let achievements: SteamAchievementSummary | null = null;
		let review: SteamReviewSummary | null = null;
		try {
			achievements = await getSteamPlayerAchievements(steamId64, targetAppId, apiKey);
			const achRes = computeAchievementPatch(game, achievements);
			Object.assign(combinedPatch, achRes.patch);
			changes.push(...achRes.changes);
		} catch {
			// Keep hours/session sync resilient even if achievements endpoint fails for an app
		}

		try {
			review = await getSteamAppReviews(targetAppId);
			const revRes = computeSteamReviewPatch(game, review);
			Object.assign(combinedPatch, revRes.patch);
			changes.push(...revRes.changes);
		} catch {
			// Keep sync resilient even if Steam store reviews endpoint is unavailable
		}

		let updated = false;
		if (Object.keys(combinedPatch).length > 0) {
			await this.plugin.writerService.updateGame(game.filePath, combinedPatch);
			updated = true;
			this.plugin.scheduleRefreshAllViews();
		}

		return {
			appId: targetAppId,
			updated,
			changes,
			playtimeHours: owned?.playtimeHours ?? game.tempoJogadoHoras,
			playtime2WeeksHours: owned
				? owned.playtime2WeeksHours > 0
					? owned.playtime2WeeksHours
					: null
				: game.steamPlaytime2WeeksHours,
			lastPlayedIso: owned?.lastPlayedIso ?? game.ultimaSessao,
			detectedSteamDeck: Boolean(owned && owned.playtimeDeckMinutes > 0),
			achievements,
			review,
		};
	}

	async checkAchievementsBatch(
		onProgress?: (current: number, total: number, currentTitle: string) => void,
		shouldCancel?: () => boolean,
		options?: { includeReviews?: boolean; includeAllLinked?: boolean }
	): Promise<{
		checked: number;
		candidates: SteamAchievementCandidate[];
		cancelled: boolean;
	}> {
		const steamId64 = await this.ensureSteamId64();
		const apiKey = this.plugin.settings.steamApiKey;
		const includeReviews = options?.includeReviews !== false;
		const includeAllLinked = options?.includeAllLinked === true;

		const eligible = this.plugin.indexService
			.getAllGames()
			.filter(
				(g) =>
					g.steamAppId !== null &&
					g.steamAppId > 0 &&
					(includeAllLinked || g.tempoJogadoHoras > 0 || (includeReviews && g.steamReviewPercent === null))
			)
			.sort((a, b) => b.tempoJogadoHoras - a.tempoJogadoHoras);

		const candidates: SteamAchievementCandidate[] = [];
		let checked = 0;
		let cancelled = false;

		for (let i = 0; i < eligible.length; i++) {
			if (shouldCancel?.()) {
				cancelled = true;
				break;
			}
			const game = eligible[i];
			const appId = game.steamAppId as number;
			onProgress?.(i + 1, eligible.length, game.title);

			const combinedPatch: Partial<GameEditableFields> = {};
			const combinedChanges: string[] = [];
			let summary: SteamAchievementSummary | null = null;
			let review: SteamReviewSummary | null = null;

			if (game.tempoJogadoHoras > 0 || includeAllLinked) {
				try {
					summary = await getSteamPlayerAchievements(steamId64, appId, apiKey);
					const achRes = computeAchievementPatch(game, summary);
					if (achRes.hasChanges) {
						Object.assign(combinedPatch, achRes.patch);
						combinedChanges.push(...achRes.changes);
					}
				} catch {
					// Continue even if an app has private/unavailable achievements
				}
			}

			if (includeReviews) {
				try {
					review = await getSteamAppReviews(appId);
					const revRes = computeSteamReviewPatch(game, review);
					if (revRes.hasChanges) {
						Object.assign(combinedPatch, revRes.patch);
						combinedChanges.push(...revRes.changes);
					}
				} catch {
					// Continue even if Steam Store reviews endpoint fails
				}
			}

			checked++;
			if (combinedChanges.length > 0) {
				candidates.push({
					game,
					summary,
					review,
					patch: combinedPatch,
					changes: combinedChanges,
				});
			}

			if (i < eligible.length - 1 && !shouldCancel?.()) {
				await sleep(320);
			}
		}

		return { checked, candidates, cancelled };
	}

	async applyAchievementCandidates(
		candidates: SteamAchievementCandidate[]
	): Promise<number> {
		let updated = 0;
		for (const item of candidates) {
			if (Object.keys(item.patch).length === 0) continue;
			await this.plugin.writerService.updateGame(item.game.filePath, item.patch);
			updated++;
		}
		this.plugin.settings.steamLastSyncAt = new Date().toISOString();
		await this.plugin.saveSettings();
		this.plugin.refreshAllViews();
		return updated;
	}

	private async downloadFirstAvailableImage(
		urls: string[],
		title: string,
		kind: "cover" | "hero",
		targetNotePath: string
	): Promise<string> {
		const used = this.collectAllUsedMediaPaths();
		for (const url of urls) {
			if (!url) continue;
			try {
				return await this.plugin.writerService.downloadImageToVault(url, title, kind, {
					noteFilePath: targetNotePath,
					usedByOtherNotes: used,
					avoidOverwriteExisting: true,
				});
			} catch {
				// Try next fallback URL
			}
		}
		return "";
	}

	/**
	 * Hybrid fast import:
	 * 1. Enrich metadata via RAWG (when API key is configured, safe fallback if missing/fails).
	 * 2. Download vertical 600x900 cover & hero from official Steam CDN, with SteamGridDB / RAWG fallback.
	 */
	async importSteamGames(
		ownedGames: SteamOwnedGame[],
		onProgress?: (current: number, total: number, currentTitle: string) => void,
		shouldCancel?: () => boolean
	): Promise<SteamImportItemResult[]> {
		const settings = this.plugin.settings;
		const results: SteamImportItemResult[] = [];

		for (let i = 0; i < ownedGames.length; i++) {
			if (shouldCancel?.()) break;
			const owned = ownedGames[i];
			onProgress?.(i + 1, ownedGames.length, owned.name);

			try {
				const platforms = ["PC", "Steam"];
				if ((owned.playtimeDeckMinutes ?? 0) > 0) {
					platforms.push("Steam Deck");
				}
				const fields: GameEditableFields = {
					...createEmptyEditableFields(),
					title: owned.name,
					status: (owned.playtime2WeeksMinutes ?? 0) > 0 ? "Jogando" : "Backlog",
					plataformas: platforms,
					midiaJogo: "Digital",
					steamAppId: owned.appId,
					tempoJogadoHoras: owned.playtimeHours,
					steamPlaytime2WeeksHours:
						owned.playtime2WeeksHours > 0 ? owned.playtime2WeeksHours : null,
					ultimaSessao: owned.lastPlayedIso,
				};

				// Optional Steam Community reviews during import
				try {
					const review = await getSteamAppReviews(owned.appId);
					if (review && review.totalReviews > 0) {
						fields.steamReviewPercent = review.percent;
						fields.steamReviewDesc = review.descriptionPt;
						fields.steamReviewCount = review.totalReviews;
					}
				} catch {
					// Safe fallback
				}

				// Optional IGDB official time-to-beat enrichment (with RAWG fallback preserved)
				if (this.isIgdbConfigured()) {
					try {
						const igdbLookup = await lookupIgdbGameWithTimeToBeat(
							owned.name,
							this.getIgdbCredentials()
						);
						if (igdbLookup) {
							fields.igdbId = igdbLookup.game.id;
							fields.igdbSlug = igdbLookup.game.slug;
							if (igdbLookup.ttb) {
								const primary =
									igdbLookup.ttb.normallyHours ?? igdbLookup.ttb.hastilyHours;
								if (primary !== null) fields.tempoEstimadoHoras = primary;
								if (igdbLookup.ttb.hastilyHours !== null) {
									fields.tempoEstimadoRapido = igdbLookup.ttb.hastilyHours;
								}
								if (igdbLookup.ttb.completelyHours !== null) {
									fields.tempoEstimado100 = igdbLookup.ttb.completelyHours;
								}
							}
						}
					} catch {
						// Keep RAWG fallback resilient
					}
				}

				let description: string | undefined;
				let rawgBackground: string | null = null;

				// 1. Optional RAWG metadata enrichment
				if (settings.rawgApiKey.trim()) {
					try {
						const matches = await searchRawgGames(owned.name, settings.rawgApiKey, 5);
						const targetNorm = normalizeTitleForMatch(owned.name);
						const best =
							matches.find((m) => normalizeTitleForMatch(m.name) === targetNorm) ??
							matches[0];
						if (best) {
							const details = await getRawgGameDetails(best.id, settings.rawgApiKey);
							fields.dataLancamento = details.released;
							fields.generos = details.genres;
							fields.modo = details.inferredMode;
							fields.metacritic = details.metacritic;
							if (!fields.tempoEstimadoHoras) {
								fields.tempoEstimadoHoras = details.playtime;
							}
							fields.rawgId = details.id;
							fields.rawgSlug = details.slug;
							fields.rawgRating = details.rating > 0 ? details.rating : null;
							fields.rawgRatingsCount =
								details.ratingsCount > 0 ? details.ratingsCount : null;
							fields.dev = details.developers;
							fields.pub = details.publishers;
							description = details.descriptionRaw;
							rawgBackground = details.backgroundImage;
						}
					} catch {
						// Safe fallback: continue creating the Steam note even if RAWG fails
					}
				}

				const targetNotePath =
					await this.plugin.writerService.resolveNewNotePath(fields);

				// 2. Vertical 600x900 cover: Steam CDN first -> SteamGridDB fallback -> RAWG background
				let coverPath = await this.downloadFirstAvailableImage(
					getSteamCdnCoverUrls(owned.appId),
					fields.title,
					"cover",
					targetNotePath
				);

				if (!coverPath && settings.steamGridDbApiKey.trim()) {
					try {
						const sgdbGames = await searchSteamGridDbGames(
							owned.name,
							settings.steamGridDbApiKey
						);
						if (sgdbGames.length > 0) {
							const grids = await getSteamGridDbVerticalGrids(
								sgdbGames[0].id,
								settings.steamGridDbApiKey
							);
							if (grids.length > 0) {
								coverPath = await this.downloadFirstAvailableImage(
									[grids[0].url],
									fields.title,
									"cover",
									targetNotePath
								);
							}
						}
					} catch {
						// Ignore SteamGridDB fallback failure
					}
				}

				if (!coverPath && rawgBackground) {
					coverPath = await this.downloadFirstAvailableImage(
						[rawgBackground],
						fields.title,
						"cover",
						targetNotePath
					);
				}

				if (coverPath) fields.cover = coverPath;

				// 3. Optional Steam CDN hero banner
				const heroPath = await this.downloadFirstAvailableImage(
					[getSteamCdnHeroUrl(owned.appId)],
					fields.title,
					"hero",
					targetNotePath
				);
				if (heroPath) fields.hero = heroPath;

				const createdFile = await this.plugin.writerService.createGameNote(
					fields,
					description,
					targetNotePath
				);
				results.push({
					appId: owned.appId,
					name: owned.name,
					ok: true,
					filePath: createdFile.path,
				});
			} catch (err) {
				results.push({
					appId: owned.appId,
					name: owned.name,
					ok: false,
					error:
						err instanceof Error
							? err.message
							: bi("Erro ao importar jogo.", "Error importing game."),
				});
			}

			if (i < ownedGames.length - 1 && !shouldCancel?.()) {
				await sleep(250);
			}
		}

		this.plugin.settings.steamLastSyncAt = new Date().toISOString();
		await this.plugin.saveSettings();
		this.plugin.refreshAllViews();
		return results;
	}
}
