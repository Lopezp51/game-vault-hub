import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const analytics = await importTs("src/data/collectionAnalytics.ts");
const filterMod = await importTs("src/data/filterAndSort.ts");
const typesMod = await importTs("src/types/game.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");

function makeGame(title, overrides = {}) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title,
			status: "Backlog",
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

test("computeCollectionAnalytics calcula custo por hora, Shame Pile, Saúde do Backlog e Conclusão vs Drop", () => {
	const games = [
		makeGame("Witcher 3", {
			status: "Finalizado",
			plataforma: ["PS4"],
			generos: ["RPG"],
			valor_pago: 60,
			tempo_jogado_horas: 120,
			nota: 10,
		}),
		makeGame("Hades", {
			status: "Finalizado",
			plataforma: ["PC"],
			generos: ["Action", "Roguelike"],
			valor_pago: 40,
			tempo_jogado_horas: 40,
			nota: 9.5,
		}),
		makeGame("Dropped RPG", {
			status: "Dropado",
			plataforma: ["PS4"],
			generos: ["RPG"],
			valor_pago: 100,
			tempo_jogado_horas: 4,
			nota: 5.5,
		}),
		makeGame("Unplayed Expensive", {
			status: "Backlog",
			plataforma: ["PS5"],
			generos: ["Action"],
			valor_pago: 250,
			tempo_jogado_horas: 0,
			tempo_estimado_horas: 8,
		}),
		makeGame("Medium Backlog", {
			status: "Backlog",
			plataforma: ["PC"],
			generos: ["Adventure"],
			valor_pago: 50,
			tempo_jogado_horas: 0,
			tempo_estimado_horas: 22,
		}),
		makeGame("Long Backlog", {
			status: "Backlog",
			plataforma: ["PC"],
			generos: ["RPG"],
			tempo_jogado_horas: 0,
			tempo_estimado_horas: 65,
		}),
		makeGame("Unknown Backlog", {
			status: "Backlog",
			plataforma: ["PC"],
			tempo_jogado_horas: 0,
			tempo_estimado_horas: null,
		}),
	];

	const res = analytics.computeCollectionAnalytics(games);

	// Value & Shame Pile
	// Paid & >= 1h: Witcher 3 (60/120 = 0.5), Hades (40/40 = 1.0), Dropped RPG (100/4 = 25.0)
	// Avg = (60+40+100) / (120+40+4) = 200 / 164 = 1.22
	assert.equal(res.valueMetrics.paidPlayedCount, 3);
	assert.equal(res.valueMetrics.avgCostPerHour, 1.22);
	assert.equal(res.valueMetrics.bestValueGames[0].game.title, "Witcher 3");
	assert.equal(res.valueMetrics.bestValueGames[0].costPerHour, 0.5);
	assert.equal(res.valueMetrics.shamePileCount, 2);
	assert.equal(res.valueMetrics.shamePileTotalPaid, 300);
	assert.equal(res.valueMetrics.shamePileTopExpensive[0].game.title, "Unplayed Expensive");

	// Backlog Health
	assert.equal(res.backlogHealth.totalBacklog, 4);
	assert.equal(res.backlogHealth.withEstimateCount, 3);
	assert.equal(res.backlogHealth.withoutEstimateCount, 1);
	assert.equal(res.backlogHealth.totalEstimatedHours, 95);
	assert.equal(res.backlogHealth.buckets.find((b) => b.id === "short")?.count, 1);
	assert.equal(res.backlogHealth.buckets.find((b) => b.id === "medium")?.count, 1);
	assert.equal(res.backlogHealth.buckets.find((b) => b.id === "long")?.count, 1);
	assert.equal(res.backlogHealth.quickWins[0].game.title, "Unplayed Expensive");

	// Completion vs Drop: 2 finished, 1 dropped -> 67%
	assert.equal(res.completionMetrics.finishedCount, 2);
	assert.equal(res.completionMetrics.droppedCount, 1);
	assert.equal(res.completionMetrics.globalRate, 67);
	const rpgRow = res.completionMetrics.byGenre.find((g) => g.key === "RPG");
	assert.equal(rpgRow?.finished, 1);
	assert.equal(rpgRow?.dropped, 1);
	assert.equal(rpgRow?.rate, 50);
});

test("applyFiltersAndSort suporta onlyShamePile e estimatedBucket", () => {
	const games = [
		makeGame("Shame Short", { valor_pago: 120, tempo_jogado_horas: 0, tempo_estimado_horas: 7 }),
		makeGame("Played Med", { valor_pago: 80, tempo_jogado_horas: 10, tempo_estimado_horas: 20 }),
		makeGame("Free Long", { valor_pago: 0, tempo_jogado_horas: 0, tempo_estimado_horas: 50 }),
	];

	const shameOnly = filterMod.applyFiltersAndSort(games, {
		...typesMod.DEFAULT_FILTER_STATE,
		onlyShamePile: true,
	});
	assert.deepEqual(
		shameOnly.map((g) => g.title),
		["Shame Short"]
	);

	const medOnly = filterMod.applyFiltersAndSort(games, {
		...typesMod.DEFAULT_FILTER_STATE,
		estimatedBucket: "medium",
	});
	assert.deepEqual(
		medOnly.map((g) => g.title),
		["Played Med"]
	);

	assert.equal(
		filterMod.countActiveAdvancedFilters({
			...typesMod.DEFAULT_FILTER_STATE,
			onlyShamePile: true,
			estimatedBucket: "short",
		}),
		2
	);
});
