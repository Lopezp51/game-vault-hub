import { requestUrl } from "obsidian";
import { bi, getSteamReviewLabel } from "../i18n";
import type {
	SteamAchievementSummary,
	SteamConnectionTestResult,
	SteamOwnedGame,
	SteamPlayerSummary,
	SteamReviewSummary,
} from "../types/game";

const STEAM_API_BASE = "https://api.steampowered.com";
const STEAM_STORE_BASE = "https://store.steampowered.com";
const STEAM_CDN_BASE = "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps";

export type ParsedSteamId =
	| { kind: "steamid64"; value: string }
	| { kind: "vanity"; value: string }
	| { kind: "empty"; value: "" };

/**
 * Parses a SteamID64, custom vanity name, or full Steam profile URL.
 */
export function parseSteamIdInput(raw: string): ParsedSteamId {
	const trimmed = (raw ?? "").trim();
	if (!trimmed) return { kind: "empty", value: "" };

	// Direct 17-digit SteamID64
	if (/^\d{17}$/.test(trimmed)) {
		return { kind: "steamid64", value: trimmed };
	}

	// Profile URL with /profiles/<17 digits>
	const profilesMatch = trimmed.match(/steamcommunity\.com\/profiles\/(\d{17})/i);
	if (profilesMatch) {
		return { kind: "steamid64", value: profilesMatch[1] };
	}

	// Profile URL with /id/<vanity>
	const vanityUrlMatch = trimmed.match(/steamcommunity\.com\/id\/([^/?#]+)/i);
	if (vanityUrlMatch) {
		const vanity = decodeURIComponent(vanityUrlMatch[1]).trim();
		return vanity ? { kind: "vanity", value: vanity } : { kind: "empty", value: "" };
	}

	// Strip accidental slashes or leading @
	const clean = trimmed.replace(/^@+/, "").replace(/^\/+|\/+$/g, "");
	if (/^\d{17}$/.test(clean)) {
		return { kind: "steamid64", value: clean };
	}
	return clean ? { kind: "vanity", value: clean } : { kind: "empty", value: "" };
}

/**
 * Parses a Steam AppID from a numeric string or a Steam Store URL.
 */
export function parseSteamAppIdInput(raw: string): number | null {
	const trimmed = (raw ?? "").trim();
	if (!trimmed) return null;

	const urlMatch = trimmed.match(/store\.steampowered\.com\/app\/(\d+)/i);
	if (urlMatch) {
		const n = Number(urlMatch[1]);
		return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
	}

	if (/^\d+$/.test(trimmed)) {
		const n = Number(trimmed);
		return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
	}

	return null;
}

export function minutesToRoundedHours(minutes: number): number {
	if (!Number.isFinite(minutes) || minutes <= 0) return 0;
	return Math.round((minutes / 60) * 10) / 10;
}

export function unixToIsoDate(unixSeconds: number): string {
	if (!Number.isFinite(unixSeconds) || unixSeconds <= 0) return "";
	const d = new Date(unixSeconds * 1000);
	if (Number.isNaN(d.getTime())) return "";
	const y = d.getUTCFullYear();
	const m = String(d.getUTCMonth() + 1).padStart(2, "0");
	const day = String(d.getUTCDate()).padStart(2, "0");
	return `${y}-${m}-${day}`;
}

export function getSteamStoreUrl(appId: number): string {
	return `https://store.steampowered.com/app/${Math.round(appId)}/`;
}

export function getSteamCdnCoverUrls(appId: number): string[] {
	const id = Math.round(appId);
	return [
		`${STEAM_CDN_BASE}/${id}/library_600x900_2x.jpg`,
		`${STEAM_CDN_BASE}/${id}/library_600x900.jpg`,
	];
}

export function getSteamCdnHeroUrl(appId: number): string {
	return `${STEAM_CDN_BASE}/${Math.round(appId)}/library_hero.jpg`;
}

function assertApiKey(apiKey: string): string {
	const key = apiKey.trim();
	if (!key) {
		throw new Error(
			bi(
				"Configure sua Steam Web API Key em Configurações → Integrações.",
				"Configure your Steam Web API Key in Settings → Integrations."
			)
		);
	}
	return key;
}

function handleSteamHttpError(status: number, contextPt: string, contextEn: string): never {
	if (status === 401 || status === 403) {
		throw new Error(
			bi(
				"Steam Web API Key inválida ou sem permissão (HTTP 401/403).",
				"Invalid or unauthorized Steam Web API Key (HTTP 401/403)."
			)
		);
	}
	if (status === 429) {
		throw new Error(
			bi(
				"Limite de requisições da Steam API atingido (HTTP 429). Aguarde um momento.",
				"Steam API rate limit reached (HTTP 429). Please wait a moment."
			)
		);
	}
	throw new Error(
		bi(
			`Erro na Steam API ao ${contextPt} (HTTP ${status}).`,
			`Steam API error while ${contextEn} (HTTP ${status}).`
		)
	);
}

export async function resolveSteamId64(rawInput: string, apiKey: string): Promise<string> {
	const key = assertApiKey(apiKey);
	const parsed = parseSteamIdInput(rawInput);
	if (parsed.kind === "empty") {
		throw new Error(
			bi(
				"Informe seu SteamID64 ou URL/nome do perfil Steam.",
				"Enter your SteamID64 or Steam profile URL/vanity name."
			)
		);
	}
	if (parsed.kind === "steamid64") {
		return parsed.value;
	}

	const url = `${STEAM_API_BASE}/ISteamUser/ResolveVanityURL/v1/?key=${encodeURIComponent(key)}&vanityurl=${encodeURIComponent(parsed.value)}`;
	const resp = await requestUrl({ url, method: "GET", throw: false });
	if (resp.status < 200 || resp.status >= 300) {
		handleSteamHttpError(
			resp.status,
			"resolver o nome do perfil",
			"resolving the profile vanity name"
		);
	}

	const payload = resp.json as {
		response?: { success?: number; steamid?: string; message?: string };
	};
	if (payload?.response?.success === 1 && payload.response.steamid) {
		return payload.response.steamid;
	}
	throw new Error(
		bi(
			`Perfil Steam "${parsed.value}" não encontrado. Você também pode colar seu SteamID64 (17 dígitos).`,
			`Steam profile "${parsed.value}" not found. You can also paste your 17-digit SteamID64.`
		)
	);
}

export async function getSteamPlayerSummary(
	steamId64: string,
	apiKey: string
): Promise<SteamPlayerSummary | null> {
	const key = assertApiKey(apiKey);
	const url = `${STEAM_API_BASE}/ISteamUser/GetPlayerSummaries/v2/?key=${encodeURIComponent(key)}&steamids=${encodeURIComponent(steamId64)}`;
	const resp = await requestUrl({ url, method: "GET", throw: false });
	if (resp.status < 200 || resp.status >= 300) {
		handleSteamHttpError(resp.status, "buscar resumo do perfil", "fetching profile summary");
	}

	const data = resp.json as {
		response?: {
			players?: Array<{
				steamid?: string;
				personaname?: string;
				profileurl?: string;
				avatarmedium?: string;
				communityvisibilitystate?: number;
			}>;
		};
	};
	const player = data?.response?.players?.[0];
	if (!player) return null;

	return {
		steamId64: player.steamid ?? steamId64,
		personaName: player.personaname ?? steamId64,
		profileUrl: player.profileurl ?? "",
		avatarMedium: player.avatarmedium ?? "",
		communityVisibilityState: Number(player.communityvisibilitystate ?? 0),
	};
}

interface RawSteamOwnedGame {
	appid?: number;
	name?: string;
	playtime_forever?: number;
	playtime_2weeks?: number;
	playtime_deck_forever?: number;
	rtime_last_played?: number;
	img_icon_url?: string;
}

export async function getSteamOwnedGames(
	steamId64: string,
	apiKey: string
): Promise<{ games: SteamOwnedGame[]; seemsPrivate: boolean }> {
	const key = assertApiKey(apiKey);
	const url =
		`${STEAM_API_BASE}/IPlayerService/GetOwnedGames/v1/` +
		`?key=${encodeURIComponent(key)}` +
		`&steamid=${encodeURIComponent(steamId64)}` +
		`&include_appinfo=1&include_played_free_games=1&skip_unvetted_apps=0`;

	const resp = await requestUrl({ url, method: "GET", throw: false });
	if (resp.status < 200 || resp.status >= 300) {
		handleSteamHttpError(
			resp.status,
			"listar biblioteca de jogos",
			"listing owned games"
		);
	}

	const data = resp.json as {
		response?: {
			game_count?: number;
			games?: RawSteamOwnedGame[];
		};
	};

	const responseObj = data?.response;
	const seemsPrivate =
		!responseObj ||
		(responseObj.game_count === undefined && !Array.isArray(responseObj.games));

	const rawList = responseObj?.games ?? [];
	const games: SteamOwnedGame[] = rawList
		.filter((g) => typeof g.appid === "number" && g.appid > 0)
		.map((g) => {
			const playtimeMinutes = Math.max(0, Number(g.playtime_forever ?? 0) || 0);
			const playtime2WeeksMinutes = Math.max(0, Number(g.playtime_2weeks ?? 0) || 0);
			const playtimeDeckMinutes = Math.max(0, Number(g.playtime_deck_forever ?? 0) || 0);
			const lastPlayedUnix = Math.max(0, Number(g.rtime_last_played ?? 0) || 0);
			return {
				appId: Math.round(g.appid as number),
				name: (g.name ?? `App ${g.appid}`).trim(),
				playtimeMinutes,
				playtimeHours: minutesToRoundedHours(playtimeMinutes),
				playtime2WeeksMinutes,
				playtime2WeeksHours: minutesToRoundedHours(playtime2WeeksMinutes),
				playtimeDeckMinutes,
				playtimeDeckHours: minutesToRoundedHours(playtimeDeckMinutes),
				lastPlayedUnix,
				lastPlayedIso: unixToIsoDate(lastPlayedUnix),
				imgIconUrl: g.img_icon_url ?? "",
			};
		});

	return { games, seemsPrivate };
}

export async function getSteamPlayerAchievements(
	steamId64: string,
	appId: number,
	apiKey: string
): Promise<SteamAchievementSummary> {
	const key = assertApiKey(apiKey);
	const cleanAppId = Math.round(appId);
	const url =
		`${STEAM_API_BASE}/ISteamUserStats/GetPlayerAchievements/v1/` +
		`?key=${encodeURIComponent(key)}` +
		`&steamid=${encodeURIComponent(steamId64)}` +
		`&appid=${encodeURIComponent(String(cleanAppId))}`;

	const resp = await requestUrl({ url, method: "GET", throw: false });

	// HTTP 400 is Steam's normal response when an app has no achievements/stats
	if (resp.status === 400) {
		return {
			appId: cleanAppId,
			hasAchievements: false,
			total: 0,
			unlocked: 0,
			percent: 0,
			isCompleted: false,
			firstUnlockIso: "",
			lastUnlockIso: "",
		};
	}

	if (resp.status < 200 || resp.status >= 300) {
		handleSteamHttpError(
			resp.status,
			`buscar conquistas do app ${cleanAppId}`,
			`fetching achievements for app ${cleanAppId}`
		);
	}

	const data = resp.json as {
		playerstats?: {
			success?: boolean;
			error?: string;
			achievements?: Array<{
				apiname?: string;
				achieved?: number;
				unlocktime?: number;
			}>;
		};
	};

	const stats = data?.playerstats;
	if (!stats || stats.success === false) {
		const errText = (stats?.error ?? "").toLowerCase();
		if (errText.includes("private")) {
			throw new Error(
				bi(
					"Detalhes de jogos/conquistas do perfil Steam estão privados.",
					"Steam profile game details/achievements are set to private."
				)
			);
		}
		return {
			appId: cleanAppId,
			hasAchievements: false,
			total: 0,
			unlocked: 0,
			percent: 0,
			isCompleted: false,
			firstUnlockIso: "",
			lastUnlockIso: "",
		};
	}

	const list = stats.achievements ?? [];
	const total = list.length;
	let unlocked = 0;
	let minUnlockUnix = 0;
	let maxUnlockUnix = 0;

	for (const ach of list) {
		if (Number(ach.achieved) === 1) {
			unlocked++;
			const ut = Number(ach.unlocktime ?? 0);
			if (Number.isFinite(ut) && ut > 0) {
				if (minUnlockUnix === 0 || ut < minUnlockUnix) {
					minUnlockUnix = ut;
				}
				if (ut > maxUnlockUnix) {
					maxUnlockUnix = ut;
				}
			}
		}
	}

	return {
		appId: cleanAppId,
		hasAchievements: total > 0,
		total,
		unlocked,
		percent: total > 0 ? Math.round((unlocked / total) * 100) : 0,
		isCompleted: total > 0 && unlocked === total,
		firstUnlockIso: unixToIsoDate(minUnlockUnix),
		lastUnlockIso: unixToIsoDate(maxUnlockUnix),
	};
}

const STEAM_REVIEW_SCORE_PT: Record<number, string> = {
	9: "Extremamente Positivas",
	8: "Muito Positivas",
	7: "Positivas",
	6: "Ligeiramente Positivas",
	5: "Neutras",
	4: "Ligeiramente Negativas",
	3: "Negativas",
	2: "Muito Negativas",
	1: "Extremamente Negativas",
};

const STEAM_REVIEW_DESC_PT: Record<string, string> = {
	"overwhelmingly positive": "Extremamente Positivas",
	"very positive": "Muito Positivas",
	positive: "Positivas",
	"mostly positive": "Ligeiramente Positivas",
	mixed: "Neutras",
	"mostly negative": "Ligeiramente Negativas",
	negative: "Negativas",
	"very negative": "Muito Negativas",
	"overwhelmingly negative": "Extremamente Negativas",
};

export function translateSteamReviewDesc(reviewScore: number, rawDesc = ""): string {
	const byDesc = STEAM_REVIEW_DESC_PT[rawDesc.trim().toLowerCase()];
	if (byDesc) return getSteamReviewLabel(byDesc);
	const byScore = STEAM_REVIEW_SCORE_PT[Math.round(reviewScore)];
	if (byScore) return getSteamReviewLabel(byScore);
	return getSteamReviewLabel(rawDesc.trim());
}

export function computeSteamReviewTier(
	percent: number,
	totalReviews: number
): { reviewScore: number; descriptionPt: string } {
	if (totalReviews < 10) {
		return { reviewScore: 0, descriptionPt: getSteamReviewLabel("Poucas análises") };
	}
	if (percent >= 95 && totalReviews >= 500) {
		return { reviewScore: 9, descriptionPt: getSteamReviewLabel("Extremamente Positivas") };
	}
	if (percent >= 80 && totalReviews >= 50) {
		return { reviewScore: 8, descriptionPt: getSteamReviewLabel("Muito Positivas") };
	}
	if (percent >= 80) {
		return { reviewScore: 7, descriptionPt: getSteamReviewLabel("Positivas") };
	}
	if (percent >= 70) {
		return { reviewScore: 6, descriptionPt: getSteamReviewLabel("Ligeiramente Positivas") };
	}
	if (percent >= 40) {
		return { reviewScore: 5, descriptionPt: getSteamReviewLabel("Neutras") };
	}
	if (percent >= 20) {
		return { reviewScore: 4, descriptionPt: getSteamReviewLabel("Ligeiramente Negativas") };
	}
	if (totalReviews >= 500) {
		return { reviewScore: 1, descriptionPt: getSteamReviewLabel("Extremamente Negativas") };
	}
	if (totalReviews >= 50) {
		return { reviewScore: 2, descriptionPt: getSteamReviewLabel("Muito Negativas") };
	}
	return { reviewScore: 3, descriptionPt: getSteamReviewLabel("Negativas") };
}

export function getSteamReviewColor(percent: number | null): string {
	if (percent === null || Number.isNaN(percent)) return "#9ca3af";
	if (percent >= 85) return "#4ade80";
	if (percent >= 70) return "#66c0f4";
	if (percent >= 40) return "#facc15";
	return "#f87171";
}

interface RawHistogramBucket {
	recommendations_up?: number;
	recommendations_down?: number;
}

interface RawHistogramResponse {
	success?: number;
	results?: {
		rollups?: RawHistogramBucket[];
		recent?: RawHistogramBucket[];
	};
}

/**
 * Fetches all-time community review summary from Steam's public appreviewhistogram endpoint (no API key or age-gate).
 */
export async function getSteamAppReviews(appId: number): Promise<SteamReviewSummary | null> {
	const cleanAppId = Math.round(appId);
	if (!Number.isFinite(cleanAppId) || cleanAppId <= 0) return null;

	const url = `${STEAM_STORE_BASE}/appreviewhistogram/${cleanAppId}?l=english`;
	const resp = await requestUrl({ url, method: "GET", throw: false });
	if (resp.status < 200 || resp.status >= 300) return null;

	let data: RawHistogramResponse | null = null;
	try {
		data = (resp.json ?? JSON.parse(resp.text)) as RawHistogramResponse;
	} catch {
		return null;
	}

	if (!data || data.success !== 1 || !data.results) return null;
	const buckets =
		Array.isArray(data.results.rollups) && data.results.rollups.length > 0
			? data.results.rollups
			: Array.isArray(data.results.recent)
				? data.results.recent
				: [];

	let totalPositive = 0;
	let totalNegative = 0;
	for (const b of buckets) {
		totalPositive += Math.max(0, Number(b.recommendations_up ?? 0) || 0);
		totalNegative += Math.max(0, Number(b.recommendations_down ?? 0) || 0);
	}

	const totalReviews = totalPositive + totalNegative;
	if (totalReviews <= 0) return null;

	const percent = Math.round((totalPositive / totalReviews) * 100);
	const { reviewScore, descriptionPt } = computeSteamReviewTier(percent, totalReviews);

	return {
		appId: cleanAppId,
		totalReviews,
		totalPositive,
		totalNegative,
		percent,
		reviewScore,
		descriptionPt,
	};
}

export async function testSteamConnection(
	apiKey: string,
	rawSteamId: string
): Promise<SteamConnectionTestResult> {
	if (!apiKey.trim()) {
		return {
			ok: false,
			message: bi(
				"Informe sua Steam Web API Key antes de testar.",
				"Enter your Steam Web API Key before testing."
			),
		};
	}
	if (!rawSteamId.trim()) {
		return {
			ok: false,
			message: bi(
				"Informe seu SteamID64 ou URL/nome do perfil Steam.",
				"Enter your SteamID64 or Steam profile URL/vanity name."
			),
		};
	}

	try {
		const steamId64 = await resolveSteamId64(rawSteamId, apiKey);
		const summary = await getSteamPlayerSummary(steamId64, apiKey);
		if (!summary) {
			return {
				ok: false,
				message: bi(
					`SteamID64 ${steamId64} não retornou nenhum perfil público.`,
					`SteamID64 ${steamId64} did not return any public profile.`
				),
			};
		}

		const { games, seemsPrivate } = await getSteamOwnedGames(steamId64, apiKey);
		if (seemsPrivate) {
			return {
				ok: false,
				steamId64,
				personaName: summary.personaName,
				ownedGamesCount: 0,
				gameDetailsPrivate: true,
				message: bi(
					`Perfil "${summary.personaName}" encontrado, mas "Detalhes do jogo" parece estar privado na Steam. Deixe como Público nas configurações de privacidade.`,
					`Profile "${summary.personaName}" found, but "Game details" appears to be private on Steam. Set it to Public in your Steam privacy settings.`
				),
			};
		}

		return {
			ok: true,
			steamId64,
			personaName: summary.personaName,
			ownedGamesCount: games.length,
			gameDetailsPrivate: false,
			message: bi(
				`Conectado como ${summary.personaName} (${games.length} jogos encontrados na biblioteca Steam)!`,
				`Connected as ${summary.personaName} (${games.length} games found in Steam library)!`
			),
		};
	} catch (err) {
		return {
			ok: false,
			message:
				err instanceof Error
					? err.message
					: bi("Erro ao conectar à Steam Web API.", "Error connecting to Steam Web API."),
		};
	}
}
