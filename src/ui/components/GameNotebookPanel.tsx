import React, { useEffect, useMemo, useRef, useState } from "react";
import { Notice } from "obsidian";
import type { GameRecord } from "../../types/game";
import { getTodayIsoDate } from "../../data/frontmatterNormalizer";
import {
	extractDisplayBody,
	extractLatestDiaryEntry,
	getDiaryTagDefs,
	getNotebookTemplates,
	type DiaryEntryInput,
	type DiaryEntryTag,
	type NotebookTemplateId,
} from "../../data/gameNotebook";
import { useI18n } from "../../i18n/react";
import {
	BookOpenIcon,
	ChevronDownIcon,
	FileTextIcon,
	LayersIcon,
	PlusIcon,
} from "../icons/ConsoleIcons";

interface GameNotebookPanelProps {
	game: GameRecord;
	frontmatterObservacoes: string;
	currentLastSession: string;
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
	onOpenNote: (game: GameRecord) => void;
	onOpenVaultFile: (mediaRef: string, sourcePath: string) => Promise<boolean>;
	onLastSessionUpdated?: (isoDate: string) => void;
}

export const GameNotebookPanel: React.FC<GameNotebookPanelProps> = ({
	game,
	frontmatterObservacoes,
	currentLastSession,
	onReadNoteContent,
	onAppendDiaryEntry,
	onInsertNotebookTemplate,
	onCreateGameCanvas,
	onRenderMarkdown,
	onOpenNote,
	onOpenVaultFile,
	onLastSessionUpdated,
}) => {
	const { locale, L, t } = useI18n();
	const diaryTagDefs = useMemo(() => getDiaryTagDefs(locale), [locale]);
	const notebookTemplates = useMemo(() => getNotebookTemplates(locale), [locale]);
	const [rawContent, setRawContent] = useState<string>("");
	const [loading, setLoading] = useState<boolean>(true);
	const [showComposer, setShowComposer] = useState<boolean>(false);
	const [showTemplates, setShowTemplates] = useState<boolean>(false);
	const [expanded, setExpanded] = useState<boolean>(false);

	const [diaryTag, setDiaryTag] = useState<DiaryEntryTag>("checkpoint");
	const [diaryText, setDiaryText] = useState<string>("");
	const [updateLastSession, setUpdateLastSession] = useState<boolean>(true);
	const [busy, setBusy] = useState<boolean>(false);

	const previewRef = useRef<HTMLDivElement | null>(null);
	const inputRef = useRef<HTMLInputElement | null>(null);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setShowComposer(false);
		setShowTemplates(false);
		setExpanded(false);
		void onReadNoteContent(game.filePath)
			.then((txt) => {
				if (!cancelled) setRawContent(txt);
			})
			.catch(() => {
				if (!cancelled) setRawContent("");
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [game.filePath, game.mtime, onReadNoteContent]);

	useEffect(() => {
		if (showComposer) {
			window.setTimeout(() => inputRef.current?.focus(), 20);
		}
	}, [showComposer]);

	const displayBody = useMemo(
		() => extractDisplayBody(rawContent, frontmatterObservacoes),
		[rawContent, frontmatterObservacoes]
	);

	const latestDiary = useMemo(
		() => extractLatestDiaryEntry(rawContent, locale),
		[rawContent, locale]
	);

	useEffect(() => {
		const el = previewRef.current;
		if (!el) return;
		if (!displayBody) {
			el.innerHTML = "";
			return;
		}
		let cancelled = false;
		void onRenderMarkdown(displayBody, el, game.filePath).catch(() => {
			if (!cancelled && el) {
				el.textContent = displayBody;
			}
		});
		return () => {
			cancelled = true;
		};
	}, [displayBody, game.filePath, onRenderMarkdown]);

	const handleSubmitDiary = async (e?: React.FormEvent) => {
		e?.preventDefault();
		const text = diaryText.trim();
		if (!text || busy) return;
		const today = getTodayIsoDate();
		setBusy(true);
		try {
			const updated = await onAppendDiaryEntry(
				game.filePath,
				{ date: today, tag: diaryTag, text },
				updateLastSession,
				currentLastSession
			);
			setRawContent(updated);
			setDiaryText("");
			setShowComposer(false);
			if (
				updateLastSession &&
				(!currentLastSession || today >= currentLastSession)
			) {
				onLastSessionUpdated?.(today);
			}
			new Notice(
				L(
					"Nota de sessão adicionada ao Diário de Campanha!",
					"Session note added to Campaign Diary!"
				)
			);
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao salvar nota de sessão.", "Failed to save session note.")
			);
		} finally {
			setBusy(false);
		}
	};

	const handleInsertTemplate = async (templateId: NotebookTemplateId) => {
		if (busy) return;
		setBusy(true);
		try {
			const res = await onInsertNotebookTemplate(game.filePath, templateId);
			setRawContent(res.content);
			setShowTemplates(false);
			if (res.inserted) {
				new Notice(
					L(
						`Seção "${res.heading}" adicionada na nota!`,
						`Section "${res.heading}" added to the note!`
					)
				);
			} else {
				new Notice(
					L(
						`A seção "${res.heading}" já existe nesta nota.`,
						`Section "${res.heading}" already exists in this note.`
					)
				);
			}
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao inserir template na nota.", "Failed to insert template into note.")
			);
		} finally {
			setBusy(false);
		}
	};

	const handleCreateCanvas = async () => {
		if (busy) return;
		setBusy(true);
		try {
			const res = await onCreateGameCanvas(game.filePath, game.title);
			setRawContent(res.content);
			setShowTemplates(false);
			new Notice(
				res.created
					? L(`Canvas criado e vinculado: ${res.canvasPath}`, `Canvas created and linked: ${res.canvasPath}`)
					: L(`Canvas aberto: ${res.canvasPath}`, `Canvas opened: ${res.canvasPath}`)
			);
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao criar Canvas do jogo.", "Failed to create game Canvas.")
			);
		} finally {
			setBusy(false);
		}
	};

	const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
		const target = e.target as HTMLElement | null;
		const link = target?.closest("a.internal-link") as HTMLAnchorElement | null;
		if (!link) return;
		const href = link.getAttribute("data-href") || link.getAttribute("href");
		if (href) {
			e.preventDefault();
			void onOpenVaultFile(`[[${href}]]`, game.filePath);
		}
	};

	const hasLongPreview = displayBody.split("\n").length > 8 || displayBody.length > 420;

	return (
		<div className="gvh-studio-panel gvh-nb-panel">
			<div className="gvh-nb-head">
				<span className="gvh-panel-label">
					<BookOpenIcon size={12} /> {L("CADERNO & DIÁRIO (.MD)", "NOTEBOOK & DIARY (.MD)")}
				</span>

				<div className="gvh-nb-actions">
					<button
						type="button"
						className={`gvh-quick-btn gvh-nb-primary-btn ${showComposer ? "is-active" : ""}`}
						onClick={() => {
							setShowComposer((v) => !v);
							setShowTemplates(false);
						}}
						title={L(
							"Registrar rapidamente onde você parou ou um marco da campanha",
							"Quickly log where you left off or a campaign milestone"
						)}
					>
						<PlusIcon size={12} /> {L("Nota de sessão", "Session note")}
					</button>

					<button
						type="button"
						className={`gvh-quick-btn ${showTemplates ? "is-active" : ""}`}
						onClick={() => {
							setShowTemplates((v) => !v);
							setShowComposer(false);
						}}
						title={L(
							"Inserir templates opcionais (Diário, Runs, Setup/Mods) ou criar Canvas",
							"Insert optional templates (Diary, Runs, Setup/Mods) or create a Canvas"
						)}
					>
						<span>{L("Templates", "Templates")}</span>
						<ChevronDownIcon size={11} />
					</button>

					<button
						type="button"
						className="gvh-quick-btn"
						onClick={() => onOpenNote(game)}
						title={L("Abrir nota Markdown completa no Obsidian", "Open full Markdown note in Obsidian")}
					>
						<FileTextIcon size={12} /> {L("Abrir .md", "Open .md")}
					</button>
				</div>
			</div>

			{/* Inline Quick-Log Composer */}
			{showComposer && (
				<form className="gvh-nb-composer" onSubmit={(e) => void handleSubmitDiary(e)}>
					<div className="gvh-nb-tag-row">
						{(Object.keys(diaryTagDefs) as DiaryEntryTag[]).map((tagKey) => {
							const def = diaryTagDefs[tagKey];
							return (
								<button
									key={tagKey}
									type="button"
									className={`gvh-chip ${diaryTag === tagKey ? "is-active" : ""}`}
									onClick={() => setDiaryTag(tagKey)}
								>
									{def.icon} {def.label}
								</button>
							);
						})}
					</div>

					<div className="gvh-nb-input-row">
						<input
							ref={inputRef}
							type="text"
							placeholder={diaryTagDefs[diaryTag].placeholder}
							value={diaryText}
							disabled={busy}
							onChange={(e) => setDiaryText(e.target.value)}
						/>
						<button
							type="submit"
							className="gvh-add-btn gvh-nb-save-btn"
							disabled={busy || !diaryText.trim()}
						>
							{busy ? L("Salvando...", "Saving...") : t("common.save")}
						</button>
					</div>

					<label className="gvh-nb-session-check">
						<input
							type="checkbox"
							checked={updateLastSession}
							onChange={(e) => setUpdateLastSession(e.target.checked)}
						/>
						<span>
							{L(
								`Atualizar "Última sessão" para hoje (${getTodayIsoDate()})`,
								`Update "Last session" to today (${getTodayIsoDate()})`
							)}
						</span>
					</label>
				</form>
			)}

			{/* Optional 1-Click Templates + Canvas Drawer */}
			{showTemplates && (
				<div className="gvh-nb-templates-grid">
					{notebookTemplates.map((tpl) => (
						<button
							key={tpl.id}
							type="button"
							className="gvh-nb-tpl-card"
							disabled={busy}
							onClick={() => void handleInsertTemplate(tpl.id)}
						>
							<strong>+ {tpl.label}</strong>
							<span>{tpl.description}</span>
						</button>
					))}
					<button
						type="button"
						className="gvh-nb-tpl-card is-canvas"
						disabled={busy}
						onClick={() => void handleCreateCanvas()}
					>
						<strong>
							<LayersIcon size={12} /> {L("Criar Canvas do jogo", "Create game Canvas")}
						</strong>
						<span>
							{L(
								"Mapa visual (.canvas) para lore, escolhas ou pistas.",
								"Visual map (.canvas) for lore, choices, or clues."
							)}
						</span>
					</button>
				</div>
			)}

			{/* Pinned Latest Checkpoint / Diary Entry */}
			{latestDiary && (
				<div className="gvh-nb-latest-strip">
					<span className="gvh-nb-latest-badge">
						{latestDiary.icon} {latestDiary.tagLabel}
						{latestDiary.date ? ` · ${latestDiary.date}` : ""}
					</span>
					<span className="gvh-nb-latest-text">{latestDiary.text}</span>
				</div>
			)}

			{/* Rendered Native Obsidian Markdown Body (hidden when empty) */}
			{!loading && displayBody && (
				<div className="gvh-nb-preview-wrap">
					<div
						ref={previewRef}
						className={`gvh-nb-markdown markdown-rendered ${expanded ? "is-expanded" : ""}`}
						onClick={handlePreviewClick}
					/>
					{hasLongPreview && (
						<button
							type="button"
							className="gvh-quick-btn gvh-nb-expand-btn"
							onClick={() => setExpanded((v) => !v)}
						>
							{expanded
								? L("Recolher caderno", "Collapse notebook")
								: L("Expandir caderno completo", "Expand full notebook")}
						</button>
					)}
				</div>
			)}
		</div>
	);
};
