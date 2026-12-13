import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const fd = await importTs("src/data/franchiseAndDlc.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");
const settingsHelpers = await importTs("src/data/settingsHelpers.ts");

function makeGame(title, overrides = {}) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title,
			status: "Finalizado",
			plataforma: ["PC"],
			...overrides,
		},
		{
			filePath: `Jogos/2010s/${overrides._fileName ?? `${title}.md`}`,
			fileName: overrides._fileName ?? `${title}.md`,
			mtime: 1000,
			ctime: 1000,
			coverUrl: null,
			heroUrl: null,
		}
	);
}

test("resolveBaseGame e getDlcsForBaseGame vinculam DLCs via [[wikilink]], stem e título", () => {
	const base = makeGame("Fallout 4 - PC", {
		franquia: "Fallout",
		data_lançamento: "2015-11-10",
		tempo_jogado_horas: 130,
		nota: 9,
	});
	const dlc1 = makeGame("Fallout 4 - Far Harbor", {
		franquia: "Fallout",
		tipo_entrada: "expansao",
		jogo_base: "[[Fallout 4 - PC]]",
		data_lançamento: "2016-05-19",
		tempo_jogado_horas: 20,
	});
	const dlc2 = makeGame("Fallout 4 - Automatron", {
		franquia: "Fallout",
		tipo_entrada: "dlc",
		jogo_base: "Fallout 4 - PC",
		data_lançamento: "2016-03-22",
		tempo_jogado_horas: 6,
	});

	const all = [base, dlc1, dlc2];
	assert.equal(fd.isDlcEntry(base), false);
	assert.equal(fd.isDlcEntry(dlc1), true);
	assert.equal(fd.resolveBaseGame(dlc1, all)?.title, "Fallout 4 - PC");
	assert.equal(fd.resolveBaseGame(dlc2, all)?.title, "Fallout 4 - PC");

	const dlcs = fd.getDlcsForBaseGame(base, all);
	assert.deepEqual(
		dlcs.map((d) => d.title),
		["Fallout 4 - Automatron", "Fallout 4 - Far Harbor"]
	);
});

test("matchesDlcVisibility respeita hideDlcsFromLibrary e overrides include/only", () => {
	const base = makeGame("Batman: Arkham Knight");
	const dlc = makeGame("Batman: Arkham Knight - Red Hood", {
		tipo_entrada: "dlc",
		jogo_base: "[[Batman: Arkham Knight]]",
	});

	assert.equal(fd.matchesDlcVisibility(base, "default", true), true);
	assert.equal(fd.matchesDlcVisibility(dlc, "default", true), false);
	assert.equal(fd.matchesDlcVisibility(dlc, "default", false), true);
	assert.equal(fd.matchesDlcVisibility(dlc, "include", true), true);
	assert.equal(fd.matchesDlcVisibility(base, "only", true), false);
	assert.equal(fd.matchesDlcVisibility(dlc, "only", true), true);
});

test("computeFranchiseSummary calcula progresso, período, horas e separa DLCs quando solicitado", () => {
	const g1 = makeGame("Fallout 3", {
		franquia: "Fallout",
		status: "Finalizado",
		data_lançamento: "2008-10-28",
		tempo_jogado_horas: 60,
		nota: 9,
		platinado: true,
	});
	const g2 = makeGame("Fallout 4", {
		franquia: "Fallout",
		status: "Jogando",
		data_lançamento: "2015-11-10",
		tempo_jogado_horas: 40,
		nota: 8,
	});
	const dlc = makeGame("Fallout 4 - Far Harbor", {
		franquia: "Fallout",
		status: "Finalizado",
		tipo_entrada: "dlc",
		jogo_base: "[[Fallout 4]]",
		data_lançamento: "2016-05-19",
		tempo_jogado_horas: 15,
	});

	const summary = fd.computeFranchiseSummary("Fallout", [g1, g2, dlc], true);
	assert.equal(summary.totalCount, 2);
	assert.equal(summary.finishedCount, 1);
	assert.equal(summary.playingCount, 1);
	assert.equal(summary.platinumCount, 1);
	assert.equal(summary.completionPercent, 50);
	assert.equal(summary.totalHours, 100);
	assert.equal(summary.averageRating, 8.5);
	assert.deepEqual(summary.yearRange, { min: 2008, max: 2015 });
	assert.equal(summary.dlcCount, 1);
});

test("frontmatterNormalizer e settingsHelpers persistem tipo_entrada, jogo_base e hideDlcsFromLibrary", () => {
	const fm = {};
	norm.applyEditableFieldsToFrontmatter(fm, {
		tipoEntrada: "expansao",
		jogoBase: "[[Elden Ring]]",
	});
	assert.equal(fm.tipo_entrada, "expansao");
	assert.equal(fm.jogo_base, "[[Elden Ring]]");

	norm.applyEditableFieldsToFrontmatter(fm, {
		tipoEntrada: "",
		jogoBase: "",
	});
	assert.equal("tipo_entrada" in fm, false);
	assert.equal("jogo_base" in fm, false);

	assert.equal(settingsHelpers.normalizeSettings({}).hideDlcsFromLibrary, true);
	assert.equal(
		settingsHelpers.normalizeSettings({ hideDlcsFromLibrary: false }).hideDlcsFromLibrary,
		false
	);
});
