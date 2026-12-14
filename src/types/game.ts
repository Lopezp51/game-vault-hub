import type { CurrencyPreference, LanguagePreference } from "../i18n/types";

export type ConsoleFamilyId =
	| "all"
	| "pc"
	| "playstation"
	| "nintendo"
	| "xbox"
	| "sega"
	| "mobile"
	| "vr"
	| "emulator"
	| "unassigned";

export type ViewMode = "grid" | "horizontal" | "list";
export type CardSize = "compact" | "medium" | "large";
export type SubfolderRule = "decade" | "family" | "flat";
export type CardClickAction = "modal" | "note";
export type SettingsLayoutMode = "tabs" | "list";
export type GridSizingMode = "width" | "columns";
export type SettingsTabId = "general" | "cards" | "library" | "integrations" | "data" | "about";
export type MediaCategoryId = "games";
export type EstimatedBucket = "short" | "medium" | "long";
export type GameEntryType = "" | "dlc" | "expansao" | "episodio";
export type DlcFilterMode = "default" | "include" | "only";
export type HubTabId = "showcase" | "library" | "lists";

export interface CuratedListItem {
	linkTarget: string;
	note: string;
}

export interface CuratedListDraft {
	title: string;
	descricao: string;
	ranked: boolean;
	icone: string;
	destaque: boolean;
	items: CuratedListItem[];
}

export interface CuratedListRecord extends CuratedListDraft {
	filePath: string;
	fileName: string;
	updatedAt: string;
	mtime: number;
}

export type SortOption =
	| "title-asc"
	| "title-desc"
	| "rating-desc"
	| "metacritic-desc"
	| "hours-desc"
	| "estimated-asc"
	| "release-desc"
	| "release-asc"
	| "last-session-desc"
	| "paid-desc"
	| "recent-added";

export interface GameEditableFields {
	title: string;
	franquia: string;
	tipoEntrada: GameEntryType;
	jogoBase: string;
	generos: string[];
	modo: string;
	status: string;
	nota: number | null;
	metacritic: number | null;
	tempoEstimadoHoras: number | null;
	tempoEstimadoRapido: number | null;
	tempoEstimado100: number | null;
	rawgId: number | null;
	rawgSlug: string;
	rawgRating: number | null;
	rawgRatingsCount: number | null;
	igdbId: number | null;
	igdbSlug: string;
	steamAppId: number | null;
	steamReviewPercent: number | null;
	steamReviewDesc: string;
	steamReviewCount: number | null;
	steamAchievementsUnlocked: number | null;
	steamAchievementsTotal: number | null;
	steamPlaytime2WeeksHours: number | null;
	dataLancamento: string;
	dev: string[];
	pub: string[];
	tempoJogadoHoras: number;
	dataInicio: string;
	dataFim: string;
	dataCompra: string;
	tags: string[];
	colecoes: string[];
	plataformas: string[];
	favorito: boolean;
	platinado: boolean;
	caderno: boolean;
	ultimaSessao: string;
	observacoes: string;
	valorJogo: number | null;
	valorPago: number | null;
	vezesQueZerei: number;
	midiaJogo: string;
	cover: string;
	hero: string;
	manual: string;
	screenshots: string[];
	videos: string[];
}

export interface GameRecord extends GameEditableFields {
	filePath: string;
	fileName: string;
	mtime: number;
	ctime: number;
	type: string;
	releaseYear: number | null;
	decade: string;
	finishedYear: number | null;
	consoleFamilies: ConsoleFamilyId[];
	coverUrl: string | null;
	heroUrl: string | null;
}

export interface FilterState {
	search: string;
	family: ConsoleFamilyId;
	subConsole: string | null;
	decade: string | null;
	finishedYear: number | null;
	statuses: string[];
	genres: string[];
	modo: string | null;
	midia: string | null;
	franquia: string | null;
	dev: string | null;
	pub: string | null;
	tag: string | null;
	collection: string | null;
	onlyFavorites: boolean;
	onlyPlatinum: boolean;
	onlyAlmostPlatinum: boolean;
	onlyLiveService: boolean;
	onlyMissingCover: boolean;
	onlyMissingRating: boolean;
	onlyShortGames: boolean;
	onlyShamePile: boolean;
	estimatedBucket: EstimatedBucket | null;
	dlcFilter: DlcFilterMode;
	minRating: number | null;
	sort: SortOption;
}

export const DEFAULT_FILTER_STATE: FilterState = {
	search: "",
	family: "all",
	subConsole: null,
	decade: null,
	finishedYear: null,
	statuses: [],
	genres: [],
	modo: null,
	midia: null,
	franquia: null,
	dev: null,
	pub: null,
	tag: null,
	collection: null,
	onlyFavorites: false,
	onlyPlatinum: false,
	onlyAlmostPlatinum: false,
	onlyLiveService: false,
	onlyMissingCover: false,
	onlyMissingRating: false,
	onlyShortGames: false,
	onlyShamePile: false,
	estimatedBucket: null,
	dlcFilter: "default",
	minRating: null,
	sort: "title-asc",
};

export interface GameVaultSettings {
	rawgApiKey: string;
	steamGridDbApiKey: string;
	igdbClientId: string;
	igdbClientSecret: string;
	igdbAccessToken: string;
	igdbTokenExpiresAt: number;
	steamApiKey: string;
	steamId: string;
	steamResolvedId64: string;
	steamProfileName: string;
	steamLastSyncAt: string;
	steamIgnoredAppIds: number[];
	gamesFolder: string;
	subfolderRule: SubfolderRule;
	coversFolder: string;
	heroesFolder: string;
	manualsFolder: string;
	galleryFolder: string;
	listsFolder: string;
	indexAllTypeJogo: boolean;
	language: LanguagePreference;
	currency: CurrencyPreference;
	accentColor: string;
	dynamicPlatformTheme: boolean;
	openInShowcase: boolean;
	defaultViewMode: ViewMode;
	cardSize: CardSize;
	gridSizingMode: GridSizingMode;
	cardWidthPx: number;
	gridColumns: number;
	gridGapPx: number;
	cardBorderRadius: number;
	cardClickAction: CardClickAction;
	hideEmptySubConsoles: boolean;
	hideDlcsFromLibrary: boolean;
	showStatusBadge: boolean;
	showRatingBadge: boolean;
	showPlatformBadge: boolean;
	showHoursBadge: boolean;
	showFavoriteBadge: boolean;
	showPlatinumBadge: boolean;
	showLiveServiceBadge: boolean;
	highlightFavoritePlatinum: boolean;
	settingsLayoutMode: SettingsLayoutMode;
}

export const DEFAULT_SETTINGS: GameVaultSettings = {
	rawgApiKey: "",
	steamGridDbApiKey: "",
	igdbClientId: "",
	igdbClientSecret: "",
	igdbAccessToken: "",
	igdbTokenExpiresAt: 0,
	steamApiKey: "",
	steamId: "",
	steamResolvedId64: "",
	steamProfileName: "",
	steamLastSyncAt: "",
	steamIgnoredAppIds: [],
	gamesFolder: "Jogos",
	subfolderRule: "decade",
	coversFolder: "assets/covers",
	heroesFolder: "assets/heroes",
	manualsFolder: "assets/manuals",
	galleryFolder: "assets/gallery",
	listsFolder: "Listas",
	indexAllTypeJogo: true,
	language: "auto",
	currency: "auto",
	accentColor: "#e4a47e",
	dynamicPlatformTheme: true,
	openInShowcase: true,
	defaultViewMode: "grid",
	cardSize: "medium",
	gridSizingMode: "width",
	cardWidthPx: 180,
	gridColumns: 5,
	gridGapPx: 16,
	cardBorderRadius: 13,
	cardClickAction: "modal",
	hideEmptySubConsoles: true,
	hideDlcsFromLibrary: true,
	showStatusBadge: true,
	showRatingBadge: true,
	showPlatformBadge: true,
	showHoursBadge: true,
	showFavoriteBadge: true,
	showPlatinumBadge: true,
	showLiveServiceBadge: true,
	highlightFavoritePlatinum: true,
	settingsLayoutMode: "tabs",
};

export interface ConsoleFamilyDef {
	id: ConsoleFamilyId;
	label: string;
	shortLabel: string;
	color: string;
	consoles: string[];
}

export interface StatusDef {
	value: string;
	label: string;
	color: string;
}

export interface RawgSearchResult {
	id: number;
	slug: string;
	name: string;
	released: string;
	backgroundImage: string | null;
	metacritic: number | null;
	playtime: number | null;
	rating: number;
	ratingsCount: number;
	genres: string[];
	platforms: string[];
}

export interface RawgGameDetails extends RawgSearchResult {
	descriptionRaw: string;
	developers: string[];
	publishers: string[];
	tags: string[];
	inferredMode: string;
}

export interface SteamGridDbGame {
	id: number;
	name: string;
	verified: boolean;
	releaseDate?: number;
}

export interface SteamGridDbImage {
	id: number;
	url: string;
	thumb: string;
	width: number;
	height: number;
	style: string;
	score: number;
	mime: string;
}

export interface SteamPlayerSummary {
	steamId64: string;
	personaName: string;
	profileUrl: string;
	avatarMedium: string;
	communityVisibilityState: number;
}

export interface SteamOwnedGame {
	appId: number;
	name: string;
	playtimeMinutes: number;
	playtimeHours: number;
	playtime2WeeksMinutes: number;
	playtime2WeeksHours: number;
	playtimeDeckMinutes: number;
	playtimeDeckHours: number;
	lastPlayedUnix: number;
	lastPlayedIso: string;
	imgIconUrl: string;
}

export interface SteamAchievementSummary {
	appId: number;
	hasAchievements: boolean;
	total: number;
	unlocked: number;
	percent: number;
	isCompleted: boolean;
	firstUnlockIso: string;
	lastUnlockIso: string;
}

export interface SteamReviewSummary {
	appId: number;
	totalReviews: number;
	totalPositive: number;
	totalNegative: number;
	percent: number;
	reviewScore: number;
	descriptionPt: string;
}

export interface SteamConnectionTestResult {
	ok: boolean;
	message: string;
	steamId64?: string;
	personaName?: string;
	ownedGamesCount?: number;
	gameDetailsPrivate?: boolean;
}

export interface IgdbGameSearchResult {
	id: number;
	slug: string;
	name: string;
	releaseYear: number | null;
	url: string;
}

export interface IgdbTimeToBeat {
	gameId: number;
	hastilyHours: number | null;
	normallyHours: number | null;
	completelyHours: number | null;
	count: number;
}

export interface IgdbLookupResult {
	game: IgdbGameSearchResult;
	ttb: IgdbTimeToBeat | null;
}

export interface IgdbConnectionTestResult {
	ok: boolean;
	message: string;
	accessToken?: string;
	expiresAt?: number;
}
