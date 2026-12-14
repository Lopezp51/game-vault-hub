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
import { useI18n } from "../../i18n/react";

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
	const {
		currencySymbol,
		t,
		L,
		formatCurrency,
		formatCurrencyPerHour,
		formatHours,
		formatIsoDate,
		getStatusLabel,
		getFamilyLabel,
	} = useI18n();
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
				<div
					className="gvh-an-tabs"
					role="tablist"
					aria-label={L("Seções de estatísticas", "Statistics sections")}
				>
					{(
						[
							["overview", L("Visão Geral", "Overview")],
							["value", L("Custo-Benefício", "Value & Cost")],
							["backlog", L("Saúde do Backlog", "Backlog Health")],
							["completion", L("Conclusão & Padrões", "Completion & Patterns")],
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
						<span>{t("toolbar.wrapped")}</span>
					</button>
				)}
			</div>

			{/* ==================== TAB 1: VISÃO GERAL ==================== */}
			{activeTab === "overview" && (
				<>
					<div className="gvh-stats-kpis">
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{L("Total de Jogos", "Total Games")}</span>
							<strong className="gvh-kpi-value">{stats.totalGames}</strong>
						</div>
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{L("Finalizados", "Completed")}</span>
							<strong className="gvh-kpi-value" style={{ color: "#60a5fa" }}>
								{stats.finishedCount}
							</strong>
						</div>
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{t("status.playing")}</span>
							<strong className="gvh-kpi-value" style={{ color: "#4ade80" }}>
								{stats.playingCount}
							</strong>
						</div>
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">
								<PlatinumRibbon size={13} /> {L("Platinados", "Platinums")}
							</span>
							<strong className="gvh-kpi-value" style={{ color: "#38bdf8" }}>
								{stats.platinumCount}
							</strong>
						</div>
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{L("Horas Jogadas", "Hours Played")}</span>
							<strong className="gvh-kpi-value">
								{formatHours(stats.totalHours)}
							</strong>
						</div>
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{L("Nota Média", "Average Rating")}</span>
							<strong className="gvh-kpi-value">
								{stats.averageRating !== null ? `★ ${stats.averageRating}` : "—"}
							</strong>
							{stats.ratedCount > 0 && (
								<small>
									{L(`${stats.ratedCount} avaliados`, `${stats.ratedCount} rated`)}
								</small>
							)}
						</div>
						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{L("Total Pago", "Total Spent")}</span>
							<strong className="gvh-kpi-value">{formatCurrency(stats.totalPaidValue)}</strong>
							{stats.totalSavings > 0 && (
								<small className="gvh-kpi-positive">
									{L("Economia:", "Saved:")} {formatCurrency(stats.totalSavings)}
								</small>
							)}
						</div>
						<button
							type="button"
							className="gvh-kpi gvh-kpi-clickable"
							onClick={onFilterMissingCovers}
							title={L(
								"Filtrar jogos sem capa para completar no SteamGridDB",
								"Filter games missing cover art to fetch from SteamGridDB"
							)}
						>
							<span className="gvh-kpi-label">🖼️ {L("Sem Capa", "No Cover")}</span>
							<strong className="gvh-kpi-value">{stats.missingCoverCount}</strong>
							<small>{L("Clique para filtrar", "Click to filter")}</small>
						</button>
						<button
							type="button"
							className="gvh-kpi gvh-kpi-clickable"
							onClick={onFilterMissingRatings}
							title={L(
								"Filtrar jogos ainda sem nota pessoal",
								"Filter games without a personal rating"
							)}
						>
							<span className="gvh-kpi-label">☆ {L("Sem Nota", "Unrated")}</span>
							<strong className="gvh-kpi-value">{stats.missingRatingCount}</strong>
							<small>{L("Clique para filtrar", "Click to filter")}</small>
						</button>
					</div>

					<div className="gvh-stats-charts">
						<div className="gvh-stats-box">
							<h4>{L("Por Família de Console", "By Console Family")}</h4>
							<div className="gvh-bar-list">
								{stats.byFamily.map((item) => (
									<button
										key={item.id}
										type="button"
										className="gvh-bar-row"
										onClick={() => onFilterFamily(item.id)}
									>
										<span className="gvh-bar-name">{getFamilyLabel(item.id)}</span>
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
							<h4>{L("Por Status", "By Status")}</h4>
							<div className="gvh-bar-list">
								{stats.byStatus.map((item) => {
									const rawStatus = item.status === "Sem status" ? "" : item.status;
									const stDef = getStatusDef(rawStatus);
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
													status={rawStatus}
													size={11}
													color={stDef.color}
												/>
												{getStatusLabel(rawStatus)}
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
							<span className="gvh-kpi-label">{L("Custo Médio / Hora", "Avg Cost / Hour")}</span>
							<strong className="gvh-kpi-value is-an-green">
								{valueMetrics.avgCostPerHour !== null
									? formatCurrencyPerHour(valueMetrics.avgCostPerHour)
									: "—"}
							</strong>
							<small>
								{valueMetrics.paidPlayedCount > 0
									? L(
											`${valueMetrics.paidPlayedCount} pagos com ≥1h (${formatHours(valueMetrics.totalHoursPlayedPaid)})`,
											`${valueMetrics.paidPlayedCount} paid with ≥1h (${formatHours(valueMetrics.totalHoursPlayedPaid)})`
										)
									: L("Registre valor_pago e horas", "Record valor_pago and playtime")}
							</small>
						</div>

						<div className="gvh-kpi">
							<span className="gvh-kpi-label">
								{L("Total Pago (Recorte)", "Total Spent (Filtered)")}
							</span>
							<strong className="gvh-kpi-value">
								{formatCurrency(stats.totalPaidValue)}
							</strong>
							<small>
								{stats.totalSavings > 0
									? `${L("Economia:", "Saved:")} ${formatCurrency(stats.totalSavings)}`
									: L("Baseado em valor_pago", "Based on valor_pago")}
							</small>
						</div>

						<button
							type="button"
							className={`gvh-kpi gvh-kpi-clickable gvh-an-shame-kpi ${activeShamePile ? "is-active" : ""}`}
							disabled={!activeShamePile && valueMetrics.shamePileCount === 0}
							onClick={onFilterShamePile}
							title={L(
								"Filtrar na Biblioteca todos os jogos comprados ainda com 0h jogadas",
								"Filter Library to show all purchased games still at 0h played"
							)}
						>
							<span className="gvh-kpi-label">
								{L("Comprados sem Jogar (0h)", "Purchased Unplayed (0h)")}
							</span>
							<strong className="gvh-kpi-value is-an-amber">
								{valueMetrics.shamePileCount}{" "}
								{valueMetrics.shamePileCount === 1 ? t("common.game") : t("common.games")}
							</strong>
							<small>
								{valueMetrics.shamePileCount > 0
									? L(
											`${formatCurrency(valueMetrics.shamePileTotalPaid)} parados · Clique para filtrar`,
											`${formatCurrency(valueMetrics.shamePileTotalPaid)} unplayed · Click to filter`
										)
									: L("Nenhum jogo pago parado!", "No unplayed paid games!")}
							</small>
						</button>
					</div>

					<div className="gvh-stats-charts">
						<div className="gvh-stats-box">
							<h4>
								{L(
									`Top 5 — Melhor Custo-Benefício (${currencySymbol}/h)`,
									`Top 5 — Best Value (${currencySymbol}/h)`
								)}
							</h4>
							{valueMetrics.bestValueGames.length === 0 ? (
								<div className="gvh-an-empty">
									{L(
										"Sem jogos pagos com pelo menos 1h jogada neste recorte.",
										"No paid games with at least 1h played in this view."
									)}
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
													{L(
														`${formatCurrency(item.paid)} em ${formatHours(item.hours)}`,
														`${formatCurrency(item.paid)} across ${formatHours(item.hours)}`
													)}
												</span>
											</div>
											<span className="gvh-an-pill is-green">
												{formatCurrencyPerHour(item.costPerHour)}
											</span>
										</button>
									))}
								</div>
							)}
						</div>

						<div className="gvh-stats-box">
							<div className="gvh-an-box-head">
								<h4>
									{L(
										"Shame Pile — Mais Caros Ainda em 0h",
										"Shame Pile — Priciest Still at 0h"
									)}
								</h4>
								{valueMetrics.shamePileCount > 0 && (
									<button
										type="button"
										className="gvh-quick-btn"
										onClick={onFilterShamePile}
									>
										{L(
											`Ver todos (${valueMetrics.shamePileCount})`,
											`View all (${valueMetrics.shamePileCount})`
										)}
									</button>
								)}
							</div>
							{valueMetrics.shamePileTopExpensive.length === 0 ? (
								<div className="gvh-an-empty">
									{L(
										"Zero jogos comprados sem jogar neste recorte!",
										"Zero purchased unplayed games in this view!"
									)}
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
													{item.game.plataformas.slice(0, 2).join(" · ") ||
														t("common.noPlatformShort")}
													{item.game.dataCompra
														? ` · ${formatIsoDate(item.game.dataCompra)}`
														: ""}
												</span>
											</div>
											<span className="gvh-an-pill is-amber">
												{formatCurrency(item.paid)}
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
							<span className="gvh-kpi-label">{L("Jogos no Backlog", "Backlog Games")}</span>
							<strong className="gvh-kpi-value" style={{ color: "var(--gvh-accent)" }}>
								{backlogHealth.totalBacklog}
							</strong>
							<small>
								{L(
									`${backlogHealth.withEstimateCount} com duração estimada`,
									`${backlogHealth.withEstimateCount} with estimated length`
								)}
							</small>
						</div>

						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{L("Horas Estimadas", "Estimated Hours")}</span>
							<strong className="gvh-kpi-value is-an-sky">
								~{formatHours(backlogHealth.totalEstimatedHours)}
							</strong>
							<small>
								{L(
									`IGDB/RAWG em ${backlogHealth.withEstimateCount}/${backlogHealth.totalBacklog} jogos`,
									`IGDB/RAWG on ${backlogHealth.withEstimateCount}/${backlogHealth.totalBacklog} games`
								)}
							</small>
						</div>

						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{L("Duração Média", "Average Length")}</span>
							<strong className="gvh-kpi-value">
								{backlogHealth.avgEstimatedHours !== null
									? `~${formatHours(backlogHealth.avgEstimatedHours)}`
									: "—"}
							</strong>
							<small>{L("por jogo estimado do backlog", "per estimated backlog game")}</small>
						</div>

						<div className="gvh-kpi">
							<span className="gvh-kpi-label">{L("Sem Estimativa", "No Estimate")}</span>
							<strong className="gvh-kpi-value">
								{backlogHealth.withoutEstimateCount}
							</strong>
							<small>{L("Atualize via IGDB nas Configurações", "Update via IGDB in Settings")}</small>
						</div>
					</div>

					<div className="gvh-stats-charts">
						<div className="gvh-stats-box">
							<div className="gvh-an-box-head">
								<h4>
									{L(
										"Faixas de Duração do Backlog (Clique para Filtrar)",
										"Backlog Length Buckets (Click to Filter)"
									)}
								</h4>
								{activeEstimatedBucket && (
									<button
										type="button"
										className="gvh-quick-btn"
										onClick={() => onFilterBacklogBucket(null)}
									>
										{L("Limpar filtro", "Clear filter")}
									</button>
								)}
							</div>
							<div className="gvh-an-buckets-grid">
								{backlogHealth.buckets.map((b) => {
									const isActive = activeEstimatedBucket === b.id;
									const bucketLabel =
										b.id === "short"
											? L("Curtos", "Short")
											: b.id === "medium"
												? L("Médios", "Medium")
												: L("Longos", "Long");
									return (
										<button
											key={b.id}
											type="button"
											disabled={!isActive && b.count === 0}
											className={`gvh-an-bucket-card is-${b.id} ${isActive ? "is-active" : ""}`}
											onClick={() => onFilterBacklogBucket(isActive ? null : b.id)}
											title={
												isActive
													? L(
															"Clique para limpar o filtro de duração do Backlog",
															"Click to clear the Backlog length filter"
														)
													: L(
															`Filtrar Backlog: ${bucketLabel} (${b.rangeLabel})`,
															`Filter Backlog: ${bucketLabel} (${b.rangeLabel})`
														)
											}
										>
											<span className="gvh-an-bucket-range">
												<ClockIcon size={11} /> {b.rangeLabel}
											</span>
											<strong className="gvh-an-bucket-title">{bucketLabel}</strong>
											<span className="gvh-an-bucket-count">
												{b.count} {b.count === 1 ? t("common.game") : t("common.games")}
											</span>
											<small>
												~{formatHours(b.totalHours)} {L("totais", "total")}
											</small>
										</button>
									);
								})}
							</div>
						</div>

						<div className="gvh-stats-box">
							<h4>
								<ZapIcon size={12} />{" "}
								{L("Zere Rápido — Mais Curtos do Backlog", "Quick Wins — Shortest in Backlog")}
							</h4>
							{backlogHealth.quickWins.length === 0 ? (
								<div className="gvh-an-empty">
									{L(
										"Nenhum jogo no Backlog com tempo estimado preenchido.",
										"No Backlog games with an estimated completion time yet."
									)}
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
													{item.game.plataformas.slice(0, 2).join(" · ") ||
														t("common.noPlatformShort")}
													{item.game.metacritic ? ` · MC ${item.game.metacritic}` : ""}
												</span>
											</div>
											<span className="gvh-an-pill is-sky">
												~{formatHours(item.estimatedHours)}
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
							<span className="gvh-kpi-label">
								{L("Taxa de Conclusão Global", "Overall Completion Rate")}
							</span>
							<strong className="gvh-kpi-value is-an-green">
								{completionMetrics.globalRate !== null
									? `${completionMetrics.globalRate}%`
									: "—"}
							</strong>
							<small>
								{L(
									`${completionMetrics.finishedCount} finalizados vs. ${completionMetrics.droppedCount} dropados`,
									`${completionMetrics.finishedCount} completed vs. ${completionMetrics.droppedCount} dropped`
								)}
							</small>
						</div>

						<div className="gvh-stats-box gvh-an-curve-box">
							<h4>
								<BarChartIcon size={12} />{" "}
								{L("Curva das Suas Notas Pessoais", "Your Personal Rating Distribution")}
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
							<h4>{L("Conclusão vs. Drop por Gênero", "Completion vs. Drop by Genre")}</h4>
							{completionMetrics.byGenre.length === 0 ? (
								<div className="gvh-an-empty">
									{L(
										"Sem jogos finalizados ou dropados neste recorte.",
										"No completed or dropped games in this view."
									)}
								</div>
							) : (
								<div className="gvh-an-comp-list">
									{completionMetrics.byGenre.map((row) => (
										<button
											key={row.key}
											type="button"
											className="gvh-an-comp-row"
											onClick={() => onFilterGenre(row.key)}
											title={L(
												`${row.label}: ${row.finished} finalizados, ${row.dropped} dropados`,
												`${row.label}: ${row.finished} completed, ${row.dropped} dropped`
											)}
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
							<h4>
								{L(
									"Conclusão vs. Drop por Família de Console",
									"Completion vs. Drop by Console Family"
								)}
							</h4>
							{completionMetrics.byFamily.length === 0 ? (
								<div className="gvh-an-empty">
									{L(
										"Sem jogos finalizados ou dropados neste recorte.",
										"No completed or dropped games in this view."
									)}
								</div>
							) : (
								<div className="gvh-an-comp-list">
									{completionMetrics.byFamily.map((row) => {
										const famLabel = getFamilyLabel(row.key as ConsoleFamilyId);
										return (
											<button
												key={row.key}
												type="button"
												className="gvh-an-comp-row"
												onClick={() => onFilterFamily(row.key as ConsoleFamilyId)}
												title={L(
													`${famLabel}: ${row.finished} finalizados, ${row.dropped} dropados`,
													`${famLabel}: ${row.finished} completed, ${row.dropped} dropped`
												)}
											>
												<span className="gvh-an-comp-name">{famLabel}</span>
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
										);
									})}
								</div>
							)}
						</div>
					</div>
				</div>
			)}
		</div>
	);
};
