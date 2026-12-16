import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
	ConsoleFamilyId,
	CuratedListDraft,
	CuratedListRecord,
	EstimatedBucket,
	FilterState,
	GameEditableFields,
	GameRecord,
	GameVaultSettings,
	HubTabId,
	ViewMode,
} from "../types/game";
import { DEFAULT_FILTER_STATE } from "../types/game";
import {
	applyFiltersAndSort,
	computeCollectionStats,
	computeDecadeCounts,
	computeFamilyCounts,
	computeFinishedYearCounts,
	computeSubConsoleCounts,
} from "../data/filterAndSort";
import { computeCollectionAnalytics } from "../data/collectionAnalytics";
import { FilterBar } from "./components/FilterBar";
import { GameGrid } from "./components/GameGrid";
import { ShowcaseView } from "./components/ShowcaseView";
import { StatsPanel } from "./components/StatsPanel";
import { GameDetailModal } from "./components/GameDetailModal";
import { AddGameModal } from "./components/AddGameModal";
import { QuickTriageModal } from "./components/QuickTriageModal";
import { AnnualWrappedModal } from "./components/AnnualWrappedModal";
import { FranchiseBanner } from "./components/FranchiseBanner";
import { CuratedListsView } from "./components/CuratedListsView";
import type { TriagePresetId } from "../data/quickTriage";
import { computeFranchiseSummary, isDlcEntry } from "../data/franchiseAndDlc";
import { getGameLinkStem } from "../data/curatedLists";
import { ListChecksIcon } from "./icons/ConsoleIcons";
import { getIntlLocale } from "../i18n";
import { useI18n } from "../i18n/react";
import { resolveHubPlatformTheme } from "../data/platformTheme";
import {
	canGoBack,
	canGoForward,
	createHubHistory,
	pushHubHistory,
	stepHubHistoryBack,
	stepHubHistoryForward,
	type HubHistorySnapshot,
	type HubHistoryStack,
} from "../data/hubHistory";
import type { SteamSingleSyncResult } from "../data/steamSyncService";
import type { SaveLocalAssetOptions } from "../data/gameWriter";
import type { DiaryEntryInput, NotebookTemplateId } from "../data/gameNotebook";

export interface GameHubAppProps {
	games: GameRecord[];
	settings: GameVaultSettings;
	externalAddTrigger: number;
	externalTriageTrigger: number;
	externalWrappedTrigger: number;
	externalListsTrigger: number;
	listsRevision: number;
	onLoadCuratedLists: () => Promise<CuratedListRecord[]>;
	onSaveCuratedList: (
		draft: CuratedListDraft,
		existingFilePath?: string | null
	) => Promise<CuratedListRecord>;
	onToggleGameInList: (
		listFilePath: string,
		game: GameRecord
	) => Promise<{ list: CuratedListRecord; included: boolean }>;
	onTrashCuratedList: (filePath: string) => Promise<void>;
	onOpenListNote: (filePath: string) => void;
	onSaveGame: (filePath: string, fields: Partial<GameEditableFields>) => Promise<void>;
	onBatchSaveGames: (
		updates: Array<{ filePath: string; fields: Partial<GameEditableFields> }>
	) => Promise<void>;
	onCreateGame: (
		fields: GameEditableFields,
		coverDownloadUrl: string | null,
		description?: string
	) => Promise<void>;
	onDownloadMedia: (
		filePath: string,
		url: string,
		title: string,
		kind: "cover" | "hero"
	) => Promise<string>;
	onOpenNote: (game: GameRecord) => void;
	onTrashGame: (filePath: string) => Promise<void>;
	onOpenSettings: () => void;
	onQuickSteamSync: () => Promise<void>;
	onSyncGameSteam: (
		game: GameRecord,
		explicitAppId?: number | null
	) => Promise<SteamSingleSyncResult>;
	resolveMediaUrl: (mediaRef: string, sourcePath: string) => string | null;
	onSaveLocalAsset: (buffer: ArrayBuffer, options: SaveLocalAssetOptions) => Promise<string>;
	onOpenVaultFile: (mediaRef: string, sourcePath: string) => Promise<boolean>;
	onSaveWrappedNote: (filePath: string, content: string) => Promise<void>;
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

export const GameHubApp: React.FC<GameHubAppProps> = ({
	games,
	settings,
	externalAddTrigger,
	externalTriageTrigger,
	externalWrappedTrigger,
	externalListsTrigger,
	listsRevision,
	onLoadCuratedLists,
	onSaveCuratedList,
	onToggleGameInList,
	onTrashCuratedList,
	onOpenListNote,
	onSaveGame,
	onBatchSaveGames,
	onCreateGame,
	onDownloadMedia,
	onOpenNote,
	onTrashGame,
	onOpenSettings,
	onQuickSteamSync,
	onSyncGameSteam,
	resolveMediaUrl,
	onSaveLocalAsset,
	onOpenVaultFile,
	onSaveWrappedNote,
	onReadNoteContent,
	onAppendDiaryEntry,
	onInsertNotebookTemplate,
	onCreateGameCanvas,
	onRenderMarkdown,
}) => {
	const { locale, L, getFamilyLabel } = useI18n();
	const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTER_STATE);
	const [viewMode, setViewMode] = useState<ViewMode>(settings.defaultViewMode);
	const [activeTab, setActiveTab] = useState<HubTabId>(
		settings.openInShowcase ? "showcase" : "library"
	);
	const [curatedLists, setCuratedLists] = useState<CuratedListRecord[]>([]);
	const [selectedListPath, setSelectedListPath] = useState<string | null>(null);
	const [showStats, setShowStats] = useState(false);
	const [steamSyncing, setSteamSyncing] = useState(false);
	const [activeDetailPath, setActiveDetailPath] = useState<string | null>(null);
	const [detailInitialTab, setDetailInitialTab] = useState<"geral" | "midia">("geral");
	const [showAddModal, setShowAddModal] = useState(false);
	const [showTriageModal, setShowTriageModal] = useState(false);
	const [triageInitialPreset, setTriageInitialPreset] = useState<TriagePresetId>("unassigned");
	const [showWrappedModal, setShowWrappedModal] = useState(false);

	const rootRef = useRef<HTMLDivElement | null>(null);
	const isRestoringHistoryRef = useRef(false);
	const suppressMouseButtonRef = useRef<{ button: number; at: number } | null>(null);
	const [historyStack, setHistoryStack] = useState<HubHistoryStack>(() =>
		createHubHistory({
			activeTab: settings.openInShowcase ? "showcase" : "library",
			filter: DEFAULT_FILTER_STATE,
			selectedListPath: null,
			activeDetailPath: null,
			detailInitialTab: "geral",
		})
	);
	const historyStackRef = useRef(historyStack);
	historyStackRef.current = historyStack;

	useEffect(() => {
		if (isRestoringHistoryRef.current) {
			isRestoringHistoryRef.current = false;
			return;
		}
		setHistoryStack((prev) =>
			pushHubHistory(prev, {
				activeTab,
				filter,
				selectedListPath,
				activeDetailPath,
				detailInitialTab,
			})
		);
	}, [activeTab, filter, selectedListPath, activeDetailPath, detailInitialTab]);

	const applyHistorySnapshot = useCallback((snapshot: HubHistorySnapshot) => {
		isRestoringHistoryRef.current = true;
		setShowAddModal(false);
		setShowTriageModal(false);
		setShowWrappedModal(false);
		setActiveTab(snapshot.activeTab);
		setFilter(snapshot.filter);
		setSelectedListPath(snapshot.selectedListPath);
		setDetailInitialTab(snapshot.detailInitialTab);
		setActiveDetailPath(snapshot.activeDetailPath);
	}, []);

	const hasTransientOverlay = showAddModal || showTriageModal || showWrappedModal;
	const hasTransientOverlayRef = useRef(hasTransientOverlay);
	hasTransientOverlayRef.current = hasTransientOverlay;

	const historyCanBack = canGoBack(historyStack) || hasTransientOverlay;
	const historyCanForward = canGoForward(historyStack) && !hasTransientOverlay;

	const handleHistoryBack = useCallback((): boolean => {
		if (hasTransientOverlayRef.current) {
			setShowAddModal(false);
			setShowTriageModal(false);
			setShowWrappedModal(false);
			return true;
		}
		const stepped = stepHubHistoryBack(historyStackRef.current);
		if (!stepped) return false;
		historyStackRef.current = stepped.stack;
		setHistoryStack(stepped.stack);
		applyHistorySnapshot(stepped.snapshot);
		return true;
	}, [applyHistorySnapshot]);

	const handleHistoryForward = useCallback((): boolean => {
		if (hasTransientOverlayRef.current) return false;
		const stepped = stepHubHistoryForward(historyStackRef.current);
		if (!stepped) return false;
		historyStackRef.current = stepped.stack;
		setHistoryStack(stepped.stack);
		applyHistorySnapshot(stepped.snapshot);
		return true;
	}, [applyHistorySnapshot]);

	useEffect(() => {
		const isEditableTarget = (target: EventTarget | null): boolean => {
			if (!(target instanceof HTMLElement)) return false;
			const tag = target.tagName;
			return (
				tag === "INPUT" ||
				tag === "TEXTAREA" ||
				tag === "SELECT" ||
				target.isContentEditable
			);
		};

		const isInsideHub = (target: EventTarget | null): boolean => {
			const root = rootRef.current;
			if (!root || !(target instanceof Node)) return false;
			return root.contains(target);
		};

		const isHubLeafActive = (): boolean => {
			const root = rootRef.current;
			if (!root || root.offsetParent === null) return false;
			if (document.activeElement && root.contains(document.activeElement)) return true;
			return Boolean(root.closest(".workspace-leaf.mod-active"));
		};

		const onMouseDownCapture = (e: MouseEvent) => {
			if (e.button !== 3 && e.button !== 4) return;
			if (!isInsideHub(e.target)) return;

			const handled =
				e.button === 3 ? handleHistoryBack() : handleHistoryForward();
			if (!handled) return; // Hand control back to Obsidian native Back/Forward

			suppressMouseButtonRef.current = { button: e.button, at: Date.now() };
			e.preventDefault();
			e.stopPropagation();
			e.stopImmediatePropagation();
		};

		const onMouseUpOrAuxCapture = (e: MouseEvent) => {
			if (e.button !== 3 && e.button !== 4) return;
			const suppressed = suppressMouseButtonRef.current;
			if (
				suppressed &&
				suppressed.button === e.button &&
				Date.now() - suppressed.at < 1500
			) {
				e.preventDefault();
				e.stopPropagation();
				e.stopImmediatePropagation();
				if (e.type === "auxclick") {
					suppressMouseButtonRef.current = null;
				}
			}
		};

		const onKeyDownCapture = (e: KeyboardEvent) => {
			if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
			if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
			if (isEditableTarget(e.target)) return;
			if (!isHubLeafActive()) return;

			const handled =
				e.key === "ArrowLeft" ? handleHistoryBack() : handleHistoryForward();
			if (!handled) return; // Hand control back to Obsidian native Back/Forward

			e.preventDefault();
			e.stopPropagation();
			e.stopImmediatePropagation();
		};

		window.addEventListener("mousedown", onMouseDownCapture, true);
		window.addEventListener("mouseup", onMouseUpOrAuxCapture, true);
		window.addEventListener("auxclick", onMouseUpOrAuxCapture, true);
		window.addEventListener("keydown", onKeyDownCapture, true);

		return () => {
			window.removeEventListener("mousedown", onMouseDownCapture, true);
			window.removeEventListener("mouseup", onMouseUpOrAuxCapture, true);
			window.removeEventListener("auxclick", onMouseUpOrAuxCapture, true);
			window.removeEventListener("keydown", onKeyDownCapture, true);
		};
	}, [handleHistoryBack, handleHistoryForward]);

	useEffect(() => {
		setViewMode(settings.defaultViewMode);
	}, [settings.defaultViewMode]);

	useEffect(() => {
		setActiveTab((prev) =>
			prev === "lists" ? prev : settings.openInShowcase ? "showcase" : "library"
		);
	}, [settings.openInShowcase]);

	useEffect(() => {
		let cancelled = false;
		void onLoadCuratedLists()
			.then((loaded) => {
				if (!cancelled) setCuratedLists(loaded);
			})
			.catch(() => {
				// Ignore transient load error
			});
		return () => {
			cancelled = true;
		};
	}, [listsRevision, games.length, settings.listsFolder]);

	useEffect(() => {
		if (externalListsTrigger > 0) {
			setActiveTab("lists");
			setSelectedListPath(null);
		}
	}, [externalListsTrigger]);

	useEffect(() => {
		if (externalAddTrigger > 0) {
			setShowAddModal(true);
		}
	}, [externalAddTrigger]);

	useEffect(() => {
		if (externalTriageTrigger > 0) {
			setTriageInitialPreset("unassigned");
			setShowTriageModal(true);
		}
	}, [externalTriageTrigger]);

	useEffect(() => {
		if (externalWrappedTrigger > 0) {
			setShowWrappedModal(true);
		}
	}, [externalWrappedTrigger]);

	const hideDlcs = settings.hideDlcsFromLibrary;
	const filteredGames = useMemo(
		() => applyFiltersAndSort(games, filter, hideDlcs),
		[games, filter, hideDlcs]
	);
	const familyCounts = useMemo(
		() => computeFamilyCounts(games, filter, hideDlcs),
		[games, filter, hideDlcs]
	);
	const subConsoleCounts = useMemo(
		() => computeSubConsoleCounts(games, filter, filter.family, hideDlcs),
		[games, filter, hideDlcs]
	);
	const decadeCounts = useMemo(
		() => computeDecadeCounts(games, filter, hideDlcs),
		[games, filter, hideDlcs]
	);
	const finishedYearCounts = useMemo(
		() => computeFinishedYearCounts(games, filter, hideDlcs),
		[games, filter, hideDlcs]
	);
	const stats = useMemo(() => computeCollectionStats(filteredGames), [filteredGames]);
	const analytics = useMemo(
		() => computeCollectionAnalytics(filteredGames),
		[filteredGames]
	);
	const wrappedGamesPool = useMemo(
		() => (hideDlcs ? games.filter((g) => !isDlcEntry(g)) : games),
		[games, hideDlcs]
	);
	const activeFranchiseSummary = useMemo(() => {
		if (!filter.franquia) return null;
		const excludeDlcs = hideDlcs && filter.dlcFilter === "default";
		return computeFranchiseSummary(filter.franquia, games, excludeDlcs);
	}, [filter.franquia, filter.dlcFilter, games, hideDlcs]);

	const availableGenres = useMemo(() => {
		const set = new Set<string>();
		for (const g of games) {
			for (const genre of g.generos) set.add(genre);
		}
		return Array.from(set).sort((a, b) => a.localeCompare(b));
	}, [games]);

	const availableFranchises = useMemo(() => {
		const set = new Set<string>();
		for (const g of games) {
			if (g.franquia) set.add(g.franquia);
		}
		return Array.from(set).sort((a, b) => a.localeCompare(b, getIntlLocale(locale)));
	}, [games, locale]);

	const availableTags = useMemo(() => {
		const set = new Set<string>();
		for (const g of games) {
			for (const t of g.tags) {
				if (t.toLowerCase() !== "jogo") set.add(t);
			}
		}
		return Array.from(set).sort((a, b) => a.localeCompare(b, getIntlLocale(locale)));
	}, [games, locale]);

	const unassignedCount = useMemo(
		() => games.reduce((acc, g) => acc + (g.plataformas.length === 0 ? 1 : 0), 0),
		[games]
	);

	const handleOpenTriage = (explicitPreset?: TriagePresetId) => {
		if (explicitPreset) {
			setTriageInitialPreset(explicitPreset);
		} else if (filter.family === "unassigned") {
			setTriageInitialPreset("unassigned");
		} else if (filter.onlyMissingRating) {
			setTriageInitialPreset("missing-rating");
		} else if (unassignedCount > 0 && filteredGames.length === games.length) {
			setTriageInitialPreset("unassigned");
		} else {
			setTriageInitialPreset("current-filter");
		}
		setShowTriageModal(true);
	};

	const activeDetailGame = useMemo(
		() => (activeDetailPath ? games.find((g) => g.filePath === activeDetailPath) ?? null : null),
		[games, activeDetailPath]
	);

	const handleOpenDetail = useCallback(
		(game: GameRecord, initialTab: "geral" | "midia" = "geral") => {
			setDetailInitialTab(initialTab);
			setActiveDetailPath(game.filePath);
		},
		[]
	);

	const handleResetAll = useCallback(() => {
		setFilter((prev) => ({ ...DEFAULT_FILTER_STATE, sort: prev.sort }));
	}, []);

	const handleOpenAddModal = useCallback(() => {
		setShowAddModal(true);
	}, []);

	const handleFilterFromModal = (patch: Partial<FilterState>) => {
		setFilter((prev) => ({ ...DEFAULT_FILTER_STATE, sort: prev.sort, ...patch }));
		setActiveTab("library");
		setActiveDetailPath(null);
	};

	const handleJumpToLibrary = (patch?: Partial<FilterState>) => {
		if (patch) {
			setFilter((prev) => ({
				...DEFAULT_FILTER_STATE,
				family: prev.family,
				subConsole: prev.subConsole,
				...patch,
			}));
		}
		setActiveTab("library");
	};

	const handleSaveListAndRefresh = async (
		draft: CuratedListDraft,
		existingFilePath?: string | null
	): Promise<CuratedListRecord> => {
		const saved = await onSaveCuratedList(draft, existingFilePath);
		const reloaded = await onLoadCuratedLists();
		setCuratedLists(reloaded);
		return saved;
	};

	const handleToggleGameInListAndRefresh = async (
		listFilePath: string,
		game: GameRecord
	): Promise<{ list: CuratedListRecord; included: boolean }> => {
		const res = await onToggleGameInList(listFilePath, game);
		const reloaded = await onLoadCuratedLists();
		setCuratedLists(reloaded);
		return res;
	};

	const handleQuickCreateListWithGame = async (
		title: string,
		game: GameRecord
	): Promise<CuratedListRecord> => {
		const created = await handleSaveListAndRefresh(
			{
				title,
				descricao: "",
				ranked: true,
				icone: "🏆",
				destaque: false,
				items: [{ linkTarget: getGameLinkStem(game), note: "" }],
			},
			null
		);
		return created;
	};

	const handleTrashListAndRefresh = async (filePath: string): Promise<void> => {
		await onTrashCuratedList(filePath);
		const reloaded = await onLoadCuratedLists();
		setCuratedLists(reloaded);
	};

	const handleOpenCuratedList = (filePath: string) => {
		setActiveDetailPath(null);
		setSelectedListPath(filePath);
		setActiveTab("lists");
	};

	const steamConfigured = Boolean(
		settings.steamApiKey.trim() &&
			(settings.steamResolvedId64.trim() || settings.steamId.trim())
	);
	const igdbConfigured = Boolean(
		settings.igdbClientId.trim() && settings.igdbClientSecret.trim()
	);

	const handleQuickSteamSyncClick = async () => {
		if (steamSyncing) return;
		setSteamSyncing(true);
		try {
			await onQuickSteamSync();
		} finally {
			setSteamSyncing(false);
		}
	};

	const activeScopeLabel = useMemo(() => {
		if (filter.subConsole) return filter.subConsole;
		if (filter.family !== "all") return getFamilyLabel(filter.family);
		return null;
	}, [filter.family, filter.subConsole, getFamilyLabel]);

	const hasAnyModalOpen = Boolean(
		activeDetailGame || showAddModal || showTriageModal || showWrappedModal
	);

	const hubTheme = useMemo(
		() =>
			resolveHubPlatformTheme({
				enabled: settings.dynamicPlatformTheme,
				defaultAccent: settings.accentColor || "#e4a47e",
				activeTab,
				family: filter.family,
				subConsole: filter.subConsole,
			}),
		[
			settings.dynamicPlatformTheme,
			settings.accentColor,
			activeTab,
			filter.family,
			filter.subConsole,
		]
	);

	return (
		<div
			ref={rootRef}
			className={`gvh-root ${hasAnyModalOpen ? "has-modal-open" : ""}`}
			data-platform-theme={hubTheme.active ? "active" : "default"}
			data-platform-family={hubTheme.active ? hubTheme.familyId : "default"}
			style={
				{
					"--gvh-accent": hubTheme.accent,
					"--gvh-accent-fg": hubTheme.accentFg,
					"--gvh-platform-accent": hubTheme.accent,
					"--gvh-platform-secondary": hubTheme.secondary,
					"--gvh-card-radius": `${settings.cardBorderRadius ?? 13}px`,
				} as React.CSSProperties
			}
		>
			<FilterBar
				filter={filter}
				onChangeFilter={setFilter}
				onResetAll={handleResetAll}
				viewMode={viewMode}
				onChangeViewMode={(mode) => {
					setViewMode(mode);
					setActiveTab("library");
				}}
				activeTab={activeTab}
				onChangeActiveTab={(tab) => setActiveTab(tab)}
				canGoBack={historyCanBack}
				canGoForward={historyCanForward}
				onGoBack={() => {
					handleHistoryBack();
				}}
				onGoForward={() => {
					handleHistoryForward();
				}}
				listsCount={curatedLists.length}
				showStats={showStats}
				onToggleStats={() => setShowStats((s) => !s)}
				onOpenAddModal={handleOpenAddModal}
				onOpenTriage={() => handleOpenTriage()}
				onOpenWrapped={() => setShowWrappedModal(true)}
				unassignedCount={unassignedCount}
				onOpenSettings={onOpenSettings}
				steamConfigured={steamConfigured}
				igdbConfigured={igdbConfigured}
				steamSyncing={steamSyncing}
				onQuickSteamSync={() => void handleQuickSteamSyncClick()}
				familyCounts={familyCounts}
				subConsoleCounts={subConsoleCounts}
				decadeCounts={decadeCounts}
				finishedYearCounts={finishedYearCounts}
				availableGenres={availableGenres}
				availableFranchises={availableFranchises}
				availableTags={availableTags}
				totalShown={filteredGames.length}
				totalAll={games.length}
				settings={settings}
			/>

			{showStats && activeTab !== "lists" && (
				<StatsPanel
					stats={stats}
					analytics={analytics}
					activeEstimatedBucket={filter.estimatedBucket}
					activeShamePile={filter.onlyShamePile}
					onFilterFamily={(fam: ConsoleFamilyId) => {
						setFilter((prev) => ({ ...prev, family: fam, subConsole: null }));
						setActiveTab("library");
					}}
					onFilterMissingCovers={() => {
						setFilter((prev) => ({ ...prev, onlyMissingCover: !prev.onlyMissingCover }));
						setActiveTab("library");
					}}
					onFilterMissingRatings={() => {
						setFilter((prev) => ({ ...prev, onlyMissingRating: !prev.onlyMissingRating }));
						setActiveTab("library");
					}}
					onFilterStatus={(st) => {
						setFilter((prev) => ({
							...prev,
							statuses: prev.statuses.includes(st) ? [] : [st],
						}));
						setActiveTab("library");
					}}
					onFilterShamePile={() => {
						setFilter((prev) => ({
							...prev,
							onlyShamePile: !prev.onlyShamePile,
						}));
						setActiveTab("library");
					}}
					onFilterBacklogBucket={(bucket: EstimatedBucket | null) => {
						setFilter((prev) =>
							bucket === null || prev.estimatedBucket === bucket
								? { ...prev, estimatedBucket: null, statuses: [] }
								: { ...prev, statuses: ["Backlog"], estimatedBucket: bucket }
						);
						setActiveTab("library");
					}}
					onFilterGenre={(genre: string) => {
						setFilter((prev) => ({
							...prev,
							genres: prev.genres.includes(genre) ? [] : [genre],
						}));
						setActiveTab("library");
					}}
					onOpenGame={(g) => handleOpenDetail(g, "geral")}
					onOpenWrapped={() => setShowWrappedModal(true)}
				/>
			)}

			{activeFranchiseSummary && activeTab === "library" && (
				<FranchiseBanner
					summary={activeFranchiseSummary}
					isChronological={filter.sort === "release-asc"}
					includingDlcs={filter.dlcFilter === "include" || !hideDlcs}
					onToggleChronological={() =>
						setFilter((prev) => ({
							...prev,
							sort: prev.sort === "release-asc" ? "title-asc" : "release-asc",
						}))
					}
					onToggleIncludeDlcs={() =>
						setFilter((prev) => ({
							...prev,
							dlcFilter: prev.dlcFilter === "include" ? "default" : "include",
						}))
					}
					onClearFranchise={() =>
						setFilter((prev) => ({ ...prev, franquia: null, dlcFilter: "default" }))
					}
				/>
			)}

			{activeTab !== "lists" && filter.family === "unassigned" && unassignedCount > 0 && (
				<div className="gvh-triage-banner">
					<div className="gvh-triage-banner-copy">
						<span className="gvh-triage-banner-icon">
							<ListChecksIcon size={16} />
						</span>
						<div>
							<strong>
								{unassignedCount}{" "}
								{unassignedCount === 1
									? L("jogo sem plataforma cadastrada", "game without a platform")
									: L("jogos sem plataforma cadastrada", "games without a platform")}
							</strong>
							<span>
								{L(
									"Classifique vários em segundos usando 1 clique, teclas 1–9 ou seleção em lote.",
									"Classify multiple games in seconds with 1 click, keys 1–9, or batch selection."
								)}
							</span>
						</div>
					</div>
					<button
						type="button"
						className="gvh-add-btn"
						onClick={() => handleOpenTriage("unassigned")}
					>
						<ListChecksIcon size={14} />
						<span>{L("Abrir Triagem Rápida", "Open Quick Triage")}</span>
					</button>
				</div>
			)}

			{activeTab === "lists" ? (
				<CuratedListsView
					lists={curatedLists}
					allGames={games}
					selectedListPath={selectedListPath}
					onSelectList={setSelectedListPath}
					onSaveList={handleSaveListAndRefresh}
					onTrashList={handleTrashListAndRefresh}
					onOpenGame={(g) => handleOpenDetail(g, "geral")}
					onOpenListInLibrary={(collectionTitle) => {
						setFilter((prev) => ({
							...DEFAULT_FILTER_STATE,
							sort: prev.sort,
							collection: collectionTitle,
						}));
						setActiveTab("library");
					}}
					onOpenListNote={onOpenListNote}
				/>
			) : activeTab === "showcase" ? (
				<ShowcaseView
					games={filteredGames}
					allGames={games}
					lists={curatedLists}
					stats={stats}
					settings={settings}
					activeScopeLabel={activeScopeLabel}
					onOpenDetail={handleOpenDetail}
					onJumpToLibrary={handleJumpToLibrary}
					onOpenList={handleOpenCuratedList}
					onOpenListsTab={() => {
						setSelectedListPath(null);
						setActiveTab("lists");
					}}
				/>
			) : (
				<GameGrid
					games={filteredGames}
					totalAll={games.length}
					viewMode={viewMode}
					settings={settings}
					onOpenDetail={handleOpenDetail}
					onOpenNote={onOpenNote}
					onResetFilters={handleResetAll}
					onOpenAddModal={handleOpenAddModal}
				/>
			)}

			{activeDetailGame && (
				<GameDetailModal
					key={activeDetailGame.filePath + ":" + detailInitialTab}
					game={activeDetailGame}
					allGames={games}
					curatedLists={curatedLists}
					initialTab={detailInitialTab}
					settings={settings}
					onClose={() => setActiveDetailPath(null)}
					onSwitchGame={(target) => handleOpenDetail(target, "geral")}
					onToggleGameInList={handleToggleGameInListAndRefresh}
					onQuickCreateListWithGame={handleQuickCreateListWithGame}
					onOpenCuratedList={handleOpenCuratedList}
					onSave={onSaveGame}
					onDownloadMedia={onDownloadMedia}
					onOpenNote={onOpenNote}
					onTrash={onTrashGame}
					onQuickFilter={handleFilterFromModal}
					onSyncSteam={onSyncGameSteam}
					resolveMediaUrl={resolveMediaUrl}
					onSaveLocalAsset={onSaveLocalAsset}
					onOpenVaultFile={onOpenVaultFile}
					onReadNoteContent={onReadNoteContent}
					onAppendDiaryEntry={onAppendDiaryEntry}
					onInsertNotebookTemplate={onInsertNotebookTemplate}
					onCreateGameCanvas={onCreateGameCanvas}
					onRenderMarkdown={onRenderMarkdown}
				/>
			)}

			{showAddModal && (
				<AddGameModal
					settings={settings}
					onClose={() => setShowAddModal(false)}
					onCreateGame={onCreateGame}
				/>
			)}

			{showTriageModal && (
				<QuickTriageModal
					allGames={games}
					filteredGames={filteredGames}
					initialPreset={triageInitialPreset}
					onClose={() => setShowTriageModal(false)}
					onSaveGame={onSaveGame}
					onBatchSaveGames={onBatchSaveGames}
					onOpenFullModal={(g) => {
						setShowTriageModal(false);
						handleOpenDetail(g, "geral");
					}}
				/>
			)}

			{showWrappedModal && (
				<AnnualWrappedModal
					games={wrappedGamesPool}
					onClose={() => setShowWrappedModal(false)}
					onOpenGame={(g) => {
						setShowWrappedModal(false);
						handleOpenDetail(g, "geral");
					}}
					onSaveWrappedNote={onSaveWrappedNote}
				/>
			)}
		</div>
	);
};
