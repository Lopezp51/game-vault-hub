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

interface FilterBarProps {
	filter: FilterState;
	onChangeFilter: (updater: (prev: FilterState) => FilterState) => void;
	onResetAll: () => void;
	viewMode: ViewMode;
	onChangeViewMode: (mode: ViewMode) => void;
	activeTab: HubTabId;
	onChangeActiveTab: (tab: HubTabId) => void;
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

function formatLastSyncShort(iso: string): string {
	if (!iso) return "Nunca sincronizado";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleString("pt-BR", {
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
					<div className="gvh-nav-segmented" role="tablist" aria-label="Modo principal do Hub">
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "showcase"}
							className={`gvh-nav-tab ${activeTab === "showcase" ? "is-active" : ""}`}
							onClick={() => onChangeActiveTab("showcase")}
							title="Abrir Vitrine inicial (estilo Steam)"
						>
							<HomeIcon size={15} />
							<span>Vitrine</span>
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "library"}
							className={`gvh-nav-tab ${activeTab === "library" ? "is-active" : ""}`}
							onClick={() => onChangeActiveTab("library")}
							title="Abrir Biblioteca completa"
						>
							<GridIcon size={15} />
							<span>Biblioteca</span>
						</button>
						<button
							type="button"
							role="tab"
							aria-selected={activeTab === "lists"}
							className={`gvh-nav-tab ${activeTab === "lists" ? "is-active" : ""}`}
							onClick={() => onChangeActiveTab("lists")}
							title="Abrir Listas Curadas, Prateleiras e Rankings (GOTY / Top 10)"
						>
							<LayersIcon size={15} />
							<span>Listas</span>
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
							title="Filtros avançados"
							aria-label="Filtros avançados"
						>
							<SlidersIcon />
							{activeAdvancedCount > 0 && (
								<span className="gvh-btn-badge">{activeAdvancedCount}</span>
							)}
						</button>

						{openPopover === "filters" && (
							<div className="gvh-popover gvh-popover-filters">
								<div className="gvh-popover-header">
									<span>Filtros Avançados</span>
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
											Limpar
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
													{st.label}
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
											Sem status
										</button>
									</div>
								</div>

								<div className="gvh-popover-row-2">
									<div className="gvh-popover-section">
										<div className="gvh-popover-label">Modo</div>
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
													{m}
												</button>
											))}
										</div>
									</div>

									<div className="gvh-popover-section">
										<div className="gvh-popover-label">Mídia</div>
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
													{mf}
												</button>
											))}
										</div>
									</div>
								</div>

								<div className="gvh-popover-section">
									<div className="gvh-popover-label">Destaques, Curadoria & Nota</div>
									<div className="gvh-chip-group">
										<button
											type="button"
											className={`gvh-chip ${filter.onlyFavorites ? "is-active" : ""}`}
											onClick={() =>
												onChangeFilter((prev) => ({ ...prev, onlyFavorites: !prev.onlyFavorites }))
											}
										>
											❤️ Favoritos
										</button>
										<button
											type="button"
											className={`gvh-chip ${filter.onlyPlatinum ? "is-active" : ""}`}
											style={filter.onlyPlatinum ? { borderColor: "#38bdf8" } : undefined}
											onClick={() =>
												onChangeFilter((prev) => ({ ...prev, onlyPlatinum: !prev.onlyPlatinum }))
											}
										>
											<PlatinumRibbon size={14} /> Platinados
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
											title="Jogos Steam não platinados com ≥ 80% das conquistas desbloqueadas"
										>
											🎯 Quase platinados (≥80%)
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
											♾️ Live Service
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
											🖼️ Sem capa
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
											☆ Sem nota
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
											⏱️ Curtos (≤15h)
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
											title="Jogos com valor pago registrado mas 0h jogadas"
										>
											💸 Comprados 0h
										</button>
										{(
											[
												["short", "⏱️ Curtos ≤10h"],
												["medium", "⏱️ Médios 11–30h"],
												["long", "⏱️ Longos >30h"],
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
												title="Mostrar DLCs e expansões junto com os jogos principais"
											>
												🧩 Incluir DLCs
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
											title="Exibir apenas notas marcadas como DLC, Expansão ou Episódio"
										>
											🧩 Só DLCs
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
										<div className="gvh-popover-label">Gêneros</div>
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
							title="Franquias, Estúdios e Tags"
							aria-label="Franquias e Tags"
						>
							<TagIcon />
							{activeTagCount > 0 && <span className="gvh-btn-badge">{activeTagCount}</span>}
						</button>

						{openPopover === "tags" && (
							<div className="gvh-popover gvh-popover-tags">
								<div className="gvh-popover-header">
									<span>Franquias & Tags</span>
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
											Limpar
										</button>
									)}
								</div>

								<div className="gvh-popover-section">
									<div className="gvh-popover-label">Franquias ({availableFranchises.length})</div>
									{availableFranchises.length === 0 ? (
										<div className="gvh-muted-note">Nenhuma franquia cadastrada ainda.</div>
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
									? `Zerados em ${filter.finishedYear}`
									: filter.decade
										? `Época: ${filter.decade}`
										: "Filtrar por época ou ano zerado"
							}
							aria-label="Filtrar por época ou ano zerado"
						>
							<CalendarIcon />
							{eraBadgeText && (
								<span className="gvh-btn-badge gvh-btn-badge-text">{eraBadgeText}</span>
							)}
						</button>

						{openPopover === "era" && (
							<div className="gvh-popover gvh-popover-era">
								<div className="gvh-popover-header">
									<span>Tempo & Retrospecto</span>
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
											Limpar
										</button>
									)}
								</div>

								<div className="gvh-era-tabs">
									<button
										type="button"
										className={`gvh-era-tab ${eraTab === "decade" ? "is-active" : ""}`}
										onClick={() => setEraTab("decade")}
									>
										Lançamento
									</button>
									<button
										type="button"
										className={`gvh-era-tab ${eraTab === "finished" ? "is-active" : ""}`}
										onClick={() => setEraTab("finished")}
									>
										Zerados em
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
											<span>Todas as épocas</span>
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
												Nenhum jogo com <code>data_fim</code> preenchida.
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
													<span>Todos os anos</span>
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
														<span>Zerados em {item.year}</span>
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
							title={`Visualização: ${viewMode === "grid" ? "Pôsteres 2:3" : viewMode === "horizontal" ? "Cards Horizontais" : "Lista Compacta"} (clique para alternar)`}
							aria-label="Alternar visualização"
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
								placeholder="Buscar jogos, franquias, estúdios..."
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
									aria-label="Limpar busca"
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
							aria-label="Ordenar por"
							onChange={(e) => {
								const val = e.target.value as SortOption;
								onChangeFilter((prev) => ({ ...prev, sort: val }));
							}}
						>
							<option value="title-asc">Título (A → Z)</option>
							<option value="title-desc">Título (Z → A)</option>
							<option value="rating-desc">Maior Nota</option>
							<option value="metacritic-desc">Maior Metacritic</option>
							<option value="hours-desc">Mais Jogados</option>
							<option value="estimated-asc">Mais Curtos (Duração)</option>
							<option value="release-desc">Lançamento (Recente)</option>
							<option value="release-asc">Lançamento (Antigo)</option>
							<option value="last-session-desc">Última Sessão</option>
							<option value="paid-desc">Maior Valor Pago</option>
							<option value="recent-added">Adicionados Recentemente</option>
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
							title="Retrospectiva Anual (Gaming Wrapped)"
							aria-label="Retrospectiva Anual"
						>
							<SparklesIcon size={16} />
						</button>

						<button
							type="button"
							className="gvh-icon-btn"
							onClick={onOpenTriage}
							title={
								unassignedCount > 0
									? `Triagem Rápida & Edição em Lote (${unassignedCount} sem plataforma)`
									: "Triagem Rápida & Edição em Lote"
							}
							aria-label="Triagem Rápida e Edição em Lote"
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
							title="Estatísticas da coleção"
							aria-label="Estatísticas da coleção"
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
								title="Sincronização & Integrações (clique para abrir opções)"
								aria-label="Sincronização e integrações"
							>
								{steamConfigured ? <SteamIcon size={16} /> : <RefreshIcon size={16} />}
							</button>

							{openPopover === "sync" && (
								<div className="gvh-popover gvh-popover-sync">
									<div className="gvh-popover-header">
										<span>Sincronização & Integrações</span>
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
												{steamConfigured ? "Conectada" : "Pendente"}
											</span>
										</div>
										{steamConfigured && (
											<div className="gvh-sync-pop-meta">
												<span>
													{settings.steamProfileName || settings.steamId}
												</span>
												<span>
													Último sync: {formatLastSyncShort(settings.steamLastSyncAt)}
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
													? "Sincronizando..."
													: "Sincronizar horas & sessões Steam"}
											</span>
										</button>
									</div>

									<div className="gvh-sync-pop-footer">
										<div className="gvh-sync-pop-row">
											<span className="gvh-sync-pop-label">
												<ClockIcon size={12} />
												<span>IGDB (Tempos oficiais)</span>
											</span>
											<span
												className={`gvh-sync-pop-badge ${igdbConfigured ? "is-on" : ""}`}
											>
												{igdbConfigured ? "Ativa" : "Opcional"}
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
											<span>Abrir Integrações (Steam · IGDB · Compras)</span>
										</button>
									</div>
								</div>
							)}
						</div>

						<button
							type="button"
							className="gvh-icon-btn"
							onClick={onOpenSettings}
							title="Configurações do Game Vault Hub"
							aria-label="Configurações do Game Vault Hub"
						>
							<SettingsIcon />
						</button>
					</div>

					{/* Add New Game CTA */}
					<button
						type="button"
						className="gvh-add-btn"
						onClick={onOpenAddModal}
						title="Adicionar novo jogo (RAWG + IGDB + SteamGridDB ou manual)"
					>
						<PlusIcon size={15} />
						<span>Novo Jogo</span>
					</button>
				</div>
			</div>

			{/* Row 2: Lorebase-style Console Family Pill Dock (hidden on Lists tab) */}
			{activeTab !== "lists" && (
				<div className="gvh-console-bar-row">
				<div className="gvh-family-dock" role="tablist" aria-label="Famílias de consoles">
					{visibleFamilies.map((fam) => {
						const isActive = filter.family === fam.id;
						const count = familyCounts[fam.id] ?? 0;
						const pillColor = fam.id === "all" ? settings.accentColor : fam.color;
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
								title={`${fam.label} (${count})`}
							>
								<ConsoleFamilyIcon family={fam.id} size={18} />
								{isActive && (
									<>
										<span className="gvh-family-label">{fam.label}</span>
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
							title={`Mostrar ${hiddenFamilyCount} família(s) sem jogos cadastrados`}
						>
							+{hiddenFamilyCount}
						</button>
					)}
					{showAllFamilies && settings.hideEmptySubConsoles && (
						<button
							type="button"
							className="gvh-family-toggle"
							onClick={() => setShowAllFamilies(false)}
							title="Ocultar famílias sem jogos"
						>
							Ocultar vazias
						</button>
					)}

					{hasAnyFilter && (
						<button
							type="button"
							className="gvh-family-pill gvh-family-clear"
							onClick={onResetAll}
							title="Limpar todos os filtros"
							aria-label="Limpar todos os filtros"
						>
							<XIcon size={16} />
						</button>
					)}
				</div>

				<div className="gvh-results-meta">
					<span>
						<strong>{totalShown}</strong>
						{totalShown !== totalAll ? ` de ${totalAll}` : ""} {totalShown === 1 ? "jogo" : "jogos"}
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
							✓ Zerados {filter.finishedYear} <XIcon size={11} />
						</button>
					)}
					{filter.onlyLiveService && (
						<button
							type="button"
							className="gvh-active-tag-chip is-live"
							onClick={() => onChangeFilter((prev) => ({ ...prev, onlyLiveService: false }))}
						>
							♾️ Live Service <XIcon size={11} />
						</button>
					)}
					{filter.onlyShamePile && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, onlyShamePile: false }))}
						>
							💸 Comprados 0h <XIcon size={11} />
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
								? "Curtos ≤10h"
								: filter.estimatedBucket === "medium"
									? "Médios 11–30h"
									: "Longos >30h"}{" "}
							<XIcon size={11} />
						</button>
					)}
					{filter.dlcFilter !== "default" && (
						<button
							type="button"
							className="gvh-active-tag-chip"
							onClick={() => onChangeFilter((prev) => ({ ...prev, dlcFilter: "default" }))}
						>
							🧩 {filter.dlcFilter === "only" ? "Só DLCs" : "Incluindo DLCs"}{" "}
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
							🎯 Quase platinados <XIcon size={11} />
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
						<span>Todos {activeFamilyDef.shortLabel}</span>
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
							+{hiddenSubCount} sem jogos
						</button>
					)}
					{showAllSubConsoles && settings.hideEmptySubConsoles && (
						<button
							type="button"
							className="gvh-sub-toggle"
							onClick={() => setShowAllSubConsoles(false)}
						>
							Ocultar vazios
						</button>
					)}
				</div>
			)}
		</div>
	);
};
