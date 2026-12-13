import React from "react";
import type { FranchiseSummary } from "../../data/franchiseAndDlc";
import { getRatingColor } from "../../data/consoles";
import {
	CalendarIcon,
	ClockIcon,
	LayersIcon,
	StarIcon,
	TagIcon,
	XIcon,
} from "../icons/ConsoleIcons";
import { PlatinumRibbon } from "./PlatinumRibbon";

interface FranchiseBannerProps {
	summary: FranchiseSummary;
	isChronological: boolean;
	includingDlcs: boolean;
	onToggleChronological: () => void;
	onToggleIncludeDlcs: () => void;
	onClearFranchise: () => void;
}

export const FranchiseBanner: React.FC<FranchiseBannerProps> = ({
	summary,
	isChronological,
	includingDlcs,
	onToggleChronological,
	onToggleIncludeDlcs,
	onClearFranchise,
}) => {
	return (
		<div className="gvh-saga-banner">
			{summary.backdropUrl && (
				<img src={summary.backdropUrl} alt="" className="gvh-saga-bg" />
			)}
			<div className="gvh-saga-scrim" />

			<div className="gvh-saga-inner">
				<div className="gvh-saga-left">
					<div className="gvh-saga-eyebrow">
						<TagIcon size={12} />
						<span>FRANQUIA / SAGA</span>
						{summary.yearRange && (
							<span className="gvh-saga-years">
								{summary.yearRange.min === summary.yearRange.max
									? summary.yearRange.min
									: `${summary.yearRange.min}–${summary.yearRange.max}`}
							</span>
						)}
					</div>

					<h2 className="gvh-saga-title">{summary.name}</h2>

					<div className="gvh-saga-progress-wrap">
						<div className="gvh-saga-progress-head">
							<span>
								<strong>{summary.finishedCount}</strong> de{" "}
								<strong>{summary.totalCount}</strong>{" "}
								{summary.totalCount === 1 ? "jogo finalizado" : "jogos finalizados"}
							</span>
							<strong>{summary.completionPercent}%</strong>
						</div>
						<div className="gvh-saga-progress-track">
							<div
								className="gvh-saga-progress-fill"
								style={{ width: `${summary.completionPercent}%` }}
							/>
						</div>
					</div>
				</div>

				<div className="gvh-saga-right">
					<div className="gvh-saga-stats">
						{summary.platinumCount > 0 && (
							<div className="gvh-saga-stat">
								<PlatinumRibbon size={15} />
								<span>
									<strong>{summary.platinumCount}</strong>{" "}
									{summary.platinumCount === 1 ? "platina" : "platinas"}
								</span>
							</div>
						)}
						{summary.totalHours > 0 && (
							<div className="gvh-saga-stat">
								<ClockIcon size={13} />
								<span>
									<strong>{summary.totalHours.toLocaleString("pt-BR")}h</strong> totais
								</span>
							</div>
						)}
						{summary.averageRating !== null && (
							<div className="gvh-saga-stat">
								<StarIcon size={13} />
								<span style={{ color: getRatingColor(summary.averageRating) }}>
									<strong>{summary.averageRating}</strong> média
								</span>
							</div>
						)}
						{summary.dlcCount > 0 && (
							<div className="gvh-saga-stat">
								<LayersIcon size={13} />
								<span>
									<strong>{summary.dlcCount}</strong>{" "}
									{summary.dlcCount === 1 ? "DLC" : "DLCs"}
								</span>
							</div>
						)}
					</div>

					<div className="gvh-saga-actions">
						<button
							type="button"
							className={`gvh-secondary-btn gvh-saga-btn ${isChronological ? "is-active" : ""}`}
							onClick={onToggleChronological}
							title="Ordenar jogos da franquia por data de lançamento (mais antigo primeiro)"
						>
							<CalendarIcon size={13} />
							<span>
								{isChronological ? "Ordem Cronológica ✓" : "Ordem Cronológica"}
							</span>
						</button>

						{summary.dlcCount > 0 && (
							<button
								type="button"
								className={`gvh-secondary-btn gvh-saga-btn ${includingDlcs ? "is-active" : ""}`}
								onClick={onToggleIncludeDlcs}
								title="Mostrar ou ocultar DLCs desta franquia na grade"
							>
								<LayersIcon size={13} />
								<span>{includingDlcs ? "Ocultar DLCs" : `Mostrar DLCs (${summary.dlcCount})`}</span>
							</button>
						)}

						<button
							type="button"
							className="gvh-secondary-btn gvh-saga-btn"
							onClick={onClearFranchise}
							title="Sair da visão de franquia"
						>
							<XIcon size={13} />
							<span>Limpar</span>
						</button>
					</div>
				</div>
			</div>
		</div>
	);
};
