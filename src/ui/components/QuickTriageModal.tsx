import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Notice } from "obsidian";
import type { GameEditableFields, GameRecord } from "../../types/game";
import {
	GAME_STATUSES,
	MEDIA_FORMATS,
	getFamilyDef,
	getRatingColor,
	getStatusDef,
} from "../../data/consoles";
import {
	buildPlatformPatch,
	buildTriageQueue,
	computeBulkUpdatePlan,
	computeTopQuickConsoles,
	computeTriagePresetCounts,
	createEmptyBulkDraft,
	getSelectableConsoleFamilies,
	hasBulkDraftChanges,
	type BulkEditDraft,
	type TriageMode,
	type TriagePresetId,
	type TriageUndoEntry,
} from "../../data/quickTriage";
import { useI18n } from "../../i18n/react";
import {
	CheckCircleIcon,
	CheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ConsoleFamilyIcon,
	EditIcon,
	HeartIcon,
	ListChecksIcon,
	RotateCcwIcon,
	SearchIcon,
	StarIcon,
	StatusIcon,
	XIcon,
	ZapIcon,
} from "../icons/ConsoleIcons";
import { PlatinumRibbon } from "./PlatinumRibbon";

interface QuickTriageModalProps {
	allGames: GameRecord[];
	filteredGames: GameRecord[];
	initialPreset?: TriagePresetId;
	onClose: () => void;
	onSaveGame: (filePath: string, fields: Partial<GameEditableFields>) => Promise<void>;
	onBatchSaveGames: (
		updates: Array<{ filePath: string; fields: Partial<GameEditableFields> }>
	) => Promise<void>;
	onOpenFullModal: (game: GameRecord) => void;
}

const QUICK_RATINGS = [1, 2, 3, 4, 5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10];

export const QuickTriageModal: React.FC<QuickTriageModalProps> = ({
	allGames,
	filteredGames,
	initialPreset = "unassigned",
	onClose,
	onSaveGame,
	onBatchSaveGames,
	onOpenFullModal,
}) => {
	const { L, t, getStatusLabel, getMediaLabel, getFamilyLabel } = useI18n();
	const [preset, setPreset] = useState<TriagePresetId>(initialPreset);
	const [mode, setMode] = useState<TriageMode>("flashcard");
	const [search, setSearch] = useState("");
	const [cursorIndex, setCursorIndex] = useState(0);
	const [skippedPaths, setSkippedPaths] = useState<Set<string>>(() => new Set());
	const [autoAdvance, setAutoAdvance] = useState(true);
	const [showAllConsoles, setShowAllConsoles] = useState(false);

	// Flashcard local staging (for multi-console selection when autoAdvance is off or Shift held)
	const [stagedPlatforms, setStagedPlatforms] = useState<string[]>([]);
	const [busy, setBusy] = useState(false);
	const [busyText, setBusyText] = useState("");

	// Session metrics + Undo stack
	const [savedCount, setSavedCount] = useState(0);
	const [undoStack, setUndoStack] = useState<TriageUndoEntry[]>([]);

	// Bulk mode state
	const [selectedPaths, setSelectedPaths] = useState<Set<string>>(() => new Set());
	const [lastClickedIdx, setLastClickedIdx] = useState<number | null>(null);
	const [bulkDraft, setBulkDraft] = useState<BulkEditDraft>(() => createEmptyBulkDraft());
	const [showAllBulkConsoles, setShowAllBulkConsoles] = useState(false);

	const presetCounts = useMemo(
		() => computeTriagePresetCounts(allGames, filteredGames),
		[allGames, filteredGames]
	);

	const queue = useMemo(
		() => buildTriageQueue(allGames, filteredGames, preset, search, skippedPaths),
		[allGames, filteredGames, preset, search, skippedPaths]
	);

	const topConsoles = useMemo(() => computeTopQuickConsoles(allGames, 9), [allGames]);
	const allConsoleFamilies = useMemo(() => getSelectableConsoleFamilies(), []);

	const safeIndex = queue.length === 0 ? 0 : Math.min(cursorIndex, queue.length - 1);
	const currentGame = queue[safeIndex] ?? null;

	// Sync staged platforms when active flashcard changes
	useEffect(() => {
		if (currentGame) {
			setStagedPlatforms([...currentGame.plataformas]);
		} else {
			setStagedPlatforms([]);
		}
	}, [currentGame?.filePath, currentGame?.plataformas.join("|")]);

	// Keep bulk selection pruned to items currently in the visible queue
	useEffect(() => {
		const validPaths = new Set(queue.map((g) => g.filePath));
		setSelectedPaths((prev) => {
			if (prev.size === 0) return prev;
			let changed = false;
			const next = new Set<string>();
			for (const p of prev) {
				if (validPaths.has(p)) next.add(p);
				else changed = true;
			}
			return changed ? next : prev;
		});
	}, [queue]);

	const handleChangePreset = (nextPreset: TriagePresetId) => {
		setPreset(nextPreset);
		setCursorIndex(0);
		setSkippedPaths(new Set());
		setSelectedPaths(new Set());
		setLastClickedIdx(null);
	};

	const pushUndo = (label: string, items: TriageUndoEntry["items"]) => {
		if (items.length === 0) return;
		const entry: TriageUndoEntry = {
			id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
			label,
			items,
		};
		setUndoStack((prev) => [entry, ...prev].slice(0, 30));
	};

	const willLeaveActivePreset = (
		game: GameRecord,
		patch: Partial<GameEditableFields>
	): boolean => {
		const nextPlatforms = patch.plataformas ?? game.plataformas;
		const nextNota = patch.nota !== undefined ? patch.nota : game.nota;
		const nextStatus = patch.status !== undefined ? patch.status : game.status;
		if (preset === "unassigned") return nextPlatforms.length > 0;
		if (preset === "missing-rating") return nextNota !== null;
		if (preset === "missing-status") return Boolean(nextStatus.trim());
		return false;
	};

	const applyFlashcardPatch = useCallback(
		async (
			game: GameRecord,
			patch: Partial<GameEditableFields>,
			labelSuffix: string,
			shouldAdvance: boolean
		) => {
			if (busy) return;
			const before: Partial<GameEditableFields> = {};
			if (patch.plataformas !== undefined) before.plataformas = [...game.plataformas];
			if (patch.status !== undefined) before.status = game.status;
			if (patch.nota !== undefined) before.nota = game.nota;
			if (patch.midiaJogo !== undefined) before.midiaJogo = game.midiaJogo;
			if (patch.favorito !== undefined) before.favorito = game.favorito;
			if (patch.platinado !== undefined) before.platinado = game.platinado;

			setBusy(true);
			setBusyText(L(`Salvando ${game.title}...`, `Saving ${game.title}...`));
			try {
				await onSaveGame(game.filePath, patch);
				pushUndo(`${game.title} → ${labelSuffix}`, [{ filePath: game.filePath, before }]);
				setSavedCount((c) => c + 1);

				const leavesQueue = willLeaveActivePreset(game, patch);
				if (shouldAdvance && !leavesQueue && queue.length > 1) {
					setCursorIndex((idx) => (idx + 1) % queue.length);
				}
			} catch (err) {
				new Notice(
					err instanceof Error
						? err.message
						: L("Erro ao salvar alterações.", "Failed to save changes.")
				);
			} finally {
				setBusy(false);
				setBusyText("");
			}
		},
		[busy, onSaveGame, preset, queue.length, L]
	);

	const handleFlashcardConsoleClick = useCallback(
		(consoleName: string, shiftHeld = false) => {
			if (!currentGame || busy) return;
			const shouldStageOnly = !autoAdvance || shiftHeld;

			if (shouldStageOnly) {
				setStagedPlatforms((prev) =>
					prev.includes(consoleName)
						? prev.filter((p) => p !== consoleName)
						: buildPlatformPatch(prev, [consoleName], "add")
				);
				return;
			}

			const nextPlatforms = buildPlatformPatch(stagedPlatforms, [consoleName], "add");
			setStagedPlatforms(nextPlatforms);
			void applyFlashcardPatch(
				currentGame,
				{ plataformas: nextPlatforms },
				nextPlatforms.join(" + "),
				true
			);
		},
		[currentGame, busy, autoAdvance, stagedPlatforms, applyFlashcardPatch]
	);

	const hasStagedPlatformDiff = useMemo(() => {
		if (!currentGame) return false;
		if (stagedPlatforms.length !== currentGame.plataformas.length) return true;
		return stagedPlatforms.some((p, i) => p !== currentGame.plataformas[i]);
	}, [currentGame, stagedPlatforms]);

	const handleSaveStagedPlatforms = useCallback(() => {
		if (!currentGame || busy || !hasStagedPlatformDiff) return;
		void applyFlashcardPatch(
			currentGame,
			{ plataformas: stagedPlatforms },
			stagedPlatforms.length > 0 ? stagedPlatforms.join(" + ") : t("common.noPlatform"),
			true
		);
	}, [currentGame, busy, hasStagedPlatformDiff, stagedPlatforms, applyFlashcardPatch, t]);

	const handleSkipCurrent = useCallback(() => {
		if (!currentGame || queue.length <= 1) return;
		setSkippedPaths((prev) => {
			const next = new Set(prev);
			next.add(currentGame.filePath);
			return next;
		});
		if (preset === "current-filter") {
			setCursorIndex((idx) => (idx + 1) % queue.length);
		}
	}, [currentGame, queue.length, preset]);

	const handleUndo = useCallback(async () => {
		if (busy || undoStack.length === 0) return;
		const [latest, ...rest] = undoStack;
		setBusy(true);
		setBusyText(L(`Desfazendo: ${latest.label}...`, `Undoing: ${latest.label}...`));
		try {
			await onBatchSaveGames(
				latest.items.map((item) => ({
					filePath: item.filePath,
					fields: item.before,
				}))
			);
			setUndoStack(rest);
			setSavedCount((c) => Math.max(0, c - latest.items.length));
			new Notice(L(`Desfeito: ${latest.label}`, `Undone: ${latest.label}`));
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao desfazer última ação.", "Failed to undo last action.")
			);
		} finally {
			setBusy(false);
			setBusyText("");
		}
	}, [busy, undoStack, onBatchSaveGames, L]);

	// Keyboard shortcuts (Esc, Ctrl+Z, 1-9, Arrows, Enter)
	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			const target = e.target as HTMLElement | null;
			const isTyping =
				target &&
				(target.tagName === "INPUT" ||
					target.tagName === "TEXTAREA" ||
					target.tagName === "SELECT" ||
					target.isContentEditable);

			if (e.key === "Escape") {
				e.preventDefault();
				onClose();
				return;
			}

			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !isTyping) {
				if (undoStack.length > 0) {
					e.preventDefault();
					void handleUndo();
				}
				return;
			}

			if (isTyping || mode !== "flashcard" || !currentGame || busy) return;

			if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
				const idx = Number(e.key) - 1;
				const consoleName = topConsoles[idx];
				if (consoleName) {
					e.preventDefault();
					handleFlashcardConsoleClick(consoleName, e.shiftKey);
				}
				return;
			}

			if (e.key === "ArrowRight") {
				e.preventDefault();
				handleSkipCurrent();
			} else if (e.key === "ArrowLeft" && queue.length > 1) {
				e.preventDefault();
				setCursorIndex((idx) => (idx - 1 + queue.length) % queue.length);
			} else if (e.key === "Enter" && hasStagedPlatformDiff) {
				e.preventDefault();
				handleSaveStagedPlatforms();
			}
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [
		onClose,
		undoStack.length,
		handleUndo,
		mode,
		currentGame,
		busy,
		topConsoles,
		handleFlashcardConsoleClick,
		handleSkipCurrent,
		queue.length,
		hasStagedPlatformDiff,
		handleSaveStagedPlatforms,
	]);

	// Bulk selection handlers (including Shift+Click range selection)
	const handleToggleBulkRow = (index: number, filePath: string, shiftKey: boolean) => {
		setSelectedPaths((prev) => {
			const next = new Set(prev);
			if (shiftKey && lastClickedIdx !== null) {
				const start = Math.min(lastClickedIdx, index);
				const end = Math.max(lastClickedIdx, index);
				const shouldSelect = !prev.has(filePath);
				for (let i = start; i <= end; i += 1) {
					const g = queue[i];
					if (!g) continue;
					if (shouldSelect) next.add(g.filePath);
					else next.delete(g.filePath);
				}
			} else {
				if (next.has(filePath)) next.delete(filePath);
				else next.add(filePath);
			}
			return next;
		});
		setLastClickedIdx(index);
	};

	const selectedGames = useMemo(
		() => queue.filter((g) => selectedPaths.has(g.filePath)),
		[queue, selectedPaths]
	);

	const bulkPlan = useMemo(
		() => computeBulkUpdatePlan(selectedGames, bulkDraft),
		[selectedGames, bulkDraft]
	);

	const formatBulkSummary = useCallback(
		(draft: BulkEditDraft, count: number): string => {
			const parts: string[] = [];
			if (draft.platforms.length > 0) {
				parts.push(draft.platforms.join(" + "));
			}
			if (draft.status !== null) {
				parts.push(draft.status ? getStatusLabel(draft.status) : t("common.noStatus"));
			}
			if (draft.nota !== null) {
				parts.push(
					draft.nota === "" ? L("Limpar nota", "Clear rating") : `★ ${draft.nota}`
				);
			}
			if (draft.midiaJogo !== null) {
				parts.push(
					draft.midiaJogo
						? L(`Mídia ${getMediaLabel(draft.midiaJogo)}`, `${getMediaLabel(draft.midiaJogo)} media`)
						: L("Sem mídia", "No media")
				);
			}
			if (draft.favorito !== null) {
				parts.push(
					draft.favorito ? t("common.favorite") : L("Remover favorito", "Remove favorite")
				);
			}
			if (draft.platinado !== null) {
				parts.push(
					draft.platinado ? t("common.platinumed") : L("Remover platina", "Remove platinum")
				);
			}
			const target =
				count === 1
					? L("1 jogo", "1 game")
					: L(`${count} jogos`, `${count} games`);
			return `${target} → ${parts.join(" · ")}`;
		},
		[L, t, getStatusLabel, getMediaLabel]
	);

	const handleApplyBulk = async () => {
		if (busy || bulkPlan.length === 0) return;
		const summary = formatBulkSummary(bulkDraft, bulkPlan.length);
		setBusy(true);
		setBusyText(
			L(`Aplicando em ${bulkPlan.length} jogos...`, `Applying to ${bulkPlan.length} games...`)
		);
		try {
			await onBatchSaveGames(
				bulkPlan.map((p) => ({
					filePath: p.filePath,
					fields: p.after,
				}))
			);
			pushUndo(
				summary,
				bulkPlan.map((p) => ({ filePath: p.filePath, before: p.before }))
			);
			setSavedCount((c) => c + bulkPlan.length);
			setSelectedPaths(new Set());
			setLastClickedIdx(null);
			setBulkDraft(createEmptyBulkDraft());
			new Notice(L(`Atualizado em lote: ${summary}`, `Batch updated: ${summary}`));
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao aplicar alterações em lote.", "Failed to apply batch changes.")
			);
		} finally {
			setBusy(false);
			setBusyText("");
		}
	};

	const toggleBulkConsole = (consoleName: string) => {
		setBulkDraft((prev) => ({
			...prev,
			platforms: prev.platforms.includes(consoleName)
				? prev.platforms.filter((p) => p !== consoleName)
				: [...prev.platforms, consoleName],
		}));
	};

	const latestUndo = undoStack[0] ?? null;
	const currentFamily = currentGame
		? getFamilyDef(currentGame.consoleFamilies[0] ?? "unassigned")
		: null;

	return (
		<div className="gvh-modal-backdrop" onClick={onClose}>
			<div
				className="gvh-modal gvh-triage-modal"
				onClick={(e) => e.stopPropagation()}
				role="dialog"
				aria-modal="true"
				aria-label={L("Triagem Rápida e Edição em Lote", "Quick Triage & Batch Edit")}
			>
				{/* ==================== HEADER ==================== */}
				<div className="gvh-triage-header">
					<div className="gvh-triage-title-row">
						<div className="gvh-triage-title-group">
							<span className="gvh-triage-title-icon">
								<ListChecksIcon size={17} />
							</span>
							<div>
								<h2 className="gvh-triage-title">
									{L("Triagem Rápida & Edição em Lote", "Quick Triage & Batch Edit")}
								</h2>
								<span className="gvh-triage-subtitle">
									{savedCount > 0
										? L(
												`${savedCount} ${savedCount === 1 ? "jogo salvo" : "jogos salvos"} nesta sessão · `,
												`${savedCount} ${savedCount === 1 ? "game saved" : "games saved"} this session · `
											)
										: ""}
									{L(
										`${queue.length} ${queue.length === 1 ? "jogo na fila" : "jogos na fila"}`,
										`${queue.length} ${queue.length === 1 ? "game in queue" : "games in queue"}`
									)}
								</span>
							</div>
						</div>

						<div className="gvh-triage-header-right">
							<div className="gvh-triage-mode-switch" role="tablist">
								<button
									type="button"
									role="tab"
									aria-selected={mode === "flashcard"}
									className={`gvh-triage-mode-btn ${mode === "flashcard" ? "is-active" : ""}`}
									onClick={() => setMode("flashcard")}
								>
									<ZapIcon size={13} />
									<span>{L("Fila Rápida", "Quick Queue")}</span>
								</button>
								<button
									type="button"
									role="tab"
									aria-selected={mode === "bulk"}
									className={`gvh-triage-mode-btn ${mode === "bulk" ? "is-active" : ""}`}
									onClick={() => setMode("bulk")}
								>
									<ListChecksIcon size={13} />
									<span>{L("Seleção em Lote", "Batch Selection")}</span>
								</button>
							</div>

							<button
								type="button"
								className="gvh-modal-close is-static"
								onClick={onClose}
								aria-label={t("common.close")}
								title={L("Fechar (Esc)", "Close (Esc)")}
							>
								<XIcon size={16} />
							</button>
						</div>
					</div>

					<div className="gvh-triage-presets-row">
						<div className="gvh-triage-preset-pills">
							{(
								[
									["unassigned", t("common.noPlatform"), presetCounts.unassigned],
									["missing-rating", t("common.noRating"), presetCounts.missingRating],
									["missing-status", t("common.noStatus"), presetCounts.missingStatus],
									["current-filter", L("Filtro Atual", "Current Filter"), presetCounts.currentFilter],
								] as Array<[TriagePresetId, string, number]>
							).map(([id, label, count]) => (
								<button
									key={id}
									type="button"
									className={`gvh-triage-preset-btn ${preset === id ? "is-active" : ""}`}
									onClick={() => handleChangePreset(id)}
								>
									<span>{label}</span>
									<span className="gvh-triage-preset-count">{count}</span>
								</button>
							))}
						</div>

						<div className="gvh-triage-search-box">
							<SearchIcon size={13} />
							<input
								type="text"
								placeholder={L(
									"Filtrar fila por título, ano, estúdio...",
									"Filter queue by title, year, studio..."
								)}
								value={search}
								onChange={(e) => {
									setSearch(e.target.value);
									setCursorIndex(0);
								}}
							/>
							{search && (
								<button
									type="button"
									className="gvh-triage-search-clear"
									onClick={() => setSearch("")}
									aria-label={L("Limpar busca", "Clear search")}
								>
									<XIcon size={12} />
								</button>
							)}
						</div>
					</div>
				</div>

				{/* ==================== BODY ==================== */}
				<div className="gvh-triage-body">
					{queue.length === 0 ? (
						<div className="gvh-triage-empty">
							<span className="gvh-triage-empty-icon">
								<CheckCircleIcon size={40} />
							</span>
							<h3>
								{search
									? L("Nenhum jogo encontrado nessa busca", "No games found for this search")
									: L("Fila zerada! Tudo em dia por aqui", "Queue cleared! All caught up")}
							</h3>
							<p>
								{search
									? L(
											"Limpe o filtro de texto ou troque de fila no topo para continuar.",
											"Clear the text filter or switch queues at the top to continue."
										)
									: L(
											"Todos os jogos desta fila já foram classificados. Você pode escolher outra fila acima ou fechar a janela.",
											"All games in this queue have been triaged. Pick another queue above or close this window."
										)}
							</p>
							{search && (
								<button
									type="button"
									className="gvh-secondary-btn"
									onClick={() => setSearch("")}
								>
									{L("Limpar busca", "Clear search")}
								</button>
							)}
						</div>
					) : mode === "flashcard" && currentGame ? (
						/* ==================== FLASHCARD MODE ==================== */
						<div className="gvh-triage-flash-layout">
							{/* Left: Game Spotlight Card */}
							<div className="gvh-triage-card-col">
								<div className="gvh-triage-progress-row">
									<span className="gvh-triage-counter-pill">
										{L(`${safeIndex + 1} de ${queue.length}`, `${safeIndex + 1} of ${queue.length}`)}
									</span>
									<div className="gvh-triage-nav-btns">
										<button
											type="button"
											className="gvh-quick-btn"
											disabled={queue.length <= 1 || busy}
											onClick={() =>
												setCursorIndex((idx) => (idx - 1 + queue.length) % queue.length)
											}
											title={`${t("common.previous")} (←)`}
										>
											<ChevronLeftIcon size={13} /> {t("common.previous")}
										</button>
										<button
											type="button"
											className="gvh-quick-btn"
											disabled={queue.length <= 1 || busy}
											onClick={handleSkipCurrent}
											title={L("Mover para o final da fila (→)", "Move to end of queue (→)")}
										>
											{L("Pular", "Skip")} <ChevronRightIcon size={13} />
										</button>
									</div>
								</div>

								<div className="gvh-triage-poster-box">
									{currentGame.coverUrl ? (
										<img src={currentGame.coverUrl} alt={currentGame.title} />
									) : (
										<div
											className="gvh-triage-poster-fallback"
											style={
												{
													"--gvh-triage-fam": currentFamily?.color ?? "#6b7280",
												} as React.CSSProperties
											}
										>
											<ConsoleFamilyIcon
												family={currentFamily?.id ?? "unassigned"}
												size={44}
											/>
											<span>{t("common.noCover")}</span>
										</div>
									)}
								</div>

								<div className="gvh-triage-game-meta">
									<h3 className="gvh-triage-game-title" title={currentGame.title}>
										{currentGame.title}
									</h3>
									<div className="gvh-triage-game-sub">
										{currentGame.releaseYear && <span>{currentGame.releaseYear}</span>}
										{currentGame.dev.length > 0 && (
											<span>{currentGame.dev.slice(0, 2).join(", ")}</span>
										)}
										{currentGame.tempoJogadoHoras > 0 && (
											<span>
												{L(
													`${currentGame.tempoJogadoHoras}h jogadas`,
													`${currentGame.tempoJogadoHoras}h played`
												)}
											</span>
										)}
									</div>

									<div className="gvh-triage-current-pills">
										{stagedPlatforms.length > 0 ? (
											stagedPlatforms.map((p) => (
												<span key={p} className="gvh-triage-tag is-plat">
													{p}
												</span>
											))
										) : (
											<span className="gvh-triage-tag is-warn">{t("common.noPlatform")}</span>
										)}
										{currentGame.status && (
											<span
												className="gvh-triage-tag"
												style={{ color: getStatusDef(currentGame.status).color }}
											>
												<StatusIcon
													status={currentGame.status}
													size={11}
													color={getStatusDef(currentGame.status).color}
												/>
												{getStatusLabel(currentGame.status)}
											</span>
										)}
										{currentGame.nota !== null && (
											<span
												className="gvh-triage-tag"
												style={{ color: getRatingColor(currentGame.nota) }}
											>
												★ {currentGame.nota}
											</span>
										)}
									</div>

									<button
										type="button"
										className="gvh-secondary-btn gvh-triage-open-full-btn"
										onClick={() => onOpenFullModal(currentGame)}
									>
										<EditIcon size={13} />
										<span>{L("Abrir ficha completa", "Open full details")}</span>
									</button>
								</div>
							</div>

							{/* Right: 1-Click Action Deck */}
							<div className="gvh-triage-deck-col">
								{/* 1. Consoles Favoritos */}
								<div className="gvh-triage-deck-panel">
									<div className="gvh-triage-deck-head">
										<div>
											<span className="gvh-panel-label">
												{L("PLATAFORMAS / CONSOLES RÁPIDOS", "QUICK PLATFORMS / CONSOLES")}
											</span>
											<span className="gvh-triage-deck-hint">
												{autoAdvance
													? L(
															"1 clique (ou tecla 1–9) salva e avança · Shift+Clique combina múltiplos",
															"1 click (or keys 1–9) saves & advances · Shift+Click combines multiple"
														)
													: L(
															"Modo multi-console: marque os consoles e clique em Salvar & Próximo",
															"Multi-console mode: select consoles and click Save & Next"
														)}
											</span>
										</div>

										<label className="gvh-triage-auto-toggle">
											<input
												type="checkbox"
												checked={autoAdvance}
												onChange={(e) => setAutoAdvance(e.target.checked)}
											/>
											<span>{L("Auto-avançar", "Auto-advance")}</span>
										</label>
									</div>

									<div className="gvh-triage-console-grid">
										{topConsoles.map((consoleName, idx) => {
											const active = stagedPlatforms.includes(consoleName);
											return (
												<button
													key={consoleName}
													type="button"
													disabled={busy}
													className={`gvh-triage-console-btn ${active ? "is-active" : ""}`}
													onClick={(e) =>
														handleFlashcardConsoleClick(consoleName, e.shiftKey)
													}
													title={L(
														`Atalho: tecla ${idx + 1} (Shift+${idx + 1} para combinar)`,
														`Shortcut: key ${idx + 1} (Shift+${idx + 1} to combine)`
													)}
												>
													<kbd className="gvh-triage-kbd">{idx + 1}</kbd>
													<span className="gvh-triage-console-name">
														{consoleName}
													</span>
													{active && <CheckIcon size={12} />}
												</button>
											);
										})}
									</div>

									<div className="gvh-triage-more-row">
										<button
											type="button"
											className="gvh-quick-btn"
											onClick={() => setShowAllConsoles((v) => !v)}
										>
											{showAllConsoles
												? L("Ocultar todos os consoles", "Hide all consoles")
												: L("+ Todos os consoles por família", "+ All consoles by family")}
										</button>

										{hasStagedPlatformDiff && (
											<button
												type="button"
												className="gvh-add-btn gvh-triage-commit-btn"
												disabled={busy}
												onClick={handleSaveStagedPlatforms}
											>
												<CheckIcon size={13} />
												<span>
													{L(
														"Salvar consoles & Próximo (Enter)",
														"Save consoles & Next (Enter)"
													)}
												</span>
											</button>
										)}
									</div>

									{showAllConsoles && (
										<div className="gvh-triage-all-consoles">
											{allConsoleFamilies.map((fam) => (
												<div key={fam.id} className="gvh-triage-fam-group">
													<span
														className="gvh-triage-fam-label"
														style={{ color: fam.color }}
													>
														<ConsoleFamilyIcon family={fam.id} size={12} />
														{getFamilyLabel(fam.id)}
													</span>
													<div className="gvh-triage-fam-chips">
														{fam.consoles.map((c) => {
															const active = stagedPlatforms.includes(c);
															return (
																<button
																	key={c}
																	type="button"
																	disabled={busy}
																	className={`gvh-chip ${active ? "is-active" : ""}`}
																	onClick={(e) =>
																		handleFlashcardConsoleClick(c, e.shiftKey)
																	}
																>
																	{c}
																</button>
															);
														})}
													</div>
												</div>
											))}
										</div>
									)}
								</div>

								{/* 2. Quick Status, Rating, Media, Fav/Plat */}
								<div className="gvh-triage-deck-panel">
									<div className="gvh-triage-deck-head">
										<span className="gvh-panel-label">
											{L(
												"AJUSTES RÁPIDOS OPCIONAIS (SALVA NA HORA)",
												"OPTIONAL QUICK ADJUSTMENTS (SAVES INSTANTLY)"
											)}
										</span>
									</div>

									<div className="gvh-triage-quick-block">
										<span className="gvh-triage-quick-label">Status</span>
										<div className="gvh-chip-group">
											{GAME_STATUSES.map((st) => {
												const active = currentGame.status === st.value;
												return (
													<button
														key={st.value}
														type="button"
														disabled={busy}
														className={`gvh-chip ${active ? "is-active" : ""}`}
														onClick={() => {
															const nextStatus = active ? "" : st.value;
															void applyFlashcardPatch(
																currentGame,
																{ status: nextStatus },
																nextStatus ? getStatusLabel(nextStatus) : t("common.noStatus"),
																autoAdvance && preset === "missing-status"
															);
														}}
													>
														<StatusIcon
															status={st.value}
															size={11}
															color={st.color}
														/>
														<span>{getStatusLabel(st.value)}</span>
													</button>
												);
											})}
										</div>
									</div>

									<div className="gvh-triage-quick-block">
										<span className="gvh-triage-quick-label">{L("Nota", "Rating")}</span>
										<div className="gvh-chip-group">
											{QUICK_RATINGS.map((r) => {
												const active = currentGame.nota === r;
												return (
													<button
														key={r}
														type="button"
														disabled={busy}
														className={`gvh-chip ${active ? "is-active" : ""}`}
														onClick={() => {
															const nextNota = active ? null : r;
															void applyFlashcardPatch(
																currentGame,
																{ nota: nextNota },
																nextNota === null ? t("common.noRating") : `★ ${nextNota}`,
																autoAdvance && preset === "missing-rating"
															);
														}}
													>
														<StarIcon size={10} /> {r}
													</button>
												);
											})}
										</div>
									</div>

									<div className="gvh-triage-quick-inline">
										<div className="gvh-triage-quick-block">
											<span className="gvh-triage-quick-label">{L("Mídia", "Media")}</span>
											<div className="gvh-chip-group">
												{MEDIA_FORMATS.map((mf) => {
													const active = currentGame.midiaJogo === mf;
													return (
														<button
															key={mf}
															type="button"
															disabled={busy}
															className={`gvh-chip ${active ? "is-active" : ""}`}
															onClick={() =>
																void applyFlashcardPatch(
																	currentGame,
																	{ midiaJogo: active ? "" : mf },
																	active
																		? L("Sem mídia", "No media")
																		: L(`Mídia ${getMediaLabel(mf)}`, `${getMediaLabel(mf)} media`),
																	false
																)
															}
														>
															{getMediaLabel(mf)}
														</button>
													);
												})}
											</div>
										</div>

										<div className="gvh-triage-quick-block">
											<span className="gvh-triage-quick-label">{L("Destaques", "Highlights")}</span>
											<div className="gvh-chip-group">
												<button
													type="button"
													disabled={busy}
													className={`gvh-chip ${currentGame.favorito ? "is-active" : ""}`}
													onClick={() =>
														void applyFlashcardPatch(
															currentGame,
															{ favorito: !currentGame.favorito },
															!currentGame.favorito
																? t("common.favorite")
																: L("Remover favorito", "Remove favorite"),
															false
														)
													}
												>
													<HeartIcon size={11} filled={currentGame.favorito} />{" "}
													{t("common.favorite")}
												</button>
												<button
													type="button"
													disabled={busy}
													className={`gvh-chip ${currentGame.platinado ? "is-active" : ""}`}
													onClick={() =>
														void applyFlashcardPatch(
															currentGame,
															{ platinado: !currentGame.platinado },
															!currentGame.platinado
																? t("common.platinumed")
																: L("Remover platina", "Remove platinum"),
															false
														)
													}
												>
													<PlatinumRibbon
														size={14}
														muted={!currentGame.platinado}
													/>{" "}
													{t("common.platinumed")}
												</button>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					) : (
						/* ==================== BULK SELECTION MODE ==================== */
						<div className="gvh-triage-bulk-layout">
							<div className="gvh-triage-bulk-toolbar">
								<div className="gvh-triage-bulk-sel-actions">
									<button
										type="button"
										className="gvh-quick-btn"
										onClick={() =>
											setSelectedPaths(new Set(queue.map((g) => g.filePath)))
										}
									>
										{L(`Selecionar todos (${queue.length})`, `Select all (${queue.length})`)}
									</button>
									{selectedPaths.size > 0 && (
										<button
											type="button"
											className="gvh-quick-btn"
											onClick={() => {
												setSelectedPaths(new Set());
												setLastClickedIdx(null);
											}}
										>
											{L("Limpar seleção", "Clear selection")}
										</button>
									)}
									<span className="gvh-triage-bulk-hint">
										{L("Dica: use", "Tip: use")}{" "}
										<strong>{L("Shift + Clique", "Shift + Click")}</strong>{" "}
										{L("para marcar um intervalo", "to select a range")}
									</span>
								</div>
								<span className="gvh-triage-counter-pill">
									{L(
										`${selectedPaths.size} selecionado${selectedPaths.size === 1 ? "" : "s"}`,
										`${selectedPaths.size} selected`
									)}
								</span>
							</div>

							<div className="gvh-triage-bulk-list">
								{queue.map((game, idx) => {
									const checked = selectedPaths.has(game.filePath);
									const statusDef = getStatusDef(game.status);
									return (
										<div
											key={game.filePath}
											className={`gvh-triage-bulk-row ${checked ? "is-selected" : ""}`}
											onClick={(e) =>
												handleToggleBulkRow(idx, game.filePath, e.shiftKey)
											}
										>
											<input
												type="checkbox"
												checked={checked}
												onChange={() => {}}
												onClick={(e) => {
													e.stopPropagation();
													handleToggleBulkRow(idx, game.filePath, e.shiftKey);
												}}
												aria-label={L(`Selecionar ${game.title}`, `Select ${game.title}`)}
											/>

											<div className="gvh-triage-bulk-thumb">
												{game.coverUrl ? (
													<img src={game.coverUrl} alt="" loading="lazy" />
												) : (
													<ConsoleFamilyIcon
														family={game.consoleFamilies[0] ?? "unassigned"}
														size={14}
													/>
												)}
											</div>

											<div className="gvh-triage-bulk-main">
												<strong className="gvh-triage-bulk-title">
													{game.title}
												</strong>
												<span className="gvh-triage-bulk-sub">
													{[
														game.releaseYear ? String(game.releaseYear) : game.decade,
														game.dev[0] ?? "",
													]
														.filter(Boolean)
														.join(" · ")}
												</span>
											</div>

											<div className="gvh-triage-bulk-meta">
												{game.plataformas.length > 0 ? (
													<span className="gvh-triage-tag is-plat">
														{game.plataformas.join(" · ")}
													</span>
												) : (
													<span className="gvh-triage-tag is-warn">
														{t("common.noPlatform")}
													</span>
												)}
												{game.status && (
													<span
														className="gvh-triage-tag"
														style={{ color: statusDef.color }}
													>
														<StatusIcon
															status={game.status}
															size={10}
															color={statusDef.color}
														/>
														{getStatusLabel(game.status)}
													</span>
												)}
												{game.nota !== null && (
													<span
														className="gvh-triage-tag"
														style={{ color: getRatingColor(game.nota) }}
													>
														★ {game.nota}
													</span>
												)}
											</div>

											<button
												type="button"
												className="gvh-mg-icon-btn"
												onClick={(e) => {
													e.stopPropagation();
													onOpenFullModal(game);
												}}
												title={L("Abrir ficha completa", "Open full details")}
											>
												<EditIcon size={12} />
											</button>
										</div>
									);
								})}
							</div>

							{/* Sticky Bulk Action Composer */}
							<div className="gvh-triage-bulk-composer">
								<div className="gvh-triage-bulk-composer-top">
									<div className="gvh-triage-bulk-consoles">
										<div className="gvh-triage-bulk-sec-head">
											<span className="gvh-panel-label">
												{L("CONSOLES A APLICAR", "CONSOLES TO APPLY")}
											</span>
											<div className="gvh-triage-pmode-pills">
												<button
													type="button"
													className={`gvh-quick-btn ${bulkDraft.platformMode === "add" ? "is-active" : ""}`}
													onClick={() =>
														setBulkDraft((d) => ({ ...d, platformMode: "add" }))
													}
												>
													{t("common.add")}
												</button>
												<button
													type="button"
													className={`gvh-quick-btn ${bulkDraft.platformMode === "replace" ? "is-active" : ""}`}
													onClick={() =>
														setBulkDraft((d) => ({ ...d, platformMode: "replace" }))
													}
												>
													{L("Substituir", "Replace")}
												</button>
												<button
													type="button"
													className="gvh-quick-btn"
													onClick={() => setShowAllBulkConsoles((v) => !v)}
												>
													{showAllBulkConsoles ? L("Menos", "Less") : `+ ${t("common.all")}`}
												</button>
											</div>
										</div>

										<div className="gvh-chip-group">
											{topConsoles.map((c) => (
												<button
													key={c}
													type="button"
													className={`gvh-chip ${bulkDraft.platforms.includes(c) ? "is-active" : ""}`}
													onClick={() => toggleBulkConsole(c)}
												>
													{c}
												</button>
											))}
										</div>

										{showAllBulkConsoles && (
											<div className="gvh-triage-all-consoles is-compact">
												{allConsoleFamilies.map((fam) => (
													<div key={fam.id} className="gvh-triage-fam-group">
														<span
															className="gvh-triage-fam-label"
															style={{ color: fam.color }}
														>
															{getFamilyLabel(fam.id)}
														</span>
														<div className="gvh-triage-fam-chips">
															{fam.consoles.map((c) => (
																<button
																	key={c}
																	type="button"
																	className={`gvh-chip ${bulkDraft.platforms.includes(c) ? "is-active" : ""}`}
																	onClick={() => toggleBulkConsole(c)}
																>
																	{c}
																</button>
															))}
														</div>
													</div>
												))}
											</div>
										)}
									</div>

									<div className="gvh-triage-bulk-extras">
										<label className="gvh-triage-mini-select">
											<span>Status</span>
											<select
												value={bulkDraft.status === null ? "__keep__" : bulkDraft.status}
												onChange={(e) => {
													const v = e.target.value;
													setBulkDraft((d) => ({
														...d,
														status: v === "__keep__" ? null : v,
													}));
												}}
											>
												<option value="__keep__">{L("Não alterar", "Keep unchanged")}</option>
												{GAME_STATUSES.map((st) => (
													<option key={st.value} value={st.value}>
														{getStatusLabel(st.value)}
													</option>
												))}
												<option value="">{L("Limpar status", "Clear status")}</option>
											</select>
										</label>

										<label className="gvh-triage-mini-select">
											<span>{L("Mídia", "Media")}</span>
											<select
												value={
													bulkDraft.midiaJogo === null ? "__keep__" : bulkDraft.midiaJogo
												}
												onChange={(e) => {
													const v = e.target.value;
													setBulkDraft((d) => ({
														...d,
														midiaJogo: v === "__keep__" ? null : v,
													}));
												}}
											>
												<option value="__keep__">{L("Não alterar", "Keep unchanged")}</option>
												{MEDIA_FORMATS.map((mf) => (
													<option key={mf} value={mf}>
														{getMediaLabel(mf)}
													</option>
												))}
												<option value="">{L("Limpar mídia", "Clear media")}</option>
											</select>
										</label>

										<label className="gvh-triage-mini-select">
											<span>{L("Nota", "Rating")}</span>
											<select
												value={
													bulkDraft.nota === null
														? "__keep__"
														: bulkDraft.nota === ""
															? "__clear__"
															: String(bulkDraft.nota)
												}
												onChange={(e) => {
													const v = e.target.value;
													setBulkDraft((d) => ({
														...d,
														nota:
															v === "__keep__"
																? null
																: v === "__clear__"
																	? ""
																	: Number(v),
													}));
												}}
											>
												<option value="__keep__">{L("Não alterar", "Keep unchanged")}</option>
												{QUICK_RATINGS.map((r) => (
													<option key={r} value={String(r)}>
														★ {r}
													</option>
												))}
												<option value="__clear__">{L("Limpar nota", "Clear rating")}</option>
											</select>
										</label>
									</div>
								</div>

								<div className="gvh-triage-bulk-apply-row">
									<span className="gvh-triage-bulk-preview-text">
										{selectedPaths.size === 0
											? L(
													"Selecione um ou mais jogos na lista acima.",
													"Select one or more games from the list above."
												)
											: !hasBulkDraftChanges(bulkDraft)
												? L(
														`${selectedPaths.size} selecionado(s) — escolha ao menos um console ou campo para aplicar.`,
														`${selectedPaths.size} selected — choose at least one console or field to apply.`
													)
												: bulkPlan.length === 0
													? L(
															"Os jogos selecionados já possuem esses valores.",
															"Selected games already have those values."
														)
													: L(
															`Pronto para aplicar: ${formatBulkSummary(bulkDraft, bulkPlan.length)}`,
															`Ready to apply: ${formatBulkSummary(bulkDraft, bulkPlan.length)}`
														)}
									</span>

									<button
										type="button"
										className="gvh-add-btn"
										disabled={busy || bulkPlan.length === 0}
										onClick={() => void handleApplyBulk()}
									>
										<CheckIcon size={14} />
										<span>
											{busy
												? busyText || L("Salvando...", "Saving...")
												: L(
														`Aplicar a ${bulkPlan.length} ${bulkPlan.length === 1 ? "jogo" : "jogos"}`,
														`Apply to ${bulkPlan.length} ${bulkPlan.length === 1 ? "game" : "games"}`
													)}
										</span>
									</button>
								</div>
							</div>
						</div>
					)}
				</div>

				{/* ==================== PERSISTENT FOOTER (UNDO + HINTS) ==================== */}
				<div className="gvh-triage-footer">
					<div className="gvh-triage-footer-left">
						<button
							type="button"
							className="gvh-secondary-btn gvh-triage-undo-btn"
							disabled={!latestUndo || busy}
							onClick={() => void handleUndo()}
							title={L("Desfazer última alteração (Ctrl+Z)", "Undo last change (Ctrl+Z)")}
						>
							<RotateCcwIcon size={13} />
							<span>
								{latestUndo
									? L(`Desfazer: ${latestUndo.label}`, `Undo: ${latestUndo.label}`)
									: L("Desfazer último (Ctrl+Z)", "Undo last (Ctrl+Z)")}
							</span>
						</button>
						{busy && busyText && (
							<span className="gvh-triage-busy-note">{busyText}</span>
						)}
					</div>

					<div className="gvh-triage-footer-hints">
						{mode === "flashcard" ? (
							<>
								<span>
									<kbd>1</kbd>–<kbd>9</kbd> console
								</span>
								<span>
									<kbd>→</kbd> {L("pular", "skip")}
								</span>
								<span>
									<kbd>Ctrl+Z</kbd> {L("desfazer", "undo")}
								</span>
							</>
						) : (
							<>
								<span>
									<kbd>{L("Shift+Clique", "Shift+Click")}</kbd> {L("intervalo", "range")}
								</span>
								<span>
									<kbd>Ctrl+Z</kbd> {L("desfazer lote", "undo batch")}
								</span>
							</>
						)}
					</div>
				</div>
			</div>
		</div>
	);
};
