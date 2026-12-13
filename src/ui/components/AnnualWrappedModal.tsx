import React, { useEffect, useMemo, useState } from "react";
import { Notice } from "obsidian";
import type { GameRecord } from "../../types/game";
import { getFamilyDef, getRatingColor, getStatusDef } from "../../data/consoles";
import {
	buildWrappedMarkdown,
	computeAnnualWrapped,
	getAvailableWrappedYears,
	resolveWrappedNotePath,
	type WrappedScope,
} from "../../data/annualWrapped";
import {
	CalendarIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	ClockIcon,
	ConsoleFamilyIcon,
	CrownIcon,
	FileTextIcon,
	HeartIcon,
	SparklesIcon,
	StarIcon,
	StatusIcon,
	XIcon,
	ZapIcon,
} from "../icons/ConsoleIcons";
import { PlatinumRibbon, ribbonStaggerFromKey } from "./PlatinumRibbon";

interface AnnualWrappedModalProps {
	games: GameRecord[];
	initialScope?: WrappedScope;
	onClose: () => void;
	onOpenGame: (game: GameRecord) => void;
	onSaveWrappedNote: (filePath: string, content: string) => Promise<void>;
}

function formatBRL(value: number): string {
	return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatShortIsoPt(iso: string): string {
	const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
	if (!m) return iso;
	const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleDateString("pt-BR", {
		day: "2-digit",
		month: "short",
		timeZone: "UTC",
	});
}

export const AnnualWrappedModal: React.FC<AnnualWrappedModalProps> = ({
	games,
	initialScope,
	onClose,
	onOpenGame,
	onSaveWrappedNote,
}) => {
	const availableYears = useMemo(() => getAvailableWrappedYears(games), [games]);

	const defaultScope: WrappedScope = useMemo(() => {
		if (initialScope !== undefined) return initialScope;
		const currentYear = new Date().getFullYear();
		if (availableYears.includes(currentYear)) return currentYear;
		return availableYears[0] ?? "all";
	}, [initialScope, availableYears]);

	const [scope, setScope] = useState<WrappedScope>(defaultScope);
	const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
	const [showPurchases, setShowPurchases] = useState(false);
	const [savingNote, setSavingNote] = useState(false);

	useEffect(() => {
		setSelectedMonth(null);
		setShowPurchases(false);
	}, [scope]);

	useEffect(() => {
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.preventDefault();
				onClose();
			}
		};
		window.addEventListener("keydown", handleEsc);
		return () => window.removeEventListener("keydown", handleEsc);
	}, [onClose]);

	const report = useMemo(() => computeAnnualWrapped(games, scope), [games, scope]);

	const quickYears = availableYears.slice(0, 4);
	const olderYears = availableYears.slice(4);
	const orderedScopes = useMemo<WrappedScope[]>(
		() => [...availableYears, "all"],
		[availableYears]
	);
	const currentScopeIdx = orderedScopes.indexOf(scope);

	const heroBackdropGame =
		report.gotyPodium.find((g) => g.heroUrl || g.coverUrl) ??
		report.finishedGames.find((g) => g.heroUrl || g.coverUrl) ??
		report.playedOnlyGames.find((g) => g.heroUrl || g.coverUrl) ??
		null;

	const maxMonthCount = Math.max(1, ...report.months.map((m) => m.count));
	const maxYearTrendCount = Math.max(
		1,
		...report.yearlyTrend.map((y) => y.finishedCount)
	);
	const maxFamilyCount = Math.max(1, ...report.byFamily.map((f) => f.count));
	const maxGenreCount = Math.max(1, ...report.byGenre.map((g) => g.count));

	const visibleMonths = useMemo(() => {
		if (selectedMonth !== null) {
			return report.months.filter((m) => m.month === selectedMonth && m.count > 0);
		}
		return report.months.filter((m) => m.count > 0);
	}, [report.months, selectedMonth]);

	const handleSaveNote = async () => {
		if (savingNote) return;
		setSavingNote(true);
		try {
			const filePath = resolveWrappedNotePath(scope);
			const markdown = buildWrappedMarkdown(report);
			await onSaveWrappedNote(filePath, markdown);
			new Notice(`Retrospectiva salva em ${filePath}!`, 4500);
		} catch (err) {
			new Notice(
				err instanceof Error ? err.message : "Erro ao salvar nota da retrospectiva."
			);
		} finally {
			setSavingNote(false);
		}
	};

	const heroSubtitle = useMemo(() => {
		const parts: string[] = [];
		if (report.kpis.platinumCount > 0) {
			parts.push(
				`${report.kpis.platinumCount} ${report.kpis.platinumCount === 1 ? "platina" : "platinas"}`
			);
		}
		if (report.byFamily[0]) {
			parts.push(`família destaque: ${report.byFamily[0].label}`);
		}
		if (report.byGenre[0]) {
			parts.push(`gênero #1: ${report.byGenre[0].label}`);
		}
		if (report.peakMonth && scope !== "all") {
			parts.push(`pico em ${report.peakMonth.fullLabel}`);
		}
		return parts.join(" · ");
	}, [report, scope]);

	return (
		<div className="gvh-modal-backdrop" onClick={onClose}>
			<div
				className="gvh-modal gvh-wrap-modal"
				onClick={(e) => e.stopPropagation()}
				role="dialog"
				aria-modal="true"
				aria-label={`Retrospectiva Anual — ${report.label}`}
			>
				{/* ==================== STICKY HEADER ==================== */}
				<div className="gvh-wrap-header">
					<div className="gvh-wrap-title-group">
						<span className="gvh-wrap-title-icon">
							<SparklesIcon size={17} />
						</span>
						<div>
							<h2 className="gvh-wrap-title">Retrospectiva Gamer</h2>
							<span className="gvh-wrap-subtitle">
								{availableYears.length > 0
									? `Histórico de ${availableYears[availableYears.length - 1]} a ${availableYears[0]}`
									: "Sem datas registradas ainda"}
							</span>
						</div>
					</div>

					<div className="gvh-wrap-year-bar">
						<button
							type="button"
							className="gvh-mg-icon-btn gvh-wrap-nav-arrow"
							disabled={currentScopeIdx <= 0}
							onClick={() => {
								const prev = orderedScopes[currentScopeIdx - 1];
								if (prev !== undefined) setScope(prev);
							}}
							title="Período anterior à esquerda (mais recente)"
							aria-label="Ano mais recente"
						>
							<ChevronLeftIcon size={15} />
						</button>

						<div className="gvh-wrap-year-pills">
							{quickYears.map((y) => (
								<button
									key={y}
									type="button"
									className={`gvh-wrap-year-pill ${scope === y ? "is-active" : ""}`}
									onClick={() => setScope(y)}
								>
									{y}
								</button>
							))}

							{olderYears.length > 0 && (
								<select
									className={`gvh-wrap-year-select ${
										typeof scope === "number" && olderYears.includes(scope)
											? "is-active"
											: ""
									}`}
									value={
										typeof scope === "number" && olderYears.includes(scope)
											? String(scope)
											: ""
									}
									onChange={(e) => {
										const v = Number(e.target.value);
										if (Number.isFinite(v) && v > 0) setScope(v);
									}}
									aria-label="Selecionar ano anterior"
								>
									<option value="">Outros anos...</option>
									{olderYears.map((y) => (
										<option key={y} value={String(y)}>
											{y}
										</option>
									))}
								</select>
							)}

							<button
								type="button"
								className={`gvh-wrap-year-pill ${scope === "all" ? "is-active" : ""}`}
								onClick={() => setScope("all")}
							>
								Todos
							</button>
						</div>

						<button
							type="button"
							className="gvh-mg-icon-btn gvh-wrap-nav-arrow"
							disabled={
								currentScopeIdx === -1 ||
								currentScopeIdx >= orderedScopes.length - 1
							}
							onClick={() => {
								const next = orderedScopes[currentScopeIdx + 1];
								if (next !== undefined) setScope(next);
							}}
							title="Próximo período à direita (ano anterior / Todos)"
							aria-label="Ano anterior"
						>
							<ChevronRightIcon size={15} />
						</button>
					</div>

					<div className="gvh-wrap-header-actions">
						<button
							type="button"
							className="gvh-secondary-btn"
							disabled={savingNote || report.kpis.activeCount === 0}
							onClick={() => void handleSaveNote()}
							title={`Salvar resumo completo em ${resolveWrappedNotePath(scope)}`}
						>
							<FileTextIcon size={13} />
							<span>{savingNote ? "Salvando..." : "Salvar resumo .md"}</span>
						</button>
						<button
							type="button"
							className="gvh-modal-close is-static"
							onClick={onClose}
							aria-label="Fechar"
							title="Fechar (Esc)"
						>
							<XIcon size={16} />
						</button>
					</div>
				</div>

				{/* ==================== SCROLLABLE EDITORIAL BODY ==================== */}
				<div className="gvh-wrap-scroll">
					{/* 1. HERO BANNER + GOTY PODIUM */}
					<section className="gvh-wrap-hero">
						{heroBackdropGame?.heroUrl ? (
							<img
								src={heroBackdropGame.heroUrl}
								alt=""
								className="gvh-wrap-hero-bg"
							/>
						) : heroBackdropGame?.coverUrl ? (
							<img
								src={heroBackdropGame.coverUrl}
								alt=""
								className="gvh-wrap-hero-bg is-blur"
							/>
						) : null}
						<div className="gvh-wrap-hero-scrim" />

						<div className="gvh-wrap-hero-content">
							<div className="gvh-wrap-hero-copy">
								<span className="gvh-wrap-eyebrow">
									<SparklesIcon size={12} />
									{scope === "all"
										? "HISTÓRICO COMPLETO DA COLEÇÃO"
										: `GAMING WRAPPED · ${scope}`}
								</span>
								<h1 className="gvh-wrap-hero-headline">
									{report.kpis.finishedCount > 0 ? (
										<>
											<strong>{report.kpis.finishedCount}</strong>{" "}
											{report.kpis.finishedCount === 1
												? "jogo finalizado"
												: "jogos finalizados"}{" "}
											{scope === "all" ? "registrados" : `em ${scope}`}
										</>
									) : (
										<>
											<strong>{report.kpis.activeCount}</strong>{" "}
											{report.kpis.activeCount === 1
												? "jogo jogado"
												: "jogos jogados"}{" "}
											{scope === "all" ? "no histórico" : `em ${scope}`}
										</>
									)}
								</h1>
								{heroSubtitle && (
									<p className="gvh-wrap-hero-sub">{heroSubtitle}</p>
								)}
							</div>

							{report.gotyPodium.length > 0 && (
								<div className="gvh-wrap-podium">
									<div className="gvh-wrap-podium-label">
										<CrownIcon size={13} />
										<span>
											{scope === "all"
												? "MELHORES DE TODOS OS TEMPOS"
												: `PÓDIO GOTY PESSOAL · ${scope}`}
										</span>
									</div>
									<div className="gvh-wrap-podium-cards">
										{report.gotyPodium.map((game, idx) => {
											const rank = idx + 1;
											const fam = getFamilyDef(game.consoleFamilies[0] ?? "unassigned");
											return (
												<button
													key={game.filePath}
													type="button"
													className={`gvh-wrap-podium-card is-rank-${rank}`}
													onClick={() => onOpenGame(game)}
													title={`Abrir ficha de ${game.title}`}
												>
													<span className={`gvh-wrap-rank-badge is-rank-${rank}`}>
														#{rank}
													</span>
													<div className="gvh-wrap-podium-poster">
														{game.coverUrl ? (
															<img src={game.coverUrl} alt={game.title} />
														) : (
															<div
																className="gvh-wrap-poster-fallback"
																style={{ color: fam.color }}
															>
																<ConsoleFamilyIcon family={fam.id} size={24} />
															</div>
														)}
													</div>
													<div className="gvh-wrap-podium-meta">
														<strong>{game.title}</strong>
														<div className="gvh-wrap-podium-tags">
															<span
																style={{ color: getRatingColor(game.nota) }}
															>
																<StarIcon size={10} /> {game.nota}
															</span>
															{game.platinado && (
																<span className="is-plat" title="Platinado">
																	<PlatinumRibbon
																		size={15}
																		animated
																		stagger={ribbonStaggerFromKey(game.filePath)}
																	/>
																</span>
															)}
															{game.favorito && (
																<span className="is-fav">
																	<HeartIcon size={10} filled />
																</span>
															)}
														</div>
													</div>
												</button>
											);
										})}
									</div>
								</div>
							)}
						</div>
					</section>

					{/* 2. KPI STRIP */}
					<section className="gvh-wrap-kpi-grid">
						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">Finalizados</span>
							<strong className="gvh-wrap-kpi-val is-blue">
								{report.kpis.finishedCount}
							</strong>
							<small>
								{report.kpis.platinumCount > 0 ? (
									<>
										<PlatinumRibbon size={13} />{" "}
										{report.kpis.platinumCount}{" "}
										{report.kpis.platinumCount === 1 ? "platina" : "platinas"}
									</>
								) : (
									"Sem platinas no período"
								)}
							</small>
						</div>

						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">Jogos Ativos no Período</span>
							<strong className="gvh-wrap-kpi-val is-green">
								{report.kpis.activeCount}
							</strong>
							<small>
								{report.kpis.playedOnlyCount > 0
									? `+${report.kpis.playedOnlyCount} em andamento / contínuos`
									: "Todos com data de conclusão"}
							</small>
						</div>

						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">Horas Acumuladas</span>
							<strong className="gvh-wrap-kpi-val">
								{report.kpis.totalHoursActive.toLocaleString("pt-BR")}h
							</strong>
							<small>
								Total acumulado nos jogos do período
								{report.kpis.totalHoursFinished > 0 &&
								report.kpis.totalHoursFinished !== report.kpis.totalHoursActive
									? ` (${report.kpis.totalHoursFinished.toLocaleString("pt-BR")}h zerados)`
									: ""}
							</small>
						</div>

						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">Nota Média</span>
							<strong
								className="gvh-wrap-kpi-val"
								style={{
									color:
										report.kpis.averageRating !== null
											? getRatingColor(report.kpis.averageRating)
											: undefined,
								}}
							>
								{report.kpis.averageRating !== null
									? `★ ${report.kpis.averageRating.toFixed(1)}`
									: "—"}
							</strong>
							<small>
								{report.kpis.ratedCount > 0
									? `${report.kpis.ratedCount} jogos avaliados`
									: "Nenhum avaliado"}
							</small>
						</div>

						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">Compras no Período</span>
							<strong className="gvh-wrap-kpi-val">
								{report.kpis.purchasedCount > 0
									? formatBRL(report.kpis.totalPaid)
									: "—"}
							</strong>
							<small>
								{report.kpis.purchasedCount > 0
									? `${report.kpis.purchasedCount} ${report.kpis.purchasedCount === 1 ? "compra" : "compras"}${
											report.kpis.totalSavings > 0
												? ` · economia ${formatBRL(report.kpis.totalSavings)}`
												: ""
										}`
									: "Sem compras registradas"}
							</small>
						</div>
					</section>

					{/* 3. MONTHLY TIMELINE (specific year) OR YEARLY EVOLUTION (all years) */}
					{scope === "all" ? (
						report.yearlyTrend.length > 0 && (
							<section className="gvh-wrap-panel">
								<div className="gvh-panel-head">
									<span className="gvh-panel-label">
										EVOLUÇÃO HISTÓRICA DE JOGOS FINALIZADOS POR ANO
									</span>
									<span className="gvh-panel-sub">
										Clique em qualquer ano para abrir o Wrapped daquele ano
									</span>
								</div>
								<div className="gvh-wrap-bars-chart is-yearly">
									{report.yearlyTrend.map((item) => {
										const pct = Math.max(
											6,
											Math.round((item.finishedCount / maxYearTrendCount) * 100)
										);
										return (
											<button
												key={item.year}
												type="button"
												className="gvh-wrap-bar-col"
												onClick={() => setScope(item.year)}
												title={`${item.year}: ${item.finishedCount} finalizados (${item.platinumCount} platinas)`}
											>
												<span className="gvh-wrap-bar-num">
													{item.finishedCount}
												</span>
												<div className="gvh-wrap-bar-rail">
													<div
														className="gvh-wrap-bar-fill"
														style={{ height: `${pct}%` }}
													/>
												</div>
												<span className="gvh-wrap-bar-label">{item.year}</span>
											</button>
										);
									})}
								</div>
							</section>
						)
					) : (
						<section className="gvh-wrap-panel">
							<div className="gvh-panel-head">
								<span className="gvh-panel-label">
									LINHA DO TEMPO MENSAL ({scope})
								</span>
								<div className="gvh-wrap-month-head-right">
									{selectedMonth !== null && (
										<button
											type="button"
											className="gvh-quick-btn"
											onClick={() => setSelectedMonth(null)}
										>
											Mostrar todos os meses
										</button>
									)}
									{report.peakMonth && (
										<span className="gvh-panel-sub">
											Pico: {report.peakMonth.fullLabel} ({report.peakMonth.count})
										</span>
									)}
								</div>
							</div>

							<div className="gvh-wrap-bars-chart">
								{report.months.map((m) => {
									const pct =
										m.count === 0
											? 0
											: Math.max(10, Math.round((m.count / maxMonthCount) * 100));
									const isPeak = report.peakMonth?.month === m.month && m.count > 0;
									const isSel = selectedMonth === m.month;
									return (
										<button
											key={m.month}
											type="button"
											disabled={m.count === 0}
											className={`gvh-wrap-bar-col ${isPeak ? "is-peak" : ""} ${isSel ? "is-selected" : ""}`}
											onClick={() =>
												setSelectedMonth((prev) =>
													prev === m.month ? null : m.month
												)
											}
											title={`${m.fullLabel}: ${m.count} finalizado(s)`}
										>
											<span className="gvh-wrap-bar-num">
												{m.count > 0 ? m.count : ""}
											</span>
											<div className="gvh-wrap-bar-rail">
												<div
													className="gvh-wrap-bar-fill"
													style={{ height: `${pct}%` }}
												/>
											</div>
											<span className="gvh-wrap-bar-label">{m.shortLabel}</span>
										</button>
									);
								})}
							</div>

							{visibleMonths.length > 0 && (
								<div className="gvh-wrap-zig-timeline">
									{visibleMonths.map((m, mIdx) => {
										const side = mIdx % 2 === 0 ? "is-left" : "is-right";
										return (
											<div
												key={m.month}
												className={`gvh-wrap-zig-row ${side}`}
											>
												<div className="gvh-wrap-zig-node" aria-hidden="true" />
												<div className="gvh-wrap-zig-card">
													<div className="gvh-wrap-zig-head">
														<span className="gvh-wrap-zig-month">
															{m.fullLabel.toUpperCase()}
														</span>
														<span className="gvh-wrap-zig-count">
															{m.count} {m.count === 1 ? "jogo" : "jogos"}
														</span>
													</div>
													<div className="gvh-wrap-zig-grid">
														{m.games.map((g) => {
															const fam = getFamilyDef(
																g.consoleFamilies[0] ?? "unassigned"
															);
															return (
																<button
																	key={g.filePath}
																	type="button"
																	className="gvh-wrap-mini-card"
																	onClick={() => onOpenGame(g)}
																	title={`${g.title} — Finalizado em ${g.dataFim}`}
																>
																	<div className="gvh-wrap-mini-poster">
																		{g.coverUrl ? (
																			<img
																				src={g.coverUrl}
																				alt={g.title}
																				loading="lazy"
																			/>
																		) : (
																			<div
																				className="gvh-wrap-poster-fallback"
																				style={{ color: fam.color }}
																			>
																				<ConsoleFamilyIcon
																					family={fam.id}
																					size={22}
																				/>
																			</div>
																		)}
																		{g.platinado && (
																			<span
																				className="gvh-wrap-mini-plat"
																				title="Platinado"
																			>
																				<PlatinumRibbon
																					size={15}
																					animated
																					stagger={ribbonStaggerFromKey(g.filePath)}
																				/>
																			</span>
																		)}
																		{g.nota !== null && (
																			<span
																				className="gvh-wrap-mini-rating"
																				style={{
																					color: getRatingColor(g.nota),
																				}}
																			>
																				★ {g.nota}
																			</span>
																		)}
																	</div>
																	<span className="gvh-wrap-mini-title">
																		{g.title}
																	</span>
																	<span className="gvh-wrap-mini-sub">
																		{formatShortIsoPt(g.dataFim)}
																		{g.tempoJogadoHoras > 0
																			? ` · ${g.tempoJogadoHoras}h`
																			: ""}
																	</span>
																</button>
															);
														})}
													</div>
												</div>
											</div>
										);
									})}
								</div>
							)}

							{report.undatedFinishedGames.length > 0 && selectedMonth === null && (
								<div className="gvh-wrap-month-group">
									<div className="gvh-wrap-month-title">
										<strong>Finalizados em {scope} (sem mês exato)</strong>
										<span>{report.undatedFinishedGames.length}</span>
									</div>
									<div className="gvh-wrap-poster-row">
										{report.undatedFinishedGames.map((g) => (
											<button
												key={g.filePath}
												type="button"
												className="gvh-wrap-mini-card"
												onClick={() => onOpenGame(g)}
											>
												<div className="gvh-wrap-mini-poster">
													{g.coverUrl ? (
														<img src={g.coverUrl} alt={g.title} loading="lazy" />
													) : (
														<div className="gvh-wrap-poster-fallback">
															<ConsoleFamilyIcon
																family={g.consoleFamilies[0] ?? "unassigned"}
																size={22}
															/>
														</div>
													)}
												</div>
												<span className="gvh-wrap-mini-title">{g.title}</span>
											</button>
										))}
									</div>
								</div>
							)}
						</section>
					)}

					{/* 4. DISTRIBUTIONS: CONSOLES & GENRES */}
					{(report.byFamily.length > 0 || report.byGenre.length > 0) && (
						<section className="gvh-wrap-dual-grid">
							<div className="gvh-wrap-panel">
								<div className="gvh-panel-head">
									<span className="gvh-panel-label">CONSOLES & FAMÍLIAS DOMINANTES</span>
									<span className="gvh-panel-sub">Jogos ativos no período</span>
								</div>
								<div className="gvh-wrap-dist-list">
									{report.byFamily.map((item) => (
										<div key={item.key} className="gvh-wrap-dist-row">
											<span className="gvh-wrap-dist-name">{item.label}</span>
											<div className="gvh-wrap-dist-track">
												<div
													className="gvh-wrap-dist-fill"
													style={{
														width: `${Math.round((item.count / maxFamilyCount) * 100)}%`,
														backgroundColor: item.color ?? "var(--gvh-accent)",
													}}
												/>
											</div>
											<span className="gvh-wrap-dist-val">
												{item.count} <small>({item.percent}%)</small>
											</span>
										</div>
									))}
								</div>
								{report.byPlatform.length > 0 && (
									<div className="gvh-wrap-plat-chips">
										{report.byPlatform.map((p) => (
											<span key={p.key} className="gvh-wrap-plat-chip">
												{p.label} <strong>{p.count}</strong>
											</span>
										))}
									</div>
								)}
							</div>

							<div className="gvh-wrap-panel">
								<div className="gvh-panel-head">
									<span className="gvh-panel-label">GÊNEROS DOMINANTES</span>
									<span className="gvh-panel-sub">Top {report.byGenre.length}</span>
								</div>
								<div className="gvh-wrap-dist-list">
									{report.byGenre.map((item) => (
										<div key={item.key} className="gvh-wrap-dist-row">
											<span className="gvh-wrap-dist-name">{item.label}</span>
											<div className="gvh-wrap-dist-track">
												<div
													className="gvh-wrap-dist-fill is-genre"
													style={{
														width: `${Math.round((item.count / maxGenreCount) * 100)}%`,
													}}
												/>
											</div>
											<span className="gvh-wrap-dist-val">
												{item.count} <small>({item.percent}%)</small>
											</span>
										</div>
									))}
								</div>
							</div>
						</section>
					)}

					{/* 5. RECORDS OF THE YEAR */}
					{(report.records.longestGame ||
						report.records.shortestFinished ||
						report.records.bestValuePerHour ||
						report.records.oldestRetro) && (
						<section className="gvh-wrap-panel">
							<div className="gvh-panel-head">
								<span className="gvh-panel-label">RECORDES DO PERÍODO</span>
								<span className="gvh-panel-sub">Clique para abrir a ficha</span>
							</div>
							<div className="gvh-wrap-records-grid">
								{report.records.longestGame && (
									<button
										type="button"
										className="gvh-wrap-record-card"
										onClick={() => onOpenGame(report.records.longestGame!.game)}
									>
										<div className="gvh-wrap-record-thumb">
											{report.records.longestGame.game.coverUrl ? (
												<img
													src={report.records.longestGame.game.coverUrl}
													alt=""
												/>
											) : (
												<ClockIcon size={18} />
											)}
										</div>
										<div className="gvh-wrap-record-body">
											<span className="gvh-wrap-record-eyebrow">
												<ClockIcon size={11} /> MAIS LONGO
											</span>
											<strong>{report.records.longestGame.game.title}</strong>
											<span className="gvh-wrap-record-metric is-amber">
												{report.records.longestGame.hours}h jogadas
											</span>
										</div>
									</button>
								)}

								{report.records.shortestFinished && (
									<button
										type="button"
										className="gvh-wrap-record-card"
										onClick={() =>
											onOpenGame(report.records.shortestFinished!.game)
										}
									>
										<div className="gvh-wrap-record-thumb">
											{report.records.shortestFinished.game.coverUrl ? (
												<img
													src={report.records.shortestFinished.game.coverUrl}
													alt=""
												/>
											) : (
												<ZapIcon size={18} />
											)}
										</div>
										<div className="gvh-wrap-record-body">
											<span className="gvh-wrap-record-eyebrow">
												<ZapIcon size={11} /> ZERE RÁPIDO
											</span>
											<strong>{report.records.shortestFinished.game.title}</strong>
											<span className="gvh-wrap-record-metric is-sky">
												Finalizado em {report.records.shortestFinished.hours}h
											</span>
										</div>
									</button>
								)}

								{report.records.bestValuePerHour && (
									<button
										type="button"
										className="gvh-wrap-record-card"
										onClick={() =>
											onOpenGame(report.records.bestValuePerHour!.game)
										}
									>
										<div className="gvh-wrap-record-thumb">
											{report.records.bestValuePerHour.game.coverUrl ? (
												<img
													src={report.records.bestValuePerHour.game.coverUrl}
													alt=""
												/>
											) : (
												<SparklesIcon size={18} />
											)}
										</div>
										<div className="gvh-wrap-record-body">
											<span className="gvh-wrap-record-eyebrow">
												<SparklesIcon size={11} /> MELHOR CUSTO-BENEFÍCIO
											</span>
											<strong>{report.records.bestValuePerHour.game.title}</strong>
											<span className="gvh-wrap-record-metric is-green">
												{formatBRL(report.records.bestValuePerHour.costPerHour)}/h ·{" "}
												{formatBRL(report.records.bestValuePerHour.paid)} em{" "}
												{report.records.bestValuePerHour.hours}h
											</span>
										</div>
									</button>
								)}

								{report.records.oldestRetro && (
									<button
										type="button"
										className="gvh-wrap-record-card"
										onClick={() => onOpenGame(report.records.oldestRetro!.game)}
									>
										<div className="gvh-wrap-record-thumb">
											{report.records.oldestRetro.game.coverUrl ? (
												<img
													src={report.records.oldestRetro.game.coverUrl}
													alt=""
												/>
											) : (
												<CalendarIcon size={18} />
											)}
										</div>
										<div className="gvh-wrap-record-body">
											<span className="gvh-wrap-record-eyebrow">
												<CalendarIcon size={11} /> CLÁSSICO MAIS ANTIGO
											</span>
											<strong>{report.records.oldestRetro.game.title}</strong>
											<span className="gvh-wrap-record-metric is-purple">
												Lançado em {report.records.oldestRetro.releaseYear}
											</span>
										</div>
									</button>
								)}
							</div>
						</section>
					)}

					{/* 6. PLAYED ONLY (ultima_sessao sem data_fim) */}
					{report.playedOnlyGames.length > 0 && (
						<section className="gvh-wrap-panel">
							<div className="gvh-panel-head">
								<span className="gvh-panel-label">
									TAMBÉM JOGADOS NO PERÍODO ({report.playedOnlyGames.length})
								</span>
								<span className="gvh-panel-sub">
									Baseado em última sessão (sem data de conclusão no período)
								</span>
							</div>
							<div className="gvh-wrap-played-grid">
								{report.playedOnlyGames.slice(0, 24).map((g) => {
									const stDef = getStatusDef(g.status);
									return (
										<button
											key={g.filePath}
											type="button"
											className="gvh-wrap-played-row"
											onClick={() => onOpenGame(g)}
										>
											<div className="gvh-wrap-played-thumb">
												{g.coverUrl ? (
													<img src={g.coverUrl} alt="" loading="lazy" />
												) : (
													<ConsoleFamilyIcon
														family={g.consoleFamilies[0] ?? "unassigned"}
														size={14}
													/>
												)}
											</div>
											<div className="gvh-wrap-played-info">
												<strong>{g.title}</strong>
												<span>
													<StatusIcon
														status={g.status}
														size={10}
														color={stDef.color}
													/>
													{stDef.label}
													{g.tempoJogadoHoras > 0
														? ` · ${g.tempoJogadoHoras}h`
														: ""}
												</span>
											</div>
										</button>
									);
								})}
							</div>
						</section>
					)}

					{/* 7. PURCHASES OF THE YEAR (data_compra) */}
					{report.purchasedGames.length > 0 && (
						<section className="gvh-wrap-panel">
							<div className="gvh-panel-head">
								<span className="gvh-panel-label">
									COMPRAS REGISTRADAS ({report.purchasedGames.length})
								</span>
								<button
									type="button"
									className="gvh-quick-btn"
									onClick={() => setShowPurchases((v) => !v)}
								>
									{showPurchases
										? "Ocultar lista de compras"
										: `Ver lista (${formatBRL(report.kpis.totalPaid)})`}
								</button>
							</div>
							{showPurchases && (
								<div className="gvh-wrap-purchases-list">
									{report.purchasedGames.map((g) => (
										<button
											key={g.filePath}
											type="button"
											className="gvh-wrap-purchase-row"
											onClick={() => onOpenGame(g)}
										>
											<span className="gvh-wrap-purchase-date">
												{g.dataCompra}
											</span>
											<strong className="gvh-wrap-purchase-title">
												{g.title}
											</strong>
											<span className="gvh-wrap-purchase-val">
												{g.valorPago !== null ? formatBRL(g.valorPago) : "—"}
											</span>
										</button>
									))}
								</div>
							)}
						</section>
					)}
				</div>
			</div>
		</div>
	);
};
