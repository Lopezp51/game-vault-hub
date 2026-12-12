import React, { useEffect, useRef, useState } from "react";
import { Notice } from "obsidian";
import type { GameEditableFields, GameVaultSettings } from "../../types/game";
import type { SaveLocalAssetOptions } from "../../data/gameWriter";
import {
	classifyManualEntry,
	classifyScreenshotEntry,
	classifyVideoEntry,
	formatMediaEntry,
	parseMediaEntry,
} from "../../data/gameMedia";
import {
	ArrowDownIcon,
	ArrowUpIcon,
	BookOpenIcon,
	ExternalLinkIcon,
	EyeIcon,
	FileTextIcon,
	FilmIcon,
	ImageIcon,
	LinkIcon,
	PlayIcon,
	TrashIcon,
	UploadIcon,
} from "../icons/ConsoleIcons";
import { LocalVideoThumb } from "./LocalVideoThumb";

interface ManualGalleryEditorTabProps {
	gameTitle: string;
	noteFilePath: string;
	form: GameEditableFields;
	settings: GameVaultSettings;
	setForm: React.Dispatch<React.SetStateAction<GameEditableFields>>;
	resolveMediaUrl: (mediaRef: string, sourcePath: string) => string | null;
	onSaveLocalAsset: (buffer: ArrayBuffer, options: SaveLocalAssetOptions) => Promise<string>;
	onOpenManualTab: () => void;
	onPreviewManual: () => void;
	onPreviewGalleryIndex: (index: number) => void;
}

export const ManualGalleryEditorTab: React.FC<ManualGalleryEditorTabProps> = ({
	gameTitle,
	noteFilePath,
	form,
	settings,
	setForm,
	resolveMediaUrl,
	onSaveLocalAsset,
	onOpenManualTab,
	onPreviewManual,
	onPreviewGalleryIndex,
}) => {
	const [busyKind, setBusyKind] = useState<"manual" | "screenshot" | "video" | null>(null);
	const [dragOver, setDragOver] = useState<"manual" | "screenshot" | "video" | null>(null);

	const [screenshotUrlInput, setScreenshotUrlInput] = useState("");
	const [screenshotCaptionInput, setScreenshotCaptionInput] = useState("");

	const [videoUrlInput, setVideoUrlInput] = useState("");
	const [videoCaptionInput, setVideoCaptionInput] = useState("");

	const manualFileRef = useRef<HTMLInputElement | null>(null);
	const screenshotFileRef = useRef<HTMLInputElement | null>(null);
	const videoFileRef = useRef<HTMLInputElement | null>(null);

	const parsedManual = parseMediaEntry(form.manual);
	const classifiedManual = classifyManualEntry(form.manual);

	const handleManualUpload = async (fileList: FileList | File[]) => {
		const files = Array.from(fileList);
		if (files.length === 0) return;
		const file = files[0];
		setBusyKind("manual");
		try {
			const buffer = await file.arrayBuffer();
			const savedPath = await onSaveLocalAsset(buffer, {
				kind: "manual",
				title: form.title || gameTitle,
				noteFilePath,
				originalFileName: file.name,
				mimeType: file.type,
			});
			setForm((prev) => {
				const existingCap = parseMediaEntry(prev.manual).caption;
				return {
					...prev,
					manual: formatMediaEntry(savedPath, existingCap),
				};
			});
			new Notice(`Manual salvo em ${savedPath}. Clique em Salvar para gravar na nota.`);
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : "Erro ao salvar arquivo de manual."
			);
		} finally {
			setBusyKind(null);
		}
	};

	const handleScreenshotsUpload = async (fileList: FileList | File[]) => {
		const files = Array.from(fileList).filter((f) => f.type.startsWith("image/") || /\.(png|jpe?g|webp|gif|avif)$/i.test(f.name));
		if (files.length === 0) {
			new Notice("Selecione arquivos de imagem válidos (PNG, JPG, WebP ou GIF).");
			return;
		}
		setBusyKind("screenshot");
		try {
			const savedPaths: string[] = [];
			for (const file of files) {
				const buffer = await file.arrayBuffer();
				const savedPath = await onSaveLocalAsset(buffer, {
					kind: "screenshot",
					title: form.title || gameTitle,
					noteFilePath,
					originalFileName: file.name || "clipboard-print.png",
					mimeType: file.type || "image/png",
				});
				savedPaths.push(savedPath);
			}
			setForm((prev) => ({
				...prev,
				screenshots: [...prev.screenshots, ...savedPaths],
			}));
			new Notice(
				savedPaths.length === 1
					? "Screenshot salvo na galeria! Clique em Salvar no topo para gravar."
					: `${savedPaths.length} screenshots salvos na galeria! Clique em Salvar no topo.`
			);
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : "Erro ao salvar screenshots."
			);
		} finally {
			setBusyKind(null);
		}
	};

	const handleVideosUpload = async (fileList: FileList | File[]) => {
		const files = Array.from(fileList).filter(
			(f) => f.type.startsWith("video/") || /\.(mp4|webm|mov|m4v|mkv|ogv)$/i.test(f.name)
		);
		if (files.length === 0) {
			new Notice("Selecione arquivos de vídeo válidos (MP4, WebM, MOV ou MKV).");
			return;
		}
		setBusyKind("video");
		try {
			const savedPaths: string[] = [];
			for (const file of files) {
				const buffer = await file.arrayBuffer();
				const savedPath = await onSaveLocalAsset(buffer, {
					kind: "video",
					title: form.title || gameTitle,
					noteFilePath,
					originalFileName: file.name,
					mimeType: file.type,
				});
				savedPaths.push(savedPath);
			}
			setForm((prev) => ({
				...prev,
				videos: [...prev.videos, ...savedPaths],
			}));
			new Notice(
				savedPaths.length === 1
					? "Vídeo salvo na galeria! Clique em Salvar no topo para gravar."
					: `${savedPaths.length} vídeos salvos na galeria! Clique em Salvar no topo.`
			);
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao salvar vídeos.");
		} finally {
			setBusyKind(null);
		}
	};

	// Clipboard Ctrl+V support for instant screenshots while this tab is open
	useEffect(() => {
		const handlePaste = (e: ClipboardEvent) => {
			const items = e.clipboardData?.items;
			if (!items) return;
			const imageFiles: File[] = [];
			for (let i = 0; i < items.length; i += 1) {
				const item = items[i];
				if (item.kind === "file" && item.type.startsWith("image/")) {
					const file = item.getAsFile();
					if (file) imageFiles.push(file);
				}
			}
			if (imageFiles.length > 0) {
				e.preventDefault();
				void handleScreenshotsUpload(imageFiles);
			}
		};
		window.addEventListener("paste", handlePaste);
		return () => window.removeEventListener("paste", handlePaste);
	});

	const handleAddScreenshotUrl = () => {
		const url = screenshotUrlInput.trim();
		if (!url) return;
		const entry = formatMediaEntry(url, screenshotCaptionInput);
		setForm((prev) => ({
			...prev,
			screenshots: [...prev.screenshots, entry],
		}));
		setScreenshotUrlInput("");
		setScreenshotCaptionInput("");
	};

	const handleAddVideoUrl = () => {
		const url = videoUrlInput.trim();
		if (!url) return;
		const entry = formatMediaEntry(url, videoCaptionInput);
		setForm((prev) => ({
			...prev,
			videos: [...prev.videos, entry],
		}));
		setVideoUrlInput("");
		setVideoCaptionInput("");
	};

	const updateListCaption = (
		listKey: "screenshots" | "videos",
		index: number,
		newCaption: string
	) => {
		setForm((prev) => {
			const next = [...prev[listKey]];
			const parsed = parseMediaEntry(next[index] ?? "");
			if (!parsed.src) return prev;
			next[index] = formatMediaEntry(parsed.src, newCaption);
			return { ...prev, [listKey]: next };
		});
	};

	const moveListItem = (
		listKey: "screenshots" | "videos",
		index: number,
		delta: -1 | 1
	) => {
		setForm((prev) => {
			const list = [...prev[listKey]];
			const target = index + delta;
			if (target < 0 || target >= list.length) return prev;
			const [moved] = list.splice(index, 1);
			list.splice(target, 0, moved);
			return { ...prev, [listKey]: list };
		});
	};

	const removeListItem = (listKey: "screenshots" | "videos", index: number) => {
		setForm((prev) => ({
			...prev,
			[listKey]: prev[listKey].filter((_, i) => i !== index),
		}));
	};

	return (
		<div className="gvh-form-stack">
			{/* ==================== 1. MANUAL DO JOGO ==================== */}
			<div className="gvh-studio-panel">
				<div className="gvh-panel-head">
					<span className="gvh-panel-label">MANUAL CLÁSSICO (PDF / LIVRETO / LINK)</span>
					<span className="gvh-panel-sub">{settings.manualsFolder || "assets/manuals"}</span>
				</div>

				<div
					className={`gvh-mg-dropzone ${dragOver === "manual" ? "is-over" : ""}`}
					onDragOver={(e) => {
						e.preventDefault();
						setDragOver("manual");
					}}
					onDragLeave={() => setDragOver((d) => (d === "manual" ? null : d))}
					onDrop={(e) => {
						e.preventDefault();
						setDragOver(null);
						if (e.dataTransfer.files?.length) {
							void handleManualUpload(e.dataTransfer.files);
						}
					}}
				>
					<input
						ref={manualFileRef}
						type="file"
						accept=".pdf,application/pdf,image/*"
						className="gvh-mg-hidden-input"
						onChange={(e) => {
							if (e.target.files?.length) {
								void handleManualUpload(e.target.files);
								e.target.value = "";
							}
						}}
					/>
					<div className="gvh-mg-drop-copy">
						<BookOpenIcon size={18} />
						<div>
							<strong>Arraste o PDF do manual aqui ou envie do computador</strong>
							<span>
								Aceita PDF e páginas digitalizadas (PNG/JPG/WebP). Salvo em{" "}
								<code>{settings.manualsFolder || "assets/manuals"}</code>.
							</span>
						</div>
					</div>
					<button
						type="button"
						className="gvh-secondary-btn"
						disabled={busyKind === "manual"}
						onClick={() => manualFileRef.current?.click()}
					>
						<UploadIcon size={13} />
						<span>{busyKind === "manual" ? "Salvando..." : "Enviar PDF / Imagem"}</span>
					</button>
				</div>

				<div className="gvh-form-grid-2">
					<label className="gvh-field">
						<span>Caminho no cofre ou URL externa</span>
						<input
							type="text"
							placeholder="Ex.: assets/manuals/zelda-manual.pdf ou https://..."
							value={parsedManual.src}
							onChange={(e) => {
								const nextSrc = e.target.value;
								setForm((prev) => ({
									...prev,
									manual: formatMediaEntry(nextSrc, parsedManual.caption),
								}));
							}}
						/>
					</label>
					<label className="gvh-field">
						<span>Título / legenda do manual (opcional)</span>
						<input
							type="text"
							placeholder="Ex.: Manual Original SNES (PT-BR)"
							value={parsedManual.caption}
							onChange={(e) => {
								const nextCap = e.target.value;
								setForm((prev) => ({
									...prev,
									manual: formatMediaEntry(parsedManual.src, nextCap),
								}));
							}}
						/>
					</label>
				</div>

				{classifiedManual && (
					<div className="gvh-mg-manual-preview-bar">
						<div className="gvh-mg-manual-preview-info">
							<BookOpenIcon size={14} />
							<span>
								<strong>{classifiedManual.displayLabel}</strong>
								<em> · {classifiedManual.fileName || classifiedManual.src}</em>
							</span>
						</div>
						<div className="gvh-mg-row-actions">
							<button
								type="button"
								className="gvh-quick-btn"
								onClick={onOpenManualTab}
								title={
									classifiedManual.isExternal
										? "Abrir manual no navegador"
										: "Abrir manual diretamente em uma nova aba do Obsidian"
								}
							>
								{classifiedManual.isExternal ? (
									<ExternalLinkIcon size={12} />
								) : (
									<FileTextIcon size={12} />
								)}{" "}
								{classifiedManual.isExternal ? "Abrir link" : "Abrir em aba"}
							</button>
							<button
								type="button"
								className="gvh-quick-btn"
								onClick={onPreviewManual}
								title="Pré-visualizar em tela cheia dentro do Hub"
							>
								<EyeIcon size={12} /> Leitor
							</button>
							<button
								type="button"
								className="gvh-quick-btn is-danger"
								onClick={() => setForm((p) => ({ ...p, manual: "" }))}
								title="Desvincular manual da nota"
							>
								<TrashIcon size={12} /> Remover
							</button>
						</div>
					</div>
				)}
			</div>

			{/* ==================== 2. GALERIA DE SCREENSHOTS ==================== */}
			<div className="gvh-studio-panel">
				<div className="gvh-panel-head">
					<span className="gvh-panel-label">
						SCREENSHOTS ({form.screenshots.length})
					</span>
					<span className="gvh-panel-sub">Arraste, envie ou pressione Ctrl+V</span>
				</div>

				<div
					className={`gvh-mg-dropzone ${dragOver === "screenshot" ? "is-over" : ""}`}
					onDragOver={(e) => {
						e.preventDefault();
						setDragOver("screenshot");
					}}
					onDragLeave={() => setDragOver((d) => (d === "screenshot" ? null : d))}
					onDrop={(e) => {
						e.preventDefault();
						setDragOver(null);
						if (e.dataTransfer.files?.length) {
							void handleScreenshotsUpload(e.dataTransfer.files);
						}
					}}
				>
					<input
						ref={screenshotFileRef}
						type="file"
						accept="image/*"
						multiple
						className="gvh-mg-hidden-input"
						onChange={(e) => {
							if (e.target.files?.length) {
								void handleScreenshotsUpload(e.target.files);
								e.target.value = "";
							}
						}}
					/>
					<div className="gvh-mg-drop-copy">
						<ImageIcon size={18} />
						<div>
							<strong>Arraste prints aqui ou cole direto com Ctrl+V</strong>
							<span>
								Múltiplas imagens suportadas (PNG, JPG, WebP, GIF) em{" "}
								<code>{settings.galleryFolder || "assets/gallery"}/...</code>
							</span>
						</div>
					</div>
					<button
						type="button"
						className="gvh-secondary-btn"
						disabled={busyKind === "screenshot"}
						onClick={() => screenshotFileRef.current?.click()}
					>
						<UploadIcon size={13} />
						<span>{busyKind === "screenshot" ? "Salvando..." : "Enviar prints"}</span>
					</button>
				</div>

				<div className="gvh-mg-inline-add">
					<input
						type="text"
						placeholder="Ou cole caminho/URL da imagem (https://... ou assets/...)"
						value={screenshotUrlInput}
						onChange={(e) => setScreenshotUrlInput(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								handleAddScreenshotUrl();
							}
						}}
					/>
					<input
						type="text"
						className="gvh-mg-caption-add"
						placeholder="Legenda opcional"
						value={screenshotCaptionInput}
						onChange={(e) => setScreenshotCaptionInput(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								handleAddScreenshotUrl();
							}
						}}
					/>
					<button
						type="button"
						className="gvh-secondary-btn"
						disabled={!screenshotUrlInput.trim()}
						onClick={handleAddScreenshotUrl}
					>
						<LinkIcon size={12} /> Adicionar
					</button>
				</div>

				{form.screenshots.length > 0 && (
					<div className="gvh-mg-list">
						{form.screenshots.map((raw, idx) => {
							const item = classifyScreenshotEntry(raw);
							if (!item) return null;
							const thumbUrl = resolveMediaUrl(item.src, noteFilePath);
							return (
								<div key={`${raw}-${idx}`} className="gvh-mg-item-row">
									<button
										type="button"
										className="gvh-mg-item-thumb"
										onClick={() => onPreviewGalleryIndex(idx)}
										title="Abrir no Lightbox"
									>
										{thumbUrl ? (
											<img src={thumbUrl} alt={item.displayLabel} />
										) : (
											<ImageIcon size={16} />
										)}
									</button>
									<div className="gvh-mg-item-fields">
										<input
											type="text"
											className="gvh-mg-item-caption-input"
											placeholder="Adicionar legenda (ex.: Chefe final sem dano)..."
											value={item.caption}
											onChange={(e) =>
												updateListCaption("screenshots", idx, e.target.value)
											}
										/>
										<span className="gvh-mg-item-src" title={item.src}>
											{item.src}
										</span>
									</div>
									<div className="gvh-mg-row-actions">
										<button
											type="button"
											className="gvh-mg-icon-btn"
											disabled={idx === 0}
											onClick={() => moveListItem("screenshots", idx, -1)}
											title="Mover para cima"
										>
											<ArrowUpIcon size={13} />
										</button>
										<button
											type="button"
											className="gvh-mg-icon-btn"
											disabled={idx === form.screenshots.length - 1}
											onClick={() => moveListItem("screenshots", idx, 1)}
											title="Mover para baixo"
										>
											<ArrowDownIcon size={13} />
										</button>
										<button
											type="button"
											className="gvh-mg-icon-btn is-danger"
											onClick={() => removeListItem("screenshots", idx)}
											title="Remover da nota"
										>
											<TrashIcon size={13} />
										</button>
									</div>
								</div>
							);
						})}
					</div>
				)}
			</div>

			{/* ==================== 3. VÍDEOS & CLIPES ==================== */}
			<div className="gvh-studio-panel">
				<div className="gvh-panel-head">
					<span className="gvh-panel-label">
						VÍDEOS & CLIPES ({form.videos.length})
					</span>
					<span className="gvh-panel-sub">MP4 / WebM locais + YouTube / Links</span>
				</div>

				<div
					className={`gvh-mg-dropzone ${dragOver === "video" ? "is-over" : ""}`}
					onDragOver={(e) => {
						e.preventDefault();
						setDragOver("video");
					}}
					onDragLeave={() => setDragOver((d) => (d === "video" ? null : d))}
					onDrop={(e) => {
						e.preventDefault();
						setDragOver(null);
						if (e.dataTransfer.files?.length) {
							void handleVideosUpload(e.dataTransfer.files);
						}
					}}
				>
					<input
						ref={videoFileRef}
						type="file"
						accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v,.mkv"
						multiple
						className="gvh-mg-hidden-input"
						onChange={(e) => {
							if (e.target.files?.length) {
								void handleVideosUpload(e.target.files);
								e.target.value = "";
							}
						}}
					/>
					<div className="gvh-mg-drop-copy">
						<FilmIcon size={18} />
						<div>
							<strong>Arraste clipes locais aqui ou envie MP4 / WebM</strong>
							<span>
								Reproduzido direto no Lightbox da ficha. Links do YouTube ganham
								miniatura e player embutido automaticamente.
							</span>
						</div>
					</div>
					<button
						type="button"
						className="gvh-secondary-btn"
						disabled={busyKind === "video"}
						onClick={() => videoFileRef.current?.click()}
					>
						<UploadIcon size={13} />
						<span>{busyKind === "video" ? "Salvando..." : "Enviar vídeo"}</span>
					</button>
				</div>

				<div className="gvh-mg-inline-add">
					<input
						type="text"
						placeholder="Cole link do YouTube, Twitch ou caminho local..."
						value={videoUrlInput}
						onChange={(e) => setVideoUrlInput(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								handleAddVideoUrl();
							}
						}}
					/>
					<input
						type="text"
						className="gvh-mg-caption-add"
						placeholder="Legenda opcional"
						value={videoCaptionInput}
						onChange={(e) => setVideoCaptionInput(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === "Enter") {
								e.preventDefault();
								handleAddVideoUrl();
							}
						}}
					/>
					<button
						type="button"
						className="gvh-secondary-btn"
						disabled={!videoUrlInput.trim()}
						onClick={handleAddVideoUrl}
					>
						<LinkIcon size={12} /> Adicionar
					</button>
				</div>

				{form.videos.length > 0 && (
					<div className="gvh-mg-list">
						{form.videos.map((raw, idx) => {
							const item = classifyVideoEntry(raw);
							if (!item) return null;
							const lightboxIndex = form.screenshots.length + idx;
							const localVideoUrl =
								item.kind === "local" ? resolveMediaUrl(item.src, noteFilePath) : null;
							return (
								<div key={`${raw}-${idx}`} className="gvh-mg-item-row">
									<button
										type="button"
										className="gvh-mg-item-thumb is-video"
										onClick={() => onPreviewGalleryIndex(lightboxIndex)}
										title="Reproduzir no Lightbox"
									>
										{item.thumbUrl ? (
											<img src={item.thumbUrl} alt={item.displayLabel} />
										) : item.kind === "local" ? (
											<LocalVideoThumb src={localVideoUrl} compact />
										) : (
											<FilmIcon size={16} />
										)}
										<span className="gvh-mg-thumb-play">
											<PlayIcon size={10} />
										</span>
									</button>
									<div className="gvh-mg-item-fields">
										<div className="gvh-mg-item-caption-wrap">
											<span className={`gvh-mg-kind-chip is-${item.kind}`}>
												{item.kind === "youtube"
													? "YouTube"
													: item.kind === "local"
														? "Local"
														: item.kind === "twitch"
															? "Twitch"
															: "Link"}
											</span>
											<input
												type="text"
												className="gvh-mg-item-caption-input"
												placeholder="Adicionar legenda do clipe..."
												value={item.caption}
												onChange={(e) =>
													updateListCaption("videos", idx, e.target.value)
												}
											/>
										</div>
										<span className="gvh-mg-item-src" title={item.src}>
											{item.src}
										</span>
									</div>
									<div className="gvh-mg-row-actions">
										<button
											type="button"
											className="gvh-mg-icon-btn"
											disabled={idx === 0}
											onClick={() => moveListItem("videos", idx, -1)}
											title="Mover para cima"
										>
											<ArrowUpIcon size={13} />
										</button>
										<button
											type="button"
											className="gvh-mg-icon-btn"
											disabled={idx === form.videos.length - 1}
											onClick={() => moveListItem("videos", idx, 1)}
											title="Mover para baixo"
										>
											<ArrowDownIcon size={13} />
										</button>
										<button
											type="button"
											className="gvh-mg-icon-btn is-danger"
											onClick={() => removeListItem("videos", idx)}
											title="Remover da nota"
										>
											<TrashIcon size={13} />
										</button>
									</div>
								</div>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);
};
