import { requestUrl } from "obsidian";
import type {
	SteamAchievementSummary,
	SteamConnectionTestResult,
	SteamOwnedGame,
	SteamPlayerSummary,
} from "../types/game";

const STEAM_API_BASE = "https://api.steampowered.com";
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
		throw new Error("Configure sua Steam Web API Key em Configurações → Integrações.");
	}
	return key;
}

function handleSteamHttpError(status: number, context: string): never {
	if (status === 401 || status === 403) {
		throw new Error("Steam Web API Key inválida ou sem permissão (HTTP 401/403).");
	}
	if (status === 429) {
		throw new Error("Limite de requisições da Steam API atingido (HTTP 429). Aguarde um momento.");
	}
	throw new Error(`Erro na Steam API ao ${context} (HTTP ${status}).`);
}

export async function resolveSteamId64(rawInput: string, apiKey: string): Promise<string> {
	const key = assertApiKey(apiKey);
	const parsed = parseSteamIdInput(rawInput);
	if (parsed.kind === "empty") {
		throw new Error("Informe seu SteamID64 ou URL/nome do perfil Steam.");
	}
	if (parsed.kind === "steamid64") {
		return parsed.value;
	}

	const url = `${STEAM_API_BASE}/ISteamUser/ResolveVanityURL/v1/?key=${encodeURIComponent(key)}&vanityurl=${encodeURIComponent(parsed.value)}`;
	const resp = await requestUrl({ url, method: "GET", throw: false });
	if (resp.status < 200 || resp.status >= 300) {
		handleSteamHttpError(resp.status, "resolver o nome do perfil");
	}

	const payload = resp.json as {
		response?: { success?: number; steamid?: string; message?: string };
	};
	if (payload?.response?.success === 1 && payload.response.steamid) {
		return payload.response.steamid;
	}
	throw new Error(
		`Perfil Steam "${parsed.value}" não encontrado. Você também pode colar seu SteamID64 (17 dígitos).`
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
		handleSteamHttpError(resp.status, "buscar resumo do perfil");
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
		handleSteamHttpError(resp.status, "listar biblioteca de jogos");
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
			const lastPlayedUnix = Math.max(0, Number(g.rtime_last_played ?? 0) || 0);
			return {
				appId: Math.round(g.appid as number),
				name: (g.name ?? `App ${g.appid}`).trim(),
				playtimeMinutes,
				playtimeHours: minutesToRoundedHours(playtimeMinutes),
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
			isCompleted: false,
			lastUnlockIso: "",
		};
	}

	if (resp.status < 200 || resp.status >= 300) {
		handleSteamHttpError(resp.status, `buscar conquistas do app ${cleanAppId}`);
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
			throw new Error("Detalhes de jogos/conquistas do perfil Steam estão privados.");
		}
		return {
			appId: cleanAppId,
			hasAchievements: false,
			total: 0,
			unlocked: 0,
			isCompleted: false,
			lastUnlockIso: "",
		};
	}

	const list = stats.achievements ?? [];
	const total = list.length;
	let unlocked = 0;
	let maxUnlockUnix = 0;

	for (const ach of list) {
		if (Number(ach.achieved) === 1) {
			unlocked++;
			const ut = Number(ach.unlocktime ?? 0);
			if (Number.isFinite(ut) && ut > maxUnlockUnix) {
				maxUnlockUnix = ut;
			}
		}
	}

	return {
		appId: cleanAppId,
		hasAchievements: total > 0,
		total,
		unlocked,
		isCompleted: total > 0 && unlocked === total,
		lastUnlockIso: unixToIsoDate(maxUnlockUnix),
	};
}

export async function testSteamConnection(
	apiKey: string,
	rawSteamId: string
): Promise<SteamConnectionTestResult> {
	if (!apiKey.trim()) {
		return { ok: false, message: "Informe sua Steam Web API Key antes de testar." };
	}
	if (!rawSteamId.trim()) {
		return { ok: false, message: "Informe seu SteamID64 ou URL/nome do perfil Steam." };
	}

	try {
		const steamId64 = await resolveSteamId64(rawSteamId, apiKey);
		const summary = await getSteamPlayerSummary(steamId64, apiKey);
		if (!summary) {
			return {
				ok: false,
				message: `SteamID64 ${steamId64} não retornou nenhum perfil público.`,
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
				message: `Perfil "${summary.personaName}" encontrado, mas "Detalhes do jogo" parece estar privado na Steam. Deixe como Público nas configurações de privacidade.`,
			};
		}

		return {
			ok: true,
			steamId64,
			personaName: summary.personaName,
			ownedGamesCount: games.length,
			gameDetailsPrivate: false,
			message: `Conectado como ${summary.personaName} (${games.length} jogos encontrados na biblioteca Steam)!`,
		};
	} catch (err) {
		return {
			ok: false,
			message: err instanceof Error ? err.message : "Erro ao conectar à Steam Web API.",
		};
	}
}
