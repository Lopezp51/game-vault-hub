import type { GameRecord } from "../types/game";

export interface ShowcaseData {
	spotlight: GameRecord | null;
	playingNow: GameRecord[];
	recentlyPlayed: GameRecord[];
	mostPlayed: GameRecord[];
	recentlyFinished: GameRecord[];
	hallOfFame: GameRecord[];
}

export function buildShowcaseData(games: GameRecord[], shelfLimit = 16): ShowcaseData {
	const playingNow = games
		.filter((g) => {
			const s = g.status.toLowerCase();
			return s === "jogando" || s === "rejogando";
		})
		.sort((a, b) => {
			const sa = a.ultimaSessao || "";
			const sb = b.ultimaSessao || "";
			if (sb !== sa) return sb.localeCompare(sa);
			return b.mtime - a.mtime;
		});

	const recentlyPlayed = games
		.filter((g) => Boolean(g.ultimaSessao))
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

	// Pick best spotlight game: prefer Playing Now with cover, then Recently Played with cover, then Hall of Fame
	const spotlight =
		playingNow.find((g) => Boolean(g.heroUrl || g.coverUrl)) ??
		playingNow[0] ??
		recentlyPlayed.find((g) => Boolean(g.heroUrl || g.coverUrl)) ??
		hallOfFame.find((g) => Boolean(g.heroUrl || g.coverUrl)) ??
		mostPlayed[0] ??
		games[0] ??
		null;

	return {
		spotlight,
		playingNow: playingNow.slice(0, shelfLimit),
		recentlyPlayed,
		mostPlayed,
		recentlyFinished,
		hallOfFame,
	};
}

