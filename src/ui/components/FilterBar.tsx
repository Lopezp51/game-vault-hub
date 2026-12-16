import React, { useEffect, useRef, useState } from "react";
import type {
	ConsoleFamilyId,
	FilterState,
	GameVaultSettings,
	HubTabId,
	SortOption,
	ViewMode,
} from "../../types/game";
import { CONSOLE_FAMILIES, GAME_MODES, GAME_STATUSES, MEDIA_FORMATS, getFamilyDef } from "../../data/consoles";
import type { DecadeCount, FinishedYearCount } from "../../data/filterAndSort";
import { countActiveAdvancedFilters } from "../../data/filterAndSort";
import {
	BarChartIcon,
	CalendarIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ClockIcon,
	ConsoleFamilyIcon,
	GridIcon,
	HomeIcon,
	HorizontalCardsIcon,
	LayersIcon,
	ListChecksIcon,
	ListIcon,
	PlusIcon,
	RefreshIcon,
	SearchIcon,
	SettingsIcon,
	SlidersIcon,
	SparklesIcon,
	StatusIcon,
	SteamIcon,
	TagIcon,
	XIcon,
} from "../icons/ConsoleIcons";
import { PlatinumRibbon } from "./PlatinumRibbon";
import { getIntlLocale, type ResolvedLocale } from "../../i18n";
import { useI18n } from "../../i18n/react";

interface FilterBarProps {
	filter: FilterState;
	onChangeFilter: (updater: (prev: FilterState) => FilterState) => void;
	onResetAll: () => void;
	viewMode: ViewMode;
	onChangeViewMode: (mode: ViewMode) => void;
	activeTab: HubTabId;
	onChangeActiveTab: (tab: HubTabId) => void;
	canGoBack: boolean;
	canGoForward: boolean;
	onGoBack: () => void;
	onGoForward: () => void;
	listsCount: number;
	showStats: boolean;
	onToggleStats: () => void;
	onOpenAddModal: () => void;
	onOpenTriage: () => void;
	onOpenWrapped: () => void;
	unassignedCount: number;
	onOpenSettings: () => void;
	steamConfigured: boolean;
	igdbConfigured: boolean;
	steamSyncing: boolean;
	onQuickSteamSync: () => void;
	familyCounts: Record<ConsoleFamilyId, number>;
	subConsoleCounts: Record<string, number>;
	decadeCounts: DecadeCount[];
	finishedYearCounts: FinishedYearCount[];
	availableGenres: string[];
	availableFranchises: string[];
	availableTags: string[];
	totalShown: number;
	totalAll: number;
	settings: GameVaultSettings;
}

type OpenPopover = "filters" | "tags" | "era" | "sync" | null;
type EraPopoverTab = "decade" | "finished";

function formatLastSyncShort(iso: string, locale: ResolvedLocale, neverLabel: string): string {
	if (!iso) return neverLabel;
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleString(getIntlLocale(locale), {
		day: "2-digit",
		month: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export const FilterBar: React.FC<FilterBarProps> = ({
	filter,
	onChangeFilter,
	onResetAll,
	viewMode,
	onChangeViewMode,
	activeTab,
	onChangeActiveTab,
	canGoBack,
	canGoForward,
	onGoBack,
	onGoForward,
	listsCount,
	showStats,
	onToggleStats,
	onOpenAddModal,
	onOpenTriage,
	onOpenWrapped,
	unassignedCount,
	onOpenSettings,
	steamConfigured,
	igdbConfigured,
	steamSyncing,
	onQuickSteamSync,
	familyCounts,
	subConsoleCounts,
	decadeCounts,
	finishedYearCounts,
	availableGenres,
	availableFranchises,
	availableTags,
	totalShown,
	totalAll,
	settings,
}) => {
	const { locale, isPt, t, L, getStatusLabel, getMediaLabel, getModeLabel, getFamilyLabel } =
		useI18n();
	const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
	const [eraTab, setEraTab] = useState<EraPopoverTab>("decade");
	const [showAllFamilies, setShowAllFamilies] = useState(false);
	const [showAllSubConsoles, setShowAllSubConsoles] = useState(false);
	const popoverAreaRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!openPopover) return;
		const handleClickOutside = (e: MouseEvent) => {
			if (popoverAreaRef.current && !popoverAreaRef.current.contains(e.target as Node)) {
				setOpenPopover(null);
			}
		};
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpenPopover(null);
		};
		document.addEventListener("mousedown", handleClickOutside);
		document.addEventListener("keydown", handleEsc);
		return () => {
			document.removeEventListener("mousedown", handleClickOutside);
			document.removeEventListener("keydown", handleEsc);
		};
	}, [openPopover]);

	const activeAdvancedCount = countActiveAdvancedFilters(filter);
	const activeTagCount =
		(filter.franquia ? 1 : 0) +
		(filter.tag ? 1 : 0) +
		(filter.dev ? 1 : 0) +
		(filter.pub ? 1 : 0);
	const hasEraFilter = filter.decade !== null || filter.finishedYear !== null;
	const hasAnyFilter =
		filter.family !== "all" ||
		filter.subConsole !== null ||
		hasEraFilter ||
		activeAdvancedCount > 0 ||
		activeTagCount > 0 ||
		filter.search.trim().length > 0;

	const activeFamilyDef = getFamilyDef(filter.family);
	const showSubConsoleRow =
		filter.family !== "all" &&
		filter.family !== "unassigned" &&
		activeFamilyDef.consoles.length > 1;

	const visibleSubConsoles = showSubConsoleRow
		? activeFamilyDef.consoles.filter(
				(c) =>
					!settings.hideEmptySubConsoles ||
					showAllSubConsoles ||
					(subConsoleCounts[c] ?? 0) > 0 ||
					filter.subConsole === c
			)
		: [];
	const hiddenSubCount = showSubConsoleRow
		? activeFamilyDef.consoles.length - visibleSubConsoles.length
		: 0;

	const cycleViewMode = () => {
		const order: ViewMode[] = ["grid", "horizontal", "list"];
		const next = order[(order.indexOf(viewMode) + 1) % order.length];
		onChangeViewMode(next);
	};

	const toggleArrayValue = (list: string[], value: string): string[] =>
		list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

	const selectFamily = (famId: ConsoleFamilyId) => {
		setShowAllSubConsoles(false);
		onChangeFilter((prev) => ({
			...prev,
			family: famId,
			subConsole: null,
		}));
	};

	const baseFamilies = CONSOLE_FAMILIES.filter(
		(f) => f.id !== "unassigned" || (familyCounts.unassigned ?? 0) > 0 || filter.family === "unassigned"
	);
	const visibleFamilies = baseFamilies.filter(
		(f) =>
			f.id === "all" ||
			filter.family === f.id ||
			!settings.hideEmptySubConsoles ||
			showAllFamilies ||
			(familyCounts[f.id] ?? 0) > 0
	);
	const hiddenFamilyCount = baseFamilies.length - visibleFamilies.length;

	const eraBadgeText = filter.finishedYear
		? `✓${String(filter.finishedYear).slice(-2)}`
		: filter.decade
			? filter.decade.replace("s", "")
			: null;

	return (
		<div className="gvh-header" ref={popoverAreaRef}>
			{/* Row 1: Top Navigation, Filters & Utility Toolbar */}
			<div className="gvh-toolbar">
				<div className="gvh-toolbar-left">
					{/* Primary Navigation: Vitrine | Biblioteca | Listas */}
					<div
						className="gvh-history-nav"
						role="group"
						aria-label={L("Histórico de navegação do Hub", "Hub navigation history")}
					>
						<button
							type="button"
							className="gvh-history-btn"
							disabled={!canGoBack}
							onClick={onGoBack}
							title={L("Voltar no Hub (Alt+← ou botão lateral)", "Back in Hub (Alt+← or mouse back)")}
							aria-label={L("Voltar no Hub", "Back in Hub")}
						>
							<ChevronLeftIcon size={15} />
						</button>
						<button
							type="button"
							className="gvh-history-btn"
							disabled={!canGoForward}
							onClick={onGoForward}
							title={L("Avançar no Hub (Alt+→ ou botão lateral)", "Forward in Hub (Alt+→ or mouse forward)")}
							aria-label={L("Avançar no Hub", "Forward in Hub")}
						>
							<ChevronRightIcon size={15} />
						</button>
					</div>

					<div
						className="gvh-nav-segmented"
						role="tablist"
						aria-label={L("Modo principal do Hub", "Primary Hub mode")}
					>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "showcase"}
							className={`gvh-nav-tab ${activeTab === "showcase" ? "is-active" : ""}`}
							onClick={() => onChangeActiveTab("showcase")}
							title={L("Abrir Vitrine inicial (estilo Steam)", "Open home Showcase (Steam-style)")}
						>
							<HomeIcon size={15} />
							<span>{t("nav.showcase")}</span>
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "library"}
							className={`gvh-nav-tab ${activeTab === "library" ? "is-active" : ""}`}
							onClick={() => onChangeActiveTab("library")}
							title={L("Abrir Biblioteca completa", "Open full Library")}
						>
							<GridIcon size={15} />
							<span>{t("nav.library")}</span>
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "lists"}
							className={`gvh-nav-tab ${activeTab === "lists" ? "is-active" : ""}`}
							onClick={() => onChangeActiveTab("lists")}
							title={L(
								"Abrir Listas Curadas, Prateleiras e Rankings (GOTY / Top 10)",
								"Open Curated Lists, Shelves & Rankings (GOTY / Top 10)"
							)}
						>
							<LayersIcon size={15} />
							<span>{t("nav.lists")}</span>
							{listsCount > 0 && (
								<span className="gvh-list-nav-count">{listsCount}</span>
							)}
						</button>
					</div>

					{activeTab !== "lists" && (
						<>
							<span className="gvh-toolbar-divider" aria-hidden="true" />

							{/* Advanced Filters Button with Count Badge */}
							<div className="gvh-popover-anchor">
						<button
							type="button"
							className={`gvh-icon-btn ${openPopover === "filters" || activeAdvancedCount > 0 ? "is-active" : ""}`}
							onClick={() => setOpenPopover((p) => (p === "filters" ? null : "filters"))}
							title={t("toolbar.filters")}
							aria-label={t("toolbar.filters")}
						>
							<SlidersIcon />
							{activeAdvancedCount > 0 && (
								<span className="gvh-btn-badge">{activeAdvancedCount}</span>
							)}
						</button>

						{openPopover === "filters" && (
							<div className="gvh-popover gvh-popover-filters">
								<div className="gvh-popover-header">
									<span>{L("Filtros Avançados", "Advanced Filters")}</span>
									{activeAdvancedCount > 0 && (
										<button
											type="button"
											className="gvh-link-btn"
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													statuses: [],
													genres: [],
													modo: null,
													midia: null,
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
													collection: null,
													minRating: null,
												}))
											}
										>
											{t("common.clear")}
										</button>
									)}
								</div>

								<div className="gvh-popover-section">
									<div className="gvh-popover-label">Status</div>
									<div className="gvh-chip-group">
										{GAME_STATUSES.map((st) => {
											const active = filter.statuses.includes(st.value);
											return (
												<button
													key={st.value}
													type="button"
													className={`gvh-chip ${active ? "is-active" : ""}`}
													style={active ? { borderColor: st.color } : undefined}
													onClick={() =>
														onChangeFilter((prev) => ({
															...prev,
															statuses: toggleArrayValue(prev.statuses, st.value),
														}))
													}
												>
													<StatusIcon status={st.value} size={11} color={st.color} />
													{getStatusLabel(st.value)}
												</button>
											);
										})}
										<button
											type="button"
											className={`gvh-chip ${filter.statuses.includes("__empty__") ? "is-active" : ""}`}
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													statuses: toggleArrayValue(prev.statuses, "__empty__"),
												}))
											}
										>
											<StatusIcon status="" size={11} color="#6b7280" />
											{t("common.noStatus")}
										</button>
									</div>
								</div>

								<div className="gvh-popover-row-2">
									<div className="gvh-popover-section">
										<div className="gvh-popover-label">{L("Modo", "Mode")}</div>
										<div className="gvh-chip-group">
											{GAME_MODES.map((m) => (
												<button
													key={m}
													type="button"
													className={`gvh-chip ${filter.modo === m ? "is-active" : ""}`}
													onClick={() =>
														onChangeFilter((prev) => ({
															...prev,
															modo: prev.modo === m ? null : m,
														}))
													}
												>
													{getModeLabel(m)}
												</button>
											))}
										</div>
									</div>

									<div className="gvh-popover-section">
										<div className="gvh-popover-label">{L("Mídia", "Media")}</div>
										<div className="gvh-chip-group">
											{MEDIA_FORMATS.map((mf) => (
												<button
													key={mf}
													type="button"
													className={`gvh-chip ${filter.midia === mf ? "is-active" : ""}`}
													onClick={() =>
														onChangeFilter((prev) => ({
															...prev,
															midia: prev.midia === mf ? null : mf,
														}))
													}
												>
													{getMediaLabel(mf)}
												</button>
											))}
										</div>
									</div>
								</div>

								<div className="gvh-popover-section">
									<div className="gvh-popover-label">
										{L("Destaques, Curadoria & Nota", "Highlights, Curation & Rating")}
									</div>
									<div className="gvh-chip-group">
										<button
											type="button"
											className={`gvh-chip ${filter.onlyFavorites ? "is-active" : ""}`}
											onClick={() =>
												onChangeFilter((prev) => ({ ...prev, onlyFavorites: !prev.onlyFavorites }))
											}
										>
											❤️ {t("common.favorites")}
										</button>
										<button
											type="button"
											className={`gvh-chip ${filter.onlyPlatinum ? "is-active" : ""}`}
											style={filter.onlyPlatinum ? { borderColor: "#38bdf8" } : undefined}
											onClick={() =>
												onChangeFilter((prev) => ({ ...prev, onlyPlatinum: !prev.onlyPlatinum }))
											}
										>
											<PlatinumRibbon size={14} /> {L("Platinados", "Platinums")}
										</button>
										<button
											type="button"
											className={`gvh-chip ${filter.onlyAlmostPlatinum ? "is-active" : ""}`}
											style={filter.onlyAlmostPlatinum ? { borderColor: "#2dd4bf" } : undefined}
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													onlyAlmostPlatinum: !prev.onlyAlmostPlatinum,
												}))
											}
											title={L(
												"Jogos Steam não platinados com ≥ 80% das conquistas desbloqueadas",
												"Non-platinum Steam games with ≥ 80% achievements unlocked"
											)}
										>
											🎯 {L("Quase platinados (≥80%)", "Almost platinum (≥80%)")}
										</button>
										<button
											type="button"
											className={`gvh-chip ${filter.onlyLiveService ? "is-active" : ""}`}
											style={filter.onlyLiveService ? { borderColor: "#2dd4bf" } : undefined}
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													onlyLiveService: !prev.onlyLiveService,
												}))
											}
										>
											♾️ {t("common.liveService")}
										</button>
										<button
											type="button"
											className={`gvh-chip ${filter.onlyMissingCover ? "is-active" : ""}`}
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													onlyMissingCover: !prev.onlyMissingCover,
												}))
											}
										>
											🖼️ {t("common.noCover")}
										</button>
										<button
											type="button"
											className={`gvh-chip ${filter.onlyMissingRating ? "is-active" : ""}`}
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													onlyMissingRating: !prev.onlyMissingRating,
												}))
											}
										>
											☆ {t("common.noRating")}
										</button>
										<button
											type="button"
											className={`gvh-chip ${filter.onlyShortGames ? "is-active" : ""}`}
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													onlyShortGames: !prev.onlyShortGames,
												}))
											}
										>
											⏱️ {L("Curtos (≤15h)", "Short (≤15h)")}
										</button>
										<button
											type="button"
											className={`gvh-chip ${filter.onlyShamePile ? "is-active" : ""}`}
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													onlyShamePile: !prev.onlyShamePile,
												}))
											}
											title={L(
												"Jogos com valor pago registrado mas 0h jogadas",
												"Games with a recorded price paid but 0h played"
											)}
										>
											💸 {L("Comprados 0h", "Unplayed (0h)")}
										</button>
										{(
											[
												["short", L("⏱️ Curtos ≤10h", "⏱️ Short ≤10h")],
												["medium", L("⏱️ Médios 11–30h", "⏱️ Medium 11–30h")],
												["long", L("⏱️ Longos >30h", "⏱️ Long >30h")],
											] as const
										).map(([bucketId, bucketLabel]) => (
											<button
												key={bucketId}
												type="button"
												className={`gvh-chip ${filter.estimatedBucket === bucketId ? "is-active" : ""}`}
												onClick={() =>
													onChangeFilter((prev) => ({
														...prev,
														estimatedBucket: prev.estimatedBucket === bucketId ? null : bucketId,
													}))
												}
											>
												{bucketLabel}
											</button>
										))}
										{settings.hideDlcsFromLibrary && (
											<button
												type="button"
												className={`gvh-chip ${filter.dlcFilter === "include" ? "is-active" : ""}`}
												onClick={() =>
													onChangeFilter((prev) => ({
														...prev,
														dlcFilter: prev.dlcFilter === "include" ? "default" : "include",
													}))
												}
												title={L(
													"Mostrar DLCs e expansões junto com os jogos principais",
													"Show DLCs and expansions alongside base games"
												)}
											>
												🧩 {L("Incluir DLCs", "Include DLCs")}
											</button>
										)}
										<button
											type="button"
											className={`gvh-chip ${filter.dlcFilter === "only" ? "is-active" : ""}`}
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													dlcFilter: prev.dlcFilter === "only" ? "default" : "only",
												}))
											}
											title={L(
												"Exibir apenas notas marcadas como DLC, Expansão ou Episódio",
												"Show only notes marked as DLC, Expansion, or Episode"
											)}
										>
											🧩 {L("Só DLCs", "DLCs only")}
										</button>
										{[6, 7, 8, 9].map((r) => (
											<button
												key={r}
												type="button"
												className={`gvh-chip ${filter.minRating === r ? "is-active" : ""}`}
												onClick={() =>
													onChangeFilter((prev) => ({
														...prev,
														minRating: prev.minRating === r ? null : r,
													}))
												}
											>
												★ {r}+
											</button>
										))}
									</div>
								</div>

								{availableGenres.length > 0 && (
									<div className="gvh-popover-section">
										<div className="gvh-popover-label">{L("Gêneros", "Genres")}</div>
										<div className="gvh-chip-group gvh-chip-scroll">
											{availableGenres.map((genre) => {
												const active = filter.genres.includes(genre);
												return (
													<button
														key={genre}
														type="button"
														className={`gvh-chip ${active ? "is-active" : ""}`}
														onClick={() =>
															onChangeFilter((prev) => ({
																...prev,
																genres: toggleArrayValue(prev.genres, genre),
															}))
														}
													>
														{genre}
													</button>
												);
											})}
										</div>
									</div>
								)}
							</div>
						)}
					</div>

					{/* Tags & Franchises Button */}
					<div className="gvh-popover-anchor">
						<button
							type="button"
							className={`gvh-icon-btn ${openPopover === "tags" || activeTagCount > 0 ? "is-active" : ""}`}
							onClick={() => setOpenPopover((p) => (p === "tags" ? null : "tags"))}
							title={L("Franquias, Estúdios e Tags", "Franchises, Studios & Tags")}
							aria-label={L("Franquias e Tags", "Franchises & Tags")}
						>
							<TagIcon />
							{activeTagCount > 0 && <span className="gvh-btn-badge">{activeTagCount}</span>}
						</button>

						{openPopover === "tags" && (
							<div className="gvh-popover gvh-popover-tags">
								<div className="gvh-popover-header">
									<span>{L("Franquias & Tags", "Franchises & Tags")}</span>
									{activeTagCount > 0 && (
										<button
											type="button"
											className="gvh-link-btn"
											onClick={() =>
												onChangeFilter((prev) => ({
													...prev,
													franquia: null,
													tag: null,
													dev: null,
													pub: null,
												}))
											}
										>
											{t("common.clear")}
										</button>
									)}
								</div>

								<div className="gvh-popover-section">
									<div className="gvh-popover-label">
										{L(
											`Franquias (${availableFranchises.length})`,
											`Franchises (${availableFranchises.length})`
										)}
									</div>
									{availableFranchises.length === 0 ? (
										<div className="gvh-muted-note">
											{L("Nenhuma franquia cadastrada ainda.", "No franchises registered yet.")}
										</div>
									) : (
										<div className="gvh-chip-group gvh-chip-scroll">
											{availableFranchises.map((fr) => (
												<button
													key={fr}
													type="button"
													className={`gvh-chip ${filter.franquia === fr ? "is-active" : ""}`}
													onClick={() =>
														onChangeFilter((prev) => ({
															...prev,
															franquia: prev.franquia === fr ? null : fr,
														}))
													}
												>
													{fr}
												</button>
											))}
										</div>
									)}
								</div>

								{availableTags.length > 0 && (
									<div className="gvh-popover-section">
										<div className="gvh-popover-label">Tags</div>
										<div className="gvh-chip-group gvh-chip-scroll">
											{availableTags.map((t) => (
												<button
													key={t}
													type="button"
													className={`gvh-chip ${filter.tag === t ? "is-active" : ""}`}
													onClick={() =>
														onChangeFilter((prev) => ({
															...prev,
															tag: prev.tag === t ? null : t,
														}))
													}
												>
													#{t}
												</button>
											))}
										</div>
									</div>
								)}
							</div>
						)}
					</div>

					{/* Era / Decade + Finished Year Button */}
					<div className="gvh-popover-anchor">
						<button
							type="button"
							className={`gvh-icon-btn ${openPopover === "era" || hasEraFilter ? "is-active" : ""}`}
							onClick={() => setOpenPopover((p) => (p === "era" ? null : "era"))}
							title={
								filter.finishedYear
									? L(`Zerados em ${filter.finishedYear}`, `Completed in ${filter.finishedYear}`)
									: filter.decade
										? L(`Época: ${filter.decade}`, `Era: ${filter.decade}`)
										: L("Filtrar por época ou ano zerado", "Filter by era or completion year")
							}
							aria-label={L("Filtrar por época ou ano zerado", "Filter by era or completion year")}
						>
							<CalendarIcon />
							{eraBadgeText && (
								<span className="gvh-btn-badge gvh-btn-badge-text">{eraBadgeText}</span>
							)}
						</button>

						{openPopover === "era" && (
							<div className="gvh-popover gvh-popover-era">
								<div className="gvh-popover-header">
									<span>{L("Tempo & Retrospecto", "Time & History")}</span>
									{hasEraFilter && (
										<button
											type="button"
											className="gvh-link-btn"
											onClick={() => {
												onChangeFilter((prev) => ({
													...prev,
													decade: null,
													finishedYear: null,
												}));
												setOpenPopover(null);
											}}
										>
											{t("common.clear")}
										</button>
									)}
								</div>

								<div className="gvh-era-tabs">
									<button
										type="button"
										className={`gvh-era-tab ${eraTab === "decade" ? "is-active" : ""}`}
										onClick={() => setEraTab("decade")}
									>
										{L("Lançamento", "Release")}
									</button>
									<button
										type="button"
										className={`gvh-era-tab ${eraTab === "finished" ? "is-active" : ""}`}
										onClick={() => setEraTab("finished")}
									>
										{L("Zerados em", "Completed in")}
									</button>
								</div>

								{eraTab === "decade" ? (
									<div className="gvh-era-list">
										<button
											type="button"
											className={`gvh-era-item ${filter.decade === null ? "is-active" : ""}`}
											onClick={() => {
												onChangeFilter((prev) => ({ ...prev, decade: null }));
												setOpenPopover(null);
											}}
										>
											<span>{L("Todas as épocas", "All eras")}</span>
											<span className="gvh-count-pill">
												{decadeCounts.reduce((acc, d) => acc + d.count, 0)}
											</span>
										</button>
										{decadeCounts.map((d) => (
											<button
												key={d.decade}
												type="button"
												className={`gvh-era-item ${filter.decade === d.decade ? "is-active" : ""}`}
												onClick={() => {
													onChangeFilter((prev) => ({
														...prev,
														decade: prev.decade === d.decade ? null : d.decade,
													}));
													setOpenPopover(null);
												}}
											>
												<span>{d.decade}</span>
												<span className="gvh-count-pill">{d.count}</span>
											</button>
										))}
									</div>
								) : (
									<div className="gvh-era-list">
										{finishedYearCounts.length === 0 ? (
											<div className="gvh-muted-note">
												{isPt ? (
													<>
														Nenhum jogo com <code>data_fim</code> preenchida.
													</>
												) : (
													<>
														No games with <code>data_fim</code> filled in.
													</>
												)}
											</div>
										) : (
											<>
												<button
													type="button"
													className={`gvh-era-item ${filter.finishedYear === null ? "is-active" : ""}`}
													onClick={() => {
														onChangeFilter((prev) => ({ ...prev, finishedYear: null }));
														setOpenPopover(null);
													}}
												>
													<span>{L("Todos os anos", "All years")}</span>
													<span className="gvh-count-pill">
														{finishedYearCounts.reduce((acc, y) => acc + y.count, 0)}
													</span>
												</button>
												{finishedYearCounts.map((item) => (
													<button
														key={item.year}
														type="button"
														className={`gvh-era-item ${filter.finishedYear === item.year ? "is-active" : ""}`}
														onClick={() => {
															onChangeFilter((prev) => ({
																...prev,
																finishedYear: prev.finishedYear === item.year ? null : item.year,
															}));
															setOpenPopover(null);
														}}
													>
														<span>
															{L(`Zerados em ${item.year}`, `Completed in ${item.year}`)}
														</span>
														<span className="gvh-count-pill">{item.count}</span>
													</button>
												))}
											</>
										)}
									</div>
								)}
							</div>
						)}
					</div>

					{/* View Mode Switcher (relevant in Library mode) */}
					{activeTab === "library" && (
						<button
							type="button"
							className="gvh-icon-btn"
							onClick={cycleViewMode}
							title={L(
								`Visualização: ${viewMode === "grid" ? "Pôsteres 2:3" : viewMode === "horizontal" ? "Cards Horizontais" : "Lista Compacta"} (clique para alternar)`,
								`View: ${viewMode === "grid" ? "2:3 Posters" : viewMode === "horizontal" ? "Horizontal Cards" : "Compact List"} (click to cycle)`
							)}
							aria-label={L("Alternar visualização", "Switch view mode")}
						>
							{viewMode === "grid" ? (
								<GridIcon />
							) : viewMode === "horizontal" ? (
								<HorizontalCardsIcon />
							) : (
								<ListIcon />
							)}
						</button>
					)}
						</>
					)}
				</div>

				<div className="gvh-toolbar-right">
					{/* Search Input (Showcase & Library) */}
					{activeTab !== "lists" && (
						<div className="gvh-search-box">
							<SearchIcon className="gvh-search-icon" />
							<input
								type="text"
								className="gvh-search-input"
								placeholder={t("toolbar.searchPlaceholder")}
								value={filter.search}
								onChange={(e) => {
									const val = e.target.value;
									onChangeFilter((prev) => ({ ...prev, search: val }));
								}}
							/>
							{filter.search && (
								<button
									type="button"
									className="gvh-search-clear"
									onClick={() => onChangeFilter((prev) => ({ ...prev, search: "" }))}
									aria-label={L("Limpar busca", "Clear search")}
								>
									<XIcon size={13} />
								</button>
							)}
						</div>
					)}

					{/* Sort Select (Library mode) */}
					{activeTab === "library" && (
						<select
							className="gvh-sort-select"
							value={filter.sort}
							aria-label={L("Ordenar por", "Sort by")}
							onChange={(e) => {
								const val = e.target.value as SortOption;
								onChangeFilter((prev) => ({ ...prev, sort: val }));
							}}
						>
							<option value="title-asc">{t("sort.titleAsc")}</option>
							<option value="title-desc">{t("sort.titleDesc")}</option>
							<option value="rating-desc">{t("sort.ratingDesc")}</option>
							<option value="metacritic-desc">{t("sort.metacriticDesc")}</option>
							<option value="hours-desc">{t("sort.hoursDesc")}</option>
							<option value="estimated-asc">{L("Mais Curtos (Duração)", "Shortest (Estimated)")}</option>
							<option value="release-desc">{t("sort.releaseDesc")}</option>
							<option value="release-asc">{t("sort.releaseAsc")}</option>
							<option value="last-session-desc">{t("sort.lastSessionDesc")}</option>
							<option value="paid-desc">{t("sort.priceDesc")}</option>
							<option value="recent-added">{L("Adicionados Recentemente", "Recently Added")}</option>
						</select>
					)}

					{activeTab !== "lists" && (
						<span className="gvh-toolbar-divider" aria-hidden="true" />
					)}

					{/* Utility Group: Wrapped | Triage | Stats | Safe Sync Popover | Settings */}
					<div className="gvh-utility-group">
						<button
							type="button"
							className="gvh-icon-btn"
							onClick={onOpenWrapped}
							title={L("Retrospectiva Anual (Gaming Wrapped)", "Annual Wrapped (Gaming Wrapped)")}
							aria-label={t("toolbar.wrapped")}
						>
							<SparklesIcon size={16} />
						</button>

						<button
							type="button"
							className="gvh-icon-btn"
							onClick={onOpenTriage}
							title={
								unassignedCount > 0
									? L(
											`Triagem Rápida & Edição em Lote (${unassignedCount} sem plataforma)`,
											`Quick Triage & Batch Edit (${unassignedCount} without platform)`
										)
									: L("Triagem Rápida & Edição em Lote", "Quick Triage & Batch Edit")
							}
							aria-label={L("Triagem Rápida e Edição em Lote", "Quick Triage and Batch Edit")}
						>
							<ListChecksIcon size={16} />
							{unassignedCount > 0 && (
								<span className="gvh-btn-badge">{unassignedCount > 99 ? "99+" : unassignedCount}</span>
							)}
						</button>

						<button
							type="button"
							className={`gvh-icon-btn ${showStats ? "is-active" : ""}`}
							onClick={onToggleStats}
							title={L("Estatísticas da coleção", "Collection statistics")}
							aria-label={L("Estatísticas da coleção", "Collection statistics")}
						>
							<BarChartIcon />
						</button>

						<div className="gvh-popover-anchor">
							<button
								type="button"
								className={`gvh-icon-btn ${
									openPopover === "sync" || steamSyncing ? "is-active" : ""
								} ${steamSyncing ? "is-spinning" : ""}`}
								onClick={() => setOpenPopover((p) => (p === "sync" ? null : "sync"))}
								title={L(
									"Sincronização & Integrações (clique para abrir opções)",
									"Sync & Integrations (click for options)"
								)}
								aria-label={L("Sincronização e integrações", "Sync and integrations")}
							>
								{steamConfigured ? <SteamIcon size={16} /> : <RefreshIcon size={16} />}
							</button>

							{openPopover === "sync" && (
								<div className="gvh-popover gvh-popover-sync">
									<div className="gvh-popover-header">
										<span>{L("Sincronização & Integrações", "Sync & Integrations")}</span>
									</div>

									<div className="gvh-sync-pop-card">
										<div className="gvh-sync-pop-row">
											<span className="gvh-sync-pop-label">
												<SteamIcon size={13} />
												<strong>Steam Web API</strong>
											</span>
											<span
												className={`gvh-sync-pop-badge ${steamConfigured ? "is-on" : ""}`}
											>
												{steamConfigured ? L("Conectada", "Connected") : L("Pendente", "Not set")}
											</span>
										</div>
										{steamConfigured && (
											<div className="gvh-sync-pop-meta">
												<span>
													{settings.steamProfileName || settings.steamId}
												</span>
												<span>
													{L("Último sync:", "Last sync:")}{" "}
													{formatLastSyncShort(
														settings.steamLastSyncAt,
														locale,
														L("Nunca sincronizado", "Never synced")
													)}
												</span>
											</div>
										)}
										<button
											type="button"
											className="gvh-add-btn gvh-sync-pop-action"
											disabled={!steamConfigured || steamSyncing}
											onClick={() => {
												setOpenPopover(null);
												onQuickSteamSync();
											}}
										>
											<RefreshIcon size={13} />
											<span>
												{steamSyncing
													? L("Sincronizando...", "Syncing...")
													: L("Sincronizar horas & sessões Steam", "Sync Steam playtime & sessions")}
											</span>
										</button>
									</div>

									<div className="gvh-sync-pop-footer">
										<div className="gvh-sync-pop-row">
											<span className="gvh-sync-pop-label">
												<ClockIcon size={12} />
												<span>{L("IGDB (Tempos oficiais)", "IGDB (Time to Beat)")}</span>
											</span>
											<span
												className={`gvh-sync-pop-badge ${igdbConfigured ? "is-on" : ""}`}
											>
												{igdbConfigured ? L("Ativa", "Active") : L("Opcional", "Optional")}
											</span>
										</div>
										<button
											type="button"
											className="gvh-secondary-btn gvh-sync-pop-action"
											onClick={() => {
												setOpenPopover(null);
												onOpenSettings();
											}}
										>
											<SettingsIcon size={13} />
											<span>
												{L(
													"Abrir Integrações (Steam · IGDB · Compras)",
													"Open Integrations (Steam · IGDB · Purchases)"
												)}
											</span>
										</button>
									</div>
								</div>
							)}
						</div>

						<button
							type="button"
							className="gvh-icon-btn"
							onClick={onOpenSettings}
							title={L("Configurações do Game Vault Hub", "Game Vault Hub Settings")}
							aria-label={L("Configurações do Game Vault Hub", "Game Vault Hub Settings")}
						>
							<SettingsIcon />
						</button>
					</div>

					{/* Add New Game CTA */}
					<button
						type="button"
						className="gvh-add-btn"
						onClick={onOpenAddModal}
						title={L(
							"Adicionar novo jogo (RAWG + IGDB + SteamGridDB ou manual)",
							"Add new game (RAWG + IGDB + SteamGridDB or manual)"
						)}
					>
						<PlusIcon size={15} />
						<span>{t("toolbar.newGame")}</span>
					</button>
				</div>
			</div>

			{/* Row 2: Lorebase-style Console Family Pill Dock (hidden on Lists tab) */}
			{activeTab !== "lists" && (
				<div className="gvh-console-bar-row">
				<div
					className="gvh-family-dock"
					role="tablist"
					aria-label={L("Famílias de consoles", "Console families")}
				>
					{visibleFamilies.map((fam) => {
						const isActive = filter.family === fam.id;
						const count = familyCounts[fam.id] ?? 0;
						const pillColor = fam.id === "all" ? settings.accentColor : fam.color;
						const famLabel = getFamilyLabel(fam.id);
						return (
							<button
								key={fam.id}
								type="button"
								role="tab"
								aria-selected={isActive}
								className={`gvh-family-pill ${isActive ? "is-active" : ""}`}
								style={
									isActive
										? ({ "--gvh-pill-color": pillColor } as React.CSSProperties)
										: undefined
								}
								onClick={() => selectFamily(fam.id)}
								title={`${famLabel} (${count})`}
							>
								<ConsoleFamilyIcon family={fam.id} size={18} />
								{isActive && (
									<>
										<span className="gvh-family-label">{famLabel}</span>
										<span className="gvh-family-count">{count}</span>
									</>
								)}
							</button>
						);
					})}

					{hiddenFamilyCount > 0 && (
						<button
							type="button"
							className="gvh-family-toggle"
							onClick={() => setShowAllFamilies(true)}
							title={L(
								`Mostrar ${hiddenFamilyCount} família(s) sem jogos cadastrados`,
								`Show ${hiddenFamilyCount} empty console ${hiddenFamilyCount === 1 ? "family" : "families"}`
							)}
						>
							+{hiddenFamilyCount}
						</button>
					)}
					{showAllFamilies && settings.hideEmptySubConsoles && (
						<button
							type="button"
							className="gvh-family-toggle"
							onClick={() => setShowAllFamilies(false)}
							title={L("Ocultar famílias sem jogos", "Hide empty families")}
						>
							{L("Ocultar vazias", "Hide empty")}
						</button>
					)}

					{hasAnyFilter && (
						<button
							type="button"
							className="gvh-family-pill gvh-family-clear"
							onClick={onResetAll}
							title={L("Limpar todos os filtros", "Clear all filters")}
							aria-label={L("Limpar todos os filtros", "Clear all filters")}
						>
							<XIcon size={16} />
						</button>
					)}
				</div>

				<div className="gvh-results-meta">
					<span>
						<strong>{totalShown}</strong>
						{totalShown !== totalAll ? ` ${L("de", "of")} ${totalAll}` : ""}{" "}
						{totalShown === 1 ? t("common.game") : t("common.games")}
					</span>
					{filter.decade && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, decade: null }))}
						>
							📅 {filter.decade} <XIcon size={11} />
						</button>
					)}
					{filter.finishedYear !== null && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, finishedYear: null }))}
						>
							✓ {L(`Zerados ${filter.finishedYear}`, `Completed ${filter.finishedYear}`)}{" "}
							<XIcon size={11} />
						</button>
					)}
					{filter.onlyLiveService && (
						<button
							type="button"
							className="gvh-active-tag-chip is-live"
							onClick={() => onChangeFilter((prev) => ({ ...prev, onlyLiveService: false }))}
						>
							♾️ {t("common.liveService")} <XIcon size={11} />
						</button>
					)}
					{filter.onlyShamePile && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, onlyShamePile: false }))}
						>
							💸 {L("Comprados 0h", "Unplayed 0h")} <XIcon size={11} />
						</button>
					)}
					{filter.estimatedBucket && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, estimatedBucket: null }))}
						>
							⏱️{" "}
							{filter.estimatedBucket === "short"
								? L("Curtos ≤10h", "Short ≤10h")
								: filter.estimatedBucket === "medium"
									? L("Médios 11–30h", "Medium 11–30h")
									: L("Longos >30h", "Long >30h")}{" "}
							<XIcon size={11} />
						</button>
					)}
					{filter.dlcFilter !== "default" && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, dlcFilter: "default" }))}
						>
							🧩{" "}
							{filter.dlcFilter === "only"
								? L("Só DLCs", "DLCs only")
								: L("Incluindo DLCs", "Including DLCs")}{" "}
							<XIcon size={11} />
						</button>
					)}
					{filter.collection && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, collection: null }))}
						>
							📚 {filter.collection} <XIcon size={11} />
						</button>
					)}
					{filter.franquia && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, franquia: null }))}
						>
							🏷️ {filter.franquia} <XIcon size={11} />
						</button>
					)}
					{filter.dev && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, dev: null }))}
						>
							Dev: {filter.dev} <XIcon size={11} />
						</button>
					)}
					{filter.pub && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, pub: null }))}
						>
							Pub: {filter.pub} <XIcon size={11} />
						</button>
					)}
					{filter.onlyAlmostPlatinum && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() =>
								onChangeFilter((prev) => ({ ...prev, onlyAlmostPlatinum: false }))
							}
						>
							🎯 {L("Quase platinados", "Almost platinum")} <XIcon size={11} />
						</button>
					)}
					{filter.genres.map((g) => (
						<button
							key={g}
							type="button"
							className="gvh-active-tag-chip"
							onClick={() =>
								onChangeFilter((prev) => ({
									...prev,
									genres: prev.genres.filter((x) => x !== g),
								}))
							}
						>
							{g} <XIcon size={11} />
						</button>
					))}
				</div>
			</div>
			)}

			{/* Row 3 (Level 2): Sub-consoles when a family is active */}
			{activeTab !== "lists" && showSubConsoleRow && (
				<div
					className="gvh-subconsole-bar"
					style={{ "--gvh-pill-color": activeFamilyDef.color } as React.CSSProperties}
				>
					<button
						type="button"
						className={`gvh-sub-pill ${filter.subConsole === null ? "is-active" : ""}`}
						onClick={() => onChangeFilter((prev) => ({ ...prev, subConsole: null }))}
					>
						<span>
							{L(
								`Todos ${getFamilyLabel(filter.family, true)}`,
								`All ${getFamilyLabel(filter.family, true)}`
							)}
						</span>
						<span className="gvh-sub-count">{familyCounts[filter.family] ?? 0}</span>
					</button>

					{visibleSubConsoles.map((consoleName) => {
						const count = subConsoleCounts[consoleName] ?? 0;
						const active = filter.subConsole === consoleName;
						return (
							<button
								key={consoleName}
								type="button"
								className={`gvh-sub-pill ${active ? "is-active" : ""} ${count === 0 ? "is-empty" : ""}`}
								onClick={() =>
									onChangeFilter((prev) => ({
										...prev,
										subConsole: prev.subConsole === consoleName ? null : consoleName,
									}))
								}
							>
								<span>{consoleName}</span>
								<span className="gvh-sub-count">{count}</span>
							</button>
						);
					})}

					{hiddenSubCount > 0 && (
						<button
							type="button"
							className="gvh-sub-toggle"
							onClick={() => setShowAllSubConsoles(true)}
						>
							+{hiddenSubCount} {L("sem jogos", "empty")}
						</button>
					)}
					{showAllSubConsoles && settings.hideEmptySubConsoles && (
						<button
							type="button"
							className="gvh-sub-toggle"
							onClick={() => setShowAllSubConsoles(false)}
						>
							{L("Ocultar vazios", "Hide empty")}
						</button>
					)}
				</div>
			)}
		</div>
	);
};
