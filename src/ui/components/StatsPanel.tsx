import React from "react";
import type { ConsoleFamilyId } from "../../types/game";
import type { CollectionStats } from "../../data/filterAndSort";
import { getStatusDef } from "../../data/consoles";
import { SparklesIcon, StatusIcon } from "../icons/ConsoleIcons";

interface StatsPanelProps {
	stats: CollectionStats;
	onFilterFamily: (family: ConsoleFamilyId) => void;
	onFilterMissingCovers: () => void;
	onFilterMissingRatings: () => void;
	onFilterStatus: (status: string) => void;
	onOpenWrapped?: () => void;
}

function formatBRL(value: number): string {
	return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export const StatsPanel: React.FC<StatsPanelProps> = ({
	stats,
	onFilterFamily,
	onFilterMissingCovers,
	onFilterMissingRatings,
	onFilterStatus,
	onOpenWrapped,
}) => {
	const maxFamily = Math.max(1, ...stats.byFamily.map((f) => f.count));
	const maxStatus = Math.max(1, ...stats.byStatus.map((s) => s.count));

	return (
		<div className="gvh-stats-panel">
			{onOpenWrapped && (
				<div className="gvh-wrap-stats-bar">
					<span className="gvh-wrap-stats-bar-copy">
						<SparklesIcon size={13} />
						<span>Quer ver o resumo por ano, pódio GOTY e linha do tempo mensal?</span>
					</span>
					<button
						type="button"
						className="gvh-secondary-btn gvh-wrap-stats-cta"
						onClick={onOpenWrapped}
					>
						<SparklesIcon size={13} />
						<span>Abrir Retrospectiva Anual</span>
					</button>
				</div>
			)}
			<div className="gvh-stats-kpis">
				<div className="gvh-kpi">
					<span className="gvh-kpi-label">Total de Jogos</span>
					<strong className="gvh-kpi-value">{stats.totalGames}</strong>
				</div>
				<div className="gvh-kpi">
					<span className="gvh-kpi-label">Finalizados</span>
					<strong className="gvh-kpi-value" style={{ color: "#60a5fa" }}>
						{stats.finishedCount}
					</strong>
				</div>
				<div className="gvh-kpi">
					<span className="gvh-kpi-label">Jogando</span>
					<strong className="gvh-kpi-value" style={{ color: "#4ade80" }}>
						{stats.playingCount}
					</strong>
				</div>
				<div className="gvh-kpi">
					<span className="gvh-kpi-label">🏆 Platinados</span>
					<strong className="gvh-kpi-value" style={{ color: "#facc15" }}>
						{stats.platinumCount}
					</strong>
				</div>
				<div className="gvh-kpi">
					<span className="gvh-kpi-label">Horas Jogadas</span>
					<strong className="gvh-kpi-value">{stats.totalHours.toLocaleString("pt-BR")}h</strong>
				</div>
				<div className="gvh-kpi">
					<span className="gvh-kpi-label">Nota Média</span>
					<strong className="gvh-kpi-value">
						{stats.averageRating !== null ? `★ ${stats.averageRating}` : "—"}
					</strong>
					{stats.ratedCount > 0 && <small>{stats.ratedCount} avaliados</small>}
				</div>
				<div className="gvh-kpi">
					<span className="gvh-kpi-label">Total Pago</span>
					<strong className="gvh-kpi-value">{formatBRL(stats.totalPaidValue)}</strong>
					{stats.totalSavings > 0 && (
						<small className="gvh-kpi-positive">
							Economia: {formatBRL(stats.totalSavings)}
						</small>
					)}
				</div>
				<button
					type="button"
					className="gvh-kpi gvh-kpi-clickable"
					onClick={onFilterMissingCovers}
					title="Filtrar jogos sem capa para completar no SteamGridDB"
				>
					<span className="gvh-kpi-label">🖼️ Sem Capa</span>
					<strong className="gvh-kpi-value">{stats.missingCoverCount}</strong>
					<small>Clique para filtrar</small>
				</button>
				<button
					type="button"
					className="gvh-kpi gvh-kpi-clickable"
					onClick={onFilterMissingRatings}
					title="Filtrar jogos ainda sem nota pessoal"
				>
					<span className="gvh-kpi-label">☆ Sem Nota</span>
					<strong className="gvh-kpi-value">{stats.missingRatingCount}</strong>
					<small>Clique para filtrar</small>
				</button>
			</div>

			<div className="gvh-stats-charts">
				<div className="gvh-stats-box">
					<h4>Por Família de Console</h4>
					<div className="gvh-bar-list">
						{stats.byFamily.map((item) => (
							<button
								key={item.id}
								type="button"
								className="gvh-bar-row"
								onClick={() => onFilterFamily(item.id)}
							>
								<span className="gvh-bar-name">{item.label}</span>
								<div className="gvh-bar-track">
									<div
										className="gvh-bar-fill"
										style={{
											width: `${(item.count / maxFamily) * 100}%`,
											backgroundColor: item.color,
										}}
									/>
								</div>
								<span className="gvh-bar-val">{item.count}</span>
							</button>
						))}
					</div>
				</div>

				<div className="gvh-stats-box">
					<h4>Por Status</h4>
					<div className="gvh-bar-list">
						{stats.byStatus.map((item) => {
							const stDef = getStatusDef(item.status === "Sem status" ? "" : item.status);
							return (
								<button
									key={item.status}
									type="button"
									className="gvh-bar-row"
									onClick={() =>
										onFilterStatus(item.status === "Sem status" ? "__empty__" : item.status)
									}
								>
									<span className="gvh-bar-name gvh-bar-name-status">
										<StatusIcon
											status={item.status === "Sem status" ? "" : item.status}
											size={12}
											color={stDef.color}
										/>
										<span>{stDef.label}</span>
									</span>
									<div className="gvh-bar-track">
										<div
											className="gvh-bar-fill"
											style={{
												width: `${(item.count / maxStatus) * 100}%`,
												backgroundColor: stDef.color,
											}}
										/>
									</div>
									<span className="gvh-bar-val">{item.count}</span>
								</button>
							);
						})}
					</div>
				</div>
			</div>
		</div>
	);
};

