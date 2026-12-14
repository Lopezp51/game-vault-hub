import React, { useEffect } from "react";
import type { ClassifiedScreenshot, ClassifiedVideo } from "../../data/gameMedia";
import {
	ChevronLeftIcon,
	ChevronRightIcon,
	ExternalLinkIcon,
	FileTextIcon,
	FilmIcon,
	PlayIcon,
	XIcon,
} from "../icons/ConsoleIcons";
import { LocalVideoThumb } from "./LocalVideoThumb";
import { useI18n } from "../../i18n/react";

export type GalleryLightboxItem =
	| {
			type: "screenshot";
			raw: string;
			data: ClassifiedScreenshot;
			resolvedUrl: string | null;
	  }
	| {
			type: "video";
			raw: string;
			data: ClassifiedVideo;
			resolvedUrl: string | null;
	  };

interface GalleryLightboxProps {
	gameTitle: string;
	items: GalleryLightboxItem[];
	activeIndex: number;
	onChangeIndex: (index: number) => void;
	onClose: () => void;
	onOpenItem: (raw: string) => void;
}

export const GalleryLightbox: React.FC<GalleryLightboxProps> = ({
	gameTitle,
	items,
	activeIndex,
	onChangeIndex,
	onClose,
	onOpenItem,
}) => {
	const { L, t } = useI18n();
	const safeIndex = Math.max(0, Math.min(activeIndex, items.length - 1));
	const current = items[safeIndex];
	const total = items.length;

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				e.stopPropagation();
				onClose();
			} else if (e.key === "ArrowLeft" && total > 1) {
				e.preventDefault();
				e.stopPropagation();
				onChangeIndex((safeIndex - 1 + total) % total);
			} else if (e.key === "ArrowRight" && total > 1) {
				e.preventDefault();
				e.stopPropagation();
				onChangeIndex((safeIndex + 1) % total);
			}
		};
		window.addEventListener("keydown", handleKeyDown, true);
		return () => window.removeEventListener("keydown", handleKeyDown, true);
	}, [onClose, onChangeIndex, safeIndex, total]);

	if (!current) return null;

	const isExternal = current.data.isExternal;
	const openLabel =
		current.type === "video" && current.data.kind === "youtube"
			? L("Abrir no YouTube", "Open on YouTube")
			: isExternal
				? L("Abrir link externo", "Open external link")
				: L("Abrir no Obsidian", "Open in Obsidian");

	return (
		<div
			className="gvh-lightbox-backdrop"
			onClick={(e) => {
				e.stopPropagation();
				onClose();
			}}
		>
			<div
				className="gvh-lightbox-shell"
				onClick={(e) => e.stopPropagation()}
				role="dialog"
				aria-modal="true"
				aria-label={L(`Galeria de ${gameTitle}`, `${gameTitle} gallery`)}
			>
				<div className="gvh-lightbox-topbar">
					<div className="gvh-lightbox-meta">
						<span className="gvh-lightbox-counter">
							{safeIndex + 1} / {total}
						</span>
						<span className="gvh-lightbox-kind-pill">
							{current.type === "screenshot"
								? "Screenshot"
								: current.data.kind === "youtube"
									? "YouTube"
									: current.data.kind === "local"
										? L("Vídeo Local", "Local Video")
										: current.data.kind === "twitch"
											? "Twitch"
											: L("Vídeo", "Video")}
						</span>
						<span className="gvh-lightbox-title">{current.data.displayLabel}</span>
					</div>

					<div className="gvh-lightbox-actions">
						<button
							type="button"
							className="gvh-secondary-btn gvh-top-glass-btn"
							onClick={() => onOpenItem(current.raw)}
						>
							{isExternal ? <ExternalLinkIcon size={13} /> : <FileTextIcon size={13} />}
							<span>{openLabel}</span>
						</button>
						<button
							type="button"
							className="gvh-modal-close is-static gvh-top-glass-btn"
							onClick={onClose}
							aria-label={L("Fechar galeria", "Close gallery")}
							title={L("Fechar (Esc)", "Close (Esc)")}
						>
							<XIcon size={16} />
						</button>
					</div>
				</div>

				<div className="gvh-lightbox-stage">
					{total > 1 && (
						<button
							type="button"
							className="gvh-lightbox-nav is-prev"
							onClick={() => onChangeIndex((safeIndex - 1 + total) % total)}
							aria-label={t("common.previous")}
							title={`${t("common.previous")} (←)`}
						>
							<ChevronLeftIcon size={22} />
						</button>
					)}

					<div className="gvh-lightbox-media-frame">
						{current.type === "screenshot" ? (
							current.resolvedUrl ? (
								<img
									src={current.resolvedUrl}
									alt={current.data.displayLabel}
									className="gvh-lightbox-img"
								/>
							) : (
								<div className="gvh-lightbox-empty">
									<strong>{L("Imagem não encontrada no cofre", "Image not found in vault")}</strong>
									<code>{current.data.src}</code>
								</div>
							)
						) : current.data.kind === "local" ? (
							current.resolvedUrl ? (
								<video
									key={current.resolvedUrl}
									src={current.resolvedUrl}
									controls
									autoPlay
									playsInline
									className="gvh-lightbox-video"
								/>
							) : (
								<div className="gvh-lightbox-empty">
									<FilmIcon size={32} />
									<strong>{L("Vídeo local não encontrado no cofre", "Local video not found in vault")}</strong>
									<code>{current.data.src}</code>
								</div>
							)
						) : current.data.kind === "youtube" && current.data.embedUrl ? (
							<div className="gvh-lightbox-embed-wrap">
								<iframe
									key={current.data.embedUrl}
									src={current.data.embedUrl}
									title={current.data.displayLabel}
									className="gvh-lightbox-embed"
									allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
									allowFullScreen
								/>
							</div>
						) : (
							<div className="gvh-lightbox-empty">
								<FilmIcon size={36} />
								<strong>{current.data.displayLabel}</strong>
								<code>{current.data.src}</code>
								<button
									type="button"
									className="gvh-add-btn"
									onClick={() => onOpenItem(current.raw)}
								>
									<ExternalLinkIcon size={14} />
									<span>{L("Abrir vídeo no navegador", "Open video in browser")}</span>
								</button>
							</div>
						)}
					</div>

					{total > 1 && (
						<button
							type="button"
							className="gvh-lightbox-nav is-next"
							onClick={() => onChangeIndex((safeIndex + 1) % total)}
							aria-label={t("common.next")}
							title={`${t("common.next")} (→)`}
						>
							<ChevronRightIcon size={22} />
						</button>
					)}
				</div>

				{current.data.caption && (
					<div className="gvh-lightbox-caption-bar">
						<span>{current.data.caption}</span>
					</div>
				)}

				{total > 1 && (
					<div className="gvh-lightbox-strip">
						{items.map((item, idx) => {
							const active = idx === safeIndex;
							const thumbSrc =
								item.type === "screenshot"
									? item.resolvedUrl
									: item.data.thumbUrl;
							return (
								<button
									key={`${item.type}-${item.raw}-${idx}`}
									type="button"
									className={`gvh-lightbox-thumb ${active ? "is-active" : ""}`}
									onClick={() => onChangeIndex(idx)}
									title={item.data.displayLabel}
								>
									{thumbSrc ? (
										<img src={thumbSrc} alt="" />
									) : item.type === "video" && item.data.kind === "local" ? (
										<LocalVideoThumb src={item.resolvedUrl} compact />
									) : (
										<span className="gvh-lightbox-thumb-fallback">
											<FilmIcon size={15} />
										</span>
									)}
									{item.type === "video" && (
										<span className="gvh-lightbox-thumb-play">
											<PlayIcon size={10} />
										</span>
									)}
								</button>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);
};
