import test from "node:test";
import assert from "node:assert/strict";
import { buildSync } from "esbuild";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

function loadTsModule(entryPoint, outName) {
	const outfile = join(tmpdir(), `gvh-test-${outName}-${Date.now()}-${Math.random().toString(36).slice(2)}.mjs`);
	buildSync({
		entryPoints: [entryPoint],
		bundle: true,
		format: "esm",
		platform: "node",
		outfile,
		external: ["obsidian"],
	});
	return import(pathToFileURL(outfile).href);
}

function makeGame(overrides = {}) {
	return {
		filePath: "Jogos/2010s/The Witcher 3.md",
		fileName: "The Witcher 3.md",
		mtime: 1000,
		ctime: 1000,
		type: "jogo",
		title: "The Witcher 3",
		franquia: "The Witcher",
		tipoEntrada: "",
		jogoBase: "",
		generos: ["RPG"],
		modo: "Singleplayer",
		status: "Finalizado",
		nota: 10,
		metacritic: 93,
		tempoEstimadoHoras: 52,
		tempoEstimadoRapido: null,
		tempoEstimado100: null,
		rawgId: null,
		rawgSlug: "",
		rawgRating: null,
		rawgRatingsCount: null,
		igdbId: null,
		igdbSlug: "",
		steamAppId: null,
		steamReviewPercent: null,
		steamReviewDesc: "",
		steamReviewCount: null,
		steamAchievementsUnlocked: null,
		steamAchievementsTotal: null,
		steamPlaytime2WeeksHours: null,
		dataLancamento: "2015-05-19",
		releaseYear: 2015,
		decade: "2010s",
		finishedYear: 2015,
		dev: ["CD PROJEKT RED"],
		pub: [],
		tempoJogadoHoras: 140,
		dataInicio: "",
		dataFim: "2015-08-10",
		dataCompra: "",
		tags: ["jogo"],
		colecoes: [],
		plataformas: ["PC"],
		consoleFamilies: ["pc"],
		favorito: true,
		platinado: true,
		caderno: false,
		ultimaSessao: "",
		observacoes: "",
		valorJogo: null,
		valorPago: null,
		vezesQueZerei: 1,
		midiaJogo: "Digital",
		cover: "",
		coverUrl: "app://local/witcher3.png",
		hero: "",
		heroUrl: "app://local/witcher3-hero.png",
		manual: "",
		screenshots: [],
		videos: [],
		...overrides,
	};
}

test("round-trip de buildCuratedListMarkdown e parseCuratedListMarkdown preserva ordem, ranking e notas", async () => {
	const mod = await loadTsModule("src/data/curatedLists.ts", "curated-roundtrip");

	const md = mod.buildCuratedListMarkdown(
		{
			title: "Top 10: Favoritos da Vida",
			descricao: "Obras que definiram meu gosto",
			ranked: true,
			icone: "👑",
			destaque: true,
			items: [
				{ linkTarget: "The Witcher 3", note: "Narrativa insuperável" },
				{ linkTarget: "Super Metroid", note: "" },
				{ linkTarget: "The Witcher 3", note: "duplicata deve ser ignorada" },
			],
		},
		"2026-12-13"
	);

	assert.match(md, /type: lista/);
	assert.match(md, /1\. \[\[The Witcher 3\]\] — Narrativa insuperável/);
	assert.match(md, /2\. \[\[Super Metroid\]\]/);

	const parsed = mod.parseCuratedListMarkdown(md, {
		filePath: "Listas/Top 10 Favoritos da Vida.md",
		fileName: "Top 10 Favoritos da Vida.md",
		mtime: 5000,
	});

	assert.ok(parsed);
	assert.equal(parsed.title, "Top 10: Favoritos da Vida");
	assert.equal(parsed.descricao, "Obras que definiram meu gosto");
	assert.equal(parsed.ranked, true);
	assert.equal(parsed.icone, "👑");
	assert.equal(parsed.destaque, true);
	assert.equal(parsed.updatedAt, "2026-12-13");
	assert.equal(parsed.items.length, 2);
	assert.deepEqual(parsed.items[0], { linkTarget: "The Witcher 3", note: "Narrativa insuperável" });
	assert.deepEqual(parsed.items[1], { linkTarget: "Super Metroid", note: "" });
});

test("resolveCuratedListEntries e computeCuratedListStats preservam ordem e agregam métricas", async () => {
	const mod = await loadTsModule("src/data/curatedLists.ts", "curated-stats");

	const w3 = makeGame({
		filePath: "Jogos/2010s/The Witcher 3.md",
		fileName: "The Witcher 3.md",
		title: "The Witcher 3",
		status: "Finalizado",
		nota: 10,
		tempoJogadoHoras: 120,
		coverUrl: "cover1.png",
		heroUrl: "hero1.png",
	});
	const metroid = makeGame({
		filePath: "Jogos/1990s/Super Metroid.md",
		fileName: "Super Metroid.md",
		title: "Super Metroid",
		status: "Backlog",
		nota: 9,
		tempoJogadoHoras: 10,
		coverUrl: "cover2.png",
		heroUrl: null,
	});

	const entries = mod.resolveCuratedListEntries(
		[
			{ linkTarget: "Super Metroid", note: "Clássico" },
			{ linkTarget: "The Witcher 3", note: "Obra-prima" },
			{ linkTarget: "Jogo Que Não Existe", note: "" },
		],
		[w3, metroid]
	);

	assert.equal(entries[0].game?.title, "Super Metroid");
	assert.equal(entries[1].game?.title, "The Witcher 3");
	assert.equal(entries[2].game, null);

	const stats = mod.computeCuratedListStats(entries);
	assert.equal(stats.totalItems, 3);
	assert.equal(stats.resolvedCount, 2);
	assert.equal(stats.finishedCount, 1);
	assert.equal(stats.completionPercent, 50);
	assert.equal(stats.totalHours, 130);
	assert.equal(stats.averageRating, 9.5);
	assert.deepEqual(stats.mosaicCovers, ["cover2.png", "cover1.png"]);
	assert.equal(stats.backdropUrl, "cover2.png");
});

test("computeCollectionSyncDiff evita escritas ao reordenar e sincroniza adições, remoções e renomeações", async () => {
	const mod = await loadTsModule("src/data/curatedLists.ts", "curated-diff");

	const g1 = makeGame({
		filePath: "Jogos/2010s/The Witcher 3.md",
		fileName: "The Witcher 3.md",
		title: "The Witcher 3",
		colecoes: ["Top 10"],
	});
	const g2 = makeGame({
		filePath: "Jogos/1990s/Super Metroid.md",
		fileName: "Super Metroid.md",
		title: "Super Metroid",
		colecoes: ["Top 10"],
	});
	const g3 = makeGame({
		filePath: "Jogos/2020s/Hades.md",
		fileName: "Hades.md",
		title: "Hades",
		colecoes: [],
	});
	const all = [g1, g2, g3];

	// Pure reorder + note edit -> ZERO game note updates!
	const reorderDiff = mod.computeCollectionSyncDiff(
		"Top 10",
		"Top 10",
		[
			{ linkTarget: "The Witcher 3", note: "" },
			{ linkTarget: "Super Metroid", note: "" },
		],
		[
			{ linkTarget: "Super Metroid", note: "Subiu para #1" },
			{ linkTarget: "The Witcher 3", note: "Agora #2" },
		],
		all
	);
	assert.deepEqual(reorderDiff, []);

	// Remove g2 and add g3 -> exactly 2 updates
	const changeDiff = mod.computeCollectionSyncDiff(
		"Top 10",
		"Top 10",
		[
			{ linkTarget: "The Witcher 3", note: "" },
			{ linkTarget: "Super Metroid", note: "" },
		],
		[
			{ linkTarget: "The Witcher 3", note: "" },
			{ linkTarget: "Hades", note: "" },
		],
		all
	);
	assert.equal(changeDiff.length, 2);
	const g2Upd = changeDiff.find((u) => u.filePath === g2.filePath);
	const g3Upd = changeDiff.find((u) => u.filePath === g3.filePath);
	assert.deepEqual(g2Upd.colecoes, []);
	assert.deepEqual(g3Upd.colecoes, ["Top 10"]);

	// Rename list -> updates remaining members cleanly
	const renameDiff = mod.computeCollectionSyncDiff(
		"Top 10",
		"Top 10 da Vida",
		[{ linkTarget: "The Witcher 3", note: "" }],
		[{ linkTarget: "The Witcher 3", note: "" }],
		all
	);
	assert.equal(renameDiff.length, 1);
	assert.deepEqual(renameDiff[0].colecoes, ["Top 10 da Vida"]);
});

test("frontmatterNormalizer e settingsHelpers persistem colecoes (omitindo vazio) e listsFolder", async () => {
	const norm = await loadTsModule("src/data/frontmatterNormalizer.ts", "curated-norm");
	const sh = await loadTsModule("src/data/settingsHelpers.ts", "curated-settings");

	const fm = { title: "Hades", colecoes: ["Top 10 da Vida", "GOTY 2020"] };
	const rec = norm.normalizeFrontmatterToGame(fm, {
		filePath: "Jogos/2020s/Hades.md",
		fileName: "Hades.md",
		mtime: 1,
		ctime: 1,
		coverUrl: null,
		heroUrl: null,
	});
	assert.deepEqual(rec.colecoes, ["Top 10 da Vida", "GOTY 2020"]);

	const fmMut = { title: "Hades", colecoes: ["Top 10 da Vida"] };
	norm.applyEditableFieldsToFrontmatter(fmMut, { colecoes: [] });
	assert.equal("colecoes" in fmMut, false);

	const sDefault = sh.normalizeSettings({});
	assert.equal(sDefault.listsFolder, "Listas");
	const sCustom = sh.normalizeSettings({ listsFolder: "/Minhas Listas/" });
	assert.equal(sCustom.listsFolder, "Minhas Listas");
});

test("applyFiltersAndSort suporta filtro por collection (colecoes)", async () => {
	const fsMod = await loadTsModule("src/data/filterAndSort.ts", "curated-filter");
	const types = await loadTsModule("src/types/game.ts", "curated-types");

	const g1 = makeGame({ title: "Hades", colecoes: ["GOTY 2026"] });
	const g2 = makeGame({
		filePath: "Jogos/2010s/Portal 2.md",
		fileName: "Portal 2.md",
		title: "Portal 2",
		colecoes: ["Co-op com Amigos"],
	});

	const filter = { ...types.DEFAULT_FILTER_STATE, collection: "goty 2026" };
	const filtered = fsMod.applyFiltersAndSort([g1, g2], filter, true);
	assert.equal(filtered.length, 1);
	assert.equal(filtered[0].title, "Hades");
	assert.equal(fsMod.countActiveAdvancedFilters(filter), 1);
});
