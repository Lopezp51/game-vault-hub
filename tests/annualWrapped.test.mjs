import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const wrapped = await importTs("src/data/annualWrapped.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");

function makeGame(title, overrides = {}) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title,
			status: "Finalizado",
			plataforma: ["PC"],
			generos: ["Action"],
			...overrides,
		},
		{
			filePath: `Jogos/2020s/${title}.md`,
			fileName: `${title}.md`,
			mtime: 1000,
			ctime: 1000,
			coverUrl: null,
			heroUrl: null,
		}
	);
}

test("getAvailableWrappedYears reúne anos de data_fim, ultima_sessao e data_compra em ordem decrescente", () => {
	const games = [
		makeGame("A", { data_fim: "2024-05-10" }),
		makeGame("B", { ultima_sessao: "2026-11-01" }),
		makeGame("C", { data_compra: "2022-12-20", data_fim: "2026-02-14" }),
	];
	assert.deepEqual(wrapped.getAvailableWrappedYears(games), [2026, 2024, 2022]);
	assert.equal(wrapped.extractIsoMonth("2026-02-14"), 2);
	assert.equal(wrapped.extractIsoMonth("2026"), null);
});

test("computeAnnualWrapped separa finalizados, jogados e compras sem duplicidade e calcula pódio e recordes", () => {
	const g1 = makeGame("Baldur's Gate 3", {
		data_lançamento: "2023-08-03",
		data_fim: "2026-03-20",
		ultima_sessao: "2026-03-20",
		data_compra: "2026-01-05",
		valor_pago: 180,
		valor_jogo: 200,
		tempo_jogado_horas: 120,
		nota: 10,
		favorito: true,
		platinado: true,
		plataforma: ["PC", "Steam"],
		generos: ["RPG", "Adventure"],
	});
	const g2 = makeGame("Astro Bot", {
		data_lançamento: "2024-09-06",
		data_fim: "2026-03-28",
		tempo_jogado_horas: 14,
		nota: 9.5,
		platinado: true,
		plataforma: ["PS5"],
		generos: ["Platformer"],
	});
	const g3 = makeGame("Super Metroid", {
		data_lançamento: "1994-03-19",
		status: "Jogando",
		data_fim: "",
		ultima_sessao: "2026-06-10",
		tempo_jogado_horas: 6,
		nota: 9.5,
		plataforma: ["SNES"],
		generos: ["Action", "Platformer"],
	});
	const g4 = makeGame("Old 2024 Game", {
		data_fim: "2024-08-01",
		ultima_sessao: "2024-08-01",
		data_compra: "2026-05-01",
		valor_pago: 40,
		valor_jogo: 100,
		tempo_jogado_horas: 30,
		nota: 8,
	});

	const report = wrapped.computeAnnualWrapped([g1, g2, g3, g4], 2026);

	assert.equal(report.kpis.finishedCount, 2);
	assert.equal(report.kpis.playedOnlyCount, 1);
	assert.equal(report.kpis.activeCount, 3);
	assert.equal(report.kpis.platinumCount, 2);
	assert.equal(report.kpis.totalHoursFinished, 134);
	assert.equal(report.kpis.totalHoursActive, 140);
	assert.equal(report.kpis.purchasedCount, 2);
	assert.equal(report.kpis.totalPaid, 220);
	assert.equal(report.kpis.totalSavings, 80);

	// Pódio GOTY: BG3 (10) -> Astro Bot (9.5 + platinado + finalizado) -> Super Metroid (9.5)
	assert.deepEqual(
		report.gotyPodium.map((g) => g.title),
		["Baldur's Gate 3", "Astro Bot", "Super Metroid"]
	);

	// Mês de pico: Março (2 finalizados)
	assert.equal(report.peakMonth?.month, 3);
	assert.equal(report.peakMonth?.count, 2);

	// Recordes
	assert.equal(report.records.longestGame?.game.title, "Baldur's Gate 3");
	assert.equal(report.records.shortestFinished?.game.title, "Astro Bot");
	assert.equal(report.records.bestValuePerHour?.game.title, "Baldur's Gate 3");
	assert.equal(report.records.bestValuePerHour?.costPerHour, 1.5);
	assert.equal(report.records.oldestRetro?.game.title, "Super Metroid");
	assert.equal(report.records.oldestRetro?.releaseYear, 1994);
});

test("buildWrappedMarkdown gera nota válida com type: retrospectiva e [[wikilinks]]", () => {
	const g1 = makeGame("Elden Ring", {
		data_fim: "2026-07-15",
		tempo_jogado_horas: 90,
		nota: 10,
		platinado: true,
		valor_pago: 180,
		data_compra: "2026-01-10",
		plataforma: ["PS5"],
	});

	const report = wrapped.computeAnnualWrapped([g1], 2026);
	const md = wrapped.buildWrappedMarkdown(report);

	assert.ok(md.includes("type: retrospectiva"));
	assert.ok(md.includes("ano: 2026"));
	assert.ok(md.includes("[[Elden Ring]]"));
	assert.ok(md.includes("## Pódio GOTY Pessoal"));
	assert.ok(md.includes("## Jogos Finalizados (1)"));
	assert.equal(wrapped.resolveWrappedNotePath(2026), "Retrospectivas/Retrospectiva 2026.md");
	assert.equal(wrapped.resolveWrappedNotePath("all"), "Retrospectivas/Retrospectiva Geral.md");
});
