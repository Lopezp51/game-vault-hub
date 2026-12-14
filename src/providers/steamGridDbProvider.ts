import { requestUrl } from "obsidian";
import type { SteamGridDbGame, SteamGridDbImage } from "../types/game";
import { bi } from "../i18n";

const SGDB_BASE_URL = "https://www.steamgriddb.com/api/v2";

export interface SgdbRawGame {
	id?: number;
	name?: string;
	verified?: boolean;
	release_date?: number;
}

export interface SgdbRawImage {
	id?: number;
	url?: string;
	thumb?: string;
	width?: number;
	height?: number;
	style?: string;
	score?: number;
	mime?: string;
}

export function mapSteamGridDbGame(raw: SgdbRawGame): SteamGridDbGame {
	return {
		id: Number(raw.id ?? 0),
		name: (raw.name ?? "").trim(),
		verified: Boolean(raw.verified),
		releaseDate: typeof raw.release_date === "number" ? raw.release_date : undefined,
	};
}

export function mapSteamGridDbImage(raw: SgdbRawImage): SteamGridDbImage {
	return {
		id: Number(raw.id ?? 0),
		url: raw.url ?? "",
		thumb: raw.thumb ?? raw.url ?? "",
		width: Number(raw.width ?? 0),
		height: Number(raw.height ?? 0),
		style: raw.style ?? "",
		score: Number(raw.score ?? 0),
		mime: raw.mime ?? "image/png",
	};
}

function sgdbHeaders(apiKey: string): Record<string, string> {
	return {
		Authorization: `Bearer ${apiKey.trim()}`,
		Accept: "application/json",
	};
}

export async function searchSteamGridDbGames(
	term: string,
	apiKey: string
): Promise<SteamGridDbGame[]> {
	const key = apiKey.trim();
	if (!key) {
		throw new Error(
			bi(
				"Configure sua SteamGridDB API Key nas configurações do Game Vault Hub.",
				"Configure your SteamGridDB API Key in Game Vault Hub settings."
			)
		);
	}
	const cleanTerm = term.trim();
	if (!cleanTerm) return [];

	const url = `${SGDB_BASE_URL}/search/autocomplete/${encodeURIComponent(cleanTerm)}`;
	const resp = await requestUrl({
		url,
		method: "GET",
		headers: sgdbHeaders(key),
		throw: false,
	});

	if (resp.status === 401 || resp.status === 403) {
		throw new Error(
			bi(
				"SteamGridDB API Key inválida ou sem permissão (HTTP 401/403).",
				"Invalid or unauthorized SteamGridDB API Key (HTTP 401/403)."
			)
		);
	}
	if (resp.status === 404) {
		return [];
	}
	if (resp.status < 200 || resp.status >= 300) {
		throw new Error(
			bi(
				`Erro na API SteamGridDB (HTTP ${resp.status}).`,
				`SteamGridDB API error (HTTP ${resp.status}).`
			)
		);
	}

	const payload = resp.json as { success?: boolean; data?: SgdbRawGame[] };
	return (payload?.data ?? []).map(mapSteamGridDbGame);
}

export async function getSteamGridDbVerticalGrids(
	gameId: number,
	apiKey: string
): Promise<SteamGridDbImage[]> {
	const key = apiKey.trim();
	if (!key) {
		throw new Error(
			bi(
				"Configure sua SteamGridDB API Key nas configurações do Game Vault Hub.",
				"Configure your SteamGridDB API Key in Game Vault Hub settings."
			)
		);
	}

	const url = `${SGDB_BASE_URL}/grids/game/${encodeURIComponent(String(gameId))}?dimensions=600x900,660x930,342x482&types=static`;
	const resp = await requestUrl({
		url,
		method: "GET",
		headers: sgdbHeaders(key),
		throw: false,
	});

	if (resp.status === 401 || resp.status === 403) {
		throw new Error(bi("SteamGridDB API Key inválida.", "Invalid SteamGridDB API Key."));
	}
	if (resp.status === 404) return [];
	if (resp.status < 200 || resp.status >= 300) {
		throw new Error(
			bi(
				`Erro ao buscar capas no SteamGridDB (HTTP ${resp.status}).`,
				`Error fetching covers from SteamGridDB (HTTP ${resp.status}).`
			)
		);
	}

	const payload = resp.json as { success?: boolean; data?: SgdbRawImage[] };
	const items = (payload?.data ?? []).map(mapSteamGridDbImage).filter((img) => Boolean(img.url));
	items.sort((a, b) => b.score - a.score);
	return items;
}

export async function getSteamGridDbHeroes(
	gameId: number,
	apiKey: string
): Promise<SteamGridDbImage[]> {
	const key = apiKey.trim();
	if (!key) {
		throw new Error(
			bi(
				"Configure sua SteamGridDB API Key nas configurações do Game Vault Hub.",
				"Configure your SteamGridDB API Key in Game Vault Hub settings."
			)
		);
	}

	const url = `${SGDB_BASE_URL}/heroes/game/${encodeURIComponent(String(gameId))}?types=static`;
	const resp = await requestUrl({
		url,
		method: "GET",
		headers: sgdbHeaders(key),
		throw: false,
	});

	if (resp.status === 401 || resp.status === 403) {
		throw new Error(bi("SteamGridDB API Key inválida.", "Invalid SteamGridDB API Key."));
	}
	if (resp.status === 404) return [];
	if (resp.status < 200 || resp.status >= 300) {
		throw new Error(
			bi(
				`Erro ao buscar banners hero no SteamGridDB (HTTP ${resp.status}).`,
				`Error fetching hero banners from SteamGridDB (HTTP ${resp.status}).`
			)
		);
	}

	const payload = resp.json as { success?: boolean; data?: SgdbRawImage[] };
	const items = (payload?.data ?? []).map(mapSteamGridDbImage).filter((img) => Boolean(img.url));
	items.sort((a, b) => b.score - a.score);
	return items;
}

export async function testSteamGridDbConnection(
	apiKey: string
): Promise<{ ok: boolean; message: string }> {
	const key = apiKey.trim();
	if (!key) {
		return {
			ok: false,
			message: bi(
				"Informe sua SteamGridDB API Key antes de testar.",
				"Enter your SteamGridDB API Key before testing."
			),
		};
	}
	try {
		const games = await searchSteamGridDbGames("Portal", key);
		if (games.length > 0) {
			return {
				ok: true,
				message: bi(
					`Conectado com sucesso! (Exemplo: ${games[0].name})`,
					`Connected successfully! (Sample: ${games[0].name})`
				),
			};
		}
		return {
			ok: true,
			message: bi(
				"Conectado com sucesso à API SteamGridDB!",
				"Successfully connected to SteamGridDB API!"
			),
		};
	} catch (err) {
		return {
			ok: false,
			message:
				err instanceof Error
					? err.message
					: bi("Erro ao conectar à API SteamGridDB.", "Error connecting to SteamGridDB API."),
		};
	}
}

