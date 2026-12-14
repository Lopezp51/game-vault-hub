import React, { useEffect, useMemo, useState } from "react";
import { Notice } from "obsidian";
import type {
	CuratedListRecord,
	FilterState,
	GameEditableFields,
	GameRecord,
	GameVaultSettings,
	IgdbGameSearchResult,
	RawgGameDetails,
	RawgSearchResult,
	SteamGridDbGame,
	SteamGridDbImage,
} from "../../types/game";
import {
	CONSOLE_FAMILIES,
	GAME_MODES,
	GAME_STATUSES,
	LIVE_SERVICE_VALUE,
	MEDIA_FORMATS,
	RAWG_STANDARD_GENRES,
	getFamilyDef,
	getMetacriticColor,
	getPlaytimeTier,
	getRatingColor,
	getStatusDef,
	isLiveServiceGame,
} from "../../data/consoles";
import { getTodayIsoDate } from "../../data/frontmatterNormalizer";
import { getRawgGameDetails, searchRawgGames } from "../../providers/rawgProvider";
import {
	computeIgdbTimeToBeatPatch,
	getIgdbGameUrl,
	getIgdbTimeToBeat,
	lookupIgdbGameWithTimeToBeat,
	searchIgdbGames,
	type IgdbCredentials,
} from "../../providers/igdbProvider";
import {
	getSteamAppReviews,
	getSteamReviewColor,
	getSteamStoreUrl,
	parseSteamAppIdInput,
} from "../../providers/steamProvider";
import type { SteamSingleSyncResult } from "../../data/steamSyncService";
import type { SaveLocalAssetOptions } from "../../data/gameWriter";
import type { DiaryEntryInput, NotebookTemplateId } from "../../data/gameNotebook";
import {
	classifyManualEntry,
	classifyScreenshotEntry,
	classifyVideoEntry,
} from "../../data/gameMedia";
import {
	getSteamGridDbHeroes,
	getSteamGridDbVerticalGrids,
	searchSteamGridDbGames,
} from "../../providers/steamGridDbProvider";
import {
	BookOpenIcon,
	CalendarIcon,
	ClockIcon,
	ConsoleFamilyIcon,
	EditIcon,
	ExternalLinkIcon,
	FileTextIcon,
	FilmIcon,
	HeartIcon,
	ImageIcon,
	InfinityIcon,
	LayersIcon,
	LinkIcon,
	PlayIcon,
	PlusIcon,
	RefreshIcon,
	SearchIcon,
	StarIcon,
	StatusIcon,
	SteamIcon,
	SwapIcon,
	TrashIcon,
	TrophyIcon,
	XIcon,
} from "../icons/ConsoleIcons";
import { ManualReaderOverlay } from "./ManualReaderOverlay";
import { GalleryLightbox, type GalleryLightboxItem } from "./GalleryLightbox";
import { ManualGalleryEditorTab } from "./ManualGalleryEditorTab";
import { LocalVideoThumb } from "./LocalVideoThumb";
import { GameNotebookPanel } from "./GameNotebookPanel";
import { PlatinumRibbon } from "./PlatinumRibbon";
import {
	GAME_ENTRY_TYPE_OPTIONS,
	formatBaseGameWikilink,
	getDlcsForBaseGame,
	isDlcEntry,
	resolveBaseGame,
} from "../../data/franchiseAndDlc";
import { isGameInCuratedList } from "../../data/curatedLists";
import { resolveGamePlatformTheme } from "../../data/platformTheme";
import { useI18n } from "../../i18n/react";
import { getIntlLocale } from "../../i18n";

interface GameDetailModalProps {
	game: GameRecord;
	allGames: GameRecord[];
	curatedLists: CuratedListRecord[];
	initialTab?: "geral" | "midia";
	settings: GameVaultSettings;
	onClose: () => void;
	onSwitchGame: (game: GameRecord) => void;
	onToggleGameInList: (
		listFilePath: string,
		game: GameRecord
	) => Promise<{ list: CuratedListRecord; included: boolean }>;
	onQuickCreateListWithGame: (
		title: string,
		game: GameRecord
	) => Promise<CuratedListRecord>;
	onOpenCuratedList: (filePath: string) => void;
	onSave: (filePath: string, fields: Partial<GameEditableFields>) => Promise<void>;
	onDownloadMedia: (
		filePath: string,
		url: string,
		title: string,
		kind: "cover" | "hero"
	) => Promise<string>;
	onOpenNote: (game: GameRecord) => void;
	onTrash: (filePath: string) => Promise<void>;
	onQuickFilter: (patch: Partial<FilterState>) => void;
	onSyncSteam?: (
		game: GameRecord,
		explicitAppId?: number | null
	) => Promise<SteamSingleSyncResult>;
	resolveMediaUrl: (mediaRef: string, sourcePath: string) => string | null;
	onSaveLocalAsset: (buffer: ArrayBuffer, options: SaveLocalAssetOptions) => Promise<string>;
	onOpenVaultFile: (mediaRef: string, sourcePath: string) => Promise<boolean>;
	onReadNoteContent: (filePath: string) => Promise<string>;
	onAppendDiaryEntry: (
		filePath: string,
		entry: DiaryEntryInput,
		updateLastSession: boolean,
		currentLastSession?: string
	) => Promise<string>;
	onInsertNotebookTemplate: (
		filePath: string,
		templateId: NotebookTemplateId
	) => Promise<{ content: string; inserted: boolean; heading: string }>;
	onCreateGameCanvas: (
		gameFilePath: string,
		gameTitle: string
	) => Promise<{ canvasPath: string; content: string; created: boolean }>;
	onRenderMarkdown: (
		markdown: string,
		containerEl: HTMLElement,
		sourcePath: string
	) => Promise<void>;
}

type DetailTab = "geral" | "plataformas" | "colecao" | "midia" | "galeria";

function toEditable(game: GameRecord): GameEditableFields {
	return {
		title: game.title,
		franquia: game.franquia,
		generos: [...game.generos],
		modo: game.modo,
		status: game.status,
		nota: game.nota,
		metacritic: game.metacritic,
		tempoEstimadoHoras: game.tempoEstimadoHoras,
		tempoEstimadoRapido: game.tempoEstimadoRapido,
		tempoEstimado100: game.tempoEstimado100,
		rawgId: game.rawgId,
		rawgSlug: game.rawgSlug,
		rawgRating: game.rawgRating,
		rawgRatingsCount: game.rawgRatingsCount,
		igdbId: game.igdbId,
		igdbSlug: game.igdbSlug,
		steamAppId: game.steamAppId,
		steamReviewPercent: game.steamReviewPercent,
		steamReviewDesc: game.steamReviewDesc,
		steamReviewCount: game.steamReviewCount,
		steamAchievementsUnlocked: game.steamAchievementsUnlocked,
		steamAchievementsTotal: game.steamAchievementsTotal,
		steamPlaytime2WeeksHours: game.steamPlaytime2WeeksHours,
		dataLancamento: game.dataLancamento,
		dev: [...game.dev],
		pub: [...game.pub],
		tempoJogadoHoras: game.tempoJogadoHoras,
		dataInicio: game.dataInicio,
		dataFim: game.dataFim,
		dataCompra: game.dataCompra,
		tags: [...game.tags],
		colecoes: [...game.colecoes],
		plataformas: [...game.plataformas],
		favorito: game.favorito,
		platinado: game.platinado,
		caderno: game.caderno,
		ultimaSessao: game.ultimaSessao,
		observacoes: game.observacoes,
		valorJogo: game.valorJogo,
		valorPago: game.valorPago,
		vezesQueZerei: game.vezesQueZerei,
		midiaJogo: game.midiaJogo,
		cover: game.cover,
		hero: game.hero,
		manual: game.manual,
		screenshots: [...game.screenshots],
		videos: [...game.videos],
		tipoEntrada: game.tipoEntrada,
		jogoBase: game.jogoBase,
	};
}

function formatShortDate(ms: number, intlLocale: string): string {
	if (!ms) return "—";
	try {
		return new Date(ms).toLocaleDateString(intlLocale, {
			day: "2-digit",
			month: "short",
			year: "numeric",
		});
	} catch {
		return "—";
	}
}

export const GameDetailModal: React.FC<GameDetailModalProps> = ({
	game,
	allGames,
	curatedLists,
	initialTab = "geral",
	settings,
	onClose,
	onSwitchGame,
	onToggleGameInList,
	onQuickCreateListWithGame,
	onOpenCuratedList,
	onSave,
	onDownloadMedia,
	onOpenNote,
	onTrash,
	onQuickFilter,
	onSyncSteam,
	resolveMediaUrl,
	onSaveLocalAsset,
	onOpenVaultFile,
	onReadNoteContent,
	onAppendDiaryEntry,
	onInsertNotebookTemplate,
	onCreateGameCanvas,
	onRenderMarkdown,
}) => {
	const {
		locale,
		currencySymbol,
		L,
		t,
		formatCurrency,
		formatNumber,
		formatIsoDate,
		getStatusLabel,
		getMediaLabel,
		getModeLabel,
		getFamilyLabel,
		getEntryTypeLabel: getI18nEntryTypeLabel,
		getSteamReviewLabel,
	} = useI18n();
	const intlLocale = getIntlLocale(locale);

	// Starts LOCKED in Display Mode unless opened via the "Trocar capa" shortcut!
	const [isEditing, setIsEditing] = useState<boolean>(initialTab === "midia");
	const [tab, setTab] = useState<DetailTab>(initialTab === "midia" ? "midia" : "geral");
	const [form, setForm] = useState<GameEditableFields>(() => toEditable(game));
	const [saving, setSaving] = useState(false);
	const [confirmTrash, setConfirmTrash] = useState(false);
	const [showManualReader, setShowManualReader] = useState(false);
	const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
	const [showAllGallery, setShowAllGallery] = useState(false);

	// Input helpers for array fields
	const [genreInput, setGenreInput] = useState("");
	const [tagInput, setTagInput] = useState("");
	const [devText, setDevText] = useState(game.dev.join(", "));
	const [pubText, setPubText] = useState(game.pub.join(", "));
	const [baseGameQuery, setBaseGameQuery] = useState("");
	const [showListPopover, setShowListPopover] = useState(false);
	const [quickListTitle, setQuickListTitle] = useState("");
	const [listBusy, setListBusy] = useState(false);

	// SteamGridDB media tab state
	const [sgdbKind, setSgdbKind] = useState<"cover" | "hero">("cover");
	const [sgdbQuery, setSgdbQuery] = useState(game.title);
	const [sgdbGames, setSgdbGames] = useState<SteamGridDbGame[]>([]);
	const [selectedSgdbGameId, setSelectedSgdbGameId] = useState<number | null>(null);
	const [sgdbImages, setSgdbImages] = useState<SteamGridDbImage[]>([]);
	const [sgdbLoading, setSgdbLoading] = useState(false);
	const [sgdbError, setSgdbError] = useState<string | null>(null);
	const [downloadingImgId, setDownloadingImgId] = useState<number | null>(null);
	const [hasAutoSearched, setHasAutoSearched] = useState(false);

	// RAWG re-sync / re-link state
	const [rawgSyncing, setRawgSyncing] = useState(false);
	const [showRawgRelink, setShowRawgRelink] = useState(false);
	const [rawgRelinkQuery, setRawgRelinkQuery] = useState(game.title);
	const [rawgRelinkResults, setRawgRelinkResults] = useState<RawgSearchResult[]>([]);
	const [rawgRelinkSearching, setRawgRelinkSearching] = useState(false);
	const [rawgRelinkError, setRawgRelinkError] = useState<string | null>(null);

	// Steam individual sync & manual AppID linker state
	const [steamSyncing, setSteamSyncing] = useState(false);
	const [showSteamLinkBox, setShowSteamLinkBox] = useState(false);
	const [steamAppIdInput, setSteamAppIdInput] = useState(
		game.steamAppId ? String(game.steamAppId) : ""
	);
	const [steamAchInfo, setSteamAchInfo] = useState<string>("");

	// IGDB individual sync & relink state
	const [igdbSyncing, setIgdbSyncing] = useState(false);
	const [showIgdbRelink, setShowIgdbRelink] = useState(false);
	const [igdbRelinkQuery, setIgdbRelinkQuery] = useState(game.title);
	const [igdbRelinkResults, setIgdbRelinkResults] = useState<IgdbGameSearchResult[]>([]);
	const [igdbRelinkSearching, setIgdbRelinkSearching] = useState(false);
	const [igdbRelinkError, setIgdbRelinkError] = useState<string | null>(null);

	useEffect(() => {
		setShowAllGallery(false);
		setBaseGameQuery("");
		setShowListPopover(false);
		setQuickListTitle("");
		setConfirmTrash(false);
		setShowManualReader(false);
		setLightboxIndex(null);
		setForm(toEditable(game));
		setDevText(game.dev.join(", "));
		setPubText(game.pub.join(", "));
		setSgdbQuery(game.title);
		setHasAutoSearched(false);
		setSgdbGames([]);
		setSgdbImages([]);
		setShowRawgRelink(false);
		setShowSteamLinkBox(false);
		setShowIgdbRelink(false);
		setSteamAppIdInput(game.steamAppId ? String(game.steamAppId) : "");
		if (initialTab !== "midia") {
			setIsEditing(false);
			setTab("geral");
		}
	}, [game.filePath]);

	const isDlc = isDlcEntry({ tipoEntrada: form.tipoEntrada, jogoBase: form.jogoBase });
	const entryTypeLabel = form.tipoEntrada ? getI18nEntryTypeLabel(form.tipoEntrada) : "";
	const resolvedBaseGame = useMemo(
		() => resolveBaseGame({ jogoBase: form.jogoBase, filePath: game.filePath }, allGames),
		[form.jogoBase, game.filePath, allGames]
	);
	const linkedDlcs = useMemo(() => getDlcsForBaseGame(game, allGames), [game, allGames]);
	const matchingCuratedLists = useMemo(
		() => curatedLists.filter((list) => isGameInCuratedList(list, game)),
		[curatedLists, game]
	);
	const handleToggleList = async (listFilePath: string) => {
		setListBusy(true);
		try {
			const res = await onToggleGameInList(listFilePath, game);
			new Notice(
				res.included
					? L(`Adicionado à lista "${res.list.title}".`, `Added to list "${res.list.title}".`)
					: L(`Removido da lista "${res.list.title}".`, `Removed from list "${res.list.title}".`)
			);
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : L("Erro ao atualizar lista.", "Failed to update list.")
			);
		} finally {
			setListBusy(false);
		}
	};
	const handleQuickCreateList = async () => {
		const clean = quickListTitle.trim();
		if (!clean) return;
		setListBusy(true);
		try {
			const created = await onQuickCreateListWithGame(clean, game);
			setQuickListTitle("");
			new Notice(
				L(
					`Lista "${created.title}" criada com "${game.title}"!`,
					`List "${created.title}" created with "${game.title}"!`
				)
			);
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : L("Erro ao criar lista.", "Failed to create list.")
			);
		} finally {
			setListBusy(false);
		}
	};
	const finishedDlcsCount = useMemo(
		() => linkedDlcs.filter((d) => d.status.toLowerCase() === "finalizado").length,
		[linkedDlcs]
	);
	const baseGameCandidates = useMemo(() => {
		const q = baseGameQuery
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
			.toLowerCase()
			.trim();
		const franchiseLow = form.franquia.trim().toLowerCase();
		const pool = allGames.filter(
			(candidate) => candidate.filePath !== game.filePath && !isDlcEntry(candidate)
		);
		if (!q) {
			if (!franchiseLow) return [];
			return pool
				.filter((c) => c.franquia.trim().toLowerCase() === franchiseLow)
				.sort((a, b) => a.title.localeCompare(b.title, intlLocale))
				.slice(0, 6);
		}
		return pool
			.filter((c) => {
				const hay = `${c.title} ${c.franquia} ${c.fileName}`
					.normalize("NFD")
					.replace(/[\u0300-\u036f]/g, "")
					.toLowerCase();
				return hay.includes(q);
			})
			.sort((a, b) => {
				const aSame = franchiseLow && a.franquia.trim().toLowerCase() === franchiseLow ? 0 : 1;
				const bSame = franchiseLow && b.franquia.trim().toLowerCase() === franchiseLow ? 0 : 1;
				if (aSame !== bSame) return aSame - bSame;
				return a.title.localeCompare(b.title, intlLocale);
			})
			.slice(0, 8);
	}, [allGames, baseGameQuery, form.franquia, game.filePath, intlLocale]);

	// Sync external game updates (e.g. after saving or downloading cover) when not actively editing
	useEffect(() => {
		if (!isEditing) {
			setForm(toEditable(game));
			setDevText(game.dev.join(", "));
			setPubText(game.pub.join(", "));
		}
	}, [game, isEditing]);

	const handleCancelEdit = () => {
		setForm(toEditable(game));
		setDevText(game.dev.join(", "));
		setPubText(game.pub.join(", "));
		setConfirmTrash(false);
		setShowRawgRelink(false);
		setShowSteamLinkBox(false);
		setSteamAppIdInput(game.steamAppId ? String(game.steamAppId) : "");
		setIsEditing(false);
	};

	useEffect(() => {
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				if (showManualReader || lightboxIndex !== null) {
					return;
				}
				if (isEditing && initialTab !== "midia") {
					handleCancelEdit();
				} else {
					onClose();
				}
			}
		};
		document.addEventListener("keydown", handleEsc);
		return () => document.removeEventListener("keydown", handleEsc);
	}, [isEditing, initialTab, onClose, game, showManualReader, lightboxIndex]);

	const runSgdbSearch = async (term: string, kind: "cover" | "hero") => {
		if (!settings.steamGridDbApiKey.trim()) {
			setSgdbError(
				L(
					"Configure sua SteamGridDB API Key nas configurações do Game Vault Hub.",
					"Configure your SteamGridDB API Key in Game Vault Hub settings."
				)
			);
			return;
		}
		setSgdbLoading(true);
		setSgdbError(null);
		try {
			const gamesList = await searchSteamGridDbGames(term, settings.steamGridDbApiKey);
			setSgdbGames(gamesList);
			if (gamesList.length === 0) {
				setSelectedSgdbGameId(null);
				setSgdbImages([]);
				setSgdbError(
					L(
						`Nenhum jogo encontrado no SteamGridDB para "${term}".`,
						`No games found on SteamGridDB for "${term}".`
					)
				);
				return;
			}
			const firstId = gamesList[0].id;
			setSelectedSgdbGameId(firstId);
			const imgs =
				kind === "cover"
					? await getSteamGridDbVerticalGrids(firstId, settings.steamGridDbApiKey)
					: await getSteamGridDbHeroes(firstId, settings.steamGridDbApiKey);
			setSgdbImages(imgs);
		} catch (err) {
			setSgdbError(
				err instanceof Error
					? err.message
					: L("Erro ao consultar SteamGridDB.", "Error querying SteamGridDB.")
			);
		} finally {
			setSgdbLoading(false);
		}
	};

	const loadSgdbImagesForGame = async (gameId: number, kind: "cover" | "hero") => {
		if (!settings.steamGridDbApiKey.trim()) return;
		setSelectedSgdbGameId(gameId);
		setSgdbLoading(true);
		setSgdbError(null);
		try {
			const imgs =
				kind === "cover"
					? await getSteamGridDbVerticalGrids(gameId, settings.steamGridDbApiKey)
					: await getSteamGridDbHeroes(gameId, settings.steamGridDbApiKey);
			setSgdbImages(imgs);
		} catch (err) {
			setSgdbError(
				err instanceof Error
					? err.message
					: L("Erro ao carregar imagens.", "Failed to load images.")
			);
		} finally {
			setSgdbLoading(false);
		}
	};

	useEffect(() => {
		if (isEditing && tab === "midia" && !hasAutoSearched && settings.steamGridDbApiKey.trim()) {
			setHasAutoSearched(true);
			void runSgdbSearch(sgdbQuery, sgdbKind);
		}
	}, [isEditing, tab, hasAutoSearched]);

	const handleSwitchSgdbKind = (nextKind: "cover" | "hero") => {
		setSgdbKind(nextKind);
		if (selectedSgdbGameId !== null) {
			void loadSgdbImagesForGame(selectedSgdbGameId, nextKind);
		}
	};

	const handlePickSgdbImage = async (img: SteamGridDbImage) => {
		setDownloadingImgId(img.id);
		try {
			const savedPath = await onDownloadMedia(
				game.filePath,
				img.url,
				form.title || game.title,
				sgdbKind
			);
			setForm((prev) => ({
				...prev,
				[sgdbKind]: savedPath,
			}));
			new Notice(
				sgdbKind === "cover"
					? L("Capa vertical salva e aplicada!", "Vertical cover saved and applied!")
					: L("Banner hero salvo e aplicado!", "Hero banner saved and applied!")
			);
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao baixar imagem.", "Failed to download image.")
			);
		} finally {
			setDownloadingImgId(null);
		}
	};

	const togglePlatform = (plat: string) => {
		setForm((prev) => ({
			...prev,
			plataformas: prev.plataformas.includes(plat)
				? prev.plataformas.filter((p) => p !== plat)
				: [...prev.plataformas, plat],
		}));
	};

	const addGenre = (g: string) => {
		const clean = g.trim();
		if (!clean) return;
		setForm((prev) =>
			prev.generos.some((x) => x.toLowerCase() === clean.toLowerCase())
				? prev
				: { ...prev, generos: [...prev.generos, clean] }
		);
		setGenreInput("");
	};

	const removeGenre = (g: string) => {
		setForm((prev) => ({
			...prev,
			generos: prev.generos.filter((x) => x !== g),
		}));
	};

	const addTag = (raw: string) => {
		const clean = raw.trim().replace(/^#/, "");
		if (!clean) return;
		setForm((prev) =>
			prev.tags.some((x) => x.toLowerCase() === clean.toLowerCase())
				? prev
				: { ...prev, tags: [...prev.tags, clean] }
		);
		setTagInput("");
	};

	const removeTag = (t: string) => {
		setForm((prev) => ({
			...prev,
			tags: prev.tags.filter((x) => x !== t),
		}));
	};

	const handleSave = async () => {
		if (!form.title.trim()) {
			new Notice(L("O título do jogo não pode ficar vazio.", "Game title cannot be empty."));
			return;
		}
		setSaving(true);
		try {
			const parsedDev = devText
				.split(",")
				.map((s) => s.trim())
				.filter(Boolean);
			const parsedPub = pubText
				.split(",")
				.map((s) => s.trim())
				.filter(Boolean);

			const updated: GameEditableFields = {
				...form,
				dev: parsedDev,
				pub: parsedPub,
				tags: form.tags.length > 0 ? form.tags : ["jogo"],
			};

			await onSave(game.filePath, updated);
			setForm(updated);
			setConfirmTrash(false);
			setShowRawgRelink(false);
			setIsEditing(false);
			new Notice(t("notice.savedGame", { title: updated.title }));
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : L("Erro ao salvar jogo.", "Failed to save game.")
			);
		} finally {
			setSaving(false);
		}
	};

	const handleTrash = async () => {
		if (!confirmTrash) {
			setConfirmTrash(true);
			return;
		}
		try {
			await onTrash(game.filePath);
			new Notice(
				L(`"${game.title}" movido para a lixeira.`, `"${game.title}" moved to trash.`)
			);
			onClose();
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : L("Erro ao excluir nota.", "Failed to delete note.")
			);
		}
	};

	const liveDevs = useMemo(
		() => devText.split(",").map((s) => s.trim()).filter(Boolean),
		[devText]
	);
	const livePubs = useMemo(
		() => pubText.split(",").map((s) => s.trim()).filter(Boolean),
		[pubText]
	);

	const applyRawgDetails = async (details: RawgGameDetails, mode: "scores" | "full") => {
		const patch: Partial<GameEditableFields> = {
			rawgId: details.id,
			rawgSlug: details.slug,
			metacritic: details.metacritic,
			tempoEstimadoHoras: details.playtime,
			rawgRating: details.rating > 0 ? details.rating : null,
			rawgRatingsCount: details.ratingsCount > 0 ? details.ratingsCount : null,
		};

		if (mode === "full") {
			if (!form.dataLancamento && details.released) {
				patch.dataLancamento = details.released;
			}
			if (form.generos.length === 0 && details.genres.length > 0) {
				patch.generos = details.genres;
			}
			if (!form.modo && details.inferredMode) {
				patch.modo = details.inferredMode;
			}
			if (liveDevs.length === 0 && details.developers.length > 0) {
				patch.dev = details.developers;
				setDevText(details.developers.join(", "));
			}
			if (livePubs.length === 0 && details.publishers.length > 0) {
				patch.pub = details.publishers;
				setPubText(details.publishers.join(", "));
			}
		}

		setForm((prev) => ({
			...prev,
			...patch,
		}));
		await onSave(game.filePath, patch);

		const parts: string[] = [];
		if (details.metacritic !== null) parts.push(`Metacritic ${details.metacritic}`);
		if (details.rating > 0) {
			parts.push(`RAWG ${Math.round((details.rating / 5) * 100)}%`);
		}
		if (details.playtime !== null && details.playtime > 0) {
			parts.push(`~${details.playtime}h`);
		}
		new Notice(
			parts.length > 0
				? L(
						`RAWG sincronizado (${details.name}): ${parts.join(" · ")}`,
						`RAWG synced (${details.name}): ${parts.join(" · ")}`
					)
				: L(
						`RAWG vinculado (${details.name}), mas nota e duração ainda não foram publicadas no RAWG.`,
						`RAWG linked (${details.name}), but score and playtime are not published on RAWG yet.`
					),
			5000
		);
	};

	const igdbConfigured = Boolean(
		settings.igdbClientId.trim() && settings.igdbClientSecret.trim()
	);

	const getIgdbCreds = (): IgdbCredentials => ({
		clientId: settings.igdbClientId,
		clientSecret: settings.igdbClientSecret,
		accessToken: settings.igdbAccessToken,
		tokenExpiresAt: settings.igdbTokenExpiresAt,
	});

	const handleRefreshIgdb = async (explicitGame?: IgdbGameSearchResult) => {
		if (!igdbConfigured) {
			new Notice(
				L(
					"Configure Client ID e Client Secret da IGDB em Configurações → Integrações.",
					"Configure IGDB Client ID and Client Secret in Settings → Integrations."
				)
			);
			return;
		}
		setIgdbSyncing(true);
		try {
			const creds = getIgdbCreds();
			const lookup = explicitGame
				? {
						game: explicitGame,
						ttb: await getIgdbTimeToBeat(explicitGame.id, creds),
					}
				: await lookupIgdbGameWithTimeToBeat(form.title || game.title, creds, {
						existingIgdbId: form.igdbId,
						releaseYear: game.releaseYear,
					});

			if (!lookup) {
				new Notice(
					L(
						`Nenhum jogo encontrado na IGDB para "${form.title}". Clique em Editar e use ⇄ para buscar manualmente.`,
						`No game found on IGDB for "${form.title}". Click Edit and use ⇄ to search manually.`
					)
				);
				return;
			}

			const res = computeIgdbTimeToBeatPatch(form, lookup);
			if (res.hasChanges) {
				setForm((prev) => ({ ...prev, ...res.patch }));
				await onSave(game.filePath, res.patch);
			}
			if (lookup.ttb) {
				const parts = [
					lookup.ttb.hastilyHours
						? `${L("Rápido", "Hastily")} ~${lookup.ttb.hastilyHours}h`
						: "",
					lookup.ttb.normallyHours
						? `${L("Normal", "Normally")} ~${lookup.ttb.normallyHours}h`
						: "",
					lookup.ttb.completelyHours ? `100% ~${lookup.ttb.completelyHours}h` : "",
				].filter(Boolean);
				new Notice(
					L(
						`IGDB atualizado (${lookup.game.name}): ${parts.join(" · ")}`,
						`IGDB updated (${lookup.game.name}): ${parts.join(" · ")}`
					),
					4500
				);
			} else {
				new Notice(
					L(
						`IGDB vinculado (${lookup.game.name}), mas sem tempos registrados — mantendo fallback da RAWG.`,
						`IGDB linked (${lookup.game.name}), but no times recorded — keeping RAWG fallback.`
					),
					4500
				);
			}
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao consultar IGDB.", "Error querying IGDB."),
				5000
			);
		} finally {
			setIgdbSyncing(false);
		}
	};

	const handleSearchIgdbRelink = async () => {
		if (!igdbConfigured) {
			setIgdbRelinkError(
				L(
					"Configure a IGDB em Configurações → Integrações.",
					"Configure IGDB in Settings → Integrations."
				)
			);
			return;
		}
		if (!igdbRelinkQuery.trim()) return;
		setIgdbRelinkSearching(true);
		setIgdbRelinkError(null);
		try {
			const list = await searchIgdbGames(igdbRelinkQuery, getIgdbCreds(), 6);
			setIgdbRelinkResults(list);
			if (list.length === 0) {
				setIgdbRelinkError(L("Nenhum jogo encontrado na IGDB.", "No games found on IGDB."));
			}
		} catch (err) {
			setIgdbRelinkError(
				err instanceof Error ? err.message : L("Erro na busca IGDB.", "IGDB search error.")
			);
		} finally {
			setIgdbRelinkSearching(false);
		}
	};

	const handleRefreshRawg = async (mode: "scores" | "full") => {
		const apiKey = settings.rawgApiKey.trim();
		if (!apiKey) {
			new Notice(
				L(
					"Configure sua RAWG API Key em Configurações → Game Vault Hub.",
					"Configure your RAWG API Key in Settings → Game Vault Hub."
				)
			);
			return;
		}
		setRawgSyncing(true);
		try {
			let targetId = form.rawgId;
			if (!targetId) {
				const found = await searchRawgGames(form.title || game.title, apiKey, 5);
				if (found.length === 0) {
					new Notice(
						L(
							`Nenhum jogo encontrado no RAWG para "${form.title}". Clique em Editar e use ⇄ para buscar manualmente.`,
							`No game found on RAWG for "${form.title}". Click Edit and use ⇄ to search manually.`
						)
					);
					setIsEditing(true);
					setShowRawgRelink(true);
					return;
				}
				const exact = found.find(
					(r) => r.name.toLowerCase() === (form.title || game.title).trim().toLowerCase()
				);
				targetId = (exact ?? found[0]).id;
			}
			const details = await getRawgGameDetails(targetId, apiKey);
			await applyRawgDetails(details, mode);
			if (form.steamAppId && form.steamAppId > 0) {
				try {
					const rev = await getSteamAppReviews(form.steamAppId);
					if (rev && rev.totalReviews > 0) {
						const revPatch: Partial<GameEditableFields> = {
							steamReviewPercent: rev.percent,
							steamReviewDesc: rev.descriptionPt,
							steamReviewCount: rev.totalReviews,
						};
						setForm((prev) => ({ ...prev, ...revPatch }));
						await onSave(game.filePath, revPatch);
					}
				} catch {
					// Keep RAWG refresh resilient if Steam reviews endpoint fails
				}
			}
			if (igdbConfigured) {
				try {
					const lookup = await lookupIgdbGameWithTimeToBeat(form.title || game.title, getIgdbCreds(), {
						existingIgdbId: form.igdbId,
						releaseYear: game.releaseYear,
					});
					if (lookup) {
						const igdbRes = computeIgdbTimeToBeatPatch(
							{
								...form,
								tempoEstimadoHoras:
									details.playtime && details.playtime > 0
										? details.playtime
										: form.tempoEstimadoHoras,
							},
							lookup,
							details.playtime
						);
						if (igdbRes.hasChanges) {
							setForm((prev) => ({ ...prev, ...igdbRes.patch }));
							await onSave(game.filePath, igdbRes.patch);
						}
					}
				} catch {
					// Keep RAWG refresh resilient if IGDB fails
				}
			}
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao atualizar dados no RAWG.", "Failed to refresh RAWG data.")
			);
		} finally {
			setRawgSyncing(false);
		}
	};

	const handleSearchRawgRelink = async () => {
		const apiKey = settings.rawgApiKey.trim();
		if (!apiKey) {
			setRawgRelinkError(
				L(
					"Configure sua RAWG API Key nas configurações.",
					"Configure your RAWG API Key in settings."
				)
			);
			return;
		}
		if (!rawgRelinkQuery.trim()) return;
		setRawgRelinkSearching(true);
		setRawgRelinkError(null);
		try {
			const list = await searchRawgGames(rawgRelinkQuery, apiKey, 6);
			setRawgRelinkResults(list);
			if (list.length === 0) {
				setRawgRelinkError(L("Nenhum jogo encontrado no RAWG.", "No games found on RAWG."));
			}
		} catch (err) {
			setRawgRelinkError(
				err instanceof Error ? err.message : L("Erro na busca do RAWG.", "RAWG search error.")
			);
		} finally {
			setRawgRelinkSearching(false);
		}
	};

	const handleSelectRawgRelink = async (item: RawgSearchResult) => {
		const apiKey = settings.rawgApiKey.trim();
		if (!apiKey) return;
		setRawgSyncing(true);
		try {
			const details = await getRawgGameDetails(item.id, apiKey);
			await applyRawgDetails(details, "full");
			setShowRawgRelink(false);
			setRawgRelinkResults([]);
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao vincular jogo do RAWG.", "Failed to link RAWG game.")
			);
		} finally {
			setRawgSyncing(false);
		}
	};

	const enterEditMode = (targetTab: DetailTab = "geral") => {
		setTab(targetTab);
		setIsEditing(true);
	};

	const steamConfigured = Boolean(
		settings.steamApiKey.trim() &&
			(settings.steamResolvedId64.trim() || settings.steamId.trim())
	);
	const isSteamGame =
		(form.steamAppId !== null && form.steamAppId > 0) ||
		form.plataformas.some((p) => /^steam(\s+deck)?$/i.test(p.trim()));

	const handleSyncSteamSingle = async () => {
		if (!onSyncSteam) return;
		if (!steamConfigured) {
			new Notice(t("notice.steamNotConfigured"));
			return;
		}
		setSteamSyncing(true);
		try {
			const res = await onSyncSteam(game, form.steamAppId);
			setForm((prev) => {
				const nextPlatforms =
					res.detectedSteamDeck &&
					!prev.plataformas.some((p) => p.trim().toLowerCase() === "steam deck")
						? [...prev.plataformas, "Steam Deck"]
						: prev.plataformas;
				return {
					...prev,
					steamAppId: res.appId,
					plataformas: nextPlatforms,
					tempoJogadoHoras: Math.max(prev.tempoJogadoHoras, res.playtimeHours),
					steamPlaytime2WeeksHours: res.playtime2WeeksHours,
					ultimaSessao:
						res.lastPlayedIso && (!prev.ultimaSessao || res.lastPlayedIso > prev.ultimaSessao)
							? res.lastPlayedIso
							: prev.ultimaSessao,
					dataInicio:
						!prev.dataInicio.trim() && res.achievements?.firstUnlockIso
							? res.achievements.firstUnlockIso
							: prev.dataInicio,
					steamAchievementsUnlocked:
						res.achievements && res.achievements.hasAchievements
							? res.achievements.unlocked
							: prev.steamAchievementsUnlocked,
					steamAchievementsTotal:
						res.achievements && res.achievements.hasAchievements
							? res.achievements.total
							: prev.steamAchievementsTotal,
					steamReviewPercent: res.review ? res.review.percent : prev.steamReviewPercent,
					steamReviewDesc: res.review ? res.review.descriptionPt : prev.steamReviewDesc,
					steamReviewCount: res.review ? res.review.totalReviews : prev.steamReviewCount,
					platinado: prev.platinado || Boolean(res.achievements?.isCompleted),
					status:
						!prev.status.trim() && res.achievements?.isCompleted
							? "Finalizado"
							: prev.status,
				};
			});
			setSteamAppIdInput(String(res.appId));

			const achSummary =
				res.achievements && res.achievements.hasAchievements
					? `${res.achievements.unlocked}/${res.achievements.total} ${L("conquistas", "achievements")}${
							res.achievements.isCompleted ? " (100% 🏆)" : ""
						}`
					: "";
			setSteamAchInfo(achSummary);

			const msgParts =
				res.changes.length > 0
					? [L(`Steam atualizado: ${res.changes.join(" · ")}`, `Steam updated: ${res.changes.join(" · ")}`)]
					: [L("Steam já está em dia", "Steam is already up to date")];
			if (achSummary) msgParts.push(achSummary);
			new Notice(msgParts.join(" · "), 5000);
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao sincronizar com a Steam.", "Error syncing with Steam."),
				5000
			);
		} finally {
			setSteamSyncing(false);
		}
	};

	const handleApplySteamAppId = () => {
		const raw = steamAppIdInput.trim();
		if (!raw) {
			setForm((p) => ({ ...p, steamAppId: null }));
			setShowSteamLinkBox(false);
			new Notice(
				L(
					"Steam AppID removido (salve a nota para confirmar).",
					"Steam AppID removed (save the note to confirm)."
				)
			);
			return;
		}
		const parsed = parseSteamAppIdInput(raw);
		if (!parsed) {
			new Notice(
				L(
					"Informe um AppID numérico válido ou URL da loja Steam (ex.: store.steampowered.com/app/620).",
					"Enter a valid numeric AppID or Steam store URL (e.g. store.steampowered.com/app/620)."
				)
			);
			return;
		}
		setForm((p) => ({ ...p, steamAppId: parsed }));
		setSteamAppIdInput(String(parsed));
		setShowSteamLinkBox(false);
		new Notice(
			L(
				`Steam AppID ${parsed} definido (salve a nota para gravar).`,
				`Steam AppID ${parsed} set (save the note to commit).`
			)
		);
	};

	const primaryFamily = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
	const modalTheme = useMemo(
		() =>
			resolveGamePlatformTheme({
				enabled: settings.dynamicPlatformTheme,
				defaultAccent: settings.accentColor || "#e4a47e",
				game: {
					plataformas: form.plataformas,
					consoleFamilies: game.consoleFamilies,
				},
			}),
		[
			settings.dynamicPlatformTheme,
			settings.accentColor,
			form.plataformas,
			game.consoleFamilies,
		]
	);
	const statusDef = getStatusDef(form.status);
	const isLiveService = isLiveServiceGame(form);
	const statusIsLiveService =
		form.status.trim().toLowerCase() === LIVE_SERVICE_VALUE.toLowerCase();
	const ratingColor = getRatingColor(form.nota);
	const mcColor = getMetacriticColor(form.metacritic);
	const playtimeTier = getPlaytimeTier(form.tempoJogadoHoras);
	const today = getTodayIsoDate();

	const savingsInfo = useMemo(() => {
		if (form.valorJogo === null || form.valorPago === null) return null;
		const diff = form.valorJogo - form.valorPago;
		const pct = form.valorJogo > 0 ? Math.round((diff / form.valorJogo) * 100) : 0;
		return { diff, pct };
	}, [form.valorJogo, form.valorPago]);

	const consoleFamiliesToSelect = CONSOLE_FAMILIES.filter(
		(f) => f.id !== "all" && f.id !== "unassigned"
	);

	const folderOnly = game.filePath.includes("/")
		? game.filePath.slice(0, game.filePath.lastIndexOf("/"))
		: "/";

	const hasFinancialInfo = form.valorJogo !== null || form.valorPago !== null;
	const hasCollectionInfo = Boolean(form.midiaJogo || form.dataCompra || hasFinancialInfo);

	const classifiedManual = useMemo(() => classifyManualEntry(form.manual), [form.manual]);
	const manualResolvedUrl = useMemo(
		() => (classifiedManual ? resolveMediaUrl(classifiedManual.src, game.filePath) : null),
		[classifiedManual, resolveMediaUrl, game.filePath]
	);

	const galleryItems = useMemo<GalleryLightboxItem[]>(() => {
		const items: GalleryLightboxItem[] = [];
		for (const raw of form.screenshots) {
			const data = classifyScreenshotEntry(raw);
			if (!data) continue;
			items.push({
				type: "screenshot",
				raw,
				data,
				resolvedUrl: resolveMediaUrl(data.src, game.filePath),
			});
		}
		for (const raw of form.videos) {
			const data = classifyVideoEntry(raw);
			if (!data) continue;
			items.push({
				type: "video",
				raw,
				data,
				resolvedUrl: data.kind === "local" ? resolveMediaUrl(data.src, game.filePath) : data.src,
			});
		}
		return items;
	}, [form.screenshots, form.videos, resolveMediaUrl, game.filePath]);

	const handleOpenMediaRef = async (rawRef: string) => {
		const ok = await onOpenVaultFile(rawRef, game.filePath);
		if (!ok) {
			new Notice(t("notice.fileOpenError"));
		}
	};

	const posterHighlightClass = [
		form.favorito ? "is-favorite" : "",
		form.platinado ? "is-platinum" : "",
	]
		.filter(Boolean)
		.join(" ");

	return (
		<div className="gvh-modal-backdrop" onClick={onClose}>
			<div
				className="gvh-modal gvh-detail-modal gvh-studio-modal"
				data-platform-theme={modalTheme.active ? "active" : "default"}
				style={
					{
						"--gvh-accent": modalTheme.accent,
						"--gvh-accent-fg": modalTheme.accentFg,
						"--gvh-platform-accent": modalTheme.accent,
						"--gvh-platform-secondary": modalTheme.secondary,
					} as React.CSSProperties
				}
				onClick={(e) => e.stopPropagation()}
			>
				{/* Atmospheric Top Banner */}
				<div
					className={`gvh-studio-topbar ${game.heroUrl ? "has-hero" : game.coverUrl ? "has-cover" : ""}`}
					style={
						{
							"--gvh-fallback-color": modalTheme.active
								? modalTheme.accent
								: primaryFamily.color,
						} as React.CSSProperties
					}
				>
					{game.heroUrl ? (
						<img src={game.heroUrl} alt="" className="gvh-detail-hero-img" />
					) : game.coverUrl ? (
						<img src={game.coverUrl} alt="" className="gvh-detail-hero-blur" />
					) : (
						<div className="gvh-detail-hero-gradient" />
					)}
					<div className="gvh-detail-hero-scrim" />

					<div className="gvh-studio-topbar-inner">
						<div className="gvh-studio-top-row">
							<div className="gvh-studio-breadcrumb">
								<span
									className="gvh-studio-crumb-family"
									style={{
										color: modalTheme.active ? modalTheme.accent : primaryFamily.color,
									}}
								>
									<ConsoleFamilyIcon family={primaryFamily.id} size={14} />
									{getFamilyLabel(primaryFamily.id)}
								</span>
								{form.plataformas.length > 0 && (
									<>
										<span className="gvh-crumb-sep">/</span>
										<span>{form.plataformas.join(" · ")}</span>
									</>
								)}
								{form.dataLancamento && (
									<>
										<span className="gvh-crumb-sep">/</span>
										<span>{formatIsoDate(form.dataLancamento)}</span>
									</>
								)}
								{isEditing && (
									<span className="gvh-editing-indicator">{L("Editando", "Editing")}</span>
								)}
							</div>

							<div className="gvh-studio-top-actions">
								{!isEditing ? (
									<>
										<div className="gvh-list-modal-anchor">
											<button
												type="button"
												className={`gvh-secondary-btn gvh-top-glass-btn ${showListPopover || matchingCuratedLists.length > 0 ? "is-active" : ""}`}
												onClick={() => setShowListPopover((v) => !v)}
												title={L(
													"Adicionar ou remover este jogo de suas Listas Curadas",
													"Add or remove this game from your Curated Lists"
												)}
											>
												<LayersIcon size={13} />
												<span>
													{matchingCuratedLists.length > 0
														? `${t("nav.lists")} (${matchingCuratedLists.length})`
														: L("+ Lista", "+ List")}
												</span>
											</button>

											{showListPopover && (
												<div className="gvh-list-quick-popover">
													<div className="gvh-list-quick-head">
														<span>{L("Adicionar às Listas", "Add to Lists")}</span>
														<button
															type="button"
															className="gvh-list-quick-close"
															onClick={() => setShowListPopover(false)}
															aria-label={t("common.close")}
														>
															<XIcon size={12} />
														</button>
													</div>

													{curatedLists.length > 0 ? (
														<div className="gvh-list-quick-items">
															{curatedLists.map((list) => {
																const checked = isGameInCuratedList(list, game);
																return (
																	<button
																		key={list.filePath}
																		type="button"
																		className={`gvh-list-quick-row ${checked ? "is-checked" : ""}`}
																		disabled={listBusy}
																		onClick={() => void handleToggleList(list.filePath)}
																	>
																		<span className="gvh-list-quick-check">
																			{checked ? "✓" : ""}
																		</span>
																		<span className="gvh-list-quick-name">
																			{list.icone || "🏆"} {list.title}
																		</span>
																		<span className="gvh-list-quick-cnt">
																			{list.items.length}
																		</span>
																	</button>
																);
															})}
														</div>
													) : (
														<div className="gvh-list-quick-empty">
															{L(
																"Nenhuma lista criada ainda. Crie a primeira abaixo!",
																"No lists created yet. Create your first one below!"
															)}
														</div>
													)}

													<div className="gvh-list-quick-create">
														<input
															type="text"
															placeholder={L(
																"Nova lista (ex.: Top 10)...",
																"New list (e.g. Top 10)..."
															)}
															value={quickListTitle}
															disabled={listBusy}
															onChange={(e) => setQuickListTitle(e.target.value)}
															onKeyDown={(e) => {
																if (e.key === "Enter") {
																	e.preventDefault();
																	void handleQuickCreateList();
																}
															}}
														/>
														<button
															type="button"
															className="gvh-add-btn gvh-list-quick-create-btn"
															disabled={listBusy || !quickListTitle.trim()}
															onClick={() => void handleQuickCreateList()}
															title={L(
																"Criar lista já contendo este jogo",
																"Create list containing this game"
															)}
														>
															<PlusIcon size={12} />
														</button>
													</div>
												</div>
											)}
										</div>

										<button
											type="button"
											className="gvh-add-btn"
											onClick={() => enterEditMode("geral")}
											title={L(
												"Destrancar campos para editar este jogo",
												"Unlock fields to edit this game"
											)}
										>
											<EditIcon size={14} />
											<span>{t("common.edit")}</span>
										</button>
									</>
								) : (
									<>
										<button
											type="button"
											className="gvh-secondary-btn gvh-top-glass-btn"
											onClick={() => onOpenNote(game)}
											title={L(
												"Abrir a nota Markdown no Obsidian",
												"Open Markdown note in Obsidian"
											)}
										>
											<FileTextIcon size={13} />
											<span>{L("Nota .md", ".md Note")}</span>
										</button>
										<button
											type="button"
											className="gvh-secondary-btn gvh-top-glass-btn"
											onClick={handleCancelEdit}
										>
											{t("common.cancel")}
										</button>
										<button
											type="button"
											className="gvh-add-btn"
											disabled={saving}
											onClick={() => void handleSave()}
										>
											<span>{saving ? L("Salvando...", "Saving...") : t("common.save")}</span>
										</button>
									</>
								)}

								<button
									type="button"
									className="gvh-modal-close is-static gvh-top-glass-btn"
									onClick={onClose}
									aria-label={t("common.close")}
								>
									<XIcon size={16} />
								</button>
							</div>
						</div>

						<div className="gvh-studio-banner-bottom">
							<div className="gvh-banner-title-block">
								<h2 className="gvh-studio-banner-title">
									{form.title || L("Sem título", "Untitled")}
								</h2>
								{(form.franquia || liveDevs.length > 0) && (
									<div className="gvh-banner-subtitle">
										{form.franquia && (
											<button
												type="button"
												className="gvh-dlc-banner-franchise-btn"
												onClick={() => onQuickFilter({ franquia: form.franquia.trim() })}
												title={L(
													`Ver saga completa: ${form.franquia.trim()}`,
													`View full franchise: ${form.franquia.trim()}`
												)}
											>
												{form.franquia}
											</button>
										)}
										{form.franquia && liveDevs.length > 0 && <span>•</span>}
										{liveDevs.length > 0 && <span>{liveDevs.join(", ")}</span>}
									</div>
								)}
							</div>

							<div className="gvh-studio-banner-badges">
								{isDlc && (
									<span
										className="gvh-dlc-banner-pill"
										title={
											resolvedBaseGame
												? L(
														`${entryTypeLabel || "DLC"} de ${resolvedBaseGame.title}`,
														`${entryTypeLabel || "DLC"} for ${resolvedBaseGame.title}`
													)
												: L(
														"Conteúdo adicional (DLC / Expansão)",
														"Add-on content (DLC / Expansion)"
													)
										}
									>
										🧩 {entryTypeLabel || "DLC"}
									</span>
								)}
								{form.status && (
									<span
										className="gvh-status-pill"
										style={{ "--gvh-status-color": statusDef.color } as React.CSSProperties}
									>
										<StatusIcon status={form.status} size={12} color={statusDef.color} />
										{getStatusLabel(form.status)}
									</span>
								)}
								{isLiveService && !statusIsLiveService && (
									<span
										className="gvh-banner-chip is-live"
										title={L("Jogo contínuo / Live Service", "Ongoing / Live Service game")}
									>
										<InfinityIcon size={11} /> Live Service
									</span>
								)}
								{form.nota !== null && (
									<span className="gvh-banner-rating" style={{ color: ratingColor }}>
										<StarIcon size={12} /> {form.nota} / 10
									</span>
								)}
								{form.tempoEstimadoHoras !== null && form.tempoEstimadoHoras > 0 && (
									<span className="gvh-banner-chip">
										<ClockIcon size={11} /> ~{form.tempoEstimadoHoras}h
									</span>
								)}
								{classifiedManual && (
									<button
										type="button"
										className="gvh-banner-chip gvh-banner-manual-btn"
										onClick={() => void handleOpenMediaRef(form.manual)}
										title={
											classifiedManual.isExternal
												? L(
														`Abrir manual no navegador: ${classifiedManual.displayLabel}`,
														`Open manual in browser: ${classifiedManual.displayLabel}`
													)
												: L(
														`Abrir manual em nova aba do Obsidian: ${classifiedManual.displayLabel}`,
														`Open manual in new Obsidian tab: ${classifiedManual.displayLabel}`
													)
										}
									>
										<BookOpenIcon size={12} /> Manual
									</button>
								)}
							</div>
						</div>
					</div>
				</div>

				{/* 3-Column Studio Body */}
				<div className="gvh-studio-grid">
					{/* LEFT COLUMN: Poster + Read-only Badges (Display) OR Quick Switches (Edit) */}
					<aside className="gvh-studio-left">
						<div className="gvh-studio-panel">
							<div className="gvh-panel-label">{L("PÔSTER", "POSTER")}</div>
							<div
								className={`gvh-studio-poster ${posterHighlightClass} ${isEditing ? "is-editable" : ""}`}
								onClick={isEditing ? () => setTab("midia") : undefined}
								role={isEditing ? "button" : undefined}
								tabIndex={isEditing ? 0 : undefined}
								title={
									isEditing
										? L(
												"Clique para trocar a capa no SteamGridDB",
												"Click to change cover on SteamGridDB"
											)
										: undefined
								}
							>
								{game.coverUrl ? (
									<img src={game.coverUrl} alt={form.title} />
								) : (
									<div className="gvh-studio-poster-empty">
										<ConsoleFamilyIcon family={primaryFamily.id} size={42} />
										<span>{t("common.noCover")}</span>
									</div>
								)}
								{isEditing && (
									<div className="gvh-studio-poster-overlay">
										<ImageIcon size={15} />
										<span>{L("Trocar capa", "Change cover")}</span>
									</div>
								)}
							</div>
						</div>

						{!isEditing ? (
							/* LOCKED DISPLAY MODE: Always shows Favorite & Platinum status seals (lit vs muted) */
							<div className="gvh-studio-panel gvh-display-badges-panel">
								<div className={`gvh-display-seal ${form.platinado ? "is-plat" : "is-inactive"}`}>
									<PlatinumRibbon size={28} animated={form.platinado} muted={!form.platinado} />
									<div>
										<strong>
											{form.platinado
												? t("common.platinumed")
												: L("Não platinado", "Not platinumed")}
										</strong>
										<span>
											{form.platinado
												? L("100% concluído", "100% completed")
												: L("Conquista pendente", "Pending completion")}
										</span>
									</div>
								</div>
								<div className={`gvh-display-seal ${form.favorito ? "is-fav" : "is-inactive"}`}>
									<HeartIcon size={16} filled={form.favorito} />
									<div>
										<strong>{t("common.favorite")}</strong>
										<span>
											{form.favorito
												? L("Destaque da coleção", "Collection highlight")
												: L("Não marcado", "Not marked")}
										</span>
									</div>
								</div>
								{isLiveService && (
									<div className="gvh-display-seal is-live">
										<InfinityIcon size={16} />
										<div>
											<strong>Live Service</strong>
											<span>{L("Jogo contínuo / sem fim fixo", "Ongoing / endless game")}</span>
										</div>
									</div>
								)}
								{classifiedManual && (
									<button
										type="button"
										className="gvh-display-seal gvh-manual-seal-btn"
										onClick={() => void handleOpenMediaRef(form.manual)}
										title={
											classifiedManual.isExternal
												? L(
														`Abrir manual no navegador: ${classifiedManual.displayLabel}`,
														`Open manual in browser: ${classifiedManual.displayLabel}`
													)
												: L(
														`Abrir manual em nova aba do Obsidian: ${classifiedManual.displayLabel}`,
														`Open manual in new Obsidian tab: ${classifiedManual.displayLabel}`
													)
										}
									>
										<BookOpenIcon size={16} />
										<div>
											<strong>{L("Manual do Jogo", "Game Manual")}</strong>
											<span>
												{classifiedManual.caption ||
													(classifiedManual.isExternal
														? L("Abrir no navegador", "Open in browser")
														: L("Abrir em nova aba", "Open in new tab"))}
											</span>
										</div>
									</button>
								)}
								{(form.midiaJogo || form.modo) && (
									<div className="gvh-display-meta-pills">
										{form.midiaJogo && (
											<span className="gvh-plat-badge">
												{L(
													`Mídia ${getMediaLabel(form.midiaJogo)}`,
													`${getMediaLabel(form.midiaJogo)} media`
												)}
											</span>
										)}
										{form.modo && (
											<span
												className={`gvh-plat-badge ${
													form.modo.toLowerCase() === LIVE_SERVICE_VALUE.toLowerCase()
														? "is-live"
														: ""
												}`}
											>
												{getModeLabel(form.modo)}
											</span>
										)}
									</div>
								)}
							</div>
						) : (
							/* EDIT MODE: Interactive Quick Switches + Trash */
							<>
								<div className="gvh-studio-panel">
									<div className="gvh-panel-label">{L("ATALHOS RÁPIDOS", "QUICK TOGGLES")}</div>

									<button
										type="button"
										className="gvh-switch-row"
										onClick={() => setForm((p) => ({ ...p, favorito: !p.favorito }))}
									>
										<span className="gvh-switch-label">
											<HeartIcon
												size={14}
												filled={form.favorito}
												className={form.favorito ? "gvh-icon-fav" : ""}
											/>
											{t("common.favorite")}
										</span>
										<span className={`gvh-switch ${form.favorito ? "is-on is-fav" : ""}`}>
											<span className="gvh-switch-thumb" />
										</span>
									</button>

									<button
										type="button"
										className="gvh-switch-row"
										onClick={() => setForm((p) => ({ ...p, platinado: !p.platinado }))}
									>
										<span className="gvh-switch-label">
											<PlatinumRibbon
												size={18}
												animated={form.platinado}
												muted={!form.platinado}
											/>
											{t("common.platinumed")}
										</span>
										<span className={`gvh-switch ${form.platinado ? "is-on is-plat" : ""}`}>
											<span className="gvh-switch-thumb" />
										</span>
									</button>

									<button
										type="button"
										className="gvh-switch-row"
										onClick={() => setForm((p) => ({ ...p, caderno: !p.caderno }))}
										title={L(
											"Exibir o bloco Caderno & Diário (.md) no Modo Visualização desta ficha",
											"Show the Notebook & Diary (.md) panel in Display Mode for this game"
										)}
									>
										<span className="gvh-switch-label">
											<BookOpenIcon size={14} />
											{L("Ativar caderno", "Enable notebook")}
										</span>
										<span className={`gvh-switch ${form.caderno ? "is-on" : ""}`}>
											<span className="gvh-switch-thumb" />
										</span>
									</button>

									<div className="gvh-quick-media-row">
										<span className="gvh-muted-note">{L("Mídia", "Media")}</span>
										<div className="gvh-chip-group">
											{MEDIA_FORMATS.map((mf) => (
												<button
													key={mf}
													type="button"
													className={`gvh-chip ${form.midiaJogo === mf ? "is-active" : ""}`}
													onClick={() =>
														setForm((p) => ({ ...p, midiaJogo: p.midiaJogo === mf ? "" : mf }))
													}
												>
													{getMediaLabel(mf)}
												</button>
											))}
										</div>
									</div>
								</div>

								<button
									type="button"
									className={`gvh-danger-btn gvh-left-trash ${confirmTrash ? "is-confirm" : ""}`}
									onClick={() => void handleTrash()}
								>
									<TrashIcon size={14} />
									<span>
										{confirmTrash
											? L("Confirmar exclusão?", "Confirm deletion?")
											: L("Mover para lixeira", "Move to trash")}
									</span>
								</button>
							</>
						)}
					</aside>

					{/* CENTER COLUMN: Steam-like Read-Only Showcase (Display) OR 4-Tab Editor (Edit) */}
					<main className="gvh-studio-center">
						{!isEditing ? (
							/* ==================== LOCKED DISPLAY VIEW ==================== */
							<div className="gvh-studio-center-scroll gvh-display-stack">
								{/* 0. DLC Parent Base Game Link Banner */}
								{isDlc && (
									<div className="gvh-dlc-parent-wrap">
										{resolvedBaseGame ? (
											<button
												type="button"
												className="gvh-dlc-parent-card"
												onClick={() => onSwitchGame(resolvedBaseGame)}
												title={L(
													`Abrir ficha do jogo base: ${resolvedBaseGame.title}`,
													`Open base game details: ${resolvedBaseGame.title}`
												)}
											>
												<div className="gvh-dlc-parent-thumb">
													{resolvedBaseGame.coverUrl ? (
														<img src={resolvedBaseGame.coverUrl} alt={resolvedBaseGame.title} />
													) : (
														<span>🧩</span>
													)}
												</div>
												<div className="gvh-dlc-parent-info">
													<span className="gvh-dlc-parent-kicker">
														🧩 {entryTypeLabel || "DLC"} {L("DE", "FOR")}
													</span>
													<strong className="gvh-dlc-parent-title">{resolvedBaseGame.title}</strong>
												</div>
												<span className="gvh-dlc-parent-action">
													← {L("Abrir Jogo Base", "Open Base Game")}
												</span>
											</button>
										) : (
											<div className="gvh-dlc-parent-card is-unresolved">
												<div className="gvh-dlc-parent-info">
													<span className="gvh-dlc-parent-kicker">
														🧩 {entryTypeLabel || "DLC"}
													</span>
													<strong className="gvh-dlc-parent-title">
														{form.jogoBase
															? L(
																	`Jogo base "${form.jogoBase.replace(/^\[\[|\]\]$/g, "")}" não encontrado`,
																	`Base game "${form.jogoBase.replace(/^\[\[|\]\]$/g, "")}" not found`
																)
															: L(
																	"Sem jogo base vinculado (edite em Plataformas & Dados)",
																	"No base game linked (edit under Platforms & Data)"
																)}
													</strong>
												</div>
											</div>
										)}
									</div>
								)}

								{/* 1. Primary Metrics Strip (Steam-inspired) */}
								<div className="gvh-display-kpis">
									<div className="gvh-display-kpi is-rating">
										<span className="gvh-panel-label">{L("SUA AVALIAÇÃO", "YOUR RATING")}</span>
										{form.nota !== null ? (
											<>
												<div className="gvh-display-score-row">
													<strong style={{ color: ratingColor }}>
														<StarIcon size={18} /> {form.nota}
													</strong>
													<span className="gvh-display-score-max">/ 10</span>
												</div>
												<div className="gvh-display-score-bar">
													<div
														className="gvh-display-score-fill"
														style={{
															width: `${Math.min(100, (form.nota / 10) * 100)}%`,
															backgroundColor: ratingColor,
														}}
													/>
												</div>
											</>
										) : (
											<div className="gvh-display-empty-val">{t("common.noRating")}</div>
										)}
									</div>

									<div className="gvh-display-kpi">
										<span className="gvh-panel-label">{L("TEMPO JOGADO", "PLAYTIME")}</span>
										<strong
											className="gvh-display-big-val"
											style={{ color: playtimeTier.color }}
										>
											{form.tempoJogadoHoras > 0 ? `${form.tempoJogadoHoras}h` : "0h"}
										</strong>
										{form.steamPlaytime2WeeksHours !== null && form.steamPlaytime2WeeksHours > 0 ? (
											<span className="gvh-display-sub-val is-recent-14d">
												🔥{" "}
												{L(
													`${form.steamPlaytime2WeeksHours}h nos últimos 14d`,
													`${form.steamPlaytime2WeeksHours}h in last 14d`
												)}
											</span>
										) : form.tempoEstimadoHoras !== null && form.tempoEstimadoHoras > 0 ? (
											<span className="gvh-display-sub-val">
												{form.igdbId || form.tempoEstimadoRapido || form.tempoEstimado100
													? L(
															`Média IGDB: ~${form.tempoEstimadoHoras}h`,
															`IGDB avg: ~${form.tempoEstimadoHoras}h`
														)
													: L(
															`Média RAWG: ~${form.tempoEstimadoHoras}h`,
															`RAWG avg: ~${form.tempoEstimadoHoras}h`
														)}
											</span>
										) : null}
									</div>

									<div className="gvh-display-kpi">
										<span className="gvh-panel-label">{L("PROGRESSO", "PROGRESS")}</span>
										<strong
											className="gvh-display-big-val gvh-display-status-val"
											style={form.status ? { color: statusDef.color } : undefined}
										>
											{form.status && (
												<StatusIcon status={form.status} size={16} color={statusDef.color} />
											)}
											<span>{form.status ? getStatusLabel(form.status) : t("common.noStatus")}</span>
										</strong>
										{form.vezesQueZerei > 0 ? (
											<span className="gvh-display-sub-val">
												{L(`Zerado ${form.vezesQueZerei}×`, `Beaten ${form.vezesQueZerei}×`)}
											</span>
										) : isLiveService && !statusIsLiveService ? (
											<span className="gvh-display-sub-val is-live">
												♾️ Live Service
											</span>
										) : null}
									</div>
								</div>

								{/* 1b. Steam Achievements Progress Bar (when synced) */}
								{form.steamAchievementsTotal !== null && form.steamAchievementsTotal > 0 && (() => {
									const unlocked = Math.max(0, form.steamAchievementsUnlocked ?? 0);
									const total = form.steamAchievementsTotal;
									const pct = Math.min(100, Math.round((unlocked / total) * 100));
									const toneClass =
										pct >= 100 ? "is-complete" : pct >= 80 ? "is-almost" : "is-normal";
									return (
										<div className={`gvh-studio-panel gvh-ach-progress-panel ${toneClass}`}>
											<div className="gvh-ach-progress-head">
												<span className="gvh-ach-progress-title">
													{pct >= 100 ? (
														<PlatinumRibbon size={17} animated />
													) : (
														<TrophyIcon size={13} />
													)}
													<span>{L("CONQUISTAS STEAM", "STEAM ACHIEVEMENTS")}</span>
													{pct >= 80 && pct < 100 && (
														<span className="gvh-ach-almost-pill">
															{L("Quase platinado", "Almost platinum")}
														</span>
													)}
												</span>
												<div className="gvh-ach-progress-nums">
													<span>
														{unlocked} / {total}
													</span>
													<strong>{pct}%</strong>
												</div>
											</div>
											<div className="gvh-ach-progress-track">
												<div
													className="gvh-ach-progress-fill"
													style={{ width: `${pct}%` }}
												/>
											</div>
										</div>
									);
								})()}

								{/* 2. Platforms & Genres side-by-side (compact 2-col card, pure read-only!) */}
								{(form.plataformas.length > 0 || form.generos.length > 0) && (
									<div className="gvh-studio-panel gvh-display-meta-grid">
										<div className="gvh-display-inline-row">
											<span className="gvh-panel-label">{L("PLATAFORMAS", "PLATFORMS")}</span>
											<div className="gvh-chip-group">
												{form.plataformas.length > 0 ? (
													form.plataformas.map((p) => (
														<span key={p} className="gvh-display-plat-badge">
															{p}
														</span>
													))
												) : (
													<span className="gvh-display-empty-inline">—</span>
												)}
											</div>
										</div>

										<div className="gvh-display-inline-row">
											<span className="gvh-panel-label">{L("GÊNEROS", "GENRES")}</span>
											<div className="gvh-chip-group">
												{form.generos.length > 0 ? (
													form.generos.map((g) => (
														<span key={g} className="gvh-display-genre-badge">
															{g}
														</span>
													))
												) : (
													<span className="gvh-display-empty-inline">—</span>
												)}
											</div>
										</div>
									</div>
								)}

								{/* 2b. Linked Expansions & DLCs (when this game is a Base Game with DLCs) */}
								{linkedDlcs.length > 0 && (
									<div className="gvh-studio-panel gvh-dlc-list-panel">
										<div className="gvh-panel-head">
											<span className="gvh-panel-label">
												🧩 {L("EXPANSÕES & DLCs", "EXPANSIONS & DLCs")} ({linkedDlcs.length})
											</span>
											<span className="gvh-panel-sub">
												{finishedDlcsCount}/{linkedDlcs.length}{" "}
												{L(
													linkedDlcs.length === 1 ? "finalizada" : "finalizadas",
													"completed"
												)}
											</span>
										</div>
										<div className="gvh-dlc-list">
											{linkedDlcs.map((dlc) => {
												const dlcStatus = getStatusDef(dlc.status);
												const dlcType = dlc.tipoEntrada
													? getI18nEntryTypeLabel(dlc.tipoEntrada)
													: "DLC";
												const dlcRatingColor = getRatingColor(dlc.nota);
												return (
													<button
														key={dlc.filePath}
														type="button"
														className="gvh-dlc-item-btn"
														onClick={() => onSwitchGame(dlc)}
														title={L(`Abrir ficha de ${dlc.title}`, `Open details for ${dlc.title}`)}
													>
														<div className="gvh-dlc-item-thumb">
															{dlc.coverUrl ? (
																<img src={dlc.coverUrl} alt={dlc.title} loading="lazy" />
															) : (
																<span>🧩</span>
															)}
														</div>
														<div className="gvh-dlc-item-main">
															<div className="gvh-dlc-item-title-row">
																<strong className="gvh-dlc-item-title">{dlc.title}</strong>
																<span className="gvh-dlc-type-tag">{dlcType}</span>
															</div>
															<div className="gvh-dlc-item-meta">
																{dlc.status && (
																	<span
																		className="gvh-dlc-status-dot"
																		style={{ color: dlcStatus.color }}
																	>
																		<StatusIcon
																			status={dlc.status}
																			size={11}
																			color={dlcStatus.color}
																		/>
																		{getStatusLabel(dlc.status)}
																	</span>
																)}
																{dlc.tempoJogadoHoras > 0 && (
																	<span>{dlc.tempoJogadoHoras}h</span>
																)}
																{dlc.dataLancamento && (
																	<span>{dlc.dataLancamento.slice(0, 4)}</span>
																)}
															</div>
														</div>
														<div className="gvh-dlc-item-right">
															{dlc.nota !== null && (
																<span
																	className="gvh-dlc-item-score"
																	style={{ color: dlcRatingColor }}
																>
																	<StarIcon size={11} /> {dlc.nota}
																</span>
															)}
															<span className="gvh-dlc-item-arrow" aria-hidden="true">
																→
															</span>
														</div>
													</button>
												);
											})}
										</div>
									</div>
								)}

								{/* 3. Always-visible Play History & Dates Strip (clean read-only!) */}
								<div className="gvh-studio-panel">
									<div className="gvh-panel-label">{L("HISTÓRICO & DATAS", "HISTORY & DATES")}</div>
									<div className="gvh-timeline-row">
										<div className="gvh-timeline-node">
											<span className="gvh-timeline-dot is-release" />
											<span className="gvh-timeline-label">{L("Lançamento", "Released")}</span>
											<strong className={form.dataLancamento ? "" : "is-empty"}>
												{form.dataLancamento ? formatIsoDate(form.dataLancamento) : "—"}
											</strong>
										</div>
										<div className="gvh-timeline-node">
											<span className="gvh-timeline-dot is-start" />
											<span className="gvh-timeline-label">{L("Início", "Started")}</span>
											<strong className={form.dataInicio ? "" : "is-empty"}>
												{form.dataInicio ? formatIsoDate(form.dataInicio) : "—"}
											</strong>
										</div>
										<div className="gvh-timeline-node">
											<span className="gvh-timeline-dot is-session" />
											<span className="gvh-timeline-label">{L("Última sessão", "Last session")}</span>
											<strong className={form.ultimaSessao ? "" : "is-empty"}>
												{form.ultimaSessao ? formatIsoDate(form.ultimaSessao) : "—"}
											</strong>
										</div>
										<div className="gvh-timeline-node">
											<span
												className={`gvh-timeline-dot ${
													isLiveService && !form.dataFim ? "is-live" : "is-finish"
												}`}
											/>
											<span className="gvh-timeline-label">{L("Finalizado em", "Completed on")}</span>
											<strong
												className={
													form.dataFim
														? ""
														: isLiveService
															? "is-live"
															: "is-empty"
												}
											>
												{form.dataFim
													? formatIsoDate(form.dataFim)
													: isLiveService
														? t("common.continuous")
														: "—"}
											</strong>
										</div>
									</div>
								</div>

								{/* 4. Always-visible Review / Observações (editorial reading block!) */}
								<div className="gvh-studio-panel gvh-review-display-card">
									<div className="gvh-panel-label">
										{L("MINHAS OBSERVAÇÕES / REVIEW", "MY NOTES / REVIEW")}
									</div>
									{form.observacoes.trim() ? (
										<blockquote className="gvh-review-quote">
											{form.observacoes}
										</blockquote>
									) : (
										<div className="gvh-review-empty">
											{L(
												"Nenhuma observação registrada ainda. Clique em",
												"No notes recorded yet. Click"
											)}{" "}
											<strong>{t("common.edit")}</strong>{" "}
											{L("no topo para escrever sua review.", "at the top to write your review.")}
										</div>
									)}
								</div>

								{/* 4b. Living Notebook & Campaign Diary (.md bridge — opt-in per note via `caderno: true`) */}
								{form.caderno && (
									<GameNotebookPanel
										game={game}
										frontmatterObservacoes={form.observacoes}
										currentLastSession={form.ultimaSessao}
										onReadNoteContent={onReadNoteContent}
										onAppendDiaryEntry={onAppendDiaryEntry}
										onInsertNotebookTemplate={onInsertNotebookTemplate}
										onCreateGameCanvas={onCreateGameCanvas}
										onRenderMarkdown={onRenderMarkdown}
										onOpenNote={onOpenNote}
										onOpenVaultFile={onOpenVaultFile}
										onLastSessionUpdated={(isoDate) =>
											setForm((p) => ({ ...p, ultimaSessao: isoDate }))
										}
									/>
								)}

								{/* 5. Collection & Financial Summary */}
								{hasCollectionInfo && (
									<div className="gvh-studio-panel gvh-collection-card">
										<div className="gvh-panel-head gvh-coll-header">
											<span className="gvh-panel-label">
												{L("COLEÇÃO & COMPRA", "COLLECTION & PURCHASE")}
											</span>
											{(form.midiaJogo || form.dataCompra) && (
												<div className="gvh-coll-meta-pills">
													{form.midiaJogo && (
														<span className="gvh-coll-meta-pill">
															{L(
																`Mídia ${getMediaLabel(form.midiaJogo)}`,
																`${getMediaLabel(form.midiaJogo)} media`
															)}
														</span>
													)}
													{form.dataCompra && (
														<span className="gvh-coll-meta-pill is-date">
															<CalendarIcon size={11} />
															<span>
																{L(
																	`Comprado em ${formatIsoDate(form.dataCompra)}`,
																	`Purchased on ${formatIsoDate(form.dataCompra)}`
																)}
															</span>
														</span>
													)}
												</div>
											)}
										</div>
										{hasFinancialInfo && (
											<div className="gvh-collection-display-grid">
												{form.valorPago !== null && (
													<div className="gvh-coll-stat is-paid">
														<span>{L("Valor pago", "Amount paid")}</span>
														<strong>{formatCurrency(form.valorPago)}</strong>
													</div>
												)}
												{form.valorJogo !== null && (
													<div className="gvh-coll-stat">
														<span>{L("Valor original", "Retail price")}</span>
														<strong>{formatCurrency(form.valorJogo)}</strong>
													</div>
												)}
												{savingsInfo && savingsInfo.diff > 0 && (
													<div className="gvh-coll-stat is-savings">
														<span>{L("Economia", "Savings")}</span>
														<strong>
															<span>{formatCurrency(savingsInfo.diff)}</span>
															<em className="gvh-coll-pct">-{savingsInfo.pct}%</em>
														</strong>
													</div>
												)}
											</div>
										)}
									</div>
								)}

								{galleryItems.length > 0 && (
									<div className="gvh-studio-panel gvh-gallery-display-panel">
										<div className="gvh-panel-head">
											<span className="gvh-panel-label">
												{L("GALERIA & MEMÓRIAS", "GALLERY & MEMORIES")}
											</span>
											<span className="gvh-panel-sub">
												{[
													form.screenshots.length > 0
														? `${form.screenshots.length} ${
																form.screenshots.length === 1
																	? L("print", "screenshot")
																	: L("prints", "screenshots")
															}`
														: "",
													form.videos.length > 0
														? `${form.videos.length} ${
																form.videos.length === 1
																	? L("vídeo", "video")
																	: L("vídeos", "videos")
															}`
														: "",
												]
													.filter(Boolean)
													.join(" · ")}
											</span>
										</div>

										<div className="gvh-gallery-grid">
											{(showAllGallery ? galleryItems : galleryItems.slice(0, 12)).map((item, idx) => {
												const thumbSrc =
													item.type === "screenshot"
														? item.resolvedUrl
														: item.data.thumbUrl;
												return (
													<button
														key={`${item.type}-${item.raw}-${idx}`}
														type="button"
														className={`gvh-gallery-tile ${item.type === "video" ? "is-video" : ""}`}
														onClick={() => setLightboxIndex(idx)}
														title={item.data.displayLabel}
													>
														{thumbSrc ? (
															<img
																src={thumbSrc}
																alt={item.data.displayLabel}
																loading="lazy"
															/>
														) : item.type === "video" && item.data.kind === "local" ? (
															<LocalVideoThumb
																src={item.resolvedUrl}
																fallbackLabel={item.data.fileName || L("Vídeo", "Video")}
															/>
														) : (
															<div className="gvh-gallery-tile-fallback">
																{item.type === "video" ? (
																	<FilmIcon size={24} />
																) : (
																	<ImageIcon size={24} />
																)}
																<span>{item.data.fileName || L("Mídia", "Media")}</span>
															</div>
														)}

														{item.type === "video" && (
															<>
																<span className="gvh-gallery-play-badge" aria-hidden="true">
																	<PlayIcon size={14} />
																</span>
																<span className={`gvh-gallery-source-pill is-${item.data.kind}`}>
																	{item.data.kind === "youtube"
																		? "YouTube"
																		: item.data.kind === "local"
																			? L("Vídeo", "Video")
																			: item.data.kind === "twitch"
																				? "Twitch"
																				: "Link"}
																</span>
															</>
														)}

														{item.data.caption && (
															<span className="gvh-gallery-tile-caption">
																{item.data.caption}
															</span>
														)}
													</button>
												);
											})}
										</div>

										{galleryItems.length > 12 && (
											<button
												type="button"
												className="gvh-secondary-btn gvh-gallery-more-btn"
												onClick={() => setShowAllGallery((v) => !v)}
											>
												{showAllGallery
													? L("Recolher galeria", "Collapse gallery")
													: L(
															`Mostrar toda a galeria (${galleryItems.length} itens)`,
															`Show full gallery (${galleryItems.length} items)`
														)}
											</button>
										)}
									</div>
								)}
							</div>
						) : (
							/* ==================== UNLOCKED EDIT MODE ==================== */
							<>
								<div className="gvh-studio-tabs">
									{(
										[
											["geral", L("Visão Geral", "Overview")],
											["plataformas", L("Plataformas", "Platforms")],
											["colecao", L("Coleção", "Collection")],
											["midia", L("Capas (SGDB)", "Covers (SGDB)")],
											["galeria", L("Manual & Galeria", "Manual & Gallery")],
										] as Array<[DetailTab, string]>
									).map(([id, label]) => (
										<button
											key={id}
											type="button"
											className={`gvh-tab-btn ${tab === id ? "is-active" : ""}`}
											onClick={() => setTab(id)}
										>
											{id === "midia" && <ImageIcon size={13} />}
											{id === "galeria" && <BookOpenIcon size={13} />}
											<span>{label}</span>
											{id === "galeria" &&
												(form.manual || galleryItems.length > 0) && (
													<span className="gvh-tab-count">
														{(form.manual ? 1 : 0) + galleryItems.length}
													</span>
												)}
										</button>
									))}
								</div>

								<div className="gvh-studio-center-scroll">
									{tab === "geral" && (
										<div className="gvh-form-stack">
											<div className="gvh-studio-panel">
												<div className="gvh-form-grid-2">
													<label className="gvh-field">
														<span>{L("Título", "Title")}</span>
														<input
															type="text"
															value={form.title}
															onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
														/>
													</label>
													<label className="gvh-field">
														<span>{L("Franquia", "Franchise")}</span>
														<input
															type="text"
															placeholder={L(
																"Ex.: Grand Theft Auto, Zelda...",
																"e.g. Grand Theft Auto, Zelda..."
															)}
															value={form.franquia}
															onChange={(e) =>
																setForm((p) => ({ ...p, franquia: e.target.value }))
															}
														/>
													</label>
												</div>

												<div className="gvh-form-grid-2">
													<label className="gvh-field">
														<span>{L("Data de lançamento", "Release date")}</span>
														<input
															type="date"
															value={form.dataLancamento}
															onChange={(e) =>
																setForm((p) => ({ ...p, dataLancamento: e.target.value }))
															}
														/>
													</label>
													<div className="gvh-field">
														<span>{L("Modo", "Mode")}</span>
														<div className="gvh-chip-group">
															{GAME_MODES.map((m) => (
																<button
																	key={m}
																	type="button"
																	className={`gvh-chip ${form.modo === m ? "is-active" : ""}`}
																	onClick={() =>
																		setForm((p) => ({ ...p, modo: p.modo === m ? "" : m }))
																	}
																>
																	{getModeLabel(m)}
																</button>
															))}
														</div>
													</div>
												</div>

												<div className="gvh-field">
													<span>{L("Gêneros", "Genres")}</span>
													<div className="gvh-chip-group">
														{form.generos.map((g) => (
															<button
																key={g}
																type="button"
																className="gvh-chip is-active"
																onClick={() => removeGenre(g)}
																title={L("Clique para remover", "Click to remove")}
															>
																{g} <XIcon size={10} />
															</button>
														))}
														<button
															type="button"
															className="gvh-chip is-subtle"
															onClick={() => setTab("plataformas")}
														>
															{L("+ Editar gêneros", "+ Edit genres")}
														</button>
													</div>
												</div>
											</div>

											<div className="gvh-studio-panel">
												<div className="gvh-panel-head">
													<span className="gvh-panel-label">
														{L("STATUS & AVALIAÇÃO", "STATUS & RATING")}
													</span>
													<span className="gvh-panel-sub">
														{L("PROGRESSO", "PROGRESS")}
													</span>
												</div>

												<div className="gvh-status-grid">
													{GAME_STATUSES.map((st) => {
														const active = form.status === st.value;
														return (
															<button
																key={st.value}
																type="button"
																className={`gvh-status-choice ${active ? "is-active" : ""}`}
																style={
																	active
																		? ({ "--gvh-choice-color": st.color } as React.CSSProperties)
																		: undefined
																}
																onClick={() =>
																	setForm((p) => ({
																		...p,
																		status: p.status === st.value ? "" : st.value,
																	}))
																}
															>
																<StatusIcon status={st.value} size={13} color={st.color} />
																<span>{getStatusLabel(st.value)}</span>
															</button>
														);
													})}
												</div>

												<div className="gvh-rating-block">
													<div className="gvh-rating-header">
														<span className="gvh-panel-label">
															{L("NOTA PESSOAL (0 A 10)", "PERSONAL RATING (0 TO 10)")}
														</span>
														<div className="gvh-rating-head-right">
															<strong style={{ color: ratingColor, fontSize: "15px" }}>
																{form.nota !== null
																	? `★ ${form.nota.toFixed(1)} / 10`
																	: t("common.noRating")}
															</strong>
															{form.nota !== null && (
																<button
																	type="button"
																	className="gvh-quick-btn"
																	onClick={() => setForm((p) => ({ ...p, nota: null }))}
																>
																	{t("common.clear")}
																</button>
															)}
														</div>
													</div>

													<div className="gvh-rating-controls">
														<input
															type="range"
															min={0}
															max={10}
															step={0.5}
															value={form.nota ?? 0}
															onChange={(e) =>
																setForm((p) => ({ ...p, nota: Number(e.target.value) }))
															}
														/>
														<input
															type="number"
															min={0}
															max={10}
															step={0.5}
															className="gvh-rating-num"
															value={form.nota ?? ""}
															placeholder="—"
															onChange={(e) => {
																const v = e.target.value;
																setForm((p) => ({
																	...p,
																	nota: v === "" ? null : Math.min(10, Math.max(0, Number(v))),
																}));
															}}
														/>
													</div>

													<div className="gvh-chip-group">
														{[1, 2, 3, 4, 5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => (
															<button
																key={v}
																type="button"
																className={`gvh-chip ${form.nota === v ? "is-active" : ""}`}
																onClick={() => setForm((p) => ({ ...p, nota: v }))}
															>
																<StarIcon size={11} /> {v}
															</button>
														))}
													</div>
												</div>

												<div className="gvh-form-grid-2">
													<label className="gvh-field">
														<span>{L("Horas jogadas", "Hours played")}</span>
														<input
															type="number"
															min={0}
															step={0.5}
															value={form.tempoJogadoHoras}
															onChange={(e) =>
																setForm((p) => ({
																	...p,
																	tempoJogadoHoras: Math.max(0, Number(e.target.value) || 0),
																}))
															}
														/>
													</label>
													<label className="gvh-field">
														<span>{L("Vezes que zerei", "Times beaten")}</span>
														<input
															type="number"
															min={0}
															step={1}
															value={form.vezesQueZerei}
															onChange={(e) =>
																setForm((p) => ({
																	...p,
																	vezesQueZerei: Math.max(
																		0,
																		Math.round(Number(e.target.value) || 0)
																	),
																}))
															}
														/>
													</label>
												</div>

												<div className="gvh-form-grid-3">
													<div className="gvh-field">
														<span>{L("Data de início", "Start date")}</span>
														<div className="gvh-date-with-today">
															<input
																type="date"
																value={form.dataInicio}
																onChange={(e) =>
																	setForm((p) => ({ ...p, dataInicio: e.target.value }))
																}
															/>
															<button
																type="button"
																className="gvh-today-btn"
																onClick={() => setForm((p) => ({ ...p, dataInicio: today }))}
															>
																{L("Hoje", "Today")}
															</button>
														</div>
													</div>
													<div className="gvh-field">
														<span>
															{L("Data de término", "Completion date")}
															{isLiveService && (
																<small className="gvh-field-hint">
																	{" "}
																	{L("(opcional — contínuo)", "(optional — ongoing)")}
																</small>
															)}
														</span>
														<div className="gvh-date-with-today">
															<input
																type="date"
																value={form.dataFim}
																onChange={(e) => setForm((p) => ({ ...p, dataFim: e.target.value }))}
															/>
															<button
																type="button"
																className="gvh-today-btn"
																onClick={() => setForm((p) => ({ ...p, dataFim: today }))}
															>
																{L("Hoje", "Today")}
															</button>
														</div>
													</div>
													<div className="gvh-field">
														<span>{L("Última sessão", "Last session")}</span>
														<div className="gvh-date-with-today">
															<input
																type="date"
																value={form.ultimaSessao}
																onChange={(e) =>
																	setForm((p) => ({ ...p, ultimaSessao: e.target.value }))
																}
															/>
															<button
																type="button"
																className="gvh-today-btn"
																onClick={() => setForm((p) => ({ ...p, ultimaSessao: today }))}
															>
																{L("Hoje", "Today")}
															</button>
														</div>
													</div>
												</div>
											</div>

											<div className="gvh-studio-panel">
												<label className="gvh-field">
													<span>{L("Observações / Review", "Notes / Review")}</span>
													<textarea
														rows={4}
														placeholder={L(
															"Suas impressões, memórias, pontos fortes/fracos...",
															"Your impressions, memories, pros/cons..."
														)}
														value={form.observacoes}
														onChange={(e) =>
															setForm((p) => ({ ...p, observacoes: e.target.value }))
														}
													/>
												</label>
											</div>
										</div>
									)}

									{tab === "plataformas" && (
										<div className="gvh-form-stack">
											<div className="gvh-studio-panel">
												<div className="gvh-panel-label">
													{L("PLATAFORMAS (MULTI-SELECT)", "PLATFORMS (MULTI-SELECT)")}
												</div>
												<div className="gvh-platform-picker is-flat">
													{consoleFamiliesToSelect.map((fam) => (
														<div key={fam.id} className="gvh-platform-group">
															<div
																className="gvh-platform-group-title"
																style={{ color: fam.color }}
															>
																<ConsoleFamilyIcon family={fam.id} size={13} />
																<span>{getFamilyLabel(fam.id)}</span>
															</div>
															<div className="gvh-chip-group">
																{fam.consoles.map((c) => {
																	const active = form.plataformas.includes(c);
																	return (
																		<button
																			key={c}
																			type="button"
																			className={`gvh-chip ${active ? "is-active" : ""}`}
																			style={active ? { borderColor: fam.color } : undefined}
																			onClick={() => togglePlatform(c)}
																		>
																			{c}
																		</button>
																	);
																})}
															</div>
														</div>
													))}
												</div>
											</div>

											<div className="gvh-studio-panel">
												<div className="gvh-panel-label">
													{L(
														"TIPO DE ENTRADA & JOGO BASE (DLC)",
														"ENTRY TYPE & BASE GAME (DLC)"
													)}
												</div>
												<div className="gvh-field">
													<span>{L("Classificação desta nota", "Entry classification")}</span>
													<div className="gvh-chip-group">
														{GAME_ENTRY_TYPE_OPTIONS.map((opt) => {
															const active = form.tipoEntrada === opt.value;
															return (
																<button
																	key={opt.value || "main"}
																	type="button"
																	className={`gvh-chip ${active ? "is-active" : ""}`}
																	onClick={() =>
																		setForm((p) => ({
																			...p,
																			tipoEntrada: opt.value,
																			jogoBase: opt.value === "" ? "" : p.jogoBase,
																		}))
																	}
																>
																	{getI18nEntryTypeLabel(opt.value)}
																</button>
															);
														})}
													</div>
												</div>

												{(form.tipoEntrada !== "" || form.jogoBase !== "") && (
													<div className="gvh-dlc-picker-block">
														<span className="gvh-dlc-picker-label">
															{L("Jogo Base vinculado", "Linked Base Game")}
														</span>
														{form.jogoBase ? (
															<div className="gvh-dlc-selected-base">
																<div className="gvh-dlc-selected-base-info">
																	<strong>
																		{resolvedBaseGame
																			? resolvedBaseGame.title
																			: form.jogoBase.replace(/^\[\[|\]\]$/g, "")}
																	</strong>
																	<span>
																		{resolvedBaseGame
																			? form.jogoBase
																			: L(
																					"Nota não encontrada na biblioteca",
																					"Note not found in library"
																				)}
																	</span>
																</div>
																<button
																	type="button"
																	className="gvh-secondary-btn"
																	onClick={() => {
																		setForm((p) => ({ ...p, jogoBase: "" }));
																		setBaseGameQuery("");
																	}}
																>
																	<XIcon size={12} />
																	<span>{L("Desvincular", "Unlink")}</span>
																</button>
															</div>
														) : (
															<>
																<div className="gvh-inline-add">
																	<input
																		type="text"
																		placeholder={L(
																			"Buscar jogo base na biblioteca (ex.: Fallout 4, Batman)...",
																			"Search base game in library (e.g. Fallout 4, Batman)..."
																		)}
																		value={baseGameQuery}
																		onChange={(e) => setBaseGameQuery(e.target.value)}
																	/>
																</div>
																{baseGameCandidates.length > 0 ? (
																	<div className="gvh-dlc-picker-list">
																		{baseGameCandidates.map((cand) => (
																			<button
																				key={cand.filePath}
																				type="button"
																				className="gvh-dlc-picker-option"
																				onClick={() => {
																					setForm((p) => ({
																						...p,
																						tipoEntrada: p.tipoEntrada || "dlc",
																						jogoBase: formatBaseGameWikilink(cand),
																						franquia: p.franquia || cand.franquia,
																					}));
																					setBaseGameQuery("");
																				}}
																			>
																				<span className="gvh-dlc-picker-opt-title">
																					{cand.title}
																				</span>
																				<span className="gvh-dlc-picker-opt-meta">
																					{[
																						cand.franquia,
																						cand.dataLancamento
																							? cand.dataLancamento.slice(0, 4)
																							: "",
																					]
																						.filter(Boolean)
																						.join(" · ")}
																				</span>
																			</button>
																		))}
																	</div>
																) : (
																	<span className="gvh-muted-note">
																		{baseGameQuery.trim()
																			? L(
																					"Nenhum jogo base correspondente encontrado.",
																					"No matching base game found."
																				)
																			: L(
																					"Digite parte do nome do jogo base para vincular esta DLC.",
																					"Type part of the base game name to link this DLC."
																				)}
																	</span>
																)}
															</>
														)}
													</div>
												)}
											</div>

											<div className="gvh-studio-panel">
												<div className="gvh-panel-label">
													{L(
														"GÊNEROS (PADRÃO RAWG EM INGLÊS)",
														"GENRES (RAWG STANDARD)"
													)}
												</div>
												<div className="gvh-chip-group">
													{form.generos.map((g) => (
														<button
															key={g}
															type="button"
															className="gvh-chip is-active"
															onClick={() => removeGenre(g)}
														>
															{g} <XIcon size={10} />
														</button>
													))}
												</div>
												<div className="gvh-inline-add">
													<input
														type="text"
														placeholder={L(
															"Adicionar gênero (ex.: RPG, Action, Horror)...",
															"Add genre (e.g. RPG, Action, Horror)..."
														)}
														value={genreInput}
														onChange={(e) => setGenreInput(e.target.value)}
														onKeyDown={(e) => {
															if (e.key === "Enter") {
																e.preventDefault();
																addGenre(genreInput);
															}
														}}
													/>
													<button
														type="button"
														className="gvh-secondary-btn"
														onClick={() => addGenre(genreInput)}
													>
														{t("common.add")}
													</button>
												</div>
												<div className="gvh-chip-group gvh-genre-suggestions">
													{RAWG_STANDARD_GENRES.filter(
														(g) =>
															!form.generos.some((x) => x.toLowerCase() === g.toLowerCase())
													)
														.slice(0, 18)
														.map((g) => (
															<button
																key={g}
																type="button"
																className="gvh-chip is-subtle"
																onClick={() => addGenre(g)}
															>
																+ {g}
															</button>
														))}
												</div>
											</div>

											<div className="gvh-studio-panel">
												<div className="gvh-panel-label">
													{L("ESTÚDIOS & METADADOS RAWG", "STUDIOS & RAWG METADATA")}
												</div>
												<div className="gvh-form-grid-2">
													<label className="gvh-field">
														<span>
															{L(
																"Desenvolvedora(s) (separar por vírgula)",
																"Developer(s) (comma-separated)"
															)}
														</span>
														<input
															type="text"
															value={devText}
															onChange={(e) => setDevText(e.target.value)}
														/>
													</label>
													<label className="gvh-field">
														<span>
															{L(
																"Publicadora(s) (separar por vírgula)",
																"Publisher(s) (comma-separated)"
															)}
														</span>
														<input
															type="text"
															value={pubText}
															onChange={(e) => setPubText(e.target.value)}
														/>
													</label>
												</div>
												<div className="gvh-form-grid-2">
													<label className="gvh-field">
														<span>Metacritic (0–100)</span>
														<input
															type="number"
															min={0}
															max={100}
															step={1}
															placeholder="—"
															value={form.metacritic ?? ""}
															onChange={(e) =>
																setForm((p) => ({
																	...p,
																	metacritic:
																		e.target.value === ""
																			? null
																			: Math.min(100, Math.max(0, Math.round(Number(e.target.value)))),
																}))
															}
														/>
													</label>
													<label className="gvh-field">
														<span>
															{L(
																"Tempo estimado (horas — RAWG)",
																"Estimated playtime (hours — RAWG)"
															)}
														</span>
														<input
															type="number"
															min={0}
															step={1}
															placeholder="—"
															value={form.tempoEstimadoHoras ?? ""}
															onChange={(e) =>
																setForm((p) => ({
																	...p,
																	tempoEstimadoHoras:
																		e.target.value === ""
																			? null
																			: Math.max(0, Number(e.target.value)),
																}))
															}
														/>
													</label>
												</div>
											</div>
										</div>
									)}

									{tab === "colecao" && (
										<div className="gvh-form-stack">
											<div className="gvh-studio-panel">
												<div className="gvh-panel-label">
													{L("COLEÇÃO & FINANCEIRO", "COLLECTION & FINANCIAL")}
												</div>
												<div className="gvh-field">
													<span>{L("Formato da mídia", "Media format")}</span>
													<div className="gvh-chip-group">
														{MEDIA_FORMATS.map((mf) => (
															<button
																key={mf}
																type="button"
																className={`gvh-chip ${form.midiaJogo === mf ? "is-active" : ""}`}
																onClick={() =>
																	setForm((p) => ({
																		...p,
																		midiaJogo: p.midiaJogo === mf ? "" : mf,
																	}))
																}
															>
																{getMediaLabel(mf)}
															</button>
														))}
													</div>
												</div>

												<div className="gvh-form-grid-3">
													<label className="gvh-field">
														<span>
															{L(
																`Valor do jogo (${currencySymbol})`,
																`Retail price (${currencySymbol})`
															)}
														</span>
														<input
															type="number"
															min={0}
															step={0.01}
															placeholder="0.00"
															value={form.valorJogo ?? ""}
															onChange={(e) =>
																setForm((p) => ({
																	...p,
																	valorJogo: e.target.value === "" ? null : Number(e.target.value),
																}))
															}
														/>
													</label>
													<label className="gvh-field">
														<span>
															{L(
																`Valor pago (${currencySymbol})`,
																`Amount paid (${currencySymbol})`
															)}
														</span>
														<input
															type="number"
															min={0}
															step={0.01}
															placeholder="0.00"
															value={form.valorPago ?? ""}
															onChange={(e) =>
																setForm((p) => ({
																	...p,
																	valorPago: e.target.value === "" ? null : Number(e.target.value),
																}))
															}
														/>
													</label>
													<div className="gvh-field">
														<span>{L("Data de compra", "Purchase date")}</span>
														<div className="gvh-date-with-today">
															<input
																type="date"
																value={form.dataCompra}
																onChange={(e) =>
																	setForm((p) => ({ ...p, dataCompra: e.target.value }))
																}
															/>
															<button
																type="button"
																className="gvh-today-btn"
																onClick={() => setForm((p) => ({ ...p, dataCompra: today }))}
															>
																{L("Hoje", "Today")}
															</button>
														</div>
													</div>
												</div>

												{savingsInfo && savingsInfo.diff > 0 && (
													<div className="gvh-savings-callout">
														{L("Economia nesta compra:", "Saved on this purchase:")}{" "}
														<strong>{formatCurrency(savingsInfo.diff)}</strong> (
														{L(`${savingsInfo.pct}% de desconto`, `${savingsInfo.pct}% off`)})
													</div>
												)}
											</div>
										</div>
									)}

									{tab === "midia" && (
										<div className="gvh-form-stack">
											<div className="gvh-studio-panel">
												<div className="gvh-media-controls">
													<div className="gvh-chip-group">
														<button
															type="button"
															className={`gvh-chip ${sgdbKind === "cover" ? "is-active" : ""}`}
															onClick={() => handleSwitchSgdbKind("cover")}
														>
															{L("Pôster Vertical (600×900)", "Vertical Poster (600×900)")}
														</button>
														<button
															type="button"
															className={`gvh-chip ${sgdbKind === "hero" ? "is-active" : ""}`}
															onClick={() => handleSwitchSgdbKind("hero")}
														>
															{L("Banner Hero (Opcional)", "Hero Banner (Optional)")}
														</button>
													</div>

													<div className="gvh-inline-add">
														<input
															type="text"
															value={sgdbQuery}
															placeholder={L(
																"Buscar jogo no SteamGridDB...",
																"Search game on SteamGridDB..."
															)}
															onChange={(e) => setSgdbQuery(e.target.value)}
															onKeyDown={(e) => {
																if (e.key === "Enter") {
																	e.preventDefault();
																	void runSgdbSearch(sgdbQuery, sgdbKind);
																}
															}}
														/>
														<button
															type="button"
															className="gvh-add-btn"
															disabled={sgdbLoading}
															onClick={() => void runSgdbSearch(sgdbQuery, sgdbKind)}
														>
															<SearchIcon size={14} />
															<span>
																{sgdbLoading ? L("Buscando...", "Searching...") : t("common.search")}
															</span>
														</button>
													</div>
												</div>

												{sgdbGames.length > 1 && (
													<div className="gvh-field">
														<span>
															{L("Correspondências no SteamGridDB", "SteamGridDB matches")}
														</span>
														<div className="gvh-chip-group">
															{sgdbGames.slice(0, 6).map((sg) => (
																<button
																	key={sg.id}
																	type="button"
																	className={`gvh-chip ${selectedSgdbGameId === sg.id ? "is-active" : ""}`}
																	onClick={() => void loadSgdbImagesForGame(sg.id, sgdbKind)}
																>
																	{sg.name}
																</button>
															))}
														</div>
													</div>
												)}

												{sgdbError && <div className="gvh-error-box">{sgdbError}</div>}

												{sgdbImages.length > 0 && (
													<div
														className={
															sgdbKind === "cover" ? "gvh-sgdb-grid" : "gvh-sgdb-hero-grid"
														}
													>
														{sgdbImages.slice(0, 18).map((img) => (
															<button
																key={img.id}
																type="button"
																className={`gvh-sgdb-item ${downloadingImgId === img.id ? "is-loading" : ""}`}
																disabled={downloadingImgId !== null}
																onClick={() => void handlePickSgdbImage(img)}
																title={L(
																	`Usar esta arte (${img.width}×${img.height})`,
																	`Use this artwork (${img.width}×${img.height})`
																)}
															>
																<img src={img.thumb} alt="" loading="lazy" />
																<span className="gvh-sgdb-dim">
																	{downloadingImgId === img.id
																		? L("Baixando...", "Downloading...")
																		: `${img.width}×${img.height}`}
																</span>
															</button>
														))}
													</div>
												)}

												<div className="gvh-form-grid-2">
													<label className="gvh-field">
														<span>{L("Caminho da capa (cover)", "Cover path (cover)")}</span>
														<input
															type="text"
															value={form.cover}
															placeholder="assets/covers/my-game.png"
															onChange={(e) => setForm((p) => ({ ...p, cover: e.target.value }))}
														/>
													</label>
													<label className="gvh-field">
														<span>
															{L(
																"Caminho do banner hero (opcional)",
																"Hero banner path (optional)"
															)}
														</span>
														<input
															type="text"
															value={form.hero}
															placeholder={L(
																"Deixe vazio para backdrop blur automático",
																"Leave empty for automatic blurred backdrop"
															)}
															onChange={(e) => setForm((p) => ({ ...p, hero: e.target.value }))}
														/>
													</label>
												</div>
											</div>
										</div>
									)}

									{tab === "galeria" && (
										<ManualGalleryEditorTab
											gameTitle={form.title || game.title}
											noteFilePath={game.filePath}
											form={form}
											settings={settings}
											setForm={setForm}
											resolveMediaUrl={resolveMediaUrl}
											onSaveLocalAsset={onSaveLocalAsset}
											onOpenManualTab={() => void handleOpenMediaRef(form.manual)}
											onPreviewManual={() => setShowManualReader(true)}
											onPreviewGalleryIndex={(idx) => setLightboxIndex(idx)}
										/>
									)}
								</div>
							</>
						)}
					</main>

					{/* RIGHT COLUMN: Metadata & Quick-Filter Sidebar */}
					<aside className="gvh-studio-right">
						{/* Community Rating & Duration Card */}
						<div className="gvh-studio-panel">
							<div className="gvh-panel-head">
								<span className="gvh-panel-label">
									{L("CRÍTICA & DURAÇÃO", "REVIEWS & DURATION")}
								</span>
								<button
									type="button"
									className={`gvh-mini-square-btn ${rawgSyncing ? "is-spinning" : ""}`}
									disabled={rawgSyncing}
									onClick={() => void handleRefreshRawg("scores")}
									title={L(
										"Buscar novamente nota da crítica, nota RAWG e tempo estimado",
										"Refresh critic score, RAWG rating, and estimated playtime"
									)}
									aria-label={L(
										"Atualizar notas e duração no RAWG",
										"Refresh scores and playtime from RAWG"
									)}
								>
									<RefreshIcon size={13} />
								</button>
							</div>
							<div className="gvh-mc-card">
								<div
									className="gvh-mc-box"
									style={{
										"--gvh-mc-color":
											form.metacritic !== null
												? mcColor
												: form.rawgRating !== null && form.rawgRating > 0
													? "var(--gvh-accent)"
													: "#6b7280",
									} as React.CSSProperties}
								>
									{form.metacritic !== null ? (
										<>
											<strong>{form.metacritic}</strong>
											<span>METACRITIC</span>
										</>
									) : form.rawgRating !== null && form.rawgRating > 0 ? (
										<>
											<strong>{Math.round((form.rawgRating / 5) * 100)}%</strong>
											<span>RAWG</span>
										</>
									) : (
										<>
											<strong>—</strong>
											<span>SCORE</span>
										</>
									)}
								</div>
								<div className="gvh-mc-meta">
									{form.rawgRating !== null && form.rawgRating > 0 && (
										<div className="gvh-mc-line">
											<span className="gvh-rawg-badge">RAWG</span>
											<strong>{form.rawgRating.toFixed(1)}/5</strong>
											{form.rawgRatingsCount !== null && form.rawgRatingsCount > 0 && (
												<small className="gvh-votes-count">
													({formatNumber(form.rawgRatingsCount, 0)})
												</small>
											)}
										</div>
									)}
									{!(form.tempoEstimadoRapido || form.tempoEstimado100) && (
										<div className="gvh-mc-line">
											<ClockIcon size={13} />
											<span>
												{L("Conclusão:", "Playtime:")}{" "}
												<strong>
													{form.tempoEstimadoHoras !== null && form.tempoEstimadoHoras > 0
														? `~${form.tempoEstimadoHoras}h`
														: "—"}
												</strong>
											</span>
										</div>
									)}
									<div className="gvh-mc-line">
										<span>
											{L("Época:", "Era:")} <strong>{game.decade}</strong>
										</span>
									</div>
								</div>
							</div>

							{(form.tempoEstimadoRapido !== null ||
								form.tempoEstimado100 !== null) && (
								<div className="gvh-igdb-ttb-row">
									<div className="gvh-igdb-ttb-head">
										<ClockIcon size={11} />
										<span>{L("TEMPO ESTIMADO (IGDB)", "TIME TO BEAT (IGDB)")}</span>
									</div>
									<div className="gvh-igdb-ttb-grid">
										<div className="gvh-igdb-ttb-cell">
											<span>{L("Rápido", "Hastily")}</span>
											<strong>
												{form.tempoEstimadoRapido !== null
													? `~${form.tempoEstimadoRapido}h`
													: "—"}
											</strong>
										</div>
										<div className="gvh-igdb-ttb-cell is-normal">
											<span>{L("Normal", "Normally")}</span>
											<strong>
												{form.tempoEstimadoHoras !== null && form.tempoEstimadoHoras > 0
													? `~${form.tempoEstimadoHoras}h`
													: "—"}
											</strong>
										</div>
										<div className="gvh-igdb-ttb-cell is-complete">
											<span>100%</span>
											<strong>
												{form.tempoEstimado100 !== null
													? `~${form.tempoEstimado100}h`
													: "—"}
											</strong>
										</div>
									</div>
								</div>
							)}

							{form.steamReviewPercent !== null && (
								<div
									className="gvh-steam-review-row"
									style={
										{
											"--gvh-steam-rev-color": getSteamReviewColor(form.steamReviewPercent),
										} as React.CSSProperties
									}
								>
									<div className="gvh-steam-review-left">
										<span className="gvh-steam-rev-badge">
											<SteamIcon size={11} />
											<strong>{form.steamReviewPercent}%</strong>
										</span>
										<div className="gvh-steam-rev-text">
											<strong>
												{form.steamReviewDesc
													? getSteamReviewLabel(form.steamReviewDesc)
													: L("Análises Steam", "Steam Reviews")}
											</strong>
											{form.steamReviewCount !== null && form.steamReviewCount > 0 && (
												<span>
													{formatNumber(form.steamReviewCount, 0)}{" "}
													{L("avaliações", "reviews")}
												</span>
											)}
										</div>
									</div>
								</div>
							)}
						</div>

						{/* Clickable Franchise / Dev / Pub Quick Filters (hidden if all empty in Display mode!) */}
						{(form.franquia.trim() || liveDevs.length > 0 || livePubs.length > 0 || isEditing) && (
							<div className="gvh-studio-panel">
								<div className="gvh-panel-label">
									{L("ESTÚDIOS & SÉRIE", "STUDIOS & SERIES")}
								</div>

								{form.franquia.trim() && (
									<div className="gvh-sidebar-group">
										<span className="gvh-sidebar-sublabel">{L("Franquia", "Franchise")}</span>
										<div className="gvh-chip-group">
											<button
												type="button"
												className="gvh-chip gvh-filter-link-chip"
												onClick={() => onQuickFilter({ franquia: form.franquia.trim() })}
												title={L(
													`Filtrar todos os jogos da franquia ${form.franquia.trim()}`,
													`Filter all games in franchise ${form.franquia.trim()}`
												)}
											>
												🏷️ {form.franquia.trim()}
											</button>
										</div>
									</div>
								)}

								{liveDevs.length > 0 && (
									<div className="gvh-sidebar-group">
										<span className="gvh-sidebar-sublabel">{L("Desenvolvedora", "Developer")}</span>
										<div className="gvh-chip-group">
											{liveDevs.map((d) => (
												<button
													key={d}
													type="button"
													className="gvh-chip gvh-filter-link-chip"
													onClick={() => onQuickFilter({ dev: d })}
													title={L(
														`Filtrar jogos desenvolvidos por ${d}`,
														`Filter games developed by ${d}`
													)}
												>
													{d}
												</button>
											))}
										</div>
									</div>
								)}

								{livePubs.length > 0 && (
									<div className="gvh-sidebar-group">
										<span className="gvh-sidebar-sublabel">{L("Publicadora", "Publisher")}</span>
										<div className="gvh-chip-group">
											{livePubs.map((p) => (
												<button
													key={p}
													type="button"
													className="gvh-chip gvh-filter-link-chip"
													onClick={() => onQuickFilter({ pub: p })}
													title={L(
														`Filtrar jogos publicados por ${p}`,
														`Filter games published by ${p}`
													)}
												>
													{p}
												</button>
											))}
										</div>
									</div>
								)}

								{!form.franquia.trim() && liveDevs.length === 0 && livePubs.length === 0 && (
									<span className="gvh-muted-note">
										{L("Preencha franquia ou estúdios em", "Fill franchise or studios under")}{" "}
										<em>{L("Plataformas & Dados", "Platforms & Data")}</em>.
									</span>
								)}
							</div>
						)}

						{/* Curated Lists Panel (clickable chips linking straight to the List) */}
						{(matchingCuratedLists.length > 0 || form.colecoes.length > 0) && (
							<div className="gvh-studio-panel">
								<div className="gvh-panel-label">{L("LISTAS CURADAS", "CURATED LISTS")}</div>
								<div className="gvh-chip-group">
									{matchingCuratedLists.map((list) => (
										<button
											key={list.filePath}
											type="button"
											className="gvh-chip gvh-filter-link-chip"
											onClick={() => onOpenCuratedList(list.filePath)}
											title={L(`Abrir lista "${list.title}"`, `Open list "${list.title}"`)}
										>
											{list.icone || "🏆"} {list.title}
										</button>
									))}
									{form.colecoes
										.filter(
											(c) =>
												!matchingCuratedLists.some(
													(l) => l.title.trim().toLowerCase() === c.trim().toLowerCase()
												)
										)
										.map((c) => (
											<button
												key={c}
												type="button"
												className="gvh-chip gvh-filter-link-chip"
												onClick={() => onQuickFilter({ collection: c })}
												title={L(
													`Filtrar jogos na coleção "${c}"`,
													`Filter games in collection "${c}"`
												)}
											>
												📚 {c}
											</button>
										))}
								</div>
							</div>
						)}

						{/* Metadata Source Card (RAWG) */}
						<div className="gvh-studio-panel">
							<div className="gvh-panel-label">
								{L("FONTE DE METADADOS", "METADATA SOURCES")}
							</div>
							<div className="gvh-source-row">
								<div className="gvh-source-status">
									<div className={`gvh-source-state ${form.rawgId ? "is-connected" : ""}`}>
										<LinkIcon size={12} />
										<span>
											{form.rawgId ? L("Conectado", "Connected") : L("Não vinculado", "Unlinked")}
										</span>
									</div>
									<span className="gvh-source-id">
										{form.rawgId ? `RAWG · ${form.rawgId}` : L("RAWG pendente", "RAWG pending")}
									</span>
								</div>

								<div className="gvh-source-actions">
									<button
										type="button"
										className={`gvh-mini-square-btn ${rawgSyncing ? "is-spinning" : ""}`}
										disabled={rawgSyncing}
										onClick={() => void handleRefreshRawg("full")}
										title={L(
											"Sincronizar notas, duração e completar metadados vazios no RAWG",
											"Sync scores, playtime, and fill missing metadata from RAWG"
										)}
									>
										<RefreshIcon size={13} />
									</button>
									{isEditing && (
										<button
											type="button"
											className={`gvh-mini-square-btn ${showRawgRelink ? "is-active" : ""}`}
											onClick={() => {
												setShowRawgRelink((v) => !v);
												setRawgRelinkQuery(form.title || game.title);
											}}
											title={L(
												"Buscar e vincular outro jogo no RAWG",
												"Search and link another game on RAWG"
											)}
										>
											<SwapIcon size={13} />
										</button>
									)}
									{form.rawgSlug && (
										<a
											className="gvh-mini-square-btn"
											href={`https://rawg.io/games/${form.rawgSlug}`}
											target="_blank"
											rel="noopener noreferrer"
											title={L("Abrir página do jogo no RAWG.io", "Open game page on RAWG.io")}
										>
											<ExternalLinkIcon size={13} />
										</a>
									)}
								</div>
							</div>

							{isEditing && showRawgRelink && (
								<div className="gvh-relink-box">
									<div className="gvh-inline-add">
										<input
											type="text"
											className="gvh-sidebar-input"
											placeholder={L("Pesquisar no RAWG...", "Search on RAWG...")}
											value={rawgRelinkQuery}
											onChange={(e) => setRawgRelinkQuery(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter") {
													e.preventDefault();
													void handleSearchRawgRelink();
												}
											}}
										/>
										<button
											type="button"
											className="gvh-mini-square-btn"
											disabled={rawgRelinkSearching}
											onClick={() => void handleSearchRawgRelink()}
											title={L("Buscar no RAWG", "Search on RAWG")}
										>
											<SearchIcon size={13} />
										</button>
									</div>

									{rawgRelinkError && <div className="gvh-muted-note">{rawgRelinkError}</div>}

									{rawgRelinkResults.length > 0 && (
										<div className="gvh-relink-results">
											{rawgRelinkResults.map((item) => (
												<button
													key={item.id}
													type="button"
													className="gvh-relink-item"
													disabled={rawgSyncing}
													onClick={() => void handleSelectRawgRelink(item)}
												>
													<strong>{item.name}</strong>
													<span>
														{item.released ? item.released.slice(0, 4) : L("Sem ano", "No year")}
														{item.metacritic ? ` · MC ${item.metacritic}` : ""}
														{item.playtime ? ` · ~${item.playtime}h` : ""}
													</span>
												</button>
											))}
										</div>
									)}
								</div>
							)}

							{/* Steam Web API Source Row (shown only for Steam games or notes already linked to Steam) */}
							{isSteamGame && (
								<div className="gvh-source-row gvh-source-row-steam">
									<div className="gvh-source-status">
										<div className={`gvh-source-state ${form.steamAppId ? "is-connected" : ""}`}>
											<SteamIcon size={12} />
											<span>
												{form.steamAppId ? L("Conectado", "Connected") : L("Não vinculado", "Unlinked")}
											</span>
										</div>
										<span className="gvh-source-id">
											{form.steamAppId
												? `Steam · ${form.steamAppId}`
												: L("Steam AppID pendente", "Steam AppID pending")}
										</span>
										{steamAchInfo && (
											<span className="gvh-source-ach-hint">{steamAchInfo}</span>
										)}
									</div>

									<div className="gvh-source-actions">
										{onSyncSteam && steamConfigured && (
											<button
												type="button"
												className={`gvh-mini-square-btn ${steamSyncing ? "is-spinning" : ""}`}
												disabled={steamSyncing}
												onClick={() => void handleSyncSteamSingle()}
												title={L(
													"Sincronizar horas, última sessão e conquistas deste jogo na Steam",
													"Sync playtime, last session, and achievements for this game on Steam"
												)}
											>
												<RefreshIcon size={13} />
											</button>
										)}
										{isEditing && (
											<button
												type="button"
												className={`gvh-mini-square-btn ${showSteamLinkBox ? "is-active" : ""}`}
												onClick={() => {
													setShowSteamLinkBox((v) => !v);
													setSteamAppIdInput(form.steamAppId ? String(form.steamAppId) : "");
												}}
												title={L(
													"Definir ou alterar Steam AppID manualmente",
													"Set or change Steam AppID manually"
												)}
											>
												<SwapIcon size={13} />
											</button>
										)}
										{form.steamAppId !== null && form.steamAppId > 0 && (
											<a
												className="gvh-mini-square-btn"
												href={getSteamStoreUrl(form.steamAppId)}
												target="_blank"
												rel="noopener noreferrer"
												title={L(
													"Abrir página do jogo na loja Steam",
													"Open game page on Steam store"
												)}
											>
												<ExternalLinkIcon size={13} />
											</a>
										)}
									</div>
								</div>
							)}

							{isEditing && isSteamGame && showSteamLinkBox && (
								<div className="gvh-relink-box">
									<div className="gvh-inline-add">
										<input
											type="text"
											className="gvh-sidebar-input"
											placeholder={L(
												"AppID ou URL store.steampowered.com/app/...",
												"AppID or store.steampowered.com/app/... URL"
											)}
											value={steamAppIdInput}
											onChange={(e) => setSteamAppIdInput(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter") {
													e.preventDefault();
													handleApplySteamAppId();
												}
											}}
										/>
										<button
											type="button"
											className="gvh-quick-btn"
											onClick={handleApplySteamAppId}
										>
											OK
										</button>
									</div>
									<span className="gvh-muted-note">
										{L(
											"Cole o número (ex.: 620) ou a URL da loja Steam. Deixe vazio para desvincular.",
											"Paste the numeric AppID (e.g. 620) or Steam store URL. Leave empty to unlink."
										)}
									</span>
								</div>
							)}
							{/* IGDB Source Row (shown when IGDB is configured or note already has igdb_id) */}
							{(igdbConfigured || (form.igdbId !== null && form.igdbId > 0)) && (
								<div className="gvh-source-row gvh-source-row-igdb">
									<div className="gvh-source-status">
										<div className={`gvh-source-state ${form.igdbId ? "is-connected" : ""}`}>
											<ClockIcon size={12} />
											<span>
												{form.igdbId ? L("Conectado", "Connected") : L("Não vinculado", "Unlinked")}
											</span>
										</div>
										<span className="gvh-source-id">
											{form.igdbId ? `IGDB · ${form.igdbId}` : L("IGDB pendente", "IGDB pending")}
										</span>
									</div>

									<div className="gvh-source-actions">
										{igdbConfigured && (
											<button
												type="button"
												className={`gvh-mini-square-btn ${igdbSyncing ? "is-spinning" : ""}`}
												disabled={igdbSyncing}
												onClick={() => void handleRefreshIgdb()}
												title={L(
													"Buscar tempos estimados oficiais (Rápido / Normal / 100%) na IGDB",
													"Fetch official time-to-beat estimates (Hastily / Normally / 100%) from IGDB"
												)}
											>
												<RefreshIcon size={13} />
											</button>
										)}
										{isEditing && igdbConfigured && (
											<button
												type="button"
												className={`gvh-mini-square-btn ${showIgdbRelink ? "is-active" : ""}`}
												onClick={() => {
													setShowIgdbRelink((v) => !v);
													setIgdbRelinkQuery(form.title || game.title);
												}}
												title={L(
													"Buscar e vincular outro jogo na IGDB",
													"Search and link another game on IGDB"
												)}
											>
												<SwapIcon size={13} />
											</button>
										)}
										{form.igdbSlug && (
											<a
												className="gvh-mini-square-btn"
												href={getIgdbGameUrl(form.igdbSlug)}
												target="_blank"
												rel="noopener noreferrer"
												title={L("Abrir página do jogo no IGDB.com", "Open game page on IGDB.com")}
											>
												<ExternalLinkIcon size={13} />
											</a>
										)}
									</div>
								</div>
							)}

							{isEditing && showIgdbRelink && (
								<div className="gvh-relink-box">
									<div className="gvh-inline-add">
										<input
											type="text"
											className="gvh-sidebar-input"
											placeholder={L("Pesquisar na IGDB...", "Search on IGDB...")}
											value={igdbRelinkQuery}
											onChange={(e) => setIgdbRelinkQuery(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter") {
													e.preventDefault();
													void handleSearchIgdbRelink();
												}
											}}
										/>
										<button
											type="button"
											className="gvh-mini-square-btn"
											disabled={igdbRelinkSearching}
											onClick={() => void handleSearchIgdbRelink()}
											title={L("Buscar na IGDB", "Search on IGDB")}
										>
											<SearchIcon size={13} />
										</button>
									</div>

									{igdbRelinkError && <div className="gvh-muted-note">{igdbRelinkError}</div>}

									{igdbRelinkResults.length > 0 && (
										<div className="gvh-relink-results">
											{igdbRelinkResults.map((item) => (
												<button
													key={item.id}
													type="button"
													className="gvh-relink-item"
													disabled={igdbSyncing}
													onClick={() => {
														setShowIgdbRelink(false);
														setIgdbRelinkResults([]);
														void handleRefreshIgdb(item);
													}}
												>
													<strong>{item.name}</strong>
													<span>
														{item.releaseYear ?? L("Sem ano", "No year")} · IGDB #{item.id}
													</span>
												</button>
											))}
										</div>
									)}
								</div>
							)}
						</div>

						{/* Tags Card (Read-only clickable pills in Display; input + remove in Edit!) */}
						{(form.tags.length > 0 || isEditing) && (
							<div className="gvh-studio-panel">
								<div className="gvh-panel-label">TAGS</div>
								{isEditing && (
									<input
										type="text"
										className="gvh-sidebar-input"
										placeholder={L("Adicionar tag e Enter...", "Add tag and press Enter...")}
										value={tagInput}
										onChange={(e) => setTagInput(e.target.value)}
										onKeyDown={(e) => {
											if (e.key === "Enter") {
												e.preventDefault();
												addTag(tagInput);
											}
										}}
									/>
								)}
								<div className="gvh-chip-group">
									{form.tags.map((tag) => (
										<span key={tag} className="gvh-tag-pill">
											<button
												type="button"
												className="gvh-tag-pill-text"
												onClick={() => onQuickFilter({ tag })}
												title={L(`Filtrar pela tag #${tag}`, `Filter by tag #${tag}`)}
											>
												#{tag}
											</button>
											{isEditing && tag.toLowerCase() !== "jogo" && (
												<button
													type="button"
													className="gvh-tag-pill-x"
													onClick={() => removeTag(tag)}
													aria-label={L(`Remover tag ${tag}`, `Remove tag ${tag}`)}
												>
													<XIcon size={10} />
												</button>
											)}
										</span>
									))}
								</div>
							</div>
						)}

						{/* Dates & File Info Card */}
						<div className="gvh-studio-panel">
							<div className="gvh-panel-label">{L("ARQUIVO & DATAS", "FILE & DATES")}</div>
							<div className="gvh-dates-list">
								<div>
									<span>{L("Arquivo", "File")}</span>
									<strong title={game.fileName}>{game.fileName}</strong>
								</div>
								<div>
									<span>{L("Pasta", "Folder")}</span>
									<strong>{folderOnly}</strong>
								</div>
								<div>
									<span>{L("Adicionado", "Added")}</span>
									<strong>{formatShortDate(game.ctime, intlLocale)}</strong>
								</div>
								<div>
									<span>{L("Atualizado", "Updated")}</span>
									<strong>{formatShortDate(game.mtime, intlLocale)}</strong>
								</div>
							</div>
						</div>
					</aside>
				</div>
			</div>

			{showManualReader && classifiedManual && (
				<ManualReaderOverlay
					gameTitle={form.title || game.title}
					manual={classifiedManual}
					resolvedUrl={manualResolvedUrl}
					onClose={() => setShowManualReader(false)}
					onOpenExternalOrTab={() => void handleOpenMediaRef(form.manual)}
				/>
			)}

			{lightboxIndex !== null && galleryItems.length > 0 && (
				<GalleryLightbox
					gameTitle={form.title || game.title}
					items={galleryItems}
					activeIndex={lightboxIndex}
					onChangeIndex={setLightboxIndex}
					onClose={() => setLightboxIndex(null)}
					onOpenItem={(raw) => void handleOpenMediaRef(raw)}
				/>
			)}
		</div>
	);
};
