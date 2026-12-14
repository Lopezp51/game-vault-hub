import type { ConsoleFamilyId, GameRecord } from "../types/game";
import { getFamilyDef } from "./consoles";
import {
	bi,
	formatCurrency,
	formatCurrencyPerHour,
	getActiveCurrency,
	getActiveLocale,
	getFamilyLabel,
	getIntlLocale,
	getMonthLongNames,
	getMonthShortNames,
	getStatusLabel,
	type ResolvedCurrency,
	type ResolvedLocale,
} from "../i18n";

export type WrappedScope = number | "all";

export interface WrappedMonthBucket {
	month: number; // 1..12
	shortLabel: string;
	fullLabel: string;
	games: GameRecord[];
	count: number;
}

export interface WrappedYearTrendItem {
	year: number;
	finishedCount: number;
	playedOnlyCount: number;
	platinumCount: number;
}

export interface WrappedDistributionItem {
	key: string;
	label: string;
	count: number;
	percent: number;
	color?: string;
}

export interface WrappedRecords {
	longestGame: { game: GameRecord; hours: number } | null;
	shortestFinished: { game: GameRecord; hours: number } | null;
	bestValuePerHour: {
		game: GameRecord;
		costPerHour: number;
		paid: number;
		hours: number;
	} | null;
	oldestRetro: { game: GameRecord; releaseYear: number } | null;
}

export interface WrappedKpis {
	finishedCount: number;
	playedOnlyCount: number;
	activeCount: number;
	platinumCount: number;
	favoriteCount: number;
	totalHoursFinished: number;
	totalHoursActive: number;
	averageRating: number | null;
	ratedCount: number;
	purchasedCount: number;
	totalPaid: number;
	totalOriginal: number;
	totalSavings: number;
}

export interface AnnualWrappedReport {
	scope: WrappedScope;
	label: string;
	finishedGames: GameRecord[];
	playedOnlyGames: GameRecord[];
	activeGames: GameRecord[];
	purchasedGames: GameRecord[];
	gotyPodium: GameRecord[];
	months: WrappedMonthBucket[];
	undatedFinishedGames: GameRecord[];
	peakMonth: WrappedMonthBucket | null;
	yearlyTrend: WrappedYearTrendItem[];
	byFamily: WrappedDistributionItem[];
	byPlatform: WrappedDistributionItem[];
	byGenre: WrappedDistributionItem[];
	records: WrappedRecords;
	kpis: WrappedKpis;
}

export function extractIsoYear(dateStr: string): number | null {
	if (!dateStr) return null;
	const m = dateStr.trim().match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);
	if (!m) return null;
	const y = Number(m[1]);
	return Number.isFinite(y) ? y : null;
}

export function extractIsoMonth(dateStr: string): number | null {
	if (!dateStr) return null;
	const m = dateStr.trim().match(/\b\d{4}-(\d{2})(?:-\d{2})?\b/);
	if (!m) return null;
	const month = Number(m[1]);
	if (!Number.isFinite(month) || month < 1 || month > 12) return null;
	return month;
}

export function getAvailableWrappedYears(games: GameRecord[]): number[] {
	const set = new Set<number>();
	for (const g of games) {
		const yf = extractIsoYear(g.dataFim);
		if (yf !== null) set.add(yf);
		const ys = extractIsoYear(g.ultimaSessao);
		if (ys !== null) set.add(ys);
		const yc = extractIsoYear(g.dataCompra);
		if (yc !== null) set.add(yc);
	}
	return Array.from(set).sort((a, b) => b - a);
}

function round1(n: number): number {
	return Math.round(n * 10) / 10;
}

function round2(n: number): number {
	return Math.round(n * 100) / 100;
}

function computeYearlyTrend(games: GameRecord[]): WrappedYearTrendItem[] {
	const byYear = new Map<
		number,
		{ finishedSet: Set<string>; playedOnlySet: Set<string>; platSet: Set<string> }
	>();

	const ensure = (year: number) => {
		let bucket = byYear.get(year);
		if (!bucket) {
			bucket = {
				finishedSet: new Set<string>(),
				playedOnlySet: new Set<string>(),
				platSet: new Set<string>(),
			};
			byYear.set(year, bucket);
		}
		return bucket;
	};

	for (const g of games) {
		const yf = extractIsoYear(g.dataFim);
		if (yf !== null) {
			const b = ensure(yf);
			b.finishedSet.add(g.filePath);
			if (g.platinado) b.platSet.add(g.filePath);
		}
	}

	for (const g of games) {
		const ys = extractIsoYear(g.ultimaSessao);
		if (ys !== null) {
			const b = ensure(ys);
			if (!b.finishedSet.has(g.filePath)) {
				b.playedOnlySet.add(g.filePath);
				if (g.platinado) b.platSet.add(g.filePath);
			}
		}
	}

	return Array.from(byYear.entries())
		.sort((a, b) => a[0] - b[0])
		.map(([year, b]) => ({
			year,
			finishedCount: b.finishedSet.size,
			playedOnlyCount: b.playedOnlySet.size,
			platinumCount: b.platSet.size,
		}));
}

export function computeAnnualWrapped(
	games: GameRecord[],
	scope: WrappedScope,
	locale: ResolvedLocale = getActiveLocale()
): AnnualWrappedReport {
	const isAll = scope === "all";
	const intlLocale = getIntlLocale(locale);
	const label = isAll ? bi("Todos os Anos", "All Years", locale) : String(scope);

	const finishedGames = games
		.filter((g) => {
			const y = extractIsoYear(g.dataFim);
			if (y === null) return false;
			return isAll ? true : y === scope;
		})
		.sort((a, b) => {
			if (isAll) {
				return b.dataFim.localeCompare(a.dataFim) || a.title.localeCompare(b.title, intlLocale);
			}
			return a.dataFim.localeCompare(b.dataFim) || a.title.localeCompare(b.title, intlLocale);
		});

	const finishedSet = new Set(finishedGames.map((g) => g.filePath));

	const playedOnlyGames = games
		.filter((g) => {
			if (finishedSet.has(g.filePath)) return false;
			const y = extractIsoYear(g.ultimaSessao);
			if (y === null) return false;
			return isAll ? true : y === scope;
		})
		.sort(
			(a, b) =>
				b.ultimaSessao.localeCompare(a.ultimaSessao) ||
				b.tempoJogadoHoras - a.tempoJogadoHoras ||
				a.title.localeCompare(b.title, intlLocale)
		);

	const activeGames = [...finishedGames, ...playedOnlyGames];

	const purchasedGames = games
		.filter((g) => {
			const y = extractIsoYear(g.dataCompra);
			if (y === null) return false;
			return isAll ? true : y === scope;
		})
		.sort(
			(a, b) =>
				b.dataCompra.localeCompare(a.dataCompra) ||
				(b.valorPago ?? 0) - (a.valorPago ?? 0) ||
				a.title.localeCompare(b.title, intlLocale)
		);

	// GOTY Podium (Top 3 highest-rated games of the period)
	const gotyPodium = activeGames
		.filter((g) => g.nota !== null)
		.sort((a, b) => {
			const na = a.nota ?? -1;
			const nb = b.nota ?? -1;
			if (nb !== na) return nb - na;
			if (a.favorito !== b.favorito) return a.favorito ? -1 : 1;
			if (a.platinado !== b.platinado) return a.platinado ? -1 : 1;
			const aFin = finishedSet.has(a.filePath) ? 1 : 0;
			const bFin = finishedSet.has(b.filePath) ? 1 : 0;
			if (bFin !== aFin) return bFin - aFin;
			if (b.tempoJogadoHoras !== a.tempoJogadoHoras) {
				return b.tempoJogadoHoras - a.tempoJogadoHoras;
			}
			return a.title.localeCompare(b.title, intlLocale);
		})
		.slice(0, 3);

	// Monthly buckets (Jan..Dec) for finished games
	const monthShortNames = getMonthShortNames(locale);
	const monthLongNames = getMonthLongNames(locale);
	const months: WrappedMonthBucket[] = monthShortNames.map((shortLabel, i) => ({
		month: i + 1,
		shortLabel,
		fullLabel: monthLongNames[i],
		games: [],
		count: 0,
	}));
	const undatedFinishedGames: GameRecord[] = [];

	for (const g of finishedGames) {
		const m = extractIsoMonth(g.dataFim);
		if (m !== null) {
			months[m - 1].games.push(g);
			months[m - 1].count += 1;
		} else {
			undatedFinishedGames.push(g);
		}
	}

	let peakMonth: WrappedMonthBucket | null = null;
	for (const mb of months) {
		if (mb.count > 0 && (!peakMonth || mb.count > peakMonth.count)) {
			peakMonth = mb;
		}
	}

	// Distributions over activeGames
	const famMap = new Map<ConsoleFamilyId, number>();
	const platMap = new Map<string, number>();
	const genreMap = new Map<string, number>();

	for (const g of activeGames) {
		for (const fam of g.consoleFamilies) {
			famMap.set(fam, (famMap.get(fam) ?? 0) + 1);
		}
		for (const p of g.plataformas) {
			if (p === "Steam" || p === "Epic Games") continue;
			platMap.set(p, (platMap.get(p) ?? 0) + 1);
		}
		for (const genre of g.generos) {
			genreMap.set(genre, (genreMap.get(genre) ?? 0) + 1);
		}
	}

	const totalActiveBase = Math.max(1, activeGames.length);

	const byFamily: WrappedDistributionItem[] = Array.from(famMap.entries())
		.sort((a, b) => b[1] - a[1])
		.map(([famId, count]) => {
			const def = getFamilyDef(famId);
			return {
				key: famId,
				label: getFamilyLabel(famId, false, locale),
				count,
				percent: Math.round((count / totalActiveBase) * 100),
				color: def.color,
			};
		});

	const byPlatform: WrappedDistributionItem[] = Array.from(platMap.entries())
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], intlLocale))
		.slice(0, 8)
		.map(([plat, count]) => ({
			key: plat,
			label: plat,
			count,
			percent: Math.round((count / totalActiveBase) * 100),
		}));

	const byGenre: WrappedDistributionItem[] = Array.from(genreMap.entries())
		.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], intlLocale))
		.slice(0, 8)
		.map(([genre, count]) => ({
			key: genre,
			label: genre,
			count,
			percent: Math.round((count / totalActiveBase) * 100),
		}));

	// Records
	let longestGame: WrappedRecords["longestGame"] = null;
	let shortestFinished: WrappedRecords["shortestFinished"] = null;
	let bestValuePerHour: WrappedRecords["bestValuePerHour"] = null;
	let oldestRetro: WrappedRecords["oldestRetro"] = null;

	for (const g of activeGames) {
		if (g.tempoJogadoHoras > 0) {
			if (!longestGame || g.tempoJogadoHoras > longestGame.hours) {
				longestGame = { game: g, hours: round1(g.tempoJogadoHoras) };
			}
		}
		if (g.valorPago !== null && g.valorPago > 0 && g.tempoJogadoHoras >= 1) {
			const cph = g.valorPago / g.tempoJogadoHoras;
			if (!bestValuePerHour || cph < bestValuePerHour.costPerHour) {
				bestValuePerHour = {
					game: g,
					costPerHour: round2(cph),
					paid: round2(g.valorPago),
					hours: round1(g.tempoJogadoHoras),
				};
			}
		}
		if (g.releaseYear !== null) {
			if (!oldestRetro || g.releaseYear < oldestRetro.releaseYear) {
				oldestRetro = { game: g, releaseYear: g.releaseYear };
			}
		}
	}

	for (const g of finishedGames) {
		if (g.tempoJogadoHoras > 0) {
			if (!shortestFinished || g.tempoJogadoHoras < shortestFinished.hours) {
				shortestFinished = { game: g, hours: round1(g.tempoJogadoHoras) };
			}
		}
	}

	// KPIs
	let platinumCount = 0;
	let favoriteCount = 0;
	let totalHoursFinished = 0;
	let totalHoursActive = 0;
	let ratingSum = 0;
	let ratedCount = 0;

	for (const g of finishedGames) {
		totalHoursFinished += g.tempoJogadoHoras;
	}
	for (const g of activeGames) {
		if (g.platinado) platinumCount += 1;
		if (g.favorito) favoriteCount += 1;
		totalHoursActive += g.tempoJogadoHoras;
		if (g.nota !== null) {
			ratingSum += g.nota;
			ratedCount += 1;
		}
	}

	let totalPaid = 0;
	let totalOriginal = 0;
	let totalSavings = 0;
	for (const g of purchasedGames) {
		if (g.valorPago !== null) totalPaid += g.valorPago;
		if (g.valorJogo !== null) totalOriginal += g.valorJogo;
		if (g.valorJogo !== null && g.valorPago !== null && g.valorJogo > g.valorPago) {
			totalSavings += g.valorJogo - g.valorPago;
		}
	}

	return {
		scope,
		label,
		finishedGames,
		playedOnlyGames,
		activeGames,
		purchasedGames,
		gotyPodium,
		months,
		undatedFinishedGames,
		peakMonth,
		yearlyTrend: computeYearlyTrend(games),
		byFamily,
		byPlatform,
		byGenre,
		records: {
			longestGame,
			shortestFinished,
			bestValuePerHour,
			oldestRetro,
		},
		kpis: {
			finishedCount: finishedGames.length,
			playedOnlyCount: playedOnlyGames.length,
			activeCount: activeGames.length,
			platinumCount,
			favoriteCount,
			totalHoursFinished: round1(totalHoursFinished),
			totalHoursActive: round1(totalHoursActive),
			averageRating: ratedCount > 0 ? round2(ratingSum / ratedCount) : null,
			ratedCount,
			purchasedCount: purchasedGames.length,
			totalPaid: round2(totalPaid),
			totalOriginal: round2(totalOriginal),
			totalSavings: round2(totalSavings),
		},
	};
}

function gameWikiLink(game: GameRecord): string {
	const stem = game.fileName.replace(/\.md$/i, "");
	if (stem === game.title) return `[[${stem}]]`;
	return `[[${stem}|${game.title}]]`;
}

export function resolveWrappedNotePath(
	scope: WrappedScope,
	locale: ResolvedLocale = getActiveLocale()
): string {
	if (locale === "pt-BR") {
		return scope === "all"
			? "Retrospectivas/Retrospectiva Geral.md"
			: `Retrospectivas/Retrospectiva ${scope}.md`;
	}
	return scope === "all"
		? "Retrospectives/Wrapped All Years.md"
		: `Retrospectives/Wrapped ${scope}.md`;
}

/**
 * Generates a clean, link-rich Markdown note for Obsidian (type: retrospectiva,
 * so GameIndexService never mistakes it for a game note).
 */
export function buildWrappedMarkdown(
	report: AnnualWrappedReport,
	locale: ResolvedLocale = getActiveLocale(),
	currency: ResolvedCurrency = getActiveCurrency()
): string {
	const L = (pt: string, en: string) => bi(pt, en, locale);
	const fmtMoney = (v: number) => formatCurrency(v, currency, locale);
	const fmtMoneyPerHour = (v: number) => formatCurrencyPerHour(v, currency, locale);
	const today = new Date().toISOString().slice(0, 10);
	const lines: string[] = [
		"---",
		"type: retrospectiva",
		`ano: ${report.scope === "all" ? `"${L("Todos", "All")}"` : report.scope}`,
		`finalizados: ${report.kpis.finishedCount}`,
		`jogados_total: ${report.kpis.activeCount}`,
		`platinas: ${report.kpis.platinumCount}`,
		`horas_acumuladas: ${report.kpis.totalHoursActive}`,
		`nota_media: ${report.kpis.averageRating ?? '""'}`,
		`total_pago: ${report.kpis.totalPaid}`,
		`gerado_em: ${today}`,
		"tags:",
		"  - retrospectiva",
		"  - gaming-wrapped",
		"---",
		"",
		`# ${L("Retrospectiva Gamer", "Gaming Wrapped")} — ${report.label}`,
		"",
		`## ${L("Resumo Geral", "Overview")}`,
		"",
		`- **${L("Finalizados", "Completed")}:** ${report.kpis.finishedCount} (${report.kpis.platinumCount} ${L(
			report.kpis.platinumCount === 1 ? "platina" : "platinas",
			report.kpis.platinumCount === 1 ? "platinum" : "platinums"
		)})`,
		`- **${L("Também jogados (em andamento / contínuos)", "Also played (in progress / ongoing)")}:** ${report.kpis.playedOnlyCount}`,
		`- **${L("Horas acumuladas nos jogos do período", "Accumulated hours in period games")}:** ${report.kpis.totalHoursActive}h`,
		`- **${L("Nota média", "Average rating")}:** ${
			report.kpis.averageRating !== null
				? `★ ${report.kpis.averageRating} / 10 (${report.kpis.ratedCount} ${L("avaliados", "rated")})`
				: "—"
		}`,
		`- **${L("Compras registradas", "Recorded purchases")}:** ${report.kpis.purchasedCount} ${L("jogo(s)", "game(s)")} · ${L("Total pago", "Total paid")}: ${fmtMoney(report.kpis.totalPaid)}${
			report.kpis.totalSavings > 0
				? ` (${L("economia de", "saved")} ${fmtMoney(report.kpis.totalSavings)})`
				: ""
		}`,
	];

	if (report.peakMonth && report.scope !== "all") {
		lines.push(
			`- **${L("Mês mais produtivo", "Most productive month")}:** ${report.peakMonth.fullLabel} (${report.peakMonth.count} ${
				report.peakMonth.count === 1
					? L("jogo finalizado", "completed game")
					: L("jogos finalizados", "completed games")
			})`
		);
	}

	if (report.gotyPodium.length > 0) {
		lines.push("", `## ${L("Pódio GOTY Pessoal", "Personal GOTY Podium")}`, "");
		const medals = ["🥇", "🥈", "🥉"];
		report.gotyPodium.forEach((g, idx) => {
			const plat = g.plataformas.length > 0 ? ` · ${g.plataformas.join(", ")}` : "";
			const hrs = g.tempoJogadoHoras > 0 ? ` · ${g.tempoJogadoHoras}h` : "";
			lines.push(
				`${idx + 1}. ${medals[idx] ?? "⭐"} ${gameWikiLink(g)} — **★ ${g.nota}/10**${plat}${hrs}`
			);
		});
	}

	const rec = report.records;
	if (rec.longestGame || rec.shortestFinished || rec.bestValuePerHour || rec.oldestRetro) {
		lines.push("", `## ${L("Recordes do Período", "Period Records")}`, "");
		if (rec.longestGame) {
			lines.push(
				`- **${L("Mais longo", "Longest game")}:** ${gameWikiLink(rec.longestGame.game)} (${rec.longestGame.hours}h)`
			);
		}
		if (rec.shortestFinished) {
			lines.push(
				`- **${L("Zere rápido (mais curto finalizado)", "Quick clear (shortest completed)")}:** ${gameWikiLink(rec.shortestFinished.game)} (${rec.shortestFinished.hours}h)`
			);
		}
		if (rec.bestValuePerHour) {
			lines.push(
				`- **${L("Melhor custo-benefício", "Best value per hour")}:** ${gameWikiLink(rec.bestValuePerHour.game)} (${fmtMoneyPerHour(rec.bestValuePerHour.costPerHour)} · ${fmtMoney(rec.bestValuePerHour.paid)} ${L("em", "in")} ${rec.bestValuePerHour.hours}h)`
			);
		}
		if (rec.oldestRetro) {
			lines.push(
				`- **${L("Clássico mais antigo jogado", "Oldest classic played")}:** ${gameWikiLink(rec.oldestRetro.game)} (${rec.oldestRetro.releaseYear})`
			);
		}
	}

	if (report.byFamily.length > 0 || report.byGenre.length > 0) {
		lines.push("", `## ${L("Consoles & Gêneros Dominantes", "Top Platforms & Genres")}`, "");
		if (report.byFamily.length > 0) {
			lines.push(
				`**${L("Famílias", "Families")}:** ${report.byFamily
					.slice(0, 5)
					.map((f) => `${f.label} (${f.count} · ${f.percent}%)`)
					.join(" · ")}`
			);
		}
		if (report.byGenre.length > 0) {
			lines.push(
				`**${L("Gêneros", "Genres")}:** ${report.byGenre
					.slice(0, 6)
					.map((g) => `${g.label} (${g.count})`)
					.join(" · ")}`
			);
		}
	}

	if (report.finishedGames.length > 0) {
		lines.push("", `## ${L("Jogos Finalizados", "Completed Games")} (${report.finishedGames.length})`, "");
		lines.push(
			L(
				"| Data | Jogo | Plataforma | Horas | Nota | Platina |",
				"| Date | Game | Platform | Hours | Rating | Platinum |"
			)
		);
		lines.push("| :--- | :--- | :--- | :---: | :---: | :---: |");
		for (const g of report.finishedGames) {
			const plat = g.plataformas.join(", ") || "—";
			const hrs = g.tempoJogadoHoras > 0 ? `${g.tempoJogadoHoras}h` : "—";
			const nota = g.nota !== null ? `★ ${g.nota}` : "—";
			const trof = g.platinado ? "🏆" : "";
			lines.push(`| ${g.dataFim || "—"} | ${gameWikiLink(g)} | ${plat} | ${hrs} | ${nota} | ${trof} |`);
		}
	}

	if (report.playedOnlyGames.length > 0) {
		lines.push(
			"",
			`## ${L("Também Jogados no Período", "Also Played in Period")} (${report.playedOnlyGames.length})`,
			""
		);
		for (const g of report.playedOnlyGames) {
			const st = g.status ? ` (${getStatusLabel(g.status, locale)})` : "";
			const hrs = g.tempoJogadoHoras > 0 ? ` — ${g.tempoJogadoHoras}h` : "";
			lines.push(`- ${gameWikiLink(g)}${st}${hrs}`);
		}
	}

	if (report.purchasedGames.length > 0) {
		lines.push("", `## ${L("Compras Registradas", "Recorded Purchases")} (${report.purchasedGames.length})`, "");
		for (const g of report.purchasedGames) {
			const val = g.valorPago !== null ? fmtMoney(g.valorPago) : "—";
			lines.push(`- **${g.dataCompra}** — ${gameWikiLink(g)} (${val})`);
		}
	}

	lines.push("");
	return lines.join("\n");
}
