import { requestUrl } from "obsidian";
import type {
	GameEditableFields,
	GameRecord,
	IgdbConnectionTestResult,
	IgdbGameSearchResult,
	IgdbLookupResult,
	IgdbTimeToBeat,
} from "../types/game";
import { normalizeTitleForMatch } from "../data/steamSync";
import { bi } from "../i18n";

const TWITCH_TOKEN_URL = "https://id.twitch.tv/oauth2/token";
const IGDB_API_BASE = "https://api.igdb.com/v4";
const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000;

export interface IgdbCredentials {
	clientId: string;
	clientSecret: string;
	accessToken?: string;
	tokenExpiresAt?: number;
	onTokenRefreshed?: (token: string, expiresAt: number) => void | Promise<void>;
}

/**
 * Converts IGDB time-to-beat seconds into clean display hours:
 * - < 10h: 1 decimal place (e.g. 6.5h)
 * - >= 10h: rounded integer (e.g. 58h, 132h)
 */
export function secondsToIgdbHours(seconds: unknown): number | null {
	const n = typeof seconds === "number" ? seconds : Number(seconds);
	if (!Number.isFinite(n) || n <= 0) return null;
	const hours = n / 3600;
	if (hours < 0.2) return 0.5;
	if (hours < 10) return Math.round(hours * 10) / 10;
	return Math.round(hours);
}

export function getIgdbGameUrl(slug: string): string {
	const clean = (slug ?? "").trim();
	return clean ? `https://www.igdb.com/games/${encodeURIComponent(clean)}` : "https://www.igdb.com";
}

function escapeApicalypseString(input: string): string {
	return input.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]+/g, " ").trim();
}

function stripPlatformSuffix(title: string): string {
	return title
		.replace(/\s*[-–—]\s*(pc|ps1|ps2|ps3|ps4|ps5|xbox|switch)\s*$/i, "")
		.replace(/\s*\((pc|steam|ps1|ps2|ps3|ps4|ps5|xbox|switch)\)\s*$/i, "")
		.trim();
}

function unixToYear(unixSeconds: unknown): number | null {
	const n = typeof unixSeconds === "number" ? unixSeconds : Number(unixSeconds);
	if (!Number.isFinite(n) || n <= 0) return null;
	const y = new Date(n * 1000).getUTCFullYear();
	return y >= 1970 && y <= 2100 ? y : null;
}

export async function fetchTwitchAppToken(
	clientId: string,
	clientSecret: string
): Promise<{ accessToken: string; expiresAt: number }> {
	const cid = clientId.trim();
	const secret = clientSecret.trim();
	if (!cid || !secret) {
		throw new Error(
			bi(
				"Informe Client ID e Client Secret da Twitch em Configurações → Integrações → IGDB.",
				"Enter Twitch Client ID and Client Secret in Settings → Integrations → IGDB."
			)
		);
	}

	const url =
		`${TWITCH_TOKEN_URL}?client_id=${encodeURIComponent(cid)}` +
		`&client_secret=${encodeURIComponent(secret)}&grant_type=client_credentials`;

	const resp = await requestUrl({ url, method: "POST", throw: false });
	if (resp.status === 400 || resp.status === 401 || resp.status === 403) {
		throw new Error(
			bi(
				"Credenciais Twitch/IGDB inválidas (verifique Client ID, Client Secret e se o Client Type está como Confidential).",
				"Invalid Twitch/IGDB credentials (check Client ID, Client Secret, and ensure Client Type is Confidential)."
			)
		);
	}
	if (resp.status < 200 || resp.status >= 300) {
		throw new Error(
			bi(
				`Erro ao autenticar na Twitch OAuth2 (HTTP ${resp.status}).`,
				`Twitch OAuth2 authentication error (HTTP ${resp.status}).`
			)
		);
	}

	const data = (resp.json ?? JSON.parse(resp.text)) as {
		access_token?: string;
		expires_in?: number;
	};
	if (!data?.access_token) {
		throw new Error(
			bi(
				"Twitch OAuth2 não retornou um access_token válido.",
				"Twitch OAuth2 did not return a valid access_token."
			)
		);
	}
	const expiresInSec = Math.max(300, Number(data.expires_in ?? 3600) || 3600);
	const expiresAt = Date.now() + expiresInSec * 1000;
	return { accessToken: data.access_token, expiresAt };
}

async function ensureIgdbToken(creds: IgdbCredentials, forceRefresh = false): Promise<string> {
	const cached = (creds.accessToken ?? "").trim();
	const expiresAt = creds.tokenExpiresAt ?? 0;
	if (!forceRefresh && cached && expiresAt > Date.now() + TOKEN_REFRESH_MARGIN_MS) {
		return cached;
	}
	const fresh = await fetchTwitchAppToken(creds.clientId, creds.clientSecret);
	creds.accessToken = fresh.accessToken;
	creds.tokenExpiresAt = fresh.expiresAt;
	if (creds.onTokenRefreshed) {
		await creds.onTokenRefreshed(fresh.accessToken, fresh.expiresAt);
	}
	return fresh.accessToken;
}

async function igdbPost<T>(endpoint: string, body: string, creds: IgdbCredentials): Promise<T> {
	const clientId = creds.clientId.trim();
	if (!clientId || !creds.clientSecret.trim()) {
		throw new Error(
			bi(
				"Configure IGDB Client ID e Client Secret em Configurações → Integrações.",
				"Configure IGDB Client ID and Client Secret in Settings → Integrations."
			)
		);
	}

	let token = await ensureIgdbToken(creds, false);
	let resp = await requestUrl({
		url: `${IGDB_API_BASE}/${endpoint}`,
		method: "POST",
		headers: {
			"Client-ID": clientId,
			Authorization: `Bearer ${token}`,
			Accept: "application/json",
			"Content-Type": "text/plain",
		},
		body,
		throw: false,
	});

	// Auto-refresh expired/revoked OAuth2 token once on HTTP 401
	if (resp.status === 401) {
		token = await ensureIgdbToken(creds, true);
		resp = await requestUrl({
			url: `${IGDB_API_BASE}/${endpoint}`,
			method: "POST",
			headers: {
				"Client-ID": clientId,
				Authorization: `Bearer ${token}`,
				Accept: "application/json",
				"Content-Type": "text/plain",
			},
			body,
			throw: false,
		});
	}

	if (resp.status === 429) {
		throw new Error(
			bi(
				"Limite de requisições da IGDB API atingido (HTTP 429). Aguarde alguns segundos.",
				"IGDB API rate limit reached (HTTP 429). Please wait a few seconds."
			)
		);
	}
	if (resp.status < 200 || resp.status >= 300) {
		throw new Error(
			bi(
				`Erro na IGDB API (${endpoint}: HTTP ${resp.status}).`,
				`IGDB API error (${endpoint}: HTTP ${resp.status}).`
			)
		);
	}

	return (resp.json ?? JSON.parse(resp.text)) as T;
}

interface RawIgdbGame {
	id?: number;
	name?: string;
	slug?: string;
	first_release_date?: number;
	url?: string;
}

interface RawIgdbTimeToBeat {
	game_id?: number;
	hastily?: number;
	normally?: number;
	completely?: number;
	count?: number;
}

export async function searchIgdbGames(
	query: string,
	creds: IgdbCredentials,
	limit = 8
): Promise<IgdbGameSearchResult[]> {
	const clean = escapeApicalypseString(stripPlatformSuffix(query));
	if (!clean) return [];

	const body = `search "${clean}"; fields id, name, slug, first_release_date, url; limit ${Math.min(20, Math.max(1, limit))};`;
	const rows = await igdbPost<RawIgdbGame[]>("games", body, creds);
	if (!Array.isArray(rows)) return [];

	return rows
		.filter((r) => typeof r.id === "number" && r.id > 0 && Boolean(r.name))
		.map((r) => ({
			id: Math.round(r.id as number),
			slug: (r.slug ?? "").trim(),
			name: (r.name ?? "").trim(),
			releaseYear: unixToYear(r.first_release_date),
			url: (r.url ?? "").trim() || getIgdbGameUrl(r.slug ?? ""),
		}));
}

export async function getIgdbGameById(
	igdbId: number,
	creds: IgdbCredentials
): Promise<IgdbGameSearchResult | null> {
	const cleanId = Math.round(igdbId);
	if (!Number.isFinite(cleanId) || cleanId <= 0) return null;
	const body = `fields id, name, slug, first_release_date, url; where id = ${cleanId}; limit 1;`;
	const rows = await igdbPost<RawIgdbGame[]>("games", body, creds);
	const r = Array.isArray(rows) ? rows[0] : null;
	if (!r || !r.id || !r.name) return null;
	return {
		id: Math.round(r.id),
		slug: (r.slug ?? "").trim(),
		name: r.name.trim(),
		releaseYear: unixToYear(r.first_release_date),
		url: (r.url ?? "").trim() || getIgdbGameUrl(r.slug ?? ""),
	};
}

export async function getIgdbTimeToBeat(
	igdbGameId: number,
	creds: IgdbCredentials
): Promise<IgdbTimeToBeat | null> {
	const cleanId = Math.round(igdbGameId);
	if (!Number.isFinite(cleanId) || cleanId <= 0) return null;

	const body = `fields game_id, hastily, normally, completely, count; where game_id = ${cleanId}; limit 1;`;
	const rows = await igdbPost<RawIgdbTimeToBeat[]>("game_time_to_beats", body, creds);
	const row = Array.isArray(rows) ? rows[0] : null;
	if (!row) return null;

	const hastilyHours = secondsToIgdbHours(row.hastily);
	const normallyHours = secondsToIgdbHours(row.normally);
	const completelyHours = secondsToIgdbHours(row.completely);
	if (hastilyHours === null && normallyHours === null && completelyHours === null) {
		return null;
	}

	return {
		gameId: cleanId,
		hastilyHours,
		normallyHours,
		completelyHours,
		count: Math.max(0, Math.round(Number(row.count ?? 0) || 0)),
	};
}

/**
 * Picks the best IGDB candidate for a Vault note using normalized title similarity + release year bonus.
 */
export function pickBestIgdbMatch(
	results: IgdbGameSearchResult[],
	targetTitle: string,
	releaseYear?: number | null
): IgdbGameSearchResult | null {
	if (!results || results.length === 0) return null;
	const targetNorm = normalizeTitleForMatch(stripPlatformSuffix(targetTitle));
	if (!targetNorm) return results[0];

	const targetTokens = new Set(targetNorm.split(/\s+/).filter(Boolean));

	let best: { item: IgdbGameSearchResult; score: number } | null = null;
	for (const item of results) {
		const norm = normalizeTitleForMatch(item.name);
		let score = 0;
		if (norm === targetNorm) {
			score += 100;
		} else {
			const tokens = new Set(norm.split(/\s+/).filter(Boolean));
			let inter = 0;
			for (const t of targetTokens) {
				if (tokens.has(t)) inter++;
			}
			const union = new Set([...targetTokens, ...tokens]).size;
			score += union > 0 ? (inter / union) * 65 : 0;
		}

		if (releaseYear && item.releaseYear) {
			const diff = Math.abs(releaseYear - item.releaseYear);
			if (diff === 0) score += 25;
			else if (diff === 1) score += 12;
			else if (diff > 5) score -= 10;
		}

		if (!best || score > best.score) {
			best = { item, score };
		}
	}

	return best && best.score >= 45 ? best.item : null;
}

export async function lookupIgdbGameWithTimeToBeat(
	query: string,
	creds: IgdbCredentials,
	options?: { existingIgdbId?: number | null; releaseYear?: number | null }
): Promise<IgdbLookupResult | null> {
	let matched: IgdbGameSearchResult | null = null;

	if (options?.existingIgdbId && options.existingIgdbId > 0) {
		matched = await getIgdbGameById(options.existingIgdbId, creds);
	}

	if (!matched) {
		const results = await searchIgdbGames(query, creds, 8);
		matched = pickBestIgdbMatch(results, query, options?.releaseYear);
	}

	if (!matched) return null;
	const ttb = await getIgdbTimeToBeat(matched.id, creds);
	return { game: matched, ttb };
}

export interface IgdbPatchResult {
	patch: Partial<GameEditableFields>;
	changes: string[];
	hasChanges: boolean;
	usedFallbackRawg: boolean;
}

/**
 * Builds a clean frontmatter patch from an IGDB lookup result.
 * Uses IGDB `normally` (or `hastily`) as primary `tempoEstimadoHoras`, falling back to RAWG playtime if IGDB has no TTB record.
 */
export function computeIgdbTimeToBeatPatch(
	game: Pick<
		GameRecord,
		"igdbId" | "igdbSlug" | "tempoEstimadoHoras" | "tempoEstimadoRapido" | "tempoEstimado100"
	>,
	lookup: IgdbLookupResult,
	rawgFallbackHours?: number | null
): IgdbPatchResult {
	const patch: Partial<GameEditableFields> = {};
	const changes: string[] = [];
	let usedFallbackRawg = false;

	if (game.igdbId !== lookup.game.id) {
		patch.igdbId = lookup.game.id;
		changes.push(`igdb_id: ${lookup.game.id}`);
	}
	if (lookup.game.slug && game.igdbSlug !== lookup.game.slug) {
		patch.igdbSlug = lookup.game.slug;
	}

	const ttb = lookup.ttb;
	if (ttb) {
		const primaryNormal = ttb.normallyHours ?? ttb.hastilyHours;
		if (primaryNormal !== null && primaryNormal !== game.tempoEstimadoHoras) {
			patch.tempoEstimadoHoras = primaryNormal;
			changes.push(`Normal: ~${primaryNormal}h`);
		}
		if (ttb.hastilyHours !== null && ttb.hastilyHours !== game.tempoEstimadoRapido) {
			patch.tempoEstimadoRapido = ttb.hastilyHours;
			changes.push(`Rápido: ~${ttb.hastilyHours}h`);
		}
		if (ttb.completelyHours !== null && ttb.completelyHours !== game.tempoEstimado100) {
			patch.tempoEstimado100 = ttb.completelyHours;
			changes.push(`100%: ~${ttb.completelyHours}h`);
		}
	} else if (
		(game.tempoEstimadoHoras === null || game.tempoEstimadoHoras <= 0) &&
		rawgFallbackHours &&
		rawgFallbackHours > 0
	) {
		patch.tempoEstimadoHoras = rawgFallbackHours;
		changes.push(`Fallback RAWG: ~${rawgFallbackHours}h`);
		usedFallbackRawg = true;
	}

	return {
		patch,
		changes,
		hasChanges: changes.length > 0,
		usedFallbackRawg,
	};
}

export async function testIgdbConnection(
	clientId: string,
	clientSecret: string
): Promise<IgdbConnectionTestResult> {
	if (!clientId.trim() || !clientSecret.trim()) {
		return {
			ok: false,
			message: bi(
				"Informe tanto o Client ID quanto o Client Secret da Twitch antes de testar.",
				"Enter both Twitch Client ID and Client Secret before testing."
			),
		};
	}

	try {
		const { accessToken, expiresAt } = await fetchTwitchAppToken(clientId, clientSecret);
		const creds: IgdbCredentials = {
			clientId: clientId.trim(),
			clientSecret: clientSecret.trim(),
			accessToken,
			tokenExpiresAt: expiresAt,
		};
		const probe = await getIgdbTimeToBeat(119133, creds); // Elden Ring probe
		const sample = probe?.normallyHours
			? bi(
					` (teste Elden Ring: ~${probe.normallyHours}h)`,
					` (Elden Ring probe: ~${probe.normallyHours}h)`
				)
			: "";
		return {
			ok: true,
			accessToken,
			expiresAt,
			message: bi(
				`Conectado à IGDB API via Twitch OAuth2 com sucesso!${sample}`,
				`Successfully connected to IGDB API via Twitch OAuth2!${sample}`
			),
		};
	} catch (err) {
		return {
			ok: false,
			message:
				err instanceof Error
					? err.message
					: bi("Erro ao conectar à IGDB API.", "Error connecting to IGDB API."),
		};
	}
}
