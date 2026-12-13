import type { ConsoleFamilyId, EstimatedBucket, GameRecord } from "../types/game";
import { getFamilyDef } from "./consoles";

export interface ValueRankingItem {
	game: GameRecord;
	paid: number;
	hours: number;
	costPerHour: number;
}

export interface ShamePileItem {
	game: GameRecord;
	paid: number;
}

export interface ValueMetrics {
	avgCostPerHour: number | null;
	paidPlayedCount: number;
	totalPaidPlayed: number;
	totalHoursPlayedPaid: number;
	bestValueGames: ValueRankingItem[];
	shamePileCount: number;
	shamePileTotalPaid: number;
	shamePileTopExpensive: ShamePileItem[];
}

export interface BacklogBucketStats {
	id: EstimatedBucket;
	label: string;
	rangeLabel: string;
	count: number;
	totalHours: number;
}

export interface BacklogHealthMetrics {
	totalBacklog: number;
	withEstimateCount: number;
	withoutEstimateCount: number;
	totalEstimatedHours: number;
	avgEstimatedHours: number | null;
	buckets: BacklogBucketStats[];
	quickWins: Array<{ game: GameRecord; estimatedHours: number }>;
}

export interface CompletionRow {
	key: string;
	label: string;
	finished: number;
	dropped: number;
	total: number;
	rate: number; // 0..100
	avgRating: number | null;
	color?: string;
}

export interface RatingCurveBucket {
	label: string;
	count: number;
	color: string;
}

export interface CompletionMetrics {
	finishedCount: number;
	droppedCount: number;
	globalRate: number | null;
	byGenre: CompletionRow[];
	byFamily: CompletionRow[];
	ratingCurve: RatingCurveBucket[];
}

export interface CollectionAnalytics {
	valueMetrics: ValueMetrics;
	backlogHealth: BacklogHealthMetrics;
	completionMetrics: CompletionMetrics;
}

function round1(n: number): number {
	return Math.round(n * 10) / 10;
}

function round2(n: number): number {
	return Math.round(n * 100) / 100;
}

export function classifyEstimatedBucket(hours: number | null): EstimatedBucket | null {
	if (hours === null || hours <= 0) return null;
	if (hours <= 10) return "short";
	if (hours <= 30) return "medium";
	return "long";
}

export function isShamePileGame(
	game: Pick<GameRecord, "valorPago" | "tempoJogadoHoras">
): boolean {
	return game.valorPago !== null && game.valorPago > 0 && (game.tempoJogadoHoras || 0) <= 0;
}

export function computeCollectionAnalytics(games: GameRecord[]): CollectionAnalytics {
	// 1. Value & Shame Pile
	let paidPlayedCount = 0;
	let totalPaidPlayed = 0;
	let totalHoursPlayedPaid = 0;
	const valueCandidates: ValueRankingItem[] = [];
	const shameCandidates: ShamePileItem[] = [];
	let shamePileTotalPaid = 0;

	// 2. Backlog Health
	let totalBacklog = 0;
	let withEstimateCount = 0;
	let withoutEstimateCount = 0;
	let totalEstimatedHours = 0;
	const bucketMap: Record<EstimatedBucket, { count: number; totalHours: number }> = {
		short: { count: 0, totalHours: 0 },
		medium: { count: 0, totalHours: 0 },
		long: { count: 0, totalHours: 0 },
	};
	const quickWinCandidates: Array<{ game: GameRecord; estimatedHours: number }> = [];

	// 3. Completion & Patterns
	let finishedCount = 0;
	let droppedCount = 0;
	const genreStats = new Map<
		string,
		{ finished: number; dropped: number; ratingSum: number; rated: number }
	>();
	const familyStats = new Map<
		ConsoleFamilyId,
		{ finished: number; dropped: number; ratingSum: number; rated: number }
	>();

	const ratingCurve: RatingCurveBucket[] = [
		{ label: "< 6", count: 0, color: "#f87171" },
		{ label: "6–6.9", count: 0, color: "#fb923c" },
		{ label: "7–7.9", count: 0, color: "#facc15" },
		{ label: "8–8.9", count: 0, color: "#4ade80" },
		{ label: "9–9.4", count: 0, color: "#38bdf8" },
		{ label: "9.5–10", count: 0, color: "#c084fc" },
	];

	for (const g of games) {
		const statusLow = g.status.trim().toLowerCase();
		const paid = g.valorPago;
		const hours = g.tempoJogadoHoras || 0;

		// Value & Shame Pile
		if (paid !== null && paid > 0) {
			if (hours >= 1) {
				paidPlayedCount += 1;
				totalPaidPlayed += paid;
				totalHoursPlayedPaid += hours;
				valueCandidates.push({
					game: g,
					paid: round2(paid),
					hours: round1(hours),
					costPerHour: round2(paid / hours),
				});
			} else if (hours <= 0) {
				shamePileTotalPaid += paid;
				shameCandidates.push({ game: g, paid: round2(paid) });
			}
		}

		// Backlog Health
		if (statusLow === "backlog") {
			totalBacklog += 1;
			const est = g.tempoEstimadoHoras;
			const bucket = classifyEstimatedBucket(est);
			if (bucket && est !== null) {
				withEstimateCount += 1;
				totalEstimatedHours += est;
				bucketMap[bucket].count += 1;
				bucketMap[bucket].totalHours += est;
				quickWinCandidates.push({ game: g, estimatedHours: round1(est) });
			} else {
				withoutEstimateCount += 1;
			}
		}

		// Completion vs Drop
		const isFinished = statusLow === "finalizado";
		const isDropped = statusLow === "dropado";
		if (isFinished) finishedCount += 1;
		if (isDropped) droppedCount += 1;

		if (isFinished || isDropped) {
			for (const genre of g.generos) {
				let entry = genreStats.get(genre);
				if (!entry) {
					entry = { finished: 0, dropped: 0, ratingSum: 0, rated: 0 };
					genreStats.set(genre, entry);
				}
				if (isFinished) entry.finished += 1;
				if (isDropped) entry.dropped += 1;
				if (g.nota !== null) {
					entry.ratingSum += g.nota;
					entry.rated += 1;
				}
			}

			for (const fam of g.consoleFamilies) {
				if (fam === "unassigned") continue;
				let entry = familyStats.get(fam);
				if (!entry) {
					entry = { finished: 0, dropped: 0, ratingSum: 0, rated: 0 };
					familyStats.set(fam, entry);
				}
				if (isFinished) entry.finished += 1;
				if (isDropped) entry.dropped += 1;
				if (g.nota !== null) {
					entry.ratingSum += g.nota;
					entry.rated += 1;
				}
			}
		}

		// Personal rating curve
		if (g.nota !== null) {
			if (g.nota < 6) ratingCurve[0].count += 1;
			else if (g.nota < 7) ratingCurve[1].count += 1;
			else if (g.nota < 8) ratingCurve[2].count += 1;
			else if (g.nota < 9) ratingCurve[3].count += 1;
			else if (g.nota < 9.5) ratingCurve[4].count += 1;
			else ratingCurve[5].count += 1;
		}
	}

	const bestValueGames = valueCandidates
		.sort(
			(a, b) =>
				a.costPerHour - b.costPerHour ||
				b.hours - a.hours ||
				a.game.title.localeCompare(b.game.title, "pt-BR")
		)
		.slice(0, 5);

	const shamePileTopExpensive = shameCandidates
		.sort(
			(a, b) =>
				b.paid - a.paid || a.game.title.localeCompare(b.game.title, "pt-BR")
		)
		.slice(0, 5);

	const buckets: BacklogBucketStats[] = [
		{
			id: "short",
			label: "Curtos",
			rangeLabel: "≤ 10h",
			count: bucketMap.short.count,
			totalHours: round1(bucketMap.short.totalHours),
		},
		{
			id: "medium",
			label: "Médios",
			rangeLabel: "11–30h",
			count: bucketMap.medium.count,
			totalHours: round1(bucketMap.medium.totalHours),
		},
		{
			id: "long",
			label: "Longos",
			rangeLabel: "> 30h",
			count: bucketMap.long.count,
			totalHours: round1(bucketMap.long.totalHours),
		},
	];

	const quickWins = quickWinCandidates
		.sort(
			(a, b) =>
				a.estimatedHours - b.estimatedHours ||
				(b.game.metacritic ?? 0) - (a.game.metacritic ?? 0) ||
				a.game.title.localeCompare(b.game.title, "pt-BR")
		)
		.slice(0, 5);

	const byGenre: CompletionRow[] = Array.from(genreStats.entries())
		.map(([genre, st]) => {
			const total = st.finished + st.dropped;
			return {
				key: genre,
				label: genre,
				finished: st.finished,
				dropped: st.dropped,
				total,
				rate: Math.round((st.finished / total) * 100),
				avgRating: st.rated > 0 ? round1(st.ratingSum / st.rated) : null,
			};
		})
		.sort((a, b) => b.total - a.total || b.rate - a.rate)
		.slice(0, 8);

	const byFamily: CompletionRow[] = Array.from(familyStats.entries())
		.map(([famId, st]) => {
			const def = getFamilyDef(famId);
			const total = st.finished + st.dropped;
			return {
				key: famId,
				label: def.label,
				finished: st.finished,
				dropped: st.dropped,
				total,
				rate: Math.round((st.finished / total) * 100),
				avgRating: st.rated > 0 ? round1(st.ratingSum / st.rated) : null,
				color: def.color,
			};
		})
		.sort((a, b) => b.total - a.total || b.rate - a.rate);

	const decidedTotal = finishedCount + droppedCount;

	return {
		valueMetrics: {
			avgCostPerHour:
				totalHoursPlayedPaid > 0
					? round2(totalPaidPlayed / totalHoursPlayedPaid)
					: null,
			paidPlayedCount,
			totalPaidPlayed: round2(totalPaidPlayed),
			totalHoursPlayedPaid: round1(totalHoursPlayedPaid),
			bestValueGames,
			shamePileCount: shameCandidates.length,
			shamePileTotalPaid: round2(shamePileTotalPaid),
			shamePileTopExpensive,
		},
		backlogHealth: {
			totalBacklog,
			withEstimateCount,
			withoutEstimateCount,
			totalEstimatedHours: round1(totalEstimatedHours),
			avgEstimatedHours:
				withEstimateCount > 0 ? round1(totalEstimatedHours / withEstimateCount) : null,
			buckets,
			quickWins,
		},
		completionMetrics: {
			finishedCount,
			droppedCount,
			globalRate:
				decidedTotal > 0 ? Math.round((finishedCount / decidedTotal) * 100) : null,
			byGenre,
			byFamily,
			ratingCurve,
		},
	};
}
