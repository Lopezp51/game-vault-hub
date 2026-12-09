import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const norm = await importTs("src/data/frontmatterNormalizer.ts");
const showcaseMod = await importTs("src/data/showcase.ts");

function makeGame(overrides) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Sample",
			status: "Backlog",
			nota: null,
			tempo_jogado_horas: 0,
			plataforma: "PC",
			generos: [],
			favorito: false,
			platinado: false,
			cover: "assets/covers/sample.png",
			...overrides,
		},
		{
			filePath: `Jogos/${overrides.title ?? "Sample"}.md`,
			fileName: `${overrides.title ?? "Sample"}.md`,
			mtime: overrides._mtime ?? 1,
			ctime: 1,
			coverUrl: overrides.cover === "" ? null : "app://cover",
			heroUrl: overrides.hero ? "app://hero" : null,
		}
	);
}

test("monta Vitrine com fila interativa do Hero e deduplicação entre Jogando e Recentes", () => {
	const games = [
		makeGame({
			title: "Alan Wake Remastered",
			status: "Finalizado",
			nota: 10,
			tempo_jogado_horas: 38,
			ultima_sessao: "2022-11-02",
			data_fim: "2022-10-15",
			favorito: true,
			platinado: true,
			generos: ["Action", "Horror"],
		}),
		makeGame({
			title: "Elden Ring",
			status: "Jogando",
			nota: 9.5,
			tempo_jogado_horas: 120,
			ultima_sessao: "2026-11-28",
			hero: "assets/heroes/elden.jpg",
			generos: ["RPG", "Action"],
		}),
		makeGame({
			title: "Hades II",
			status: "Rejogando",
			tempo_jogado_horas: 18,
			ultima_sessao: "2026-11-20",
			generos: ["Action", "Indie"],
		}),
		makeGame({
			title: "Portal",
			status: "Finalizado",
			nota: 9,
			tempo_jogado_horas: 5,
			ultima_sessao: "2025-05-01",
			data_fim: "2025-05-01",
			favorito: true,
			generos: ["Puzzle"],
		}),
	];

	const data = showcaseMod.buildShowcaseData(games);

	assert.equal(data.spotlight?.title, "Elden Ring");
	assert.deepEqual(
		data.spotlightQueue.map((g) => g.title),
		["Elden Ring", "Hades II"]
	);
	assert.deepEqual(
		data.playingNow.map((g) => g.title),
		["Elden Ring", "Hades II"]
	);
	// Jogados Recentemente não deve duplicar jogos de Jogando Agora
	assert.deepEqual(
		data.recentlyPlayed.map((g) => g.title),
		["Portal", "Alan Wake Remastered"]
	);
	assert.deepEqual(
		data.mostPlayed.map((g) => g.title),
		["Elden Ring", "Alan Wake Remastered", "Hades II", "Portal"]
	);
	assert.deepEqual(
		data.recentlyFinished.map((g) => g.title),
		["Portal", "Alan Wake Remastered"]
	);
	assert.deepEqual(
		data.hallOfFame.map((g) => g.title),
		["Alan Wake Remastered", "Portal"]
	);
});

test("prioriza jogos com capa em backlogPicks, mantém jogos sem capa no ranking e agrega topGenres", () => {
	const games = [
		makeGame({
			title: "Marvel Rivals",
			status: "Live Service",
			tempo_jogado_horas: 210,
			cover: "",
			generos: ["Shooter", "Action"],
		}),
		makeGame({
			title: "Hollow Knight",
			status: "Backlog",
			cover: "assets/covers/hk.jpg",
			metacritic: 90,
			generos: ["Indie", "Action"],
		}),
		makeGame({
			title: "Sem Capa Backlog",
			status: "Backlog",
			cover: "",
			metacritic: 99,
			generos: ["Indie"],
		}),
		makeGame({
			title: "Chrono Trigger",
			status: "Rejogar",
			cover: "assets/covers/ct.jpg",
			metacritic: 92,
			generos: ["RPG"],
		}),
	];

	const data = showcaseMod.buildShowcaseData(games);

	// Ranking fiel mantém Marvel Rivals mesmo sem capa
	assert.equal(data.mostPlayed[0]?.title, "Marvel Rivals");

	// Backlog prioriza jogos com capa antes dos sem capa
	assert.deepEqual(
		data.backlogPicks.map((g) => g.title),
		["Chrono Trigger", "Hollow Knight", "Sem Capa Backlog"]
	);

	// Top genres agregados e ordenados por quantidade
	assert.equal(data.topGenres[0]?.genre, "Action");
	assert.equal(data.topGenres[0]?.count, 2);
	assert.equal(data.topGenres[1]?.genre, "Indie");
	assert.equal(data.topGenres[1]?.count, 2);
	assert.ok(data.topGenres.every((g) => Boolean(g.accentColor)));
});
