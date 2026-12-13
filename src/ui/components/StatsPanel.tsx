import React, { useState } from "react";
import type { ConsoleFamilyId, EstimatedBucket, GameRecord } from "../../types/game";
import type { CollectionStats } from "../../data/filterAndSort";
import type { CollectionAnalytics } from "../../data/collectionAnalytics";
import { getStatusDef } from "../../data/consoles";
import {
	BarChartIcon,
	ClockIcon,
	ConsoleFamilyIcon,
	SparklesIcon,
	StatusIcon,
	ZapIcon,
} from "../icons/ConsoleIcons";
import { PlatinumRibbon } from "./PlatinumRibbon";

type StatsTabId = "overview" | "value" | "backlog" | "completion";

interface StatsPanelProps {
	stats: CollectionStats;
	analytics: CollectionAnalytics;
	activeEstimatedBucket?: EstimatedBucket | null;
	activeShamePile?: boolean;
	onFilterFamily: (family: ConsoleFamilyId) => void;
	onFilterMissingCovers: () => void;
	onFilterMissingRatings: () => void;
	onFilterStatus: (status: string) => void;
	onFilterShamePile: () => void;
	onFilterBacklogBucket: (bucket: EstimatedBucket | null) => void;
	onFilterGenre: (genre: string) => void;
	onOpenGame: (game: GameRecord) => void;
	onOpenWrapped?: () => void;
}

function formatBRL(value: number): string {
	return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export const StatsPanel: React.FC<StatsPanelProps> = ({
	stats,
	analytics,
	activeEstimatedBucket = null,
	activeShamePile = false,
	onFilterFamily,
	onFilterMissingCovers,
	onFilterMissingRatings,
	onFilterStatus,
	onFilterShamePile,
	onFilterBacklogBucket,
	onFilterGenre,
	onOpenGame,
	onOpenWrapped,
}) => {
	const [activeTab, setActiveTab] = useState<StatsTabId>("overview");

	const maxFamily = Math.max(1, ...stats.byFamily.map((f) => f.count));
	const maxStatus = Math.max(1, ...stats.byStatus.map((s) => s.count));

	const { valueMetrics, backlogHealth, completionMetrics } = analytics;
	const maxRatingBucket = Math.max(
		1,
		...completionMetrics.ratingCurve.map((b) => b.count)
	);

	return (
		<div className="gvh-stats-panel">
			{/* Compact Analytics Tab Bar + Retrospectiva Shortcut */}
			<div className="gvh-an-header">
				<div className="gvh-an-tabs" role="tablist" aria-label="Seções de estatísticas">
					{(
						[
							["overview", "Visão Geral"],
							["value", "Custo-Benefício"],
							["backlog", "Saúde do Backlog"],
							["completion", "Conclusão & Padrões"],
						] as Array<[StatsTabId, string]>
					).map(([id, label]) => (
						<button
							key={id}
							type="button"
							role="tab"
							aria-selected={activeTab === id}
							className={`gvh-an-tab ${activeTab === id ? "is-active" : ""}`}
							onClick={() => setActiveTab(id)}
						>
							{label}
						</button>
					))}
				</div>

				{onOpenWrapped && (
					<button
						type="button"
						className="gvh-secondary-btn gvh-an-wrapped-btn"
						onClick={onOpenWrapped}
					>
						<SparklesIcon size={13} />
						<span>Retrospectiva Anual</span>
					</button>
				)}
			</div>

			{/* ==================== TAB 1: VISÃO GERAL ==================== */}
			{activeTab === "overview" && (
				<>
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
							<span className="gvh-kpi-label">
								<PlatinumRibbon size={13} /> Platinados
							</span>
							<strong className="gvh-kpi-value" style={{ color: "#38bdf8" }}>
								{stats.platinumCount}
							</strong>
						</div>
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">Horas Jogadas</span>
							<strong className="gvh-kpi-value">
								{stats.totalHours.toLocaleString("pt-BR")}h
							</strong>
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
									const stDef = getStatusDef(
										item.status === "Sem status" ? "" : item.status
									);
									return (
										<button
											key={item.status}
											type="button"
											className="gvh-bar-row"
											onClick={() =>
												onFilterStatus(
													item.status === "Sem status" ? "__empty__" : item.status
												)
											}
										>
											<span className="gvh-bar-name">
												<StatusIcon
													status={item.status === "Sem status" ? "" : item.status}
													size={11}
													color={stDef.color}
												/>
												{stDef.label}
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
				</>
			)}

			{/* ==================== TAB 2: CUSTO-BENEFÍCIO & SHAME PILE ==================== */}
			{activeTab === "value" && (
				<div className="gvh-an-section">
					<div className="gvh-an-kpi-row">
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">Custo Médio / Hora</span>
							<strong className="gvh-kpi-value is-an-green">
								{valueMetrics.avgCostPerHour !== null
									? `${formatBRL(valueMetrics.avgCostPerHour)}/h`
									: "—"}
							</strong>
							<small>
								{valueMetrics.paidPlayedCount > 0
									? `${valueMetrics.paidPlayedCount} pagos com ≥1h (${valueMetrics.totalHoursPlayedPaid.toLocaleString("pt-BR")}h)`
									: "Registre valor_pago e horas"}
							</small>
						</div>

						<div className="gvh-kpi">
							<span className="gvh-kpi-label">Total Pago (Recorte)</span>
							<strong className="gvh-kpi-value">
								{formatBRL(stats.totalPaidValue)}
							</strong>
							<small>
								{stats.totalSavings > 0
									? `Economia: ${formatBRL(stats.totalSavings)}`
									: "Baseado em valor_pago"}
							</small>
						</div>

						<button
							type="button"
							className={`gvh-kpi gvh-kpi-clickable gvh-an-shame-kpi ${activeShamePile ? "is-active" : ""}`}
							disabled={!activeShamePile && valueMetrics.shamePileCount === 0}
							onClick={onFilterShamePile}
							title="Filtrar na Biblioteca todos os jogos comprados ainda com 0h jogadas"
						>
							<span className="gvh-kpi-label">Comprados sem Jogar (0h)</span>
							<strong className="gvh-kpi-value is-an-amber">
								{valueMetrics.shamePileCount} jogos
							</strong>
							<small>
								{valueMetrics.shamePileCount > 0
									? `${formatBRL(valueMetrics.shamePileTotalPaid)} parados · Clique para filtrar`
									: "Nenhum jogo pago parado!"}
							</small>
						</button>
					</div>

					<div className="gvh-stats-charts">
						<div className="gvh-stats-box">
							<h4>Top 5 — Melhor Custo-Benefício (R$/h)</h4>
							{valueMetrics.bestValueGames.length === 0 ? (
								<div className="gvh-an-empty">
									Sem jogos pagos com pelo menos 1h jogada neste recorte.
								</div>
							) : (
								<div className="gvh-an-rank-list">
									{valueMetrics.bestValueGames.map((item, idx) => (
										<button
											key={item.game.filePath}
											type="button"
											className="gvh-an-rank-row"
											onClick={() => onOpenGame(item.game)}
										>
											<span className="gvh-an-rank-num">#{idx + 1}</span>
											<div className="gvh-an-rank-thumb">
												{item.game.coverUrl ? (
													<img src={item.game.coverUrl} alt="" loading="lazy" />
												) : (
													<ConsoleFamilyIcon
														family={item.game.consoleFamilies[0] ?? "unassigned"}
														size={13}
													/>
												)}
											</div>
											<div className="gvh-an-rank-main">
												<strong>{item.game.title}</strong>
												<span>
													{formatBRL(item.paid)} em {item.hours}h
												</span>
											</div>
											<span className="gvh-an-pill is-green">
												{formatBRL(item.costPerHour)}/h
											</span>
										</button>
									))}
								</div>
							)}
						</div>

						<div className="gvh-stats-box">
							<div className="gvh-an-box-head">
								<h4>Shame Pile — Mais Caros Ainda em 0h</h4>
								{valueMetrics.shamePileCount > 0 && (
									<button
										type="button"
										className="gvh-quick-btn"
										onClick={onFilterShamePile}
									>
										Ver todos ({valueMetrics.shamePileCount})
									</button>
								)}
							</div>
							{valueMetrics.shamePileTopExpensive.length === 0 ? (
								<div className="gvh-an-empty">
									Zero jogos comprados sem jogar neste recorte!
								</div>
							) : (
								<div className="gvh-an-rank-list">
									{valueMetrics.shamePileTopExpensive.map((item, idx) => (
										<button
											key={item.game.filePath}
											type="button"
											className="gvh-an-rank-row"
											onClick={() => onOpenGame(item.game)}
										>
											<span className="gvh-an-rank-num">#{idx + 1}</span>
											<div className="gvh-an-rank-thumb">
												{item.game.coverUrl ? (
													<img src={item.game.coverUrl} alt="" loading="lazy" />
												) : (
													<ConsoleFamilyIcon
														family={item.game.consoleFamilies[0] ?? "unassigned"}
														size={13}
													/>
												)}
											</div>
											<div className="gvh-an-rank-main">
												<strong>{item.game.title}</strong>
												<span>
													{item.game.plataformas.slice(0, 2).join(" · ") || "Sem plat."}
													{item.game.dataCompra ? ` · ${item.game.dataCompra}` : ""}
												</span>
											</div>
											<span className="gvh-an-pill is-amber">
												{formatBRL(item.paid)}
											</span>
										</button>
									))}
								</div>
							)}
						</div>
					</div>
				</div>
			)}

			{/* ==================== TAB 3: SAÚDE DO BACKLOG ==================== */}
			{activeTab === "backlog" && (
				<div className="gvh-an-section">
					<div className="gvh-an-kpi-row is-4">
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">Jogos no Backlog</span>
							<strong className="gvh-kpi-value" style={{ color: "var(--gvh-accent)" }}>
								{backlogHealth.totalBacklog}
							</strong>
							<small>
								{backlogHealth.withEstimateCount} com duração estimada
							</small>
						</div>

						<div className="gvh-kpi">
							<span className="gvh-kpi-label">Horas Estimadas</span>
							<strong className="gvh-kpi-value is-an-sky">
								~{backlogHealth.totalEstimatedHours.toLocaleString("pt-BR")}h
							</strong>
							<small>
								IGDB/RAWG em {backlogHealth.withEstimateCount}/{backlogHealth.totalBacklog}{" "}
								jogos
							</small>
						</div>

						<div className="gvh-kpi">
							<span className="gvh-kpi-label">Duração Média</span>
							<strong className="gvh-kpi-value">
								{backlogHealth.avgEstimatedHours !== null
									? `~${backlogHealth.avgEstimatedHours}h`
									: "—"}
							</strong>
							<small>por jogo estimado do backlog</small>
						</div>

						<div className="gvh-kpi">
							<span className="gvh-kpi-label">Sem Estimativa</span>
							<strong className="gvh-kpi-value">
								{backlogHealth.withoutEstimateCount}
							</strong>
							<small>Atualize via IGDB nas Configurações</small>
						</div>
					</div>

					<div className="gvh-stats-charts">
						<div className="gvh-stats-box">
							<div className="gvh-an-box-head">
								<h4>Faixas de Duração do Backlog (Clique para Filtrar)</h4>
								{activeEstimatedBucket && (
									<button
										type="button"
										className="gvh-quick-btn"
										onClick={() => onFilterBacklogBucket(null)}
									>
										Limpar filtro
									</button>
								)}
							</div>
							<div className="gvh-an-buckets-grid">
								{backlogHealth.buckets.map((b) => {
									const isActive = activeEstimatedBucket === b.id;
									return (
										<button
											key={b.id}
											type="button"
											disabled={!isActive && b.count === 0}
											className={`gvh-an-bucket-card is-${b.id} ${isActive ? "is-active" : ""}`}
											onClick={() => onFilterBacklogBucket(isActive ? null : b.id)}
											title={
												isActive
													? "Clique para limpar o filtro de duração do Backlog"
													: `Filtrar Backlog: ${b.label} (${b.rangeLabel})`
											}
										>
											<span className="gvh-an-bucket-range">
												<ClockIcon size={11} /> {b.rangeLabel}
											</span>
											<strong className="gvh-an-bucket-title">{b.label}</strong>
											<span className="gvh-an-bucket-count">
												{b.count} {b.count === 1 ? "jogo" : "jogos"}
											</span>
											<small>~{b.totalHours.toLocaleString("pt-BR")}h totais</small>
										</button>
									);
								})}
							</div>
						</div>

						<div className="gvh-stats-box">
							<h4>
								<ZapIcon size={12} /> Zere Rápido — Mais Curtos do Backlog
							</h4>
							{backlogHealth.quickWins.length === 0 ? (
								<div className="gvh-an-empty">
									Nenhum jogo no Backlog com tempo estimado preenchido.
								</div>
							) : (
								<div className="gvh-an-rank-list">
									{backlogHealth.quickWins.map((item) => (
										<button
											key={item.game.filePath}
											type="button"
											className="gvh-an-rank-row"
											onClick={() => onOpenGame(item.game)}
										>
											<div className="gvh-an-rank-thumb">
												{item.game.coverUrl ? (
													<img src={item.game.coverUrl} alt="" loading="lazy" />
												) : (
													<ConsoleFamilyIcon
														family={item.game.consoleFamilies[0] ?? "unassigned"}
														size={13}
													/>
												)}
											</div>
											<div className="gvh-an-rank-main">
												<strong>{item.game.title}</strong>
												<span>
													{item.game.plataformas.slice(0, 2).join(" · ") || "Sem plat."}
													{item.game.metacritic ? ` · MC ${item.game.metacritic}` : ""}
												</span>
											</div>
											<span className="gvh-an-pill is-sky">
												~{item.estimatedHours}h
											</span>
										</button>
									))}
								</div>
							)}
						</div>
					</div>
				</div>
			)}

			{/* ==================== TAB 4: CONCLUSÃO & PADRÕES ==================== */}
			{activeTab === "completion" && (
				<div className="gvh-an-section">
					<div className="gvh-an-comp-top">
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">Taxa de Conclusão Global</span>
							<strong className="gvh-kpi-value is-an-green">
								{completionMetrics.globalRate !== null
									? `${completionMetrics.globalRate}%`
									: "—"}
							</strong>
							<small>
								{completionMetrics.finishedCount} finalizados vs.{" "}
								{completionMetrics.droppedCount} dropados
							</small>
						</div>

						<div className="gvh-stats-box gvh-an-curve-box">
							<h4>
								<BarChartIcon size={12} /> Curva das Suas Notas Pessoais
							</h4>
							<div className="gvh-an-curve-bars">
								{completionMetrics.ratingCurve.map((b) => {
									const pct =
										b.count === 0
											? 0
											: Math.max(12, Math.round((b.count / maxRatingBucket) * 100));
									return (
										<div key={b.label} className="gvh-an-curve-col">
											<span className="gvh-an-curve-num">
												{b.count > 0 ? b.count : ""}
											</span>
											<div className="gvh-an-curve-rail">
												<div
													className="gvh-an-curve-fill"
													style={{
														height: `${pct}%`,
														backgroundColor: b.color,
													}}
												/>
											</div>
											<span className="gvh-an-curve-label">{b.label}</span>
										</div>
									);
								})}
							</div>
						</div>
					</div>

					<div className="gvh-stats-charts">
						<div className="gvh-stats-box">
							<h4>Conclusão vs. Drop por Gênero</h4>
							{completionMetrics.byGenre.length === 0 ? (
								<div className="gvh-an-empty">
									Sem jogos finalizados ou dropados neste recorte.
								</div>
							) : (
								<div className="gvh-an-comp-list">
									{completionMetrics.byGenre.map((row) => (
										<button
											key={row.key}
											type="button"
											className="gvh-an-comp-row"
											onClick={() => onFilterGenre(row.key)}
											title={`${row.label}: ${row.finished} finalizados, ${row.dropped} dropados`}
										>
											<span className="gvh-an-comp-name">{row.label}</span>
											<div className="gvh-an-comp-track">
												<div
													className="gvh-an-comp-fill"
													style={{ width: `${row.rate}%` }}
												/>
											</div>
											<span className="gvh-an-comp-val">
												<strong>{row.rate}%</strong>{" "}
												<small>
													({row.finished}/{row.total})
												</small>
											</span>
										</button>
									))}
								</div>
							)}
						</div>

						<div className="gvh-stats-box">
							<h4>Conclusão vs. Drop por Família de Console</h4>
							{completionMetrics.byFamily.length === 0 ? (
								<div className="gvh-an-empty">
									Sem jogos finalizados ou dropados neste recorte.
								</div>
							) : (
								<div className="gvh-an-comp-list">
									{completionMetrics.byFamily.map((row) => (
										<button
											key={row.key}
											type="button"
											className="gvh-an-comp-row"
											onClick={() => onFilterFamily(row.key as ConsoleFamilyId)}
											title={`${row.label}: ${row.finished} finalizados, ${row.dropped} dropados`}
										>
											<span className="gvh-an-comp-name">{row.label}</span>
											<div className="gvh-an-comp-track">
												<div
													className="gvh-an-comp-fill"
													style={{
														width: `${row.rate}%`,
														backgroundColor: row.color,
													}}
												/>
											</div>
											<span className="gvh-an-comp-val">
												<strong>{row.rate}%</strong>{" "}
												<small>
													({row.finished}/{row.total})
												</small>
											</span>
										</button>
									))}
								</div>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	);
};
