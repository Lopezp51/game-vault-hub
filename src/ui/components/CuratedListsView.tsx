import React, { useEffect, useMemo, useState } from "react";
import { Notice } from "obsidian";
import type {
	CuratedListDraft,
	CuratedListItem,
	CuratedListRecord,
	GameRecord,
} from "../../types/game";
import {
	LIST_ICON_PRESETS,
	computeCuratedListStats,
	getCuratedListTemplates,
	getGameLinkStem,
	reorderListItems,
	resolveCuratedListEntries,
	type CuratedListTemplate,
} from "../../data/curatedLists";
import { normalizeGameLinkKey } from "../../data/franchiseAndDlc";
import { getRatingColor, getStatusDef } from "../../data/consoles";
import {
	ChevronLeftIcon,
	ClockIcon,
	EditIcon,
	FileTextIcon,
	GridIcon,
	ListIcon,
	PlusIcon,
	SearchIcon,
	SparklesIcon,
	StarIcon,
	StatusIcon,
	TrashIcon,
	XIcon,
} from "../icons/ConsoleIcons";
import { getIntlLocale } from "../../i18n";
import { useI18n } from "../../i18n/react";

interface CuratedListsViewProps {
	lists: CuratedListRecord[];
	allGames: GameRecord[];
	selectedListPath: string | null;
	onSelectList: (filePath: string | null) => void;
	onSaveList: (
		draft: CuratedListDraft,
		existingFilePath?: string | null
	) => Promise<CuratedListRecord>;
	onTrashList: (filePath: string) => Promise<void>;
	onOpenGame: (game: GameRecord) => void;
	onOpenListInLibrary: (collectionTitle: string) => void;
	onOpenListNote: (filePath: string) => void;
}

type ListDetailLayout = "grid" | "ranked-rows";

function createEmptyDraft(template?: CuratedListTemplate): CuratedListDraft {
	if (template) {
		return {
			title: template.title,
			descricao: template.descricao,
			ranked: template.ranked,
			icone: template.icone,
			destaque: template.destaque,
			items: [],
		};
	}
	return {
		title: "",
		descricao: "",
		ranked: true,
		icone: "🏆",
		destaque: false,
		items: [],
	};
}

function toDraft(list: CuratedListRecord): CuratedListDraft {
	return {
		title: list.title,
		descricao: list.descricao,
		ranked: list.ranked,
		icone: list.icone || (list.ranked ? "🏆" : "📚"),
		destaque: list.destaque,
		items: list.items.map((item) => ({ ...item })),
	};
}

function getRankToneClass(rank: number): string {
	if (rank === 1) return "is-gold";
	if (rank === 2) return "is-silver";
	if (rank === 3) return "is-bronze";
	return "";
}

export const CuratedListsView: React.FC<CuratedListsViewProps> = ({
	lists,
	allGames,
	selectedListPath,
	onSelectList,
	onSaveList,
	onTrashList,
	onOpenGame,
	onOpenListInLibrary,
	onOpenListNote,
}) => {
	const { locale, t, L, formatHours, getStatusLabel } = useI18n();
	const [isCreatingNew, setIsCreatingNew] = useState(false);
	const [isEditing, setIsEditing] = useState(false);
	const [draft, setDraft] = useState<CuratedListDraft>(() => createEmptyDraft());
	const [saving, setSaving] = useState(false);
	const [confirmTrash, setConfirmTrash] = useState(false);
	const [layout, setLayout] = useState<ListDetailLayout>("ranked-rows");
	const [showTemplates, setShowTemplates] = useState(false);
	const [addQuery, setAddQuery] = useState("");
	const [dragIndex, setDragIndex] = useState<number | null>(null);
	const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

	const templates = useMemo(
		() => getCuratedListTemplates(new Date().getFullYear(), locale),
		[locale]
	);

	const selectedList = useMemo(
		() =>
			selectedListPath
				? lists.find((l) => l.filePath === selectedListPath) ?? null
				: null,
		[lists, selectedListPath]
	);

	// Keep draft synchronized when opening an existing list
	useEffect(() => {
		if (selectedList && !isEditing && !isCreatingNew) {
			setDraft(toDraft(selectedList));
			setLayout(selectedList.ranked ? "ranked-rows" : "grid");
			setConfirmTrash(false);
		}
	}, [selectedList, isEditing, isCreatingNew]);

	// Precompute stats for all overview cards
	const listSummaries = useMemo(
		() =>
			lists.map((list) => {
				const entries = resolveCuratedListEntries(list.items, allGames);
				const stats = computeCuratedListStats(entries);
				return { list, entries, stats };
			}),
		[lists, allGames]
	);

	const activeItems: CuratedListItem[] =
		isCreatingNew || isEditing ? draft.items : selectedList?.items ?? [];

	const activeEntries = useMemo(
		() => resolveCuratedListEntries(activeItems, allGames),
		[activeItems, allGames]
	);
	const activeStats = useMemo(
		() => computeCuratedListStats(activeEntries),
		[activeEntries]
	);

	const existingKeysInDraft = useMemo(() => {
		const keys = new Set<string>();
		for (const item of draft.items) {
			const k = normalizeGameLinkKey(item.linkTarget);
			if (k) keys.add(k);
		}
		return keys;
	}, [draft.items]);

	const addCandidates = useMemo(() => {
		const q = addQuery
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
			.toLowerCase()
			.trim();
		if (!q) return [];
		return allGames
			.filter((g) => {
				const sk = normalizeGameLinkKey(g.fileName);
				const tk = normalizeGameLinkKey(g.title);
				if (existingKeysInDraft.has(sk) || existingKeysInDraft.has(tk)) return false;
				const hay = `${g.title} ${g.franquia} ${g.plataformas.join(" ")} ${g.releaseYear ?? ""}`
					.normalize("NFD")
					.replace(/[\u0300-\u036f]/g, "")
					.toLowerCase();
				return hay.includes(q);
			})
			.sort((a, b) => {
				const aStarts = a.title.toLowerCase().startsWith(q) ? 0 : 1;
				const bStarts = b.title.toLowerCase().startsWith(q) ? 0 : 1;
				if (aStarts !== bStarts) return aStarts - bStarts;
				return (
					(b.nota ?? -1) - (a.nota ?? -1) ||
					a.title.localeCompare(b.title, getIntlLocale(locale))
				);
			})
			.slice(0, 8);
	}, [addQuery, allGames, existingKeysInDraft, locale]);

	const handleStartCreate = (template?: CuratedListTemplate) => {
		onSelectList(null);
		setDraft(createEmptyDraft(template));
		setIsCreatingNew(true);
		setIsEditing(true);
		setAddQuery("");
		setConfirmTrash(false);
	};

	const handleEnterEdit = () => {
		if (!selectedList) return;
		setDraft(toDraft(selectedList));
		setIsEditing(true);
		setAddQuery("");
		setConfirmTrash(false);
	};

	const handleCancelEdit = () => {
		if (isCreatingNew) {
			setIsCreatingNew(false);
			setIsEditing(false);
			setAddQuery("");
			return;
		}
		if (selectedList) {
			setDraft(toDraft(selectedList));
		}
		setIsEditing(false);
		setAddQuery("");
		setConfirmTrash(false);
	};

	const handleSave = async () => {
		if (!draft.title.trim()) {
			new Notice(L("Informe um título para a lista.", "Please enter a title for the list."));
			return;
		}
		setSaving(true);
		try {
			const saved = await onSaveList(draft, isCreatingNew ? null : selectedList?.filePath ?? null);
			setIsCreatingNew(false);
			setIsEditing(false);
			setAddQuery("");
			setConfirmTrash(false);
			onSelectList(saved.filePath);
			new Notice(t("notice.listSaved", { title: saved.title }));
		} catch (err) {
			new Notice(err instanceof Error ? err.message : L("Erro ao salvar lista.", "Error saving list."));
		} finally {
			setSaving(false);
		}
	};

	const handleTrash = async () => {
		if (!selectedList) return;
		if (!confirmTrash) {
			setConfirmTrash(true);
			return;
		}
		setSaving(true);
		try {
			const title = selectedList.title;
			await onTrashList(selectedList.filePath);
			setIsEditing(false);
			setIsCreatingNew(false);
			setConfirmTrash(false);
			onSelectList(null);
			new Notice(
				L(`Lista "${title}" movida para a lixeira.`, `List "${title}" moved to trash.`)
			);
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : L("Erro ao excluir lista.", "Error deleting list.")
			);
		} finally {
			setSaving(false);
		}
	};

	const handleAddGameToDraft = (game: GameRecord) => {
		const stem = getGameLinkStem(game);
		setDraft((prev) => ({
			...prev,
			items: [...prev.items, { linkTarget: stem, note: "" }],
		}));
		setAddQuery("");
	};

	const handleRemoveItem = (idx: number) => {
		setDraft((prev) => ({
			...prev,
			items: prev.items.filter((_, i) => i !== idx),
		}));
	};

	const handleMoveItem = (from: number, to: number) => {
		setDraft((prev) => ({
			...prev,
			items: reorderListItems(prev.items, from, to),
		}));
	};

	const handleUpdateItemNote = (idx: number, note: string) => {
		setDraft((prev) => ({
			...prev,
			items: prev.items.map((item, i) => (i === idx ? { ...item, note } : item)),
		}));
	};

	// ==================== DETAIL / EDITOR VIEW ====================
	if (isCreatingNew || selectedList) {
		const displayTitle = isEditing
			? draft.title || L("Nova Lista", "New List")
			: selectedList?.title || "";
		const displayDesc = isEditing ? draft.descricao : selectedList?.descricao || "";
		const displayIcon = isEditing ? draft.icone : selectedList?.icone || "🏆";
		const displayRanked = isEditing ? draft.ranked : Boolean(selectedList?.ranked);
		const displayDestaque = isEditing ? draft.destaque : Boolean(selectedList?.destaque);

		return (
			<div className="gvh-list-page">
				{/* Top Navigation & Actions Bar */}
				<div className="gvh-list-topbar">
					<button
						type="button"
						className="gvh-secondary-btn gvh-list-back-btn"
						onClick={() => {
							setIsCreatingNew(false);
							setIsEditing(false);
							onSelectList(null);
						}}
					>
						<ChevronLeftIcon size={14} />
						<span>{L("Todas as listas", "All lists")}</span>
					</button>

					<div className="gvh-list-topbar-actions">
						{!isEditing && selectedList && (
							<>
								<div
									className="gvh-list-layout-toggle"
									role="group"
									aria-label={L("Formato da lista", "List layout")}
								>
									<button
										type="button"
										className={`gvh-list-layout-btn ${layout === "ranked-rows" ? "is-active" : ""}`}
										onClick={() => setLayout("ranked-rows")}
										title={L("Visualização editorial detalhada", "Detailed editorial view")}
									>
										<ListIcon size={13} />
										<span>{L("Detalhada", "Detailed")}</span>
									</button>
									<button
										type="button"
										className={`gvh-list-layout-btn ${layout === "grid" ? "is-active" : ""}`}
										onClick={() => setLayout("grid")}
										title={L("Grade de pôsteres", "Poster grid")}
									>
										<GridIcon size={13} />
										<span>{L("Pôsteres", "Posters")}</span>
									</button>
								</div>

								<button
									type="button"
									className="gvh-secondary-btn"
									onClick={() => onOpenListInLibrary(selectedList.title)}
									title={L(
										"Abrir estes jogos com os filtros completos na aba Biblioteca",
										"Open these games with full filters in the Library tab"
									)}
								>
									<span>{L("Ver na Biblioteca", "View in Library")}</span>
								</button>

								<button
									type="button"
									className="gvh-secondary-btn"
									onClick={() => onOpenListNote(selectedList.filePath)}
									title={L(
										"Abrir nota Markdown desta lista no Obsidian",
										"Open this list's Markdown note in Obsidian"
									)}
								>
									<FileTextIcon size={13} />
									<span>{L("Nota .md", ".md Note")}</span>
								</button>

								<button
									type="button"
									className="gvh-add-btn"
									onClick={handleEnterEdit}
								>
									<EditIcon size={13} />
									<span>{L("Editar lista", "Edit list")}</span>
								</button>
							</>
						)}

						{isEditing && (
							<>
								{!isCreatingNew && selectedList && (
									<button
										type="button"
										className={`gvh-danger-btn ${confirmTrash ? "is-confirm" : ""}`}
										disabled={saving}
										onClick={() => void handleTrash()}
									>
										<TrashIcon size={13} />
										<span>
											{confirmTrash
												? L("Confirmar exclusão?", "Confirm delete?")
												: L("Excluir lista", "Delete list")}
										</span>
									</button>
								)}
								<button
									type="button"
									className="gvh-secondary-btn"
									disabled={saving}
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
									<span>
										{saving ? L("Salvando...", "Saving...") : L("Salvar lista", "Save list")}
									</span>
								</button>
							</>
						)}
					</div>
				</div>

				{/* Atmospheric Hero Header */}
				<div className="gvh-list-hero">
					{activeStats.backdropUrl && (
						<img src={activeStats.backdropUrl} alt="" className="gvh-list-hero-bg" />
					)}
					<div className="gvh-list-hero-scrim" />

					<div className="gvh-list-hero-inner">
						<div className="gvh-list-hero-main">
							<div className="gvh-list-hero-badges">
								<span className={`gvh-list-mode-badge ${displayRanked ? "is-ranked" : ""}`}>
									{displayRanked
										? L("🏆 Ranking Ordenado", "🏆 Ranked List")
										: L("📚 Prateleira Curada", "📚 Curated Shelf")}
								</span>
								{displayDestaque && (
									<span className="gvh-list-featured-badge">
										{L("★ Destaque na Vitrine", "★ Featured on Showcase")}
									</span>
								)}
							</div>

							<h2 className="gvh-list-hero-title">
								{displayIcon && <span className="gvh-list-hero-emoji">{displayIcon}</span>}
								<span>{displayTitle}</span>
							</h2>

							{displayDesc && <p className="gvh-list-hero-desc">{displayDesc}</p>}
						</div>

						<div className="gvh-list-hero-stats">
							<div className="gvh-list-stat-pill">
								<strong>{activeStats.totalItems}</strong>
								<span>{activeStats.totalItems === 1 ? t("common.game") : t("common.games")}</span>
							</div>
							{activeStats.resolvedCount > 0 && (
								<div className="gvh-list-stat-pill">
									<strong>
										{activeStats.finishedCount}/{activeStats.resolvedCount}
									</strong>
									<span>
										{L(
											`finalizados (${activeStats.completionPercent}%)`,
											`completed (${activeStats.completionPercent}%)`
										)}
									</span>
								</div>
							)}
							{activeStats.totalHours > 0 && (
								<div className="gvh-list-stat-pill">
									<ClockIcon size={12} />
									<strong>{formatHours(activeStats.totalHours)}</strong>
								</div>
							)}
							{activeStats.averageRating !== null && (
								<div className="gvh-list-stat-pill">
									<StarIcon size={12} />
									<strong style={{ color: getRatingColor(activeStats.averageRating) }}>
										{activeStats.averageRating}
									</strong>
									<span>{L("média", "avg")}</span>
								</div>
							)}
						</div>
					</div>
				</div>

				{/* EDIT MODE PANEL */}
				{isEditing ? (
					<div className="gvh-list-editor-shell">
						<div className="gvh-list-editor-meta">
							<div className="gvh-list-editor-row">
								<label className="gvh-field gvh-list-field-grow">
									<span>{L("Título da lista", "List title")}</span>
									<input
										type="text"
										placeholder={L(
											"Ex.: Top 10 da Vida, GOTY 2026, Clássicos da Infância...",
											"e.g., All-Time Top 10, GOTY 2026, Childhood Classics..."
										)}
										value={draft.title}
										onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
									/>
								</label>

								<div className="gvh-list-toggles-box">
									<button
										type="button"
										className={`gvh-list-toggle-chip ${draft.ranked ? "is-active" : ""}`}
										onClick={() => setDraft((p) => ({ ...p, ranked: !p.ranked }))}
										title={L(
											"Exibe posições numeradas #1, #2, #3 com medalhas de pódio",
											"Shows numbered #1, #2, #3 positions with podium medals"
										)}
									>
										<span>{L("🏆 Lista Rankeada (#1, #2, #3)", "🏆 Ranked List (#1, #2, #3)")}</span>
									</button>
									<button
										type="button"
										className={`gvh-list-toggle-chip ${draft.destaque ? "is-active" : ""}`}
										onClick={() => setDraft((p) => ({ ...p, destaque: !p.destaque }))}
										title={L(
											"Mostra esta lista em destaque na aba Vitrine",
											"Feature this list on the Showcase tab"
										)}
									>
										<span>{L("★ Destacar na Vitrine", "★ Feature on Showcase")}</span>
									</button>
								</div>
							</div>

							<label className="gvh-field">
								<span>{L("Descrição curta (opcional)", "Short description (optional)")}</span>
								<input
									type="text"
									placeholder={L(
										"Uma frase sobre o critério ou clima desta lista...",
										"A short line about the theme or criteria of this list..."
									)}
									value={draft.descricao}
									onChange={(e) => setDraft((p) => ({ ...p, descricao: e.target.value }))}
								/>
							</label>

							<div className="gvh-field">
								<span>{L("Ícone da lista", "List icon")}</span>
								<div className="gvh-list-icon-picker">
									{LIST_ICON_PRESETS.map((ic) => (
										<button
											key={ic}
											type="button"
											className={`gvh-list-icon-btn ${draft.icone === ic ? "is-active" : ""}`}
											onClick={() => setDraft((p) => ({ ...p, icone: ic }))}
										>
											{ic}
										</button>
									))}
								</div>
							</div>
						</div>

						{/* Instant Game Adder */}
						<div className="gvh-list-adder-box">
							<div className="gvh-list-adder-input-wrap">
								<SearchIcon size={14} />
								<input
									type="text"
									placeholder={L(
										"Buscar jogo na sua coleção para adicionar à lista...",
										"Search your collection to add a game to this list..."
									)}
									value={addQuery}
									onChange={(e) => setAddQuery(e.target.value)}
								/>
								{addQuery && (
									<button
										type="button"
										className="gvh-list-clear-search"
										onClick={() => setAddQuery("")}
										aria-label={L("Limpar busca", "Clear search")}
									>
										<XIcon size={12} />
									</button>
								)}
							</div>

							{addCandidates.length > 0 && (
								<div className="gvh-list-adder-results">
									{addCandidates.map((cand) => (
										<button
											key={cand.filePath}
											type="button"
											className="gvh-list-adder-item"
											onClick={() => handleAddGameToDraft(cand)}
										>
											<div className="gvh-list-adder-thumb">
												{cand.coverUrl ? (
													<img src={cand.coverUrl} alt="" loading="lazy" />
												) : (
													<span>🎮</span>
												)}
											</div>
											<div className="gvh-list-adder-info">
												<strong>{cand.title}</strong>
												<span>
													{[
														cand.releaseYear ? String(cand.releaseYear) : "",
														cand.plataformas.slice(0, 2).join(", "),
														cand.nota !== null ? `★ ${cand.nota}` : "",
													]
														.filter(Boolean)
														.join(" · ")}
												</span>
											</div>
											<span className="gvh-list-adder-plus">
												<PlusIcon size={13} /> {t("common.add")}
											</span>
										</button>
									))}
								</div>
							)}

							{addQuery.trim().length > 0 && addCandidates.length === 0 && (
								<div className="gvh-list-adder-empty">
									{L(
										"Nenhum outro jogo correspondente encontrado na biblioteca.",
										"No other matching games found in your library."
									)}
								</div>
							)}
						</div>

						{/* Reorderable Items List */}
						<div className="gvh-list-edit-items">
							<div className="gvh-list-edit-items-head">
								<span>
									{L(
										`JOGOS NA LISTA (${draft.items.length})`,
										`GAMES IN LIST (${draft.items.length})`
									)}
								</span>
								<span className="gvh-list-edit-hint">
									{L(
										"Arraste pela alça ⋮⋮ ou use ↑ / ↓ para reordenar",
										"Drag the ⋮⋮ handle or use ↑ / ↓ to reorder"
									)}
								</span>
							</div>

							{activeEntries.length === 0 ? (
								<div className="gvh-list-empty-box">
									{L(
										"Nenhum jogo adicionado ainda. Use o campo de busca acima para montar sua lista!",
										"No games added yet. Use the search box above to build your list!"
									)}
								</div>
							) : (
								<div className="gvh-list-edit-rows">
									{activeEntries.map((entry, idx) => {
										const g = entry.game;
										const rank = idx + 1;
										const isDragging = dragIndex === idx;
										const isDragOver = dragOverIndex === idx && dragIndex !== idx;
										return (
											<div
												key={`${entry.item.linkTarget}-${idx}`}
												className={`gvh-list-edit-row ${isDragging ? "is-dragging" : ""} ${isDragOver ? "is-drag-over" : ""}`}
												draggable
												onDragStart={() => setDragIndex(idx)}
												onDragOver={(e) => {
													e.preventDefault();
													if (dragOverIndex !== idx) setDragOverIndex(idx);
												}}
												onDrop={(e) => {
													e.preventDefault();
													if (dragIndex !== null && dragIndex !== idx) {
														handleMoveItem(dragIndex, idx);
													}
													setDragIndex(null);
													setDragOverIndex(null);
												}}
												onDragEnd={() => {
													setDragIndex(null);
													setDragOverIndex(null);
												}}
											>
												<span
													className="gvh-list-drag-handle"
													title={L("Arrastar para reordenar", "Drag to reorder")}
												>
													⋮⋮
												</span>

												{draft.ranked && (
													<span className={`gvh-list-rank-pill ${getRankToneClass(rank)}`}>
														#{rank}
													</span>
												)}

												<div className="gvh-list-edit-thumb">
													{g?.coverUrl ? (
														<img src={g.coverUrl} alt="" loading="lazy" />
													) : (
														<span>🎮</span>
													)}
												</div>

												<div className="gvh-list-edit-main">
													<div className="gvh-list-edit-title-line">
														<strong>{g ? g.title : entry.item.linkTarget}</strong>
														{!g && (
															<span className="gvh-list-missing-tag">
																{L("Nota não encontrada", "Note not found")}
															</span>
														)}
													</div>
													<input
														type="text"
														className="gvh-list-note-input"
														placeholder={L(
															"Comentário curto opcional (ex.: Melhor narrativa, Boss fight épico...)",
															"Optional short comment (e.g., Best narrative, Epic boss fight...)"
														)}
														value={entry.item.note}
														onChange={(e) => handleUpdateItemNote(idx, e.target.value)}
													/>
												</div>

												<div className="gvh-list-edit-controls">
													<button
														type="button"
														className="gvh-list-order-btn"
														disabled={idx === 0}
														onClick={() => handleMoveItem(idx, idx - 1)}
														title={L("Subir posição", "Move up")}
													>
														↑
													</button>
													<button
														type="button"
														className="gvh-list-order-btn"
														disabled={idx === activeEntries.length - 1}
														onClick={() => handleMoveItem(idx, idx + 1)}
														title={L("Descer posição", "Move down")}
													>
														↓
													</button>
													<button
														type="button"
														className="gvh-list-remove-btn"
														onClick={() => handleRemoveItem(idx)}
														title={L("Remover da lista", "Remove from list")}
													>
														<XIcon size={13} />
													</button>
												</div>
											</div>
										);
									})}
								</div>
							)}
						</div>
					</div>
				) : (
					/* DISPLAY MODE OF LIST */
					<div className="gvh-list-display-body">
						{activeEntries.length === 0 ? (
							<div className="gvh-list-empty-box">
								<p>{L("Esta lista ainda não tem jogos.", "This list has no games yet.")}</p>
								<button type="button" className="gvh-add-btn" onClick={handleEnterEdit}>
									<PlusIcon size={14} />
									<span>{L("Adicionar jogos agora", "Add games now")}</span>
								</button>
							</div>
						) : layout === "grid" ? (
							<div className="gvh-list-poster-grid">
								{activeEntries.map((entry, idx) => {
									const g = entry.game;
									const rank = idx + 1;
									const ratingColor = g ? getRatingColor(g.nota) : undefined;
									return (
										<button
											key={`${entry.item.linkTarget}-${idx}`}
											type="button"
											className="gvh-list-poster-card"
											disabled={!g}
											onClick={() => {
												if (g) onOpenGame(g);
											}}
											title={
												g
													? L(`Abrir ${g.title}`, `Open ${g.title}`)
													: L("Nota não encontrada no Vault", "Note not found in Vault")
											}
										>
											<div className="gvh-list-poster-cover">
												{g?.coverUrl ? (
													<img src={g.coverUrl} alt={g.title} loading="lazy" />
												) : (
													<div className="gvh-list-poster-fallback">
														<span>🎮</span>
														<small>{g ? g.title : entry.item.linkTarget}</small>
													</div>
												)}
												{displayRanked && (
													<span className={`gvh-list-poster-rank ${getRankToneClass(rank)}`}>
														#{rank}
													</span>
												)}
												{g && g.nota !== null && (
													<span
														className="gvh-list-poster-score"
														style={{ color: ratingColor }}
													>
														★ {g.nota}
													</span>
												)}
											</div>
											<div className="gvh-list-poster-caption">
												<strong className="gvh-list-poster-title">
													{g ? g.title : entry.item.linkTarget}
												</strong>
												{entry.item.note ? (
													<span className="gvh-list-poster-note">“{entry.item.note}”</span>
												) : g?.releaseYear ? (
													<span className="gvh-list-poster-meta">
														{g.releaseYear}
														{g.tempoJogadoHoras > 0 ? ` · ${formatHours(g.tempoJogadoHoras)}` : ""}
													</span>
												) : null}
											</div>
										</button>
									);
								})}
							</div>
						) : (
							<div className="gvh-list-ranked-rows">
								{activeEntries.map((entry, idx) => {
									const g = entry.game;
									const rank = idx + 1;
									const statusDef = g ? getStatusDef(g.status) : null;
									const ratingColor = g ? getRatingColor(g.nota) : undefined;
									return (
										<button
											key={`${entry.item.linkTarget}-${idx}`}
											type="button"
											className={`gvh-list-editorial-row ${displayRanked ? getRankToneClass(rank) : ""}`}
											disabled={!g}
											onClick={() => {
												if (g) onOpenGame(g);
											}}
										>
											{displayRanked && (
												<div className={`gvh-list-editorial-rank ${getRankToneClass(rank)}`}>
													#{rank}
												</div>
											)}

											<div className="gvh-list-editorial-cover">
												{g?.coverUrl ? (
													<img src={g.coverUrl} alt={g.title} loading="lazy" />
												) : (
													<span>🎮</span>
												)}
											</div>

											<div className="gvh-list-editorial-main">
												<div className="gvh-list-editorial-title-row">
													<strong className="gvh-list-editorial-title">
														{g ? g.title : entry.item.linkTarget}
													</strong>
													{g?.releaseYear && (
														<span className="gvh-list-editorial-year">{g.releaseYear}</span>
													)}
												</div>

												{g && (
													<div className="gvh-list-editorial-meta">
														{g.status && statusDef && (
															<span
																className="gvh-list-editorial-status"
																style={{ color: statusDef.color }}
															>
																<StatusIcon
																	status={g.status}
																	size={11}
																	color={statusDef.color}
																/>
																{getStatusLabel(g.status)}
															</span>
														)}
														{g.plataformas.length > 0 && (
															<span>{g.plataformas.slice(0, 3).join(" · ")}</span>
														)}
														{g.tempoJogadoHoras > 0 && (
															<span>{formatHours(g.tempoJogadoHoras)}</span>
														)}
													</div>
												)}

												{entry.item.note && (
													<div className="gvh-list-editorial-note">
														“{entry.item.note}”
													</div>
												)}
											</div>

											<div className="gvh-list-editorial-right">
												{g && g.nota !== null && (
													<span
														className="gvh-list-editorial-score"
														style={{ color: ratingColor }}
													>
														<StarIcon size={13} /> {g.nota}
													</span>
												)}
												<span className="gvh-list-editorial-arrow" aria-hidden="true">
													→
												</span>
											</div>
										</button>
									);
								})}
							</div>
						)}
					</div>
				)}
			</div>
		);
	}

	// ==================== OVERVIEW / GALLERY OF LISTS ====================
	const existingTitlesLow = new Set(lists.map((l) => l.title.trim().toLowerCase()));
	const availableTemplates = templates.filter(
		(t) => !existingTitlesLow.has(t.title.trim().toLowerCase())
	);

	return (
		<div className="gvh-list-page">
			<div className="gvh-list-overview-head">
				<div>
					<h2 className="gvh-list-overview-title">
						{L("Listas Curadas & Prateleiras", "Curated Lists & Shelves")}
					</h2>
					<p className="gvh-list-overview-sub">
						{lists.length === 0
							? L(
									"Crie rankings pessoais (Top 10, GOTY) e prateleiras temáticas salvas como notas Markdown no seu Vault.",
									"Create personal rankings (Top 10, GOTY) and themed shelves saved as Markdown notes in your Vault."
								)
							: L(
									`${lists.length} ${lists.length === 1 ? "lista salva" : "listas salvas"} em Markdown com [[wikilinks]] no seu Vault.`,
									`${lists.length} ${lists.length === 1 ? "list" : "lists"} saved as Markdown with [[wikilinks]] in your Vault.`
								)}
					</p>
				</div>

				<div className="gvh-list-overview-actions">
					{lists.length > 0 && availableTemplates.length > 0 && (
						<button
							type="button"
							className={`gvh-secondary-btn ${showTemplates ? "is-active" : ""}`}
							onClick={() => setShowTemplates((v) => !v)}
						>
							<SparklesIcon size={13} />
							<span>{L("Modelos prontos", "Starter templates")}</span>
						</button>
					)}
					<button
						type="button"
						className="gvh-add-btn"
						onClick={() => handleStartCreate()}
					>
						<PlusIcon size={14} />
						<span>{L("Nova Lista", "New List")}</span>
					</button>
				</div>
			</div>

			{/* Cards Grid of Existing Lists */}
			{listSummaries.length > 0 && (
				<div className="gvh-list-cards-grid">
					{listSummaries.map(({ list, stats }) => (
						<button
							key={list.filePath}
							type="button"
							className="gvh-list-card"
							onClick={() => onSelectList(list.filePath)}
						>
							<div className="gvh-list-card-mosaic">
								{stats.mosaicCovers.length > 0 ? (
									<div
										className={`gvh-list-mosaic-grid is-count-${Math.min(4, stats.mosaicCovers.length)}`}
									>
										{stats.mosaicCovers.map((url, i) => (
											<img key={i} src={url} alt="" loading="lazy" />
										))}
									</div>
								) : (
									<div className="gvh-list-mosaic-empty">
										<span>{list.icone || "🏆"}</span>
									</div>
								)}
								<div className="gvh-list-card-mosaic-scrim" />
								<div className="gvh-list-card-badges">
									<span className={`gvh-list-mode-badge ${list.ranked ? "is-ranked" : ""}`}>
										{list.ranked ? L("🏆 Ranking", "🏆 Ranking") : L("📚 Prateleira", "📚 Shelf")}
									</span>
									{list.destaque && (
										<span className="gvh-list-featured-badge">
											{L("★ Vitrine", "★ Showcase")}
										</span>
									)}
								</div>
							</div>

							<div className="gvh-list-card-body">
								<div className="gvh-list-card-title-row">
									<span className="gvh-list-card-emoji">{list.icone || "🏆"}</span>
									<strong className="gvh-list-card-title">{list.title}</strong>
								</div>
								{list.descricao && (
									<p className="gvh-list-card-desc">{list.descricao}</p>
								)}
								<div className="gvh-list-card-footer">
									<span>
										<strong>{stats.totalItems}</strong>{" "}
										{stats.totalItems === 1 ? t("common.game") : t("common.games")}
									</span>
									{stats.resolvedCount > 0 && (
										<span>
											{L(
												`${stats.finishedCount}/${stats.resolvedCount} zerados`,
												`${stats.finishedCount}/${stats.resolvedCount} completed`
											)}
										</span>
									)}
									{stats.averageRating !== null && (
										<span style={{ color: getRatingColor(stats.averageRating) }}>
											★ {stats.averageRating}
										</span>
									)}
								</div>
							</div>
						</button>
					))}
				</div>
			)}

			{/* Ready-to-Use Templates (shown automatically when empty, or toggled on) */}
			{(lists.length === 0 || showTemplates) && availableTemplates.length > 0 && (
				<div className="gvh-list-templates-section">
					<div className="gvh-list-templates-head">
						<SparklesIcon size={14} />
						<span>
							{L(
								"COMEÇAR COM UM MODELO PRONTO (1 CLIQUE)",
								"START FROM A TEMPLATE (1 CLICK)"
							)}
						</span>
					</div>
					<div className="gvh-list-templates-grid">
						{availableTemplates.map((tpl) => (
							<button
								key={tpl.id}
								type="button"
								className="gvh-list-template-card"
								onClick={() => handleStartCreate(tpl)}
							>
								<div className="gvh-list-template-top">
									<span className="gvh-list-template-emoji">{tpl.icone}</span>
									<span className={`gvh-list-mode-badge ${tpl.ranked ? "is-ranked" : ""}`}>
										{tpl.ranked ? L("Ranking", "Ranking") : L("Prateleira", "Shelf")}
									</span>
								</div>
								<strong className="gvh-list-template-title">{tpl.title}</strong>
								<span className="gvh-list-template-desc">{tpl.descricao}</span>
							</button>
						))}
					</div>
				</div>
			)}
		</div>
	);
};
