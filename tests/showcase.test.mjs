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
			heroUrl: null,
		}
	);
}

test("monta prateleiras da Vitrine estilo Steam na ordem correta", () => {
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
		}),
		makeGame({
			title: "Elden Ring",
			status: "Jogando",
			nota: 9.5,
			tempo_jogado_horas: 120,
			ultima_sessao: "2026-11-28",
		}),
		makeGame({
			title: "Portal",
			status: "Finalizado",
			nota: 9,
			tempo_jogado_horas: 5,
			ultima_sessao: "2025-05-01",
			data_fim: "2025-05-01",
			favorito: true,
		}),
	];

	const data = showcaseMod.buildShowcaseData(games);

	assert.equal(data.spotlight?.title, "Elden Ring");
	assert.deepEqual(
		data.playingNow.map((g) => g.title),
		["Elden Ring"]
	);
	assert.deepEqual(
		data.recentlyPlayed.map((g) => g.title),
		["Elden Ring", "Portal", "Alan Wake Remastered"]
	);
	assert.deepEqual(
		data.mostPlayed.map((g) => g.title),
		["Elden Ring", "Alan Wake Remastered", "Portal"]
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

