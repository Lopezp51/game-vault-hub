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

	const templates = useMemo(() => getCuratedListTemplates(), []);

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
				return (b.nota ?? -1) - (a.nota ?? -1) || a.title.localeCompare(b.title, "pt-BR");
			})
			.slice(0, 8);
	}, [addQuery, allGames, existingKeysInDraft]);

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
			new Notice("Informe um título para a lista.");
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
			new Notice(`Lista "${saved.title}" salva!`);
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao salvar lista.");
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
			new Notice(`Lista "${title}" movida para a lixeira.`);
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao excluir lista.");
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
		const displayTitle = isEditing ? draft.title || "Nova Lista" : selectedList?.title || "";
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
						<span>Todas as listas</span>
					</button>

					<div className="gvh-list-topbar-actions">
						{!isEditing && selectedList && (
							<>
								<div className="gvh-list-layout-toggle" role="group" aria-label="Formato da lista">
									<button
										type="button"
										className={`gvh-list-layout-btn ${layout === "ranked-rows" ? "is-active" : ""}`}
										onClick={() => setLayout("ranked-rows")}
										title="Visualização editorial detalhada"
									>
										<ListIcon size={13} />
										<span>Detalhada</span>
									</button>
									<button
										type="button"
										className={`gvh-list-layout-btn ${layout === "grid" ? "is-active" : ""}`}
										onClick={() => setLayout("grid")}
										title="Grade de pôsteres"
									>
										<GridIcon size={13} />
										<span>Pôsteres</span>
									</button>
								</div>

								<button
									type="button"
									className="gvh-secondary-btn"
									onClick={() => onOpenListInLibrary(selectedList.title)}
									title="Abrir estes jogos com os filtros completos na aba Biblioteca"
								>
									<span>Ver na Biblioteca</span>
								</button>

								<button
									type="button"
									className="gvh-secondary-btn"
									onClick={() => onOpenListNote(selectedList.filePath)}
									title="Abrir nota Markdown desta lista no Obsidian"
								>
									<FileTextIcon size={13} />
									<span>Nota .md</span>
								</button>

								<button
									type="button"
									className="gvh-add-btn"
									onClick={handleEnterEdit}
								>
									<EditIcon size={13} />
									<span>Editar lista</span>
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
										<span>{confirmTrash ? "Confirmar exclusão?" : "Excluir lista"}</span>
									</button>
								)}
								<button
									type="button"
									className="gvh-secondary-btn"
									disabled={saving}
									onClick={handleCancelEdit}
								>
									Cancelar
								</button>
								<button
									type="button"
									className="gvh-add-btn"
									disabled={saving}
									onClick={() => void handleSave()}
								>
									<span>{saving ? "Salvando..." : "Salvar lista"}</span>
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
									{displayRanked ? "🏆 Ranking Ordenado" : "📚 Prateleira Curada"}
								</span>
								{displayDestaque && (
									<span className="gvh-list-featured-badge">★ Destaque na Vitrine</span>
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
								<span>{activeStats.totalItems === 1 ? "jogo" : "jogos"}</span>
							</div>
							{activeStats.resolvedCount > 0 && (
								<div className="gvh-list-stat-pill">
									<strong>
										{activeStats.finishedCount}/{activeStats.resolvedCount}
									</strong>
									<span>finalizados ({activeStats.completionPercent}%)</span>
								</div>
							)}
							{activeStats.totalHours > 0 && (
								<div className="gvh-list-stat-pill">
									<ClockIcon size={12} />
									<strong>{activeStats.totalHours.toLocaleString("pt-BR")}h</strong>
								</div>
							)}
							{activeStats.averageRating !== null && (
								<div className="gvh-list-stat-pill">
									<StarIcon size={12} />
									<strong style={{ color: getRatingColor(activeStats.averageRating) }}>
										{activeStats.averageRating}
									</strong>
									<span>média</span>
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
									<span>Título da lista</span>
									<input
										type="text"
										placeholder="Ex.: Top 10 da Vida, GOTY 2026, Clássicos da Infância..."
										value={draft.title}
										onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
									/>
								</label>

								<div className="gvh-list-toggles-box">
									<button
										type="button"
										className={`gvh-list-toggle-chip ${draft.ranked ? "is-active" : ""}`}
										onClick={() => setDraft((p) => ({ ...p, ranked: !p.ranked }))}
										title="Exibe posições numeradas #1, #2, #3 com medalhas de pódio"
									>
										<span>🏆 Lista Rankeada (#1, #2, #3)</span>
									</button>
									<button
										type="button"
										className={`gvh-list-toggle-chip ${draft.destaque ? "is-active" : ""}`}
										onClick={() => setDraft((p) => ({ ...p, destaque: !p.destaque }))}
										title="Mostra esta lista em destaque na aba Vitrine"
									>
										<span>★ Destacar na Vitrine</span>
									</button>
								</div>
							</div>

							<label className="gvh-field">
								<span>Descrição curta (opcional)</span>
								<input
									type="text"
									placeholder="Uma frase sobre o critério ou clima desta lista..."
									value={draft.descricao}
									onChange={(e) => setDraft((p) => ({ ...p, descricao: e.target.value }))}
								/>
							</label>

							<div className="gvh-field">
								<span>Ícone da lista</span>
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
									placeholder="Buscar jogo na sua coleção para adicionar à lista..."
									value={addQuery}
									onChange={(e) => setAddQuery(e.target.value)}
								/>
								{addQuery && (
									<button
										type="button"
										className="gvh-list-clear-search"
										onClick={() => setAddQuery("")}
										aria-label="Limpar busca"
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
												<PlusIcon size={13} /> Adicionar
											</span>
										</button>
									))}
								</div>
							)}

							{addQuery.trim().length > 0 && addCandidates.length === 0 && (
								<div className="gvh-list-adder-empty">
									Nenhum outro jogo correspondente encontrado na biblioteca.
								</div>
							)}
						</div>

						{/* Reorderable Items List */}
						<div className="gvh-list-edit-items">
							<div className="gvh-list-edit-items-head">
								<span>
									JOGOS NA LISTA ({draft.items.length})
								</span>
								<span className="gvh-list-edit-hint">
									Arraste pela alça ⋮⋮ ou use ↑ / ↓ para reordenar
								</span>
							</div>

							{activeEntries.length === 0 ? (
								<div className="gvh-list-empty-box">
									Nenhum jogo adicionado ainda. Use o campo de busca acima para montar sua lista!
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
												<span className="gvh-list-drag-handle" title="Arrastar para reordenar">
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
															<span className="gvh-list-missing-tag">Nota não encontrada</span>
														)}
													</div>
													<input
														type="text"
														className="gvh-list-note-input"
														placeholder="Comentário curto opcional (ex.: Melhor narrativa, Boss fight épico...)"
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
														title="Subir posição"
													>
														↑
													</button>
													<button
														type="button"
														className="gvh-list-order-btn"
														disabled={idx === activeEntries.length - 1}
														onClick={() => handleMoveItem(idx, idx + 1)}
														title="Descer posição"
													>
														↓
													</button>
													<button
														type="button"
														className="gvh-list-remove-btn"
														onClick={() => handleRemoveItem(idx)}
														title="Remover da lista"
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
								<p>Esta lista ainda não tem jogos.</p>
								<button type="button" className="gvh-add-btn" onClick={handleEnterEdit}>
									<PlusIcon size={14} />
									<span>Adicionar jogos agora</span>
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
											title={g ? `Abrir ${g.title}` : "Nota não encontrada no Vault"}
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
														{g.tempoJogadoHoras > 0 ? ` · ${g.tempoJogadoHoras}h` : ""}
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
																{statusDef.label}
															</span>
														)}
														{g.plataformas.length > 0 && (
															<span>{g.plataformas.slice(0, 3).join(" · ")}</span>
														)}
														{g.tempoJogadoHoras > 0 && <span>{g.tempoJogadoHoras}h</span>}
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
					<h2 className="gvh-list-overview-title">Listas Curadas &amp; Prateleiras</h2>
					<p className="gvh-list-overview-sub">
						{lists.length === 0
							? "Crie rankings pessoais (Top 10, GOTY) e prateleiras temáticas salvas como notas Markdown no seu Vault."
							: `${lists.length} ${lists.length === 1 ? "lista salva" : "listas salvas"} em Markdown com [[wikilinks]] no seu Vault.`}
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
							<span>Modelos prontos</span>
						</button>
					)}
					<button
						type="button"
						className="gvh-add-btn"
						onClick={() => handleStartCreate()}
					>
						<PlusIcon size={14} />
						<span>Nova Lista</span>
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
										{list.ranked ? "🏆 Ranking" : "📚 Prateleira"}
									</span>
									{list.destaque && (
										<span className="gvh-list-featured-badge">★ Vitrine</span>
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
										{stats.totalItems === 1 ? "jogo" : "jogos"}
									</span>
									{stats.resolvedCount > 0 && (
										<span>
											{stats.finishedCount}/{stats.resolvedCount} zerados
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
						<span>COMEÇAR COM UM MODELO PRONTO (1 CLIQUE)</span>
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
										{tpl.ranked ? "Ranking" : "Prateleira"}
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
