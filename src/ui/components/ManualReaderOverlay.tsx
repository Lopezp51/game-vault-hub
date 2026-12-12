import React, { useEffect, useState } from "react";
import type { ClassifiedManual } from "../../data/gameMedia";
import { BookOpenIcon, ExternalLinkIcon, FileTextIcon, XIcon } from "../icons/ConsoleIcons";

interface ManualReaderOverlayProps {
	gameTitle: string;
	manual: ClassifiedManual;
	resolvedUrl: string | null;
	onClose: () => void;
	onOpenExternalOrTab: () => void;
}

export const ManualReaderOverlay: React.FC<ManualReaderOverlayProps> = ({
	gameTitle,
	manual,
	resolvedUrl,
	onClose,
	onOpenExternalOrTab,
}) => {
	const [imageZoomed, setImageZoomed] = useState(false);

	useEffect(() => {
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				e.stopPropagation();
				onClose();
			}
		};
		window.addEventListener("keydown", handleKeyDown, true);
		return () => window.removeEventListener("keydown", handleKeyDown, true);
	}, [onClose]);

	const openBtnLabel = manual.isExternal
		? "Abrir no navegador"
		: "Abrir em aba do Obsidian";

	const isPdf = manual.kind === "local-pdf" || manual.kind === "external-pdf";
	const isImage = manual.kind === "local-image";
	const isExternalWeb = manual.kind === "external-web";

	return (
		<div
			className="gvh-manual-backdrop"
			onClick={(e) => {
				e.stopPropagation();
				onClose();
			}}
		>
			<div
				className="gvh-manual-shell"
				onClick={(e) => e.stopPropagation()}
				role="dialog"
				aria-modal="true"
				aria-label={`Manual de ${gameTitle}`}
			>
				<div className="gvh-manual-header">
					<div className="gvh-manual-title-wrap">
						<span className="gvh-manual-badge-icon">
							<BookOpenIcon size={16} />
						</span>
						<div className="gvh-manual-title-text">
							<span className="gvh-manual-eyebrow">MANUAL DO JOGO · {gameTitle}</span>
							<strong className="gvh-manual-heading">{manual.displayLabel}</strong>
						</div>
					</div>

					<div className="gvh-manual-actions">
						{isImage && resolvedUrl && (
							<button
								type="button"
								className="gvh-secondary-btn"
								onClick={() => setImageZoomed((z) => !z)}
							>
								{imageZoomed ? "Ajustar à tela" : "Zoom 100%"}
							</button>
						)}
						<button
							type="button"
							className="gvh-secondary-btn"
							onClick={onOpenExternalOrTab}
							title={
								manual.isExternal
									? "Abrir link do manual no navegador padrão"
									: "Abrir este arquivo no leitor nativo de PDF/mídia em uma nova aba do Obsidian"
							}
						>
							{manual.isExternal ? (
								<ExternalLinkIcon size={13} />
							) : (
								<FileTextIcon size={13} />
							)}
							<span>{openBtnLabel}</span>
						</button>
						<button
							type="button"
							className="gvh-modal-close is-static"
							onClick={onClose}
							aria-label="Fechar manual"
							title="Fechar leitor (Esc)"
						>
							<XIcon size={16} />
						</button>
					</div>
				</div>

				{manual.isExternal && (
					<div className="gvh-manual-hint-bar">
						<span>
							Visualização externa ({manual.src}). Se o site bloquear exibição embutida, use{" "}
							<strong>Abrir no navegador</strong>.
						</span>
					</div>
				)}

				<div className="gvh-manual-stage">
					{isImage && resolvedUrl ? (
						<div className={`gvh-manual-image-scroll ${imageZoomed ? "is-zoomed" : ""}`}>
							<img
								src={resolvedUrl}
								alt={manual.displayLabel}
								className="gvh-manual-image"
								onClick={() => setImageZoomed((z) => !z)}
							/>
						</div>
					) : (isPdf || isExternalWeb) && resolvedUrl ? (
						<iframe
							src={resolvedUrl}
							title={manual.displayLabel}
							className="gvh-manual-iframe"
						/>
					) : (
						<div className="gvh-manual-fallback">
							<BookOpenIcon size={36} />
							<strong>
								{resolvedUrl
									? "Pré-visualização embutida indisponível para este formato"
									: "Arquivo do manual não encontrado no cofre"}
							</strong>
							<code>{manual.src}</code>
							<button
								type="button"
								className="gvh-add-btn"
								onClick={onOpenExternalOrTab}
							>
								<ExternalLinkIcon size={14} />
								<span>{openBtnLabel}</span>
							</button>
						</div>
					)}
				</div>
			</div>
		</div>
	);
};
