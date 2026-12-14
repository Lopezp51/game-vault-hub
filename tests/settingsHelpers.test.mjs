import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const typesMod = await importTs("src/types/game.ts");
const helpers = await importTs("src/data/settingsHelpers.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");

function makeGame(overrides = {}) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Sample Game",
			status: "Finalizado",
			nota: 9,
			tempo_jogado_horas: 25,
			plataforma: ["PS5", "PC"],
			generos: ["Action", "RPG"],
			favorito: false,
			platinado: false,
			cover: "assets/covers/sample.png",
			...overrides,
		},
		{
			filePath: `Jogos/2020s/${overrides.title ?? "Sample Game"}.md`,
			fileName: `${overrides.title ?? "Sample Game"}.md`,
			mtime: 1000,
			ctime: 1000,
			coverUrl: overrides.cover === "" ? null : "app://local/cover.png",
			heroUrl: overrides.hero ? "app://local/hero.png" : null,
		}
	);
}

test("normalizeSettings migra cardSize legado e limita faixas numéricas com segurança", () => {
	const legacyCompact = helpers.normalizeSettings({ cardSize: "compact" });
	assert.equal(legacyCompact.cardWidthPx, 145);
	assert.equal(legacyCompact.cardSize, "compact");
	assert.equal(legacyCompact.gridSizingMode, "width");
	assert.equal(legacyCompact.settingsLayoutMode, "tabs");

	const clamped = helpers.normalizeSettings({
		cardWidthPx: 999,
		gridColumns: 1,
		gridGapPx: -5,
		cardBorderRadius: 100,
		accentColor: "not-a-hex",
		gamesFolder: "  /Jogos/  ",
		coversFolder: "   ",
		gridSizingMode: "invalid",
	});

	assert.equal(clamped.cardWidthPx, helpers.CARD_WIDTH_MAX);
	assert.equal(clamped.gridColumns, helpers.GRID_COLUMNS_MIN);
	assert.equal(clamped.gridGapPx, helpers.GRID_GAP_MIN);
	assert.equal(clamped.cardBorderRadius, helpers.CARD_RADIUS_MAX);
	assert.equal(clamped.accentColor, typesMod.DEFAULT_SETTINGS.accentColor);
	assert.equal(clamped.gamesFolder, "Jogos");
	assert.equal(clamped.coversFolder, "assets/covers");
	assert.equal(clamped.gridSizingMode, "width");
	assert.equal(clamped.showLiveServiceBadge, true);
	assert.equal(helpers.normalizeSettings({ showLiveServiceBadge: false }).showLiveServiceBadge, false);
	assert.equal(clamped.dynamicPlatformTheme, true);
	assert.equal(helpers.normalizeSettings({ dynamicPlatformTheme: false }).dynamicPlatformTheme, false);
	assert.equal(clamped.language, "auto");
	assert.equal(helpers.normalizeSettings({ language: "en" }).language, "en");
	assert.equal(helpers.normalizeSettings({ language: "fr" }).language, "auto");
	assert.equal(clamped.currency, "auto");
	assert.equal(helpers.normalizeSettings({ currency: "USD" }).currency, "USD");
	assert.equal(helpers.normalizeSettings({ currency: "JPY" }).currency, "auto");
});

test("computeGridPreviewMetrics calcula colunas e dimensões 2:3 nos modos width e columns", () => {
	const byColumns = helpers.computeGridPreviewMetrics(
		{ gridSizingMode: "columns", cardWidthPx: 180, gridColumns: 5, gridGapPx: 16 },
		1200
	);
	assert.equal(byColumns.columns, 5);
	assert.equal(byColumns.cardWidth, Math.floor((1200 - 4 * 16) / 5));
	assert.equal(byColumns.cardHeight, Math.round(byColumns.cardWidth * 1.5));

	const byWidth = helpers.computeGridPreviewMetrics(
		{ gridSizingMode: "width", cardWidthPx: 225, gridColumns: 5, gridGapPx: 16 },
		1200
	);
	assert.equal(byWidth.columns, 5);
	assert.ok(byWidth.cardWidth >= 225);
});

test("resetSettingsPreservingKeys restaura padrões preservando ou limpando chaves de API", () => {
	const custom = helpers.normalizeSettings({
		rawgApiKey: "rawg-secret",
		steamGridDbApiKey: "sgdb-secret",
		accentColor: "#5b9cf6",
		gridColumns: 7,
		settingsLayoutMode: "list",
	});

	const kept = helpers.resetSettingsPreservingKeys(custom, true);
	assert.equal(kept.rawgApiKey, "rawg-secret");
	assert.equal(kept.steamGridDbApiKey, "sgdb-secret");
	assert.equal(kept.accentColor, typesMod.DEFAULT_SETTINGS.accentColor);
	assert.equal(kept.gridColumns, typesMod.DEFAULT_SETTINGS.gridColumns);
	assert.equal(kept.settingsLayoutMode, "list");

	const wiped = helpers.resetSettingsPreservingKeys(custom, false);
	assert.equal(wiped.rawgApiKey, "");
	assert.equal(wiped.steamGridDbApiKey, "");
});

test("serializeSettingsBackup e parseSettingsBackup omitem API keys por padrão e validam entrada", () => {
	const current = helpers.normalizeSettings({
		rawgApiKey: "my-rawg-key",
		steamGridDbApiKey: "my-sgdb-key",
		steamApiKey: "my-steam-key",
		steamId: "76561198012345678",
		steamIgnoredAppIds: [431960, -5, 431960],
		accentColor: "#34d399",
		gridSizingMode: "columns",
		gridColumns: 6,
	});

	assert.deepEqual(current.steamIgnoredAppIds, [431960]);

	const safeJson = helpers.serializeSettingsBackup(current, false);
	assert.ok(!safeJson.includes("my-rawg-key"));
	assert.ok(!safeJson.includes("my-sgdb-key"));
	assert.ok(!safeJson.includes("my-steam-key"));

	const importedSafe = helpers.parseSettingsBackup(safeJson, current);
	assert.equal(importedSafe.ok, true);
	if (importedSafe.ok) {
		assert.equal(importedSafe.importedApiKeys, false);
		assert.equal(importedSafe.settings.rawgApiKey, "my-rawg-key");
		assert.equal(importedSafe.settings.steamApiKey, "my-steam-key");
		assert.equal(importedSafe.settings.accentColor, "#34d399");
		assert.equal(importedSafe.settings.gridColumns, 6);
	}

	const fullJson = helpers.serializeSettingsBackup(current, true);
	assert.ok(fullJson.includes("my-rawg-key"));
	const importedFull = helpers.parseSettingsBackup(fullJson, typesMod.DEFAULT_SETTINGS);
	assert.equal(importedFull.ok, true);
	if (importedFull.ok) {
		assert.equal(importedFull.importedApiKeys, true);
		assert.equal(importedFull.settings.rawgApiKey, "my-rawg-key");
	}

	const invalidJson = helpers.parseSettingsBackup("{broken", current);
	assert.equal(invalidJson.ok, false);

	const unknownObj = helpers.parseSettingsBackup('{"hello":"world"}', current);
	assert.equal(unknownObj.ok, false);
});

test("exportGamesToCsv gera UTF-8 BOM e escapa vírgulas e aspas corretamente", () => {
	const games = [
		makeGame({
			title: 'Zelda: "A Link", Remastered',
			franquia: "The Legend of Zelda",
			nota: 10,
			favorito: true,
			platinado: true,
		}),
		makeGame({
			title: "Alan Wake",
			nota: null,
			cover: "",
		}),
	];

	const csv = helpers.exportGamesToCsv(games);
	assert.ok(csv.startsWith("\uFEFFTítulo,Franquia,Status,"));
	const lines = csv.slice(1).split("\r\n");
	assert.equal(lines.length, 3);
	// Alphabetical order: Alan Wake first, Zelda second
	assert.ok(lines[1].startsWith("Alan Wake,"));
	assert.ok(lines[2].startsWith('"Zelda: ""A Link"", Remastered",'));
	assert.ok(lines[2].includes(",Sim,Sim,"));
});

test("exportGamesToJson e computeVaultHealthSummary refletem a coleção sem URLs temporárias", () => {
	const games = [
		makeGame({
			title: "Elden Ring",
			nota: 9.5,
			tempo_jogado_horas: 120.5,
			favorito: true,
			platinado: true,
			rawg_id: 326243,
		}),
		makeGame({
			title: "Indie Game",
			nota: null,
			tempo_jogado_horas: 4,
			cover: "",
		}),
	];

	const summary = helpers.computeVaultHealthSummary(games);
	assert.equal(summary.total, 2);
	assert.equal(summary.withCover, 1);
	assert.equal(summary.missingCover, 1);
	assert.equal(summary.withRating, 1);
	assert.equal(summary.missingRating, 1);
	assert.equal(summary.favorites, 1);
	assert.equal(summary.platinum, 1);
	assert.equal(summary.rawgLinked, 1);
	assert.equal(summary.totalHours, 124.5);

	const jsonStr = helpers.exportGamesToJson(games);
	const parsed = JSON.parse(jsonStr);
	assert.equal(parsed.schema, "game-vault-hub-catalog");
	assert.equal(parsed.totalGames, 2);
	assert.equal(parsed.games[0].title, "Elden Ring");
	assert.equal("coverUrl" in parsed.games[0], false);
	assert.equal("heroUrl" in parsed.games[0], false);
});

test("MEDIA_CATEGORIES mantém foco atual em Jogos mas estrutura modular pronta para expansão", () => {
	assert.equal(helpers.MEDIA_CATEGORIES.length, 1);
	assert.equal(helpers.MEDIA_CATEGORIES[0].id, "games");
	assert.equal(helpers.hasMultipleMediaCategories(), false);
});

