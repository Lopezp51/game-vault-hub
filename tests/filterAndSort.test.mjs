import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const norm = await importTs("src/data/frontmatterNormalizer.ts");
const filterMod = await importTs("src/data/filterAndSort.ts");
const types = await importTs("src/types/game.ts");

function makeGame(overrides) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Sample",
			generos: ["Action"],
			status: "Finalizado",
			nota: 8,
			"data_lançamento": "2005-05-05",
			tempo_jogado_horas: 20,
			plataforma: "PS2",
			favorito: false,
			platinado: false,
			valor_jogo: 100,
			valor_pago: 40,
			cover: "assets/covers/sample.png",
			...overrides,
		},
		{
			filePath: `Jogos/${overrides.title ?? "Sample"}.md`,
			fileName: `${overrides.title ?? "Sample"}.md`,
			mtime: 1,
			ctime: overrides._ctime ?? 1,
			coverUrl: overrides.cover === "" ? null : "app://cover",
			heroUrl: null,
		}
	);
}

const sampleGames = [
	makeGame({
		title: "Resident Evil 4",
		plataforma: ["PS2", "PC"],
		"data_lançamento": "2005-01-11",
		nota: 10,
		platinado: true,
		favorito: true,
		tempo_jogado_horas: 60,
		generos: ["Action", "Horror"],
		valor_jogo: 120,
		valor_pago: 30,
	}),
	makeGame({
		title: "Chrono Trigger",
		plataforma: "SNES",
		"data_lançamento": "1995-03-11",
		nota: 9.5,
		status: "Finalizado",
		generos: ["RPG"],
		tempo_jogado_horas: 35,
		cover: "",
		valor_jogo: null,
		valor_pago: null,
	}),
	makeGame({
		title: "Elden Ring",
		plataforma: "PC",
		"data_lançamento": "2022-02-25",
		nota: 9.5,
		status: "Jogando",
		generos: ["RPG", "Action"],
		tempo_jogado_horas: 110,
		valor_jogo: 250,
		valor_pago: 150,
	}),
];

test("jogo multi-plataforma aparece tanto em PlayStation quanto em PC", () => {
	const psGames = filterMod.applyFiltersAndSort(sampleGames, {
		...types.DEFAULT_FILTER_STATE,
		family: "playstation",
	});
	assert.deepEqual(
		psGames.map((g) => g.title),
		["Resident Evil 4"]
	);

	const pcGames = filterMod.applyFiltersAndSort(sampleGames, {
		...types.DEFAULT_FILTER_STATE,
		family: "pc",
	});
	assert.deepEqual(
		pcGames.map((g) => g.title),
		["Elden Ring", "Resident Evil 4"]
	);
});

test("combina filtro de época/década + console + filtros avançados", () => {
	const res = filterMod.applyFiltersAndSort(sampleGames, {
		...types.DEFAULT_FILTER_STATE,
		family: "nintendo",
		decade: "1990s",
		onlyMissingCover: true,
	});
	assert.deepEqual(
		res.map((g) => g.title),
		["Chrono Trigger"]
	);

	const badgeCount = filterMod.countActiveAdvancedFilters({
		...types.DEFAULT_FILTER_STATE,
		statuses: ["Finalizado"],
		onlyPlatinum: true,
		minRating: 9,
	});
	assert.equal(badgeCount, 3);
});

test("calcula contagens de décadas e estatísticas financeiras corretamente", () => {
	const decades = filterMod.computeDecadeCounts(sampleGames, types.DEFAULT_FILTER_STATE);
	assert.deepEqual(decades, [
		{ decade: "2020s", count: 1 },
		{ decade: "2000s", count: 1 },
		{ decade: "1990s", count: 1 },
	]);

	const stats = filterMod.computeCollectionStats(sampleGames);
	assert.equal(stats.totalGames, 3);
	assert.equal(stats.finishedCount, 2);
	assert.equal(stats.playingCount, 1);
	assert.equal(stats.platinumCount, 1);
	assert.equal(stats.missingCoverCount, 1);
	assert.equal(stats.totalHours, 205);
	assert.equal(stats.totalMarketValue, 370);
	assert.equal(stats.totalPaidValue, 180);
	assert.equal(stats.totalSavings, 190);
});

test("suporta filtro por ano zerado (data_fim), sem nota, dev/pub e jogos curtos", () => {
	const enriched = [
		makeGame({
			title: "Portal",
			dev: "Valve Software",
			pub: "Valve",
			data_fim: "2024-06-10",
			nota: null,
			metacritic: 90,
			tempo_estimado_horas: 4,
		}),
		makeGame({
			title: "The Witcher 3",
			dev: "CD Projekt Red",
			pub: "CD Projekt",
			data_fim: "2025-02-14",
			nota: 10,
			metacritic: 93,
			tempo_estimado_horas: 55,
		}),
	];

	const finished2024 = filterMod.applyFiltersAndSort(enriched, {
		...types.DEFAULT_FILTER_STATE,
		finishedYear: 2024,
	});
	assert.deepEqual(
		finished2024.map((g) => g.title),
		["Portal"]
	);

	const yearCounts = filterMod.computeFinishedYearCounts(enriched, types.DEFAULT_FILTER_STATE);
	assert.deepEqual(yearCounts, [
		{ year: 2025, count: 1 },
		{ year: 2024, count: 1 },
	]);

	const missingRatingShort = filterMod.applyFiltersAndSort(enriched, {
		...types.DEFAULT_FILTER_STATE,
		onlyMissingRating: true,
		onlyShortGames: true,
	});
	assert.deepEqual(
		missingRatingShort.map((g) => g.title),
		["Portal"]
	);

	const byDev = filterMod.applyFiltersAndSort(enriched, {
		...types.DEFAULT_FILTER_STATE,
		dev: "CD Projekt Red",
	});
	assert.deepEqual(
		byDev.map((g) => g.title),
		["The Witcher 3"]
	);

	const sortedMc = filterMod.applyFiltersAndSort(enriched, {
		...types.DEFAULT_FILTER_STATE,
		sort: "metacritic-desc",
	});
	assert.deepEqual(
		sortedMc.map((g) => g.title),
		["The Witcher 3", "Portal"]
	);
});

test("filtra e contabiliza jogos Live Service por status ou modo", () => {
	const mixed = [
		makeGame({ title: "Destiny", status: "Finalizado", modo: "Live Service" }),
		makeGame({ title: "Street Fighter V", status: "Live Service", modo: "Multiplayer" }),
		makeGame({ title: "God of War", status: "Finalizado", modo: "Singleplayer" }),
	];

	const onlyLive = filterMod.applyFiltersAndSort(mixed, {
		...types.DEFAULT_FILTER_STATE,
		onlyLiveService: true,
	});
	assert.deepEqual(
		onlyLive.map((g) => g.title),
		["Destiny", "Street Fighter V"]
	);

	assert.equal(
		filterMod.countActiveAdvancedFilters({
			...types.DEFAULT_FILTER_STATE,
			onlyLiveService: true,
		}),
		1
	);

	const stats = filterMod.computeCollectionStats(mixed);
	assert.equal(stats.liveServiceCount, 2);
	assert.equal(stats.finishedCount, 2);
});

