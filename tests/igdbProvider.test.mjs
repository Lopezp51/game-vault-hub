import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const igdb = await importTs("src/providers/igdbProvider.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");
const settingsHelpers = await importTs("src/data/settingsHelpers.ts");

function makeGame(overrides = {}) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Sample",
			status: "Backlog",
			plataforma: ["PC"],
			...overrides,
		},
		{
			filePath: `Jogos/2020s/${overrides.title ?? "Sample"}.md`,
			fileName: `${overrides.title ?? "Sample"}.md`,
			mtime: 1000,
			ctime: 1000,
			coverUrl: null,
			heroUrl: null,
		}
	);
}

test("secondsToIgdbHours converte segundos oficiais da IGDB com precisão limpa", () => {
	assert.equal(igdb.secondsToIgdbHours(null), null);
	assert.equal(igdb.secondsToIgdbHours(0), null);
	assert.equal(igdb.secondsToIgdbHours(1800), 0.5);
	assert.equal(igdb.secondsToIgdbHours(23400), 6.5);
	assert.equal(igdb.secondsToIgdbHours(208800), 58);
	assert.equal(igdb.secondsToIgdbHours(475200), 132);
});

test("pickBestIgdbMatch prioriza título normalizado exato + ano de lançamento correto", () => {
	const results = [
		{ id: 10, slug: "resident-evil-4", name: "Resident Evil 4", releaseYear: 2005, url: "" },
		{ id: 20, slug: "resident-evil-4-remake", name: "Resident Evil 4", releaseYear: 2023, url: "" },
		{ id: 30, slug: "resident-evil-4-vr", name: "Resident Evil 4 VR", releaseYear: 2021, url: "" },
	];

	assert.equal(igdb.pickBestIgdbMatch(results, "Resident Evil 4 - PC", 2023)?.id, 20);
	assert.equal(igdb.pickBestIgdbMatch(results, "Resident Evil 4", 2005)?.id, 10);
	assert.equal(igdb.pickBestIgdbMatch(results, "Totally Unrelated Game", 2020), null);
});

test("computeIgdbTimeToBeatPatch grava 3 tempos oficiais e faz fallback para RAWG quando IGDB não tiver TTB", () => {
	const bg3 = makeGame({
		title: "Baldur's Gate 3",
		tempo_estimado_horas: 20, // estimativa rasa antiga da RAWG
	});

	const withTtb = igdb.computeIgdbTimeToBeatPatch(
		bg3,
		{
			game: { id: 119171, slug: "baldurs-gate-3", name: "Baldur's Gate 3", releaseYear: 2023, url: "" },
			ttb: {
				gameId: 119171,
				hastilyHours: 68,
				normallyHours: 109,
				completelyHours: 168,
				count: 95,
			},
		},
		20
	);

	assert.equal(withTtb.hasChanges, true);
	assert.equal(withTtb.usedFallbackRawg, false);
	assert.equal(withTtb.patch.igdbId, 119171);
	assert.equal(withTtb.patch.igdbSlug, "baldurs-gate-3");
	assert.equal(withTtb.patch.tempoEstimadoRapido, 68);
	assert.equal(withTtb.patch.tempoEstimadoHoras, 109);
	assert.equal(withTtb.patch.tempoEstimado100, 168);

	// Sem registro TTB na IGDB -> usa fallback RAWG quando tempo_estimado_horas estiver vazio
	const indie = makeGame({ title: "Obscure Indie", tempo_estimado_horas: null });
	const fallback = igdb.computeIgdbTimeToBeatPatch(
		indie,
		{
			game: { id: 999999, slug: "obscure-indie", name: "Obscure Indie", releaseYear: 2024, url: "" },
			ttb: null,
		},
		7
	);
	assert.equal(fallback.hasChanges, true);
	assert.equal(fallback.usedFallbackRawg, true);
	assert.equal(fallback.patch.tempoEstimadoHoras, 7);
});

test("settingsHelpers omite credenciais IGDB e token OAuth2 em backups padrão", () => {
	const s = settingsHelpers.normalizeSettings({
		igdbClientId: "my-client-id",
		igdbClientSecret: "super-secret",
		igdbAccessToken: "live-token",
		igdbTokenExpiresAt: 1999999999999,
	});
	const backupText = settingsHelpers.serializeSettingsBackup(s, false);
	assert.equal(backupText.includes("my-client-id"), false);
	assert.equal(backupText.includes("super-secret"), false);
	assert.equal(backupText.includes("live-token"), false);
});
