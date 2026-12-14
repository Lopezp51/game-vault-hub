import { requestUrl } from "obsidian";
import type { RawgGameDetails, RawgSearchResult } from "../types/game";
import { mapRawgPlatformsToVault, normalizeRawgGenreName } from "../data/consoles";
import { bi } from "../i18n";

const RAWG_BASE_URL = "https://api.rawg.io/api";

interface RawgRawNamed {
	name?: string;
	slug?: string;
}

interface RawgRawPlatformWrapper {
	platform?: RawgRawNamed;
}

export interface RawgRawGame {
	id?: number;
	slug?: string;
	name?: string;
	released?: string | null;
	background_image?: string | null;
	metacritic?: number | null;
	playtime?: number | null;
	rating?: number;
	ratings_count?: number;
	description_raw?: string;
	genres?: RawgRawNamed[];
	platforms?: RawgRawPlatformWrapper[];
	developers?: RawgRawNamed[];
	publishers?: RawgRawNamed[];
	tags?: RawgRawNamed[];
}

export function mapRawgSearchItem(item: RawgRawGame): RawgSearchResult {
	const rawGenres = (item.genres ?? [])
		.map((g) => normalizeRawgGenreName(g.name ?? ""))
		.filter(Boolean);
	const rawPlatforms = (item.platforms ?? [])
		.map((p) => p.platform?.name ?? "")
		.filter(Boolean);

	return {
		id: Number(item.id ?? 0),
		slug: item.slug ?? "",
		name: item.name ?? "",
		released: item.released ?? "",
		backgroundImage: item.background_image ?? null,
		metacritic: typeof item.metacritic === "number" ? item.metacritic : null,
		playtime: typeof item.playtime === "number" && item.playtime > 0 ? item.playtime : null,
		rating: typeof item.rating === "number" ? item.rating : 0,
		ratingsCount: typeof item.ratings_count === "number" ? item.ratings_count : 0,
		genres: Array.from(new Set(rawGenres)),
		platforms: mapRawgPlatformsToVault(rawPlatforms),
	};
}

export function inferModeFromRawgTags(tags: string[]): string {
	const lower = tags.map((t) => t.toLowerCase());
	const hasSingle = lower.some((t) => t.includes("singleplayer") || t.includes("single-player"));
	const hasMulti = lower.some(
		(t) =>
			t.includes("multiplayer") ||
			t.includes("co-op") ||
			t.includes("coop") ||
			t.includes("mmo") ||
			t.includes("pvp")
	);
	if (hasSingle) return "Singleplayer";
	if (hasMulti) return "Multiplayer";
	return "";
}

export function mapRawgGameDetails(item: RawgRawGame): RawgGameDetails {
	const base = mapRawgSearchItem(item);
	const developers = Array.from(
		new Set((item.developers ?? []).map((d) => (d.name ?? "").trim()).filter(Boolean))
	);
	const publishers = Array.from(
		new Set((item.publishers ?? []).map((p) => (p.name ?? "").trim()).filter(Boolean))
	);
	const tags = (item.tags ?? []).map((t) => (t.name ?? "").trim()).filter(Boolean);

	return {
		...base,
		descriptionRaw: (item.description_raw ?? "").trim(),
		developers,
		publishers,
		tags,
		inferredMode: inferModeFromRawgTags(tags),
	};
}

export async function searchRawgGames(
	query: string,
	apiKey: string,
	pageSize = 12
): Promise<RawgSearchResult[]> {
	const key = apiKey.trim();
	if (!key) {
		throw new Error(
			bi(
				"Configure sua RAWG API Key nas configurações do Game Vault Hub.",
				"Configure your RAWG API Key in Game Vault Hub settings."
			)
		);
	}
	const q = query.trim();
	if (!q) return [];

	const url = `${RAWG_BASE_URL}/games?key=${encodeURIComponent(key)}&search=${encodeURIComponent(q)}&page_size=${pageSize}`;
	const resp = await requestUrl({
		url,
		method: "GET",
		throw: false,
	});

	if (resp.status === 401 || resp.status === 403) {
		throw new Error(
			bi(
				"RAWG API Key inválida ou sem permissão (HTTP 401/403).",
				"Invalid or unauthorized RAWG API Key (HTTP 401/403)."
			)
		);
	}
	if (resp.status === 429) {
		throw new Error(
			bi(
				"Limite de requisições da API RAWG atingido (HTTP 429). Tente em instantes.",
				"RAWG API rate limit reached (HTTP 429). Try again shortly."
			)
		);
	}
	if (resp.status < 200 || resp.status >= 300) {
		throw new Error(
			bi(`Erro na API RAWG (HTTP ${resp.status}).`, `RAWG API error (HTTP ${resp.status}).`)
		);
	}

	const data = resp.json as { results?: RawgRawGame[] };
	return (data?.results ?? []).map(mapRawgSearchItem);
}

export async function getRawgGameDetails(
	id: number,
	apiKey: string
): Promise<RawgGameDetails> {
	const key = apiKey.trim();
	if (!key) {
		throw new Error(
			bi(
				"Configure sua RAWG API Key nas configurações do Game Vault Hub.",
				"Configure your RAWG API Key in Game Vault Hub settings."
			)
		);
	}

	const url = `${RAWG_BASE_URL}/games/${encodeURIComponent(String(id))}?key=${encodeURIComponent(key)}`;
	const resp = await requestUrl({
		url,
		method: "GET",
		throw: false,
	});

	if (resp.status === 401 || resp.status === 403) {
		throw new Error(
			bi(
				"RAWG API Key inválida ou sem permissão.",
				"Invalid or unauthorized RAWG API Key."
			)
		);
	}
	if (resp.status < 200 || resp.status >= 300) {
		throw new Error(
			bi(
				`Erro ao carregar detalhes do jogo no RAWG (HTTP ${resp.status}).`,
				`Error loading game details from RAWG (HTTP ${resp.status}).`
			)
		);
	}

	return mapRawgGameDetails(resp.json as RawgRawGame);
}

export async function testRawgConnection(
	apiKey: string
): Promise<{ ok: boolean; message: string }> {
	const key = apiKey.trim();
	if (!key) {
		return {
			ok: false,
			message: bi(
				"Informe sua RAWG API Key antes de testar.",
				"Enter your RAWG API Key before testing."
			),
		};
	}
	try {
		const results = await searchRawgGames("Portal", key, 1);
		if (results.length > 0) {
			return {
				ok: true,
				message: bi(
					`Conectado com sucesso! (Exemplo: ${results[0].name})`,
					`Connected successfully! (Sample: ${results[0].name})`
				),
			};
		}
		return {
			ok: true,
			message: bi("Conectado com sucesso à API RAWG!", "Successfully connected to RAWG API!"),
		};
	} catch (err) {
		return {
			ok: false,
			message:
				err instanceof Error
					? err.message
					: bi("Erro ao conectar à API RAWG.", "Error connecting to RAWG API."),
		};
	}
}

