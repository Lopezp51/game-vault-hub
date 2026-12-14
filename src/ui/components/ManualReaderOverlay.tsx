import React, { useEffect, useState } from "react";
import type { ClassifiedManual } from "../../data/gameMedia";
import { BookOpenIcon, ExternalLinkIcon, FileTextIcon, XIcon } from "../icons/ConsoleIcons";
import { useI18n } from "../../i18n/react";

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
	const { L } = useI18n();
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
		? L("Abrir no navegador", "Open in browser")
		: L("Abrir em aba do Obsidian", "Open in Obsidian tab");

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
				aria-label={L(`Manual de ${gameTitle}`, `${gameTitle} manual`)}
			>
				<div className="gvh-manual-header">
					<div className="gvh-manual-title-wrap">
						<span className="gvh-manual-badge-icon">
							<BookOpenIcon size={16} />
						</span>
						<div className="gvh-manual-title-text">
							<span className="gvh-manual-eyebrow">
								{L("MANUAL DO JOGO", "GAME MANUAL")} · {gameTitle}
							</span>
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
								{imageZoomed ? L("Ajustar à tela", "Fit to screen") : L("Zoom 100%", "100% Zoom")}
							</button>
						)}
						<button
							type="button"
							className="gvh-secondary-btn"
							onClick={onOpenExternalOrTab}
							title={
								manual.isExternal
									? L("Abrir link do manual no navegador padrão", "Open manual link in default browser")
									: L(
											"Abrir este arquivo no leitor nativo de PDF/mídia em uma nova aba do Obsidian",
											"Open this file in Obsidian's native PDF/media viewer in a new tab"
										)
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
							aria-label={L("Fechar manual", "Close manual")}
							title={L("Fechar leitor (Esc)", "Close reader (Esc)")}
						>
							<XIcon size={16} />
						</button>
					</div>
				</div>

				{manual.isExternal && (
					<div className="gvh-manual-hint-bar">
						<span>
							{L("Visualização externa", "External preview")} ({manual.src}).{" "}
							{L(
								"Se o site bloquear exibição embutida, use",
								"If the site blocks embedded viewing, use"
							)}{" "}
							<strong>{L("Abrir no navegador", "Open in browser")}</strong>.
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
									? L(
											"Pré-visualização embutida indisponível para este formato",
											"Embedded preview unavailable for this format"
										)
									: L(
											"Arquivo do manual não encontrado no cofre",
											"Manual file not found in vault"
										)}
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
