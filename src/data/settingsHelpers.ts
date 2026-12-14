import type {
	CardClickAction,
	CardSize,
	GameRecord,
	GameVaultSettings,
	GridSizingMode,
	MediaCategoryId,
	SettingsLayoutMode,
	SubfolderRule,
	ViewMode,
} from "../types/game";
import type { CurrencyPreference, LanguagePreference } from "../i18n/types";
import { DEFAULT_SETTINGS } from "../types/game";

/**
 * Modular media category registry.
 * Currently focused exclusively on Games; adding future media types (e.g., Books, Movies, Anime)
 * here will automatically enable multi-category sub-tabs across Cards, Library, and Integrations.
 */
export interface MediaCategoryDef {
	id: MediaCategoryId;
	label: string;
	pluralLabel: string;
	noteType: string;
	defaultFolder: string;
	defaultCoversFolder: string;
	defaultHeroesFolder: string;
	defaultManualsFolder: string;
	defaultGalleryFolder: string;
	description: string;
}

export const MEDIA_CATEGORIES: MediaCategoryDef[] = [
	{
		id: "games",
		label: "Jogo",
		pluralLabel: "Jogos",
		noteType: "jogo",
		defaultFolder: "Jogos",
		defaultCoversFolder: "assets/covers",
		defaultHeroesFolder: "assets/heroes",
		defaultManualsFolder: "assets/manuals",
		defaultGalleryFolder: "assets/gallery",
		description: "Biblioteca principal de jogos por console, década, status, horas jogadas e capas locais.",
	},
];

export function hasMultipleMediaCategories(): boolean {
	return MEDIA_CATEGORIES.length > 1;
}

export interface AccentPreset {
	name: string;
	hex: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
	{ name: "Pêssego Quente (Padrão)", hex: "#e4a47e" },
	{ name: "PlayStation Blue", hex: "#5b9cf6" },
	{ name: "Steam Sky", hex: "#38bdf8" },
	{ name: "Xbox Esmeralda", hex: "#34d399" },
	{ name: "Ouro Platina", hex: "#facc15" },
	{ name: "Nintendo Carmesim", hex: "#f87171" },
	{ name: "Rosa Favorito", hex: "#fb7185" },
	{ name: "Lavanda Studio", hex: "#a78bfa" },
];

export const CARD_WIDTH_MIN = 130;
export const CARD_WIDTH_MAX = 280;
export const GRID_COLUMNS_MIN = 3;
export const GRID_COLUMNS_MAX = 8;
export const GRID_GAP_MIN = 8;
export const GRID_GAP_MAX = 28;
export const CARD_RADIUS_MIN = 4;
export const CARD_RADIUS_MAX = 22;

const LEGACY_CARD_SIZE_TO_WIDTH: Record<CardSize, number> = {
	compact: 145,
	medium: 180,
	large: 225,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
	const num = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(num)) return fallback;
	return Math.min(max, Math.max(min, Math.round(num)));
}

function asString(value: unknown, fallback: string): string {
	return typeof value === "string" ? value : fallback;
}

function asNonEmptyFolder(value: unknown, fallback: string): string {
	if (typeof value !== "string") return fallback;
	const cleaned = value.trim().replace(/^\/+|\/+$/g, "");
	return cleaned.length > 0 ? cleaned : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
	return typeof value === "boolean" ? value : fallback;
}

function isValidHexColor(value: unknown): value is string {
	return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

function asCardSize(value: unknown): CardSize {
	return value === "compact" || value === "medium" || value === "large" ? value : DEFAULT_SETTINGS.cardSize;
}

function asViewMode(value: unknown): ViewMode {
	return value === "grid" || value === "horizontal" || value === "list" ? value : DEFAULT_SETTINGS.defaultViewMode;
}

function asSubfolderRule(value: unknown): SubfolderRule {
	return value === "decade" || value === "family" || value === "flat" ? value : DEFAULT_SETTINGS.subfolderRule;
}

function asCardClickAction(value: unknown): CardClickAction {
	return value === "modal" || value === "note" ? value : DEFAULT_SETTINGS.cardClickAction;
}

function asGridSizingMode(value: unknown): GridSizingMode {
	return value === "width" || value === "columns" ? value : DEFAULT_SETTINGS.gridSizingMode;
}

function asSettingsLayoutMode(value: unknown): SettingsLayoutMode {
	return value === "tabs" || value === "list" ? value : DEFAULT_SETTINGS.settingsLayoutMode;
}

function asLanguagePreference(value: unknown): LanguagePreference {
	return value === "auto" || value === "pt-BR" || value === "en"
		? value
		: DEFAULT_SETTINGS.language;
}

function asCurrencyPreference(value: unknown): CurrencyPreference {
	return value === "auto" || value === "BRL" || value === "USD" || value === "EUR"
		? value
		: DEFAULT_SETTINGS.currency;
}

function asPositiveIntArray(value: unknown): number[] {
	if (!Array.isArray(value)) return [];
	const out: number[] = [];
	const seen = new Set<number>();
	for (const item of value) {
		const n = typeof item === "number" ? item : Number(item);
		if (Number.isFinite(n) && n > 0) {
			const rounded = Math.round(n);
			if (!seen.has(rounded)) {
				seen.add(rounded);
				out.push(rounded);
			}
		}
	}
	return out;
}

export function cardSizeFromWidth(widthPx: number): CardSize {
	if (widthPx <= 160) return "compact";
	if (widthPx >= 210) return "large";
	return "medium";
}

/**
 * Safely merges partial/legacy settings objects into a valid GameVaultSettings instance.
 */
export function normalizeSettings(raw: unknown): GameVaultSettings {
	const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
	const legacyCardSize = asCardSize(src.cardSize);
	const inferredWidth =
		src.cardWidthPx !== undefined
			? clampInt(src.cardWidthPx, CARD_WIDTH_MIN, CARD_WIDTH_MAX, DEFAULT_SETTINGS.cardWidthPx)
			: LEGACY_CARD_SIZE_TO_WIDTH[legacyCardSize];

	return {
		rawgApiKey: asString(src.rawgApiKey, DEFAULT_SETTINGS.rawgApiKey).trim(),
		steamGridDbApiKey: asString(src.steamGridDbApiKey, DEFAULT_SETTINGS.steamGridDbApiKey).trim(),
		igdbClientId: asString(src.igdbClientId, DEFAULT_SETTINGS.igdbClientId).trim(),
		igdbClientSecret: asString(src.igdbClientSecret, DEFAULT_SETTINGS.igdbClientSecret).trim(),
		igdbAccessToken: asString(src.igdbAccessToken, DEFAULT_SETTINGS.igdbAccessToken).trim(),
		igdbTokenExpiresAt:
			typeof src.igdbTokenExpiresAt === "number" && Number.isFinite(src.igdbTokenExpiresAt) && src.igdbTokenExpiresAt >= 0
				? Math.round(src.igdbTokenExpiresAt)
				: DEFAULT_SETTINGS.igdbTokenExpiresAt,
		steamApiKey: asString(src.steamApiKey, DEFAULT_SETTINGS.steamApiKey).trim(),
		steamId: asString(src.steamId, DEFAULT_SETTINGS.steamId).trim(),
		steamResolvedId64: asString(src.steamResolvedId64, DEFAULT_SETTINGS.steamResolvedId64).trim(),
		steamProfileName: asString(src.steamProfileName, DEFAULT_SETTINGS.steamProfileName).trim(),
		steamLastSyncAt: asString(src.steamLastSyncAt, DEFAULT_SETTINGS.steamLastSyncAt).trim(),
		steamIgnoredAppIds: asPositiveIntArray(src.steamIgnoredAppIds),
		gamesFolder: asNonEmptyFolder(src.gamesFolder, DEFAULT_SETTINGS.gamesFolder),
		subfolderRule: asSubfolderRule(src.subfolderRule),
		coversFolder: asNonEmptyFolder(src.coversFolder, DEFAULT_SETTINGS.coversFolder),
		heroesFolder: asNonEmptyFolder(src.heroesFolder, DEFAULT_SETTINGS.heroesFolder),
		manualsFolder: asNonEmptyFolder(src.manualsFolder, DEFAULT_SETTINGS.manualsFolder),
		galleryFolder: asNonEmptyFolder(src.galleryFolder, DEFAULT_SETTINGS.galleryFolder),
		listsFolder: asNonEmptyFolder(src.listsFolder, DEFAULT_SETTINGS.listsFolder),
		indexAllTypeJogo: asBoolean(src.indexAllTypeJogo, DEFAULT_SETTINGS.indexAllTypeJogo),
		language: asLanguagePreference(src.language),
		currency: asCurrencyPreference(src.currency),
		accentColor: isValidHexColor(src.accentColor) ? src.accentColor.trim().toLowerCase() : DEFAULT_SETTINGS.accentColor,
		dynamicPlatformTheme: asBoolean(src.dynamicPlatformTheme, DEFAULT_SETTINGS.dynamicPlatformTheme),
		openInShowcase: asBoolean(src.openInShowcase, DEFAULT_SETTINGS.openInShowcase),
		defaultViewMode: asViewMode(src.defaultViewMode),
		cardSize: cardSizeFromWidth(inferredWidth),
		gridSizingMode: asGridSizingMode(src.gridSizingMode),
		cardWidthPx: inferredWidth,
		gridColumns: clampInt(src.gridColumns, GRID_COLUMNS_MIN, GRID_COLUMNS_MAX, DEFAULT_SETTINGS.gridColumns),
		gridGapPx: clampInt(src.gridGapPx, GRID_GAP_MIN, GRID_GAP_MAX, DEFAULT_SETTINGS.gridGapPx),
		cardBorderRadius: clampInt(src.cardBorderRadius, CARD_RADIUS_MIN, CARD_RADIUS_MAX, DEFAULT_SETTINGS.cardBorderRadius),
		cardClickAction: asCardClickAction(src.cardClickAction),
		hideEmptySubConsoles: asBoolean(src.hideEmptySubConsoles, DEFAULT_SETTINGS.hideEmptySubConsoles),
		hideDlcsFromLibrary: asBoolean(src.hideDlcsFromLibrary, DEFAULT_SETTINGS.hideDlcsFromLibrary),
		showStatusBadge: asBoolean(src.showStatusBadge, DEFAULT_SETTINGS.showStatusBadge),
		showRatingBadge: asBoolean(src.showRatingBadge, DEFAULT_SETTINGS.showRatingBadge),
		showPlatformBadge: asBoolean(src.showPlatformBadge, DEFAULT_SETTINGS.showPlatformBadge),
		showHoursBadge: asBoolean(src.showHoursBadge, DEFAULT_SETTINGS.showHoursBadge),
		showFavoriteBadge: asBoolean(src.showFavoriteBadge, DEFAULT_SETTINGS.showFavoriteBadge),
		showPlatinumBadge: asBoolean(src.showPlatinumBadge, DEFAULT_SETTINGS.showPlatinumBadge),
		showLiveServiceBadge: asBoolean(src.showLiveServiceBadge, DEFAULT_SETTINGS.showLiveServiceBadge),
		highlightFavoritePlatinum: asBoolean(src.highlightFavoritePlatinum, DEFAULT_SETTINGS.highlightFavoritePlatinum),
		settingsLayoutMode: asSettingsLayoutMode(src.settingsLayoutMode),
	};
}

export interface GridPreviewMetrics {
	mode: GridSizingMode;
	columns: number;
	cardWidth: number;
	cardHeight: number;
	gap: number;
	viewportWidth: number;
}

/**
 * Calculates live column count and estimated poster dimensions (2:3) for the Settings wireframe preview.
 */
export function computeGridPreviewMetrics(
	settings: Pick<GameVaultSettings, "gridSizingMode" | "cardWidthPx" | "gridColumns" | "gridGapPx">,
	viewportWidth = 1200
): GridPreviewMetrics {
	const gap = clampInt(settings.gridGapPx, GRID_GAP_MIN, GRID_GAP_MAX, DEFAULT_SETTINGS.gridGapPx);
	const mode = settings.gridSizingMode;

	if (mode === "columns") {
		const columns = clampInt(settings.gridColumns, GRID_COLUMNS_MIN, GRID_COLUMNS_MAX, DEFAULT_SETTINGS.gridColumns);
		const cardWidth = Math.max(80, Math.floor((viewportWidth - (columns - 1) * gap) / columns));
		const cardHeight = Math.round(cardWidth * 1.5);
		return { mode, columns, cardWidth, cardHeight, gap, viewportWidth };
	}

	const targetWidth = clampInt(settings.cardWidthPx, CARD_WIDTH_MIN, CARD_WIDTH_MAX, DEFAULT_SETTINGS.cardWidthPx);
	const columns = Math.max(1, Math.min(10, Math.floor((viewportWidth + gap) / (targetWidth + gap))));
	const cardWidth = Math.max(80, Math.floor((viewportWidth - (columns - 1) * gap) / columns));
	const cardHeight = Math.round(cardWidth * 1.5);
	return { mode, columns, cardWidth, cardHeight, gap, viewportWidth };
}

export function resetSettingsPreservingKeys(
	current: GameVaultSettings,
	preserveApiKeys = true
): GameVaultSettings {
	return {
		...DEFAULT_SETTINGS,
		rawgApiKey: preserveApiKeys ? current.rawgApiKey : "",
		steamGridDbApiKey: preserveApiKeys ? current.steamGridDbApiKey : "",
		igdbClientId: preserveApiKeys ? current.igdbClientId : "",
		igdbClientSecret: preserveApiKeys ? current.igdbClientSecret : "",
		igdbAccessToken: preserveApiKeys ? current.igdbAccessToken : "",
		igdbTokenExpiresAt: preserveApiKeys ? current.igdbTokenExpiresAt : 0,
		steamApiKey: preserveApiKeys ? current.steamApiKey : "",
		steamId: preserveApiKeys ? current.steamId : "",
		steamResolvedId64: preserveApiKeys ? current.steamResolvedId64 : "",
		steamProfileName: preserveApiKeys ? current.steamProfileName : "",
		steamLastSyncAt: preserveApiKeys ? current.steamLastSyncAt : "",
		steamIgnoredAppIds: preserveApiKeys ? [...current.steamIgnoredAppIds] : [],
		settingsLayoutMode: current.settingsLayoutMode,
	};
}

export interface SettingsBackupEnvelope {
	schema: "game-vault-hub-settings";
	version: 1;
	exportedAt: string;
	includesApiKeys: boolean;
	settings: Partial<GameVaultSettings>;
}

export function serializeSettingsBackup(
	settings: GameVaultSettings,
	includeApiKeys = false
): string {
	const cloned: Partial<GameVaultSettings> = { ...settings };
	if (!includeApiKeys) {
		delete cloned.rawgApiKey;
		delete cloned.steamGridDbApiKey;
		delete cloned.igdbClientId;
		delete cloned.igdbClientSecret;
		delete cloned.igdbAccessToken;
		delete cloned.igdbTokenExpiresAt;
		delete cloned.steamApiKey;
	}
	const envelope: SettingsBackupEnvelope = {
		schema: "game-vault-hub-settings",
		version: 1,
		exportedAt: new Date().toISOString(),
		includesApiKeys: includeApiKeys,
		settings: cloned,
	};
	return JSON.stringify(envelope, null, 2);
}

export type ParseSettingsBackupResult =
	| { ok: true; settings: GameVaultSettings; importedApiKeys: boolean }
	| { ok: false; error: string };

export function parseSettingsBackup(
	jsonText: string,
	currentSettings: GameVaultSettings
): ParseSettingsBackupResult {
	let parsed: unknown;
	try {
		parsed = JSON.parse(jsonText);
	} catch {
		return { ok: false, error: "Arquivo JSON inválido ou corrompido." };
	}

	if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
		return { ok: false, error: "O arquivo não contém um objeto de configurações válido." };
	}

	const obj = parsed as Record<string, unknown>;
	let rawSettings: Record<string, unknown>;
	if (obj.schema === "game-vault-hub-settings" && obj.settings && typeof obj.settings === "object") {
		rawSettings = obj.settings as Record<string, unknown>;
	} else if ("gamesFolder" in obj || "accentColor" in obj || "defaultViewMode" in obj || "gridSizingMode" in obj) {
		rawSettings = obj;
	} else {
		return { ok: false, error: "Formato não reconhecido como backup do Game Vault Hub." };
	}

	const hasImportedRawg = typeof rawSettings.rawgApiKey === "string" && rawSettings.rawgApiKey.trim().length > 0;
	const hasImportedSgdb =
		typeof rawSettings.steamGridDbApiKey === "string" && rawSettings.steamGridDbApiKey.trim().length > 0;
	const hasImportedSteam =
		typeof rawSettings.steamApiKey === "string" && rawSettings.steamApiKey.trim().length > 0;

	const mergedRaw: Record<string, unknown> = {
		...rawSettings,
		rawgApiKey: hasImportedRawg ? rawSettings.rawgApiKey : currentSettings.rawgApiKey,
		steamGridDbApiKey: hasImportedSgdb ? rawSettings.steamGridDbApiKey : currentSettings.steamGridDbApiKey,
		steamApiKey: hasImportedSteam ? rawSettings.steamApiKey : currentSettings.steamApiKey,
	};

	return {
		ok: true,
		settings: normalizeSettings(mergedRaw),
		importedApiKeys: hasImportedRawg || hasImportedSgdb || hasImportedSteam,
	};
}

export interface VaultHealthSummary {
	total: number;
	withCover: number;
	missingCover: number;
	withHero: number;
	withRating: number;
	missingRating: number;
	favorites: number;
	platinum: number;
	rawgLinked: number;
	totalHours: number;
}

export function computeVaultHealthSummary(games: GameRecord[]): VaultHealthSummary {
	let withCover = 0;
	let withHero = 0;
	let withRating = 0;
	let favorites = 0;
	let platinum = 0;
	let rawgLinked = 0;
	let totalHours = 0;

	for (const g of games) {
		if (g.cover || g.coverUrl) withCover += 1;
		if (g.hero || g.heroUrl) withHero += 1;
		if (g.nota !== null) withRating += 1;
		if (g.favorito) favorites += 1;
		if (g.platinado) platinum += 1;
		if (g.rawgId !== null) rawgLinked += 1;
		if (Number.isFinite(g.tempoJogadoHoras) && g.tempoJogadoHoras > 0) {
			totalHours += g.tempoJogadoHoras;
		}
	}

	return {
		total: games.length,
		withCover,
		missingCover: games.length - withCover,
		withHero,
		withRating,
		missingRating: games.length - withRating,
		favorites,
		platinum,
		rawgLinked,
		totalHours: Math.round(totalHours * 10) / 10,
	};
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
	if (value === null || value === undefined) return "";
	const str = String(value);
	if (/[",\r\n]/.test(str)) {
		return `"${str.replace(/"/g, '""')}"`;
	}
	return str;
}

/**
 * Exports all games to RFC-4180 CSV prefixed with UTF-8 BOM so Excel opens Portuguese accents cleanly.
 */
export function exportGamesToCsv(games: GameRecord[]): string {
	const headers = [
		"Título",
		"Franquia",
		"Status",
		"Nota",
		"Metacritic",
		"Plataformas",
		"Gêneros",
		"Modo",
		"Mídia",
		"Horas Jogadas",
		"Tempo Estimado (h)",
		"Lançamento",
		"Início",
		"Finalizado em",
		"Última Sessão",
		"Data Compra",
		"Valor Jogo",
		"Valor Pago",
		"Vezes Zerado",
		"Favorito",
		"Platinado",
		"Desenvolvedora",
		"Publicadora",
		"Tags",
		"RAWG ID",
		"Steam AppID",
		"Capa",
		"Arquivo",
	];

	const sorted = [...games].sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
	const lines = [headers.map(escapeCsvCell).join(",")];

	for (const g of sorted) {
		const row = [
			g.title,
			g.franquia,
			g.status,
			g.nota ?? "",
			g.metacritic ?? "",
			g.plataformas.join(" | "),
			g.generos.join(" | "),
			g.modo,
			g.midiaJogo,
			g.tempoJogadoHoras || 0,
			g.tempoEstimadoHoras ?? "",
			g.dataLancamento,
			g.dataInicio,
			g.dataFim,
			g.ultimaSessao,
			g.dataCompra,
			g.valorJogo ?? "",
			g.valorPago ?? "",
			g.vezesQueZerei || 0,
			g.favorito ? "Sim" : "Não",
			g.platinado ? "Sim" : "Não",
			g.dev.join(" | "),
			g.pub.join(" | "),
			g.tags.join(" | "),
			g.rawgId ?? "",
			g.steamAppId ?? "",
			g.cover,
			g.filePath,
		];
		lines.push(row.map(escapeCsvCell).join(","));
	}

	return "\uFEFF" + lines.join("\r\n");
}

/**
 * Exports all games to a portable JSON catalog snapshot (omitting runtime app:// blob URLs).
 */
export function exportGamesToJson(games: GameRecord[]): string {
	const sorted = [...games].sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
	const portable = sorted.map((g) => ({
		title: g.title,
		franquia: g.franquia,
		status: g.status,
		nota: g.nota,
		metacritic: g.metacritic,
		plataformas: g.plataformas,
		generos: g.generos,
		modo: g.modo,
		midiaJogo: g.midiaJogo,
		tempoJogadoHoras: g.tempoJogadoHoras,
		tempoEstimadoHoras: g.tempoEstimadoHoras,
		dataLancamento: g.dataLancamento,
		dataInicio: g.dataInicio,
		dataFim: g.dataFim,
		ultimaSessao: g.ultimaSessao,
		dataCompra: g.dataCompra,
		valorJogo: g.valorJogo,
		valorPago: g.valorPago,
		vezesQueZerei: g.vezesQueZerei,
		favorito: g.favorito,
		platinado: g.platinado,
		dev: g.dev,
		pub: g.pub,
		tags: g.tags,
		observacoes: g.observacoes,
		rawgId: g.rawgId,
		rawgSlug: g.rawgSlug,
		steamAppId: g.steamAppId,
		cover: g.cover,
		hero: g.hero,
		manual: g.manual,
		screenshots: g.screenshots,
		videos: g.videos,
		filePath: g.filePath,
	}));

	return JSON.stringify(
		{
			schema: "game-vault-hub-catalog",
			version: 1,
			exportedAt: new Date().toISOString(),
			totalGames: portable.length,
			games: portable,
		},
		null,
		2
	);
}

/**
 * Fallback sample game for Live Preview when the vault has no game notes yet.
 */
export const SAMPLE_PREVIEW_GAME: GameRecord = {
	filePath: "Jogos/2020s/Sample Preview.md",
	fileName: "Sample Preview.md",
	mtime: Date.now(),
	ctime: Date.now(),
	type: "jogo",
	title: "Elden Ring",
	franquia: "Elden Ring",
	tipoEntrada: "",
	jogoBase: "",
	generos: ["Action", "RPG"],
	modo: "Singleplayer",
	status: "Finalizado",
	nota: 9.5,
	metacritic: 96,
	tempoEstimadoHoras: 58,
	tempoEstimadoRapido: 46,
	tempoEstimado100: 132,
	rawgId: 326243,
	rawgSlug: "elden-ring",
	rawgRating: 4.4,
	rawgRatingsCount: 4120,
	igdbId: 119133,
	igdbSlug: "elden-ring",
	steamAppId: 1245620,
	steamReviewPercent: 93,
	steamReviewDesc: "Muito Positivas",
	steamReviewCount: 720000,
	steamAchievementsUnlocked: 42,
	steamAchievementsTotal: 42,
	steamPlaytime2WeeksHours: null,
	dataLancamento: "2022-02-25",
	releaseYear: 2022,
	decade: "2020s",
	finishedYear: 2024,
	dev: ["FromSoftware"],
	pub: ["Bandai Namco"],
	tempoJogadoHoras: 124,
	dataInicio: "2024-01-10",
	dataFim: "2024-03-18",
	dataCompra: "2023-12-20",
	tags: ["jogo"],
	colecoes: [],
	plataformas: ["PS5", "PC"],
	consoleFamilies: ["playstation", "pc"],
	favorito: true,
	platinado: true,
	caderno: false,
	ultimaSessao: "2024-03-18",
	observacoes: "Exploração impecável em mundo aberto com chefes memoráveis.",
	valorJogo: 299.9,
	valorPago: 199.9,
	vezesQueZerei: 2,
	midiaJogo: "Digital",
	cover: "",
	hero: "",
	manual: "",
	screenshots: [],
	videos: [],
	coverUrl: null,
	heroUrl: null,
};

