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
import { useI18n } from "../../i18n/react";
import { getIntlLocale } from "../../i18n";

interface AnnualWrappedModalProps {
	games: GameRecord[];
	initialScope?: WrappedScope;
	onClose: () => void;
	onOpenGame: (game: GameRecord) => void;
	onSaveWrappedNote: (filePath: string, content: string) => Promise<void>;
}

function formatDayMonthIso(iso: string, intlLocale: string): string {
	const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
	if (!m) return iso;
	const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleDateString(intlLocale, {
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
	const {
		locale,
		currency,
		L,
		t,
		formatCurrency,
		formatCurrencyPerHour,
		formatNumber,
		getStatusLabel,
	} = useI18n();
	const intlLocale = getIntlLocale(locale);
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

	const report = useMemo(
		() => computeAnnualWrapped(games, scope, locale),
		[games, scope, locale]
	);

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
			const filePath = resolveWrappedNotePath(scope, locale);
			const markdown = buildWrappedMarkdown(report, locale, currency);
			await onSaveWrappedNote(filePath, markdown);
			new Notice(t("notice.wrappedSaved", { path: filePath }), 4500);
		} catch (err) {
			new Notice(
				err instanceof Error
					? err.message
					: L("Erro ao salvar nota da retrospectiva.", "Failed to save wrapped summary note.")
			);
		} finally {
			setSavingNote(false);
		}
	};

	const heroSubtitle = useMemo(() => {
		const parts: string[] = [];
		if (report.kpis.platinumCount > 0) {
			parts.push(
				`${report.kpis.platinumCount} ${
					report.kpis.platinumCount === 1
						? L("platina", "platinum")
						: L("platinas", "platinums")
				}`
			);
		}
		if (report.byFamily[0]) {
			parts.push(`${L("família destaque", "top family")}: ${report.byFamily[0].label}`);
		}
		if (report.byGenre[0]) {
			parts.push(`${L("gênero #1", "#1 genre")}: ${report.byGenre[0].label}`);
		}
		if (report.peakMonth && scope !== "all") {
			parts.push(`${L("pico em", "peak in")} ${report.peakMonth.fullLabel}`);
		}
		return parts.join(" · ");
	}, [report, scope, L]);

	return (
		<div className="gvh-modal-backdrop" onClick={onClose}>
			<div
				className="gvh-modal gvh-wrap-modal"
				onClick={(e) => e.stopPropagation()}
				role="dialog"
				aria-modal="true"
				aria-label={`${t("toolbar.wrapped")} — ${report.label}`}
			>
				{/* ==================== STICKY HEADER ==================== */}
				<div className="gvh-wrap-header">
					<div className="gvh-wrap-title-group">
						<span className="gvh-wrap-title-icon">
							<SparklesIcon size={17} />
						</span>
						<div>
							<h2 className="gvh-wrap-title">{t("wrapped.title")}</h2>
							<span className="gvh-wrap-subtitle">
								{availableYears.length > 0
									? L(
											`Histórico de ${availableYears[availableYears.length - 1]} a ${availableYears[0]}`,
											`History from ${availableYears[availableYears.length - 1]} to ${availableYears[0]}`
										)
									: L("Sem datas registradas ainda", "No dates recorded yet")}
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
							title={L(
								"Período anterior à esquerda (mais recente)",
								"Previous period to the left (more recent)"
							)}
							aria-label={L("Ano mais recente", "More recent year")}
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
									aria-label={L("Selecionar ano anterior", "Select earlier year")}
								>
									<option value="">{L("Outros anos...", "Other years...")}</option>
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
								{t("common.all")}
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
							title={L(
								"Próximo período à direita (ano anterior / Todos)",
								"Next period to the right (earlier year / All)"
							)}
							aria-label={L("Ano anterior", "Earlier year")}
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
							title={L(
								`Salvar resumo completo em ${resolveWrappedNotePath(scope, locale)}`,
								`Save full summary to ${resolveWrappedNotePath(scope, locale)}`
							)}
						>
							<FileTextIcon size={13} />
							<span>
								{savingNote
									? L("Salvando...", "Saving...")
									: L("Salvar resumo .md", "Save .md summary")}
							</span>
						</button>
						<button
							type="button"
							className="gvh-modal-close is-static"
							onClick={onClose}
							aria-label={t("common.close")}
							title={L("Fechar (Esc)", "Close (Esc)")}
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
										? L("HISTÓRICO COMPLETO DA COLEÇÃO", "ALL-TIME COLLECTION HISTORY")
										: `GAMING WRAPPED · ${scope}`}
								</span>
								<h1 className="gvh-wrap-hero-headline">
									{report.kpis.finishedCount > 0 ? (
										<>
											<strong>{report.kpis.finishedCount}</strong>{" "}
											{report.kpis.finishedCount === 1
												? L("jogo finalizado", "completed game")
												: L("jogos finalizados", "completed games")}{" "}
											{scope === "all"
												? L("registrados", "recorded")
												: L(`em ${scope}`, `in ${scope}`)}
										</>
									) : (
										<>
											<strong>{report.kpis.activeCount}</strong>{" "}
											{report.kpis.activeCount === 1
												? L("jogo jogado", "game played")
												: L("jogos jogados", "games played")}{" "}
											{scope === "all"
												? L("no histórico", "all time")
												: L(`em ${scope}`, `in ${scope}`)}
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
												? L("MELHORES DE TODOS OS TEMPOS", "ALL-TIME BEST")
												: L(
														`PÓDIO GOTY PESSOAL · ${scope}`,
														`PERSONAL GOTY PODIUM · ${scope}`
													)}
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
													title={L(`Abrir ficha de ${game.title}`, `Open details for ${game.title}`)}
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
																<span className="is-plat" title={t("common.platinumed")}>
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
							<span className="gvh-wrap-kpi-label">{L("Finalizados", "Completed")}</span>
							<strong className="gvh-wrap-kpi-val is-blue">
								{report.kpis.finishedCount}
							</strong>
							<small>
								{report.kpis.platinumCount > 0 ? (
									<>
										<PlatinumRibbon size={13} />{" "}
										{report.kpis.platinumCount}{" "}
										{report.kpis.platinumCount === 1
											? L("platina", "platinum")
											: L("platinas", "platinums")}
									</>
								) : (
									L("Sem platinas no período", "No platinums in period")
								)}
							</small>
						</div>

						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">
								{L("Jogos Ativos no Período", "Active Games in Period")}
							</span>
							<strong className="gvh-wrap-kpi-val is-green">
								{report.kpis.activeCount}
							</strong>
							<small>
								{report.kpis.playedOnlyCount > 0
									? L(
											`+${report.kpis.playedOnlyCount} em andamento / contínuos`,
											`+${report.kpis.playedOnlyCount} in progress / ongoing`
										)
									: L("Todos com data de conclusão", "All with completion date")}
							</small>
						</div>

						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">
								{L("Horas Acumuladas", "Accumulated Hours")}
							</span>
							<strong className="gvh-wrap-kpi-val">
								{formatNumber(report.kpis.totalHoursActive)}h
							</strong>
							<small>
								{L("Total acumulado nos jogos do período", "Total hours across period games")}
								{report.kpis.totalHoursFinished > 0 &&
								report.kpis.totalHoursFinished !== report.kpis.totalHoursActive
									? L(
											` (${formatNumber(report.kpis.totalHoursFinished)}h zerados)`,
											` (${formatNumber(report.kpis.totalHoursFinished)}h completed)`
										)
									: ""}
							</small>
						</div>

						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">{L("Nota Média", "Average Rating")}</span>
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
									? L(
											`${report.kpis.ratedCount} jogos avaliados`,
											`${report.kpis.ratedCount} games rated`
										)
									: L("Nenhum avaliado", "None rated")}
							</small>
						</div>

						<div className="gvh-wrap-kpi-card">
							<span className="gvh-wrap-kpi-label">
								{L("Compras no Período", "Purchases in Period")}
							</span>
							<strong className="gvh-wrap-kpi-val">
								{report.kpis.purchasedCount > 0
									? formatCurrency(report.kpis.totalPaid)
									: "—"}
							</strong>
							<small>
								{report.kpis.purchasedCount > 0
									? `${report.kpis.purchasedCount} ${
											report.kpis.purchasedCount === 1
												? L("compra", "purchase")
												: L("compras", "purchases")
										}${
											report.kpis.totalSavings > 0
												? ` · ${L("economia", "saved")} ${formatCurrency(report.kpis.totalSavings)}`
												: ""
										}`
									: L("Sem compras registradas", "No recorded purchases")}
							</small>
						</div>
					</section>

					{/* 3. MONTHLY TIMELINE (specific year) OR YEARLY EVOLUTION (all years) */}
					{scope === "all" ? (
						report.yearlyTrend.length > 0 && (
							<section className="gvh-wrap-panel">
								<div className="gvh-panel-head">
									<span className="gvh-panel-label">
										{L(
											"EVOLUÇÃO HISTÓRICA DE JOGOS FINALIZADOS POR ANO",
											"YEAR-BY-YEAR COMPLETED GAMES HISTORY"
										)}
									</span>
									<span className="gvh-panel-sub">
										{L(
											"Clique em qualquer ano para abrir o Wrapped daquele ano",
											"Click any year to open that year's Wrapped"
										)}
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
												title={L(
													`${item.year}: ${item.finishedCount} finalizados (${item.platinumCount} platinas)`,
													`${item.year}: ${item.finishedCount} completed (${item.platinumCount} platinums)`
												)}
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
									{L(`LINHA DO TEMPO MENSAL (${scope})`, `MONTHLY TIMELINE (${scope})`)}
								</span>
								<div className="gvh-wrap-month-head-right">
									{selectedMonth !== null && (
										<button
											type="button"
											className="gvh-quick-btn"
											onClick={() => setSelectedMonth(null)}
										>
											{L("Mostrar todos os meses", "Show all months")}
										</button>
									)}
									{report.peakMonth && (
										<span className="gvh-panel-sub">
											{L("Pico", "Peak")}: {report.peakMonth.fullLabel} ({report.peakMonth.count})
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
											title={L(
												`${m.fullLabel}: ${m.count} finalizado(s)`,
												`${m.fullLabel}: ${m.count} completed`
											)}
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
															{m.count} {m.count === 1 ? t("common.game") : t("common.games")}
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
																	title={L(
																		`${g.title} — Finalizado em ${g.dataFim}`,
																		`${g.title} — Completed on ${g.dataFim}`
																	)}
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
																				title={t("common.platinumed")}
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
																		{formatDayMonthIso(g.dataFim, intlLocale)}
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
										<strong>
											{L(
												`Finalizados em ${scope} (sem mês exato)`,
												`Completed in ${scope} (no exact month)`
											)}
										</strong>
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
									<span className="gvh-panel-label">
										{L("CONSOLES & FAMÍLIAS DOMINANTES", "TOP CONSOLES & FAMILIES")}
									</span>
									<span className="gvh-panel-sub">
										{L("Jogos ativos no período", "Active games in period")}
									</span>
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
									<span className="gvh-panel-label">
										{L("GÊNEROS DOMINANTES", "TOP GENRES")}
									</span>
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
								<span className="gvh-panel-label">
									{L("RECORDES DO PERÍODO", "PERIOD RECORDS")}
								</span>
								<span className="gvh-panel-sub">
									{L("Clique para abrir a ficha", "Click to open details")}
								</span>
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
												<ClockIcon size={11} /> {L("MAIS LONGO", "LONGEST GAME")}
											</span>
											<strong>{report.records.longestGame.game.title}</strong>
											<span className="gvh-wrap-record-metric is-amber">
												{L(
													`${report.records.longestGame.hours}h jogadas`,
													`${report.records.longestGame.hours}h played`
												)}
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
												<ZapIcon size={11} /> {L("ZERE RÁPIDO", "QUICK CLEAR")}
											</span>
											<strong>{report.records.shortestFinished.game.title}</strong>
											<span className="gvh-wrap-record-metric is-sky">
												{L(
													`Finalizado em ${report.records.shortestFinished.hours}h`,
													`Completed in ${report.records.shortestFinished.hours}h`
												)}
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
												<SparklesIcon size={11} />{" "}
												{L("MELHOR CUSTO-BENEFÍCIO", "BEST VALUE PER HOUR")}
											</span>
											<strong>{report.records.bestValuePerHour.game.title}</strong>
											<span className="gvh-wrap-record-metric is-green">
												{formatCurrencyPerHour(report.records.bestValuePerHour.costPerHour)} ·{" "}
												{formatCurrency(report.records.bestValuePerHour.paid)}{" "}
												{L("em", "in")} {report.records.bestValuePerHour.hours}h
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
												<CalendarIcon size={11} />{" "}
												{L("CLÁSSICO MAIS ANTIGO", "OLDEST CLASSIC")}
											</span>
											<strong>{report.records.oldestRetro.game.title}</strong>
											<span className="gvh-wrap-record-metric is-purple">
												{L(
													`Lançado em ${report.records.oldestRetro.releaseYear}`,
													`Released in ${report.records.oldestRetro.releaseYear}`
												)}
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
									{L("TAMBÉM JOGADOS NO PERÍODO", "ALSO PLAYED IN PERIOD")} (
									{report.playedOnlyGames.length})
								</span>
								<span className="gvh-panel-sub">
									{L(
										"Baseado em última sessão (sem data de conclusão no período)",
										"Based on last session (no completion date in period)"
									)}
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
													{getStatusLabel(g.status)}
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
									{L("COMPRAS REGISTRADAS", "RECORDED PURCHASES")} (
									{report.purchasedGames.length})
								</span>
								<button
									type="button"
									className="gvh-quick-btn"
									onClick={() => setShowPurchases((v) => !v)}
								>
									{showPurchases
										? L("Ocultar lista de compras", "Hide purchase list")
										: L(
												`Ver lista (${formatCurrency(report.kpis.totalPaid)})`,
												`View list (${formatCurrency(report.kpis.totalPaid)})`
											)}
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
												{g.valorPago !== null ? formatCurrency(g.valorPago) : "—"}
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
