import React, { useEffect, useMemo, useState } from "react";
import type {
	ConsoleFamilyId,
	EstimatedBucket,
	FilterState,
	GameEditableFields,
	GameRecord,
	GameVaultSettings,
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
import type { TriagePresetId } from "../data/quickTriage";
import { computeFranchiseSummary, isDlcEntry } from "../data/franchiseAndDlc";
import { ListChecksIcon } from "./icons/ConsoleIcons";
import { getFamilyDef } from "../data/consoles";
import type { SteamSingleSyncResult } from "../data/steamSyncService";
import type { SaveLocalAssetOptions } from "../data/gameWriter";
import type { DiaryEntryInput, NotebookTemplateId } from "../data/gameNotebook";

export interface GameHubAppProps {
	games: GameRecord[];
	settings: GameVaultSettings;
	externalAddTrigger: number;
	externalTriageTrigger: number;
	externalWrappedTrigger: number;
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
	const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTER_STATE);
	const [viewMode, setViewMode] = useState<ViewMode>(settings.defaultViewMode);
	const [showShowcase, setShowShowcase] = useState<boolean>(settings.openInShowcase);
	const [showStats, setShowStats] = useState(false);
	const [steamSyncing, setSteamSyncing] = useState(false);
	const [activeDetailPath, setActiveDetailPath] = useState<string | null>(null);
	const [detailInitialTab, setDetailInitialTab] = useState<"geral" | "midia">("geral");
	const [showAddModal, setShowAddModal] = useState(false);
	const [showTriageModal, setShowTriageModal] = useState(false);
	const [triageInitialPreset, setTriageInitialPreset] = useState<TriagePresetId>("unassigned");
	const [showWrappedModal, setShowWrappedModal] = useState(false);

	useEffect(() => {
		setViewMode(settings.defaultViewMode);
	}, [settings.defaultViewMode]);

	useEffect(() => {
		setShowShowcase(settings.openInShowcase);
	}, [settings.openInShowcase]);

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
		return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
	}, [games]);

	const availableTags = useMemo(() => {
		const set = new Set<string>();
		for (const g of games) {
			for (const t of g.tags) {
				if (t.toLowerCase() !== "jogo") set.add(t);
			}
		}
		return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
	}, [games]);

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

	const handleOpenDetail = (game: GameRecord, initialTab: "geral" | "midia" = "geral") => {
		setDetailInitialTab(initialTab);
		setActiveDetailPath(game.filePath);
	};

	const handleResetAll = () => {
		setFilter((prev) => ({ ...DEFAULT_FILTER_STATE, sort: prev.sort }));
	};

	const handleFilterFromModal = (patch: Partial<FilterState>) => {
		setFilter((prev) => ({ ...DEFAULT_FILTER_STATE, sort: prev.sort, ...patch }));
		setShowShowcase(false);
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
		setShowShowcase(false);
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
		if (filter.family !== "all") return getFamilyDef(filter.family).label;
		return null;
	}, [filter.family, filter.subConsole]);

	return (
		<div
			className="gvh-root"
			style={
				{
					"--gvh-accent": settings.accentColor || "#e4a47e",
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
					setShowShowcase(false);
				}}
				showShowcase={showShowcase}
				onChangeShowShowcase={(show) => setShowShowcase(show)}
				showStats={showStats}
				onToggleStats={() => setShowStats((s) => !s)}
				onOpenAddModal={() => setShowAddModal(true)}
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

			{showStats && (
				<StatsPanel
					stats={stats}
					analytics={analytics}
					activeEstimatedBucket={filter.estimatedBucket}
					activeShamePile={filter.onlyShamePile}
					onFilterFamily={(fam: ConsoleFamilyId) => {
						setFilter((prev) => ({ ...prev, family: fam, subConsole: null }));
						setShowShowcase(false);
					}}
					onFilterMissingCovers={() => {
						setFilter((prev) => ({ ...prev, onlyMissingCover: !prev.onlyMissingCover }));
						setShowShowcase(false);
					}}
					onFilterMissingRatings={() => {
						setFilter((prev) => ({ ...prev, onlyMissingRating: !prev.onlyMissingRating }));
						setShowShowcase(false);
					}}
					onFilterStatus={(st) => {
						setFilter((prev) => ({
							...prev,
							statuses: prev.statuses.includes(st) ? [] : [st],
						}));
						setShowShowcase(false);
					}}
					onFilterShamePile={() => {
						setFilter((prev) => ({
							...prev,
							onlyShamePile: !prev.onlyShamePile,
						}));
						setShowShowcase(false);
					}}
					onFilterBacklogBucket={(bucket: EstimatedBucket | null) => {
						setFilter((prev) =>
							bucket === null || prev.estimatedBucket === bucket
								? { ...prev, estimatedBucket: null, statuses: [] }
								: { ...prev, statuses: ["Backlog"], estimatedBucket: bucket }
						);
						setShowShowcase(false);
					}}
					onFilterGenre={(genre: string) => {
						setFilter((prev) => ({
							...prev,
							genres: prev.genres.includes(genre) ? [] : [genre],
						}));
						setShowShowcase(false);
					}}
					onOpenGame={(g) => handleOpenDetail(g, "geral")}
					onOpenWrapped={() => setShowWrappedModal(true)}
				/>
			)}

			{activeFranchiseSummary && !showShowcase && (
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

			{filter.family === "unassigned" && unassignedCount > 0 && (
				<div className="gvh-triage-banner">
					<div className="gvh-triage-banner-copy">
						<span className="gvh-triage-banner-icon">
							<ListChecksIcon size={16} />
						</span>
						<div>
							<strong>
								{unassignedCount}{" "}
								{unassignedCount === 1
									? "jogo sem plataforma cadastrada"
									: "jogos sem plataforma cadastrada"}
							</strong>
							<span>
								Classifique vários em segundos usando 1 clique, teclas 1–9 ou seleção em
								lote.
							</span>
						</div>
					</div>
					<button
						type="button"
						className="gvh-add-btn"
						onClick={() => handleOpenTriage("unassigned")}
					>
						<ListChecksIcon size={14} />
						<span>Abrir Triagem Rápida</span>
					</button>
				</div>
			)}

			{showShowcase ? (
				<ShowcaseView
					games={filteredGames}
					stats={stats}
					settings={settings}
					activeScopeLabel={activeScopeLabel}
					onOpenDetail={handleOpenDetail}
					onJumpToLibrary={handleJumpToLibrary}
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
					onOpenAddModal={() => setShowAddModal(true)}
				/>
			)}

			{activeDetailGame && (
				<GameDetailModal
					key={activeDetailGame.filePath + ":" + detailInitialTab}
					game={activeDetailGame}
					allGames={games}
					initialTab={detailInitialTab}
					settings={settings}
					onClose={() => setActiveDetailPath(null)}
					onSwitchGame={(target) => handleOpenDetail(target, "geral")}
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
