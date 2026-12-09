import type { GameRecord } from "../types/game";

export interface GenreSpotlight {
	genre: string;
	count: number;
	sampleTitle: string;
	sampleCoverUrl: string | null;
	sampleHeroUrl: string | null;
	accentColor: string;
}

export interface ShowcaseData {
	spotlight: GameRecord | null;
	spotlightQueue: GameRecord[];
	playingNow: GameRecord[];
	recentlyPlayed: GameRecord[];
	mostPlayed: GameRecord[];
	recentlyFinished: GameRecord[];
	hallOfFame: GameRecord[];
	backlogPicks: GameRecord[];
	topGenres: GenreSpotlight[];
}

const GENRE_ACCENT_MAP: Record<string, string> = {
	action: "#ef4444",
	adventure: "#f59e0b",
	rpg: "#8b5cf6",
	indie: "#14b8a6",
	platformer: "#3b82f6",
	shooter: "#f97316",
	strategy: "#06b6d4",
	horror: "#dc2626",
	puzzle: "#ec4899",
	racing: "#eab308",
	fighting: "#e11d48",
	simulation: "#10b981",
	sports: "#22c55e",
	metroidvania: "#a855f7",
	soulslike: "#b45309",
	survival: "#65a30d",
	stealth: "#64748b",
	"open world": "#0ea5e9",
	roguelike: "#d946ef",
	roguelite: "#c026d3",
	arcade: "#fb7185",
	casual: "#38bdf8",
	"massively multiplayer": "#2dd4bf",
	sandbox: "#facc15",
	"visual novel": "#f472b6",
};

const FALLBACK_GENRE_COLORS = [
	"#e4a47e",
	"#60a5fa",
	"#a78bfa",
	"#4ade80",
	"#f472b6",
	"#2dd4bf",
	"#fb923c",
	"#facc15",
];

function getGenreAccent(genre: string, index: number): string {
	return (
		GENRE_ACCENT_MAP[genre.trim().toLowerCase()] ??
		FALLBACK_GENRE_COLORS[index % FALLBACK_GENRE_COLORS.length]
	);
}

function artScore(game: GameRecord): number {
	const art = (game.heroUrl ? 4 : 0) + (game.coverUrl ? 2 : 0);
	const prestige = (game.favorito ? 1.5 : 0) + (game.platinado ? 1 : 0);
	const rating = (game.nota ?? 0) / 20;
	const hours = Math.min(game.tempoJogadoHoras, 200) / 400;
	return art + prestige + rating + hours;
}

export function buildShowcaseData(games: GameRecord[], shelfLimit = 16): ShowcaseData {
	const playingNowAll = games
		.filter((g) => {
			const s = g.status.trim().toLowerCase();
			return s === "jogando" || s === "rejogando";
		})
		.sort((a, b) => {
			const sa = a.ultimaSessao || "";
			const sb = b.ultimaSessao || "";
			if (sb !== sa) return sb.localeCompare(sa);
			return b.mtime - a.mtime;
		});

	const playingSet = new Set(playingNowAll.map((g) => g.filePath));

	// Deduplicated recently played: excludes games already in Playing Now
	const recentlyPlayed = games
		.filter((g) => Boolean(g.ultimaSessao) && !playingSet.has(g.filePath))
		.sort((a, b) => {
			if (b.ultimaSessao !== a.ultimaSessao) {
				return b.ultimaSessao.localeCompare(a.ultimaSessao);
			}
			return b.tempoJogadoHoras - a.tempoJogadoHoras;
		})
		.slice(0, shelfLimit);

	const mostPlayed = games
		.filter((g) => g.tempoJogadoHoras > 0)
		.sort((a, b) => {
			if (b.tempoJogadoHoras !== a.tempoJogadoHoras) {
				return b.tempoJogadoHoras - a.tempoJogadoHoras;
			}
			return (b.nota ?? -1) - (a.nota ?? -1);
		})
		.slice(0, shelfLimit);

	const recentlyFinished = games
		.filter((g) => Boolean(g.dataFim))
		.sort((a, b) => {
			if (b.dataFim !== a.dataFim) return b.dataFim.localeCompare(a.dataFim);
			return (b.nota ?? -1) - (a.nota ?? -1);
		})
		.slice(0, shelfLimit);

	const hallOfFame = games
		.filter((g) => g.platinado || g.favorito)
		.sort((a, b) => {
			const scoreA = (a.platinado ? 2 : 0) + (a.favorito ? 2 : 0);
			const scoreB = (b.platinado ? 2 : 0) + (b.favorito ? 2 : 0);
			if (scoreB !== scoreA) return scoreB - scoreA;
			const ra = a.nota ?? -1;
			const rb = b.nota ?? -1;
			if (rb !== ra) return rb - ra;
			return b.tempoJogadoHoras - a.tempoJogadoHoras;
		})
		.slice(0, shelfLimit);

	// Interactive spotlight queue (up to 6): prefer Playing Now with art, then remaining Playing Now,
	// falling back to Recently Played / Hall of Fame / Most Played when nothing is currently active.
	let spotlightQueue: GameRecord[] = [];
	if (playingNowAll.length > 0) {
		const withArt = playingNowAll.filter((g) => Boolean(g.heroUrl || g.coverUrl));
		const withoutArt = playingNowAll.filter((g) => !g.heroUrl && !g.coverUrl);
		spotlightQueue = [...withArt, ...withoutArt].slice(0, 6);
	} else {
		const fallbackCandidates = [...recentlyPlayed, ...hallOfFame, ...mostPlayed, ...games];
		const seen = new Set<string>();
		const unique: GameRecord[] = [];
		for (const g of fallbackCandidates) {
			if (seen.has(g.filePath)) continue;
			seen.add(g.filePath);
			unique.push(g);
		}
		const withArt = unique.filter((g) => Boolean(g.heroUrl || g.coverUrl));
		const withoutArt = unique.filter((g) => !g.heroUrl && !g.coverUrl);
		spotlightQueue = [...withArt, ...withoutArt].slice(0, 6);
	}

	const spotlight = spotlightQueue[0] ?? null;

	// Backlog / Rejogar suggestions: prioritize games with cover art so the card looks vibrant
	const backlogPicks = games
		.filter((g) => {
			const s = g.status.trim().toLowerCase();
			return s === "backlog" || s === "rejogar";
		})
		.sort((a, b) => {
			const coverDiff = (b.coverUrl ? 1 : 0) - (a.coverUrl ? 1 : 0);
			if (coverDiff !== 0) return coverDiff;
			const heroDiff = (b.heroUrl ? 1 : 0) - (a.heroUrl ? 1 : 0);
			if (heroDiff !== 0) return heroDiff;
			const metaDiff = (b.metacritic ?? -1) - (a.metacritic ?? -1);
			if (metaDiff !== 0) return metaDiff;
			return b.mtime - a.mtime;
		})
		.slice(0, 36);

	// Top 8 genres with distinct representative artwork for Steam-style category tiles
	const genreBuckets = new Map<string, GameRecord[]>();
	for (const game of games) {
		for (const rawGenre of game.generos) {
			const g = rawGenre.trim();
			if (!g) continue;
			const list = genreBuckets.get(g);
			if (list) list.push(game);
			else genreBuckets.set(g, [game]);
		}
	}

	const usedSamplePaths = new Set<string>();
	const topGenres: GenreSpotlight[] = Array.from(genreBuckets.entries())
		.sort((a, b) => {
			if (b[1].length !== a[1].length) return b[1].length - a[1].length;
			return a[0].localeCompare(b[0]);
		})
		.slice(0, 8)
		.map(([genre, bucket], idx) => {
			const ranked = [...bucket].sort((a, b) => artScore(b) - artScore(a));
			const sample =
				ranked.find((g) => Boolean(g.heroUrl || g.coverUrl) && !usedSamplePaths.has(g.filePath)) ??
				ranked.find((g) => Boolean(g.heroUrl || g.coverUrl)) ??
				ranked[0];
			if (sample) usedSamplePaths.add(sample.filePath);
			return {
				genre,
				count: bucket.length,
				sampleTitle: sample?.title ?? genre,
				sampleCoverUrl: sample?.coverUrl ?? null,
				sampleHeroUrl: sample?.heroUrl ?? null,
				accentColor: getGenreAccent(genre, idx),
			};
		});

	return {
		spotlight,
		spotlightQueue,
		playingNow: playingNowAll.slice(0, shelfLimit),
		recentlyPlayed,
		mostPlayed,
		recentlyFinished,
		hallOfFame,
		backlogPicks,
		topGenres,
	};
}
