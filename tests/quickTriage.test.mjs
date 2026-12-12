import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const triage = await importTs("src/data/quickTriage.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");

function makeGame(title, overrides = {}) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title,
			status: "Backlog",
			plataforma: [],
			nota: null,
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

test("computeTriagePresetCounts e buildTriageQueue filtram presets, busca e ordem de pulados", () => {
	const g1 = makeGame("Zelda", { plataforma: [], nota: 9.5, status: "Finalizado" });
	const g2 = makeGame("Chrono", { plataforma: ["SNES"], nota: null, status: "Backlog" });
	const g3 = makeGame("Halo", { plataforma: [], nota: null, status: "" });
	const all = [g1, g2, g3];
	const filtered = [g2, g3];

	const counts = triage.computeTriagePresetCounts(all, filtered);
	assert.deepEqual(counts, {
		unassigned: 2,
		missingRating: 2,
		missingStatus: 1,
		currentFilter: 2,
	});

	const unassignedQueue = triage.buildTriageQueue(all, filtered, "unassigned");
	assert.deepEqual(
		unassignedQueue.map((g) => g.title),
		["Halo", "Zelda"]
	);

	// Pular "Halo" move-o para o final da fila
	const skipped = new Set([g3.filePath]);
	const afterSkip = triage.buildTriageQueue(all, filtered, "unassigned", "", skipped);
	assert.deepEqual(
		afterSkip.map((g) => g.title),
		["Zelda", "Halo"]
	);

	// Busca dentro da fila
	const searched = triage.buildTriageQueue(all, filtered, "missing-rating", "chr");
	assert.deepEqual(
		searched.map((g) => g.title),
		["Chrono"]
	);
});

test("computeTopQuickConsoles prioriza consoles mais usados na coleção e ignora lojas como Steam", () => {
	const games = [
		makeGame("A", { plataforma: ["PS2"] }),
		makeGame("B", { plataforma: ["PS2"] }),
		makeGame("C", { plataforma: ["PS2"] }),
		makeGame("D", { plataforma: ["PC", "Steam"] }),
		makeGame("E", { plataforma: ["PC", "Steam"] }),
		makeGame("F", { plataforma: ["Wii"] }),
	];

	const top = triage.computeTopQuickConsoles(games, 5);
	assert.equal(top[0], "PS2");
	assert.equal(top[1], "PC");
	assert.equal(top[2], "Wii");
	assert.equal(top.includes("Steam"), false);
	assert.equal(top.length, 5);
});

test("buildPlatformPatch suporta modos add (sem duplicatas) e replace", () => {
	assert.deepEqual(
		triage.buildPlatformPatch(["PS4"], ["PS5", "PS4"], "add"),
		["PS4", "PS5"]
	);
	assert.deepEqual(
		triage.buildPlatformPatch(["PS4", "PC"], ["PS2"], "replace"),
		["PS2"]
	);
});

test("computeBulkUpdatePlan gera diffs mínimos e snapshots exatos para Undo", () => {
	const g1 = makeGame("Burnout 3", { plataforma: [], status: "Finalizado", nota: 9 });
	const g2 = makeGame("God of War", { plataforma: ["PS2"], status: "Finalizado", nota: 10 });

	const draft = {
		...triage.createEmptyBulkDraft(),
		platforms: ["PS2"],
		platformMode: "add",
		midiaJogo: "Física",
	};

	const plan = triage.computeBulkUpdatePlan([g1, g2], draft);
	assert.equal(plan.length, 2);

	// Burnout 3 recebe PS2 + Mídia Física, preservando status e nota
	assert.deepEqual(plan[0].before, { plataformas: [], midiaJogo: "" });
	assert.deepEqual(plan[0].after, { plataformas: ["PS2"], midiaJogo: "Física" });
	assert.equal("status" in plan[0].after, false);
	assert.equal("nota" in plan[0].after, false);

	// God of War já tinha PS2 -> só atualiza midiaJogo!
	assert.deepEqual(plan[1].before, { midiaJogo: "" });
	assert.deepEqual(plan[1].after, { midiaJogo: "Física" });
});
