import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const steamProvider = await importTs("src/providers/steamProvider.ts");
const steamSync = await importTs("src/data/steamSync.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");

function makeGame(overrides = {}) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Sample",
			status: "",
			nota: null,
			tempo_jogado_horas: 0,
			plataforma: ["PC", "Steam"],
			favorito: false,
			platinado: false,
			ultima_sessao: "",
			data_fim: "",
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

test("parseSteamIdInput e parseSteamAppIdInput aceitam ID64, URLs e vanity names", () => {
	assert.deepEqual(steamProvider.parseSteamIdInput("76561198012345678"), {
		kind: "steamid64",
		value: "76561198012345678",
	});
	assert.deepEqual(
		steamProvider.parseSteamIdInput("https://steamcommunity.com/profiles/76561198012345678/"),
		{ kind: "steamid64", value: "76561198012345678" }
	);
	assert.deepEqual(
		steamProvider.parseSteamIdInput("https://steamcommunity.com/id/pedrinho_485/"),
		{ kind: "vanity", value: "pedrinho_485" }
	);
	assert.deepEqual(steamProvider.parseSteamIdInput("pedrinho485"), {
		kind: "vanity",
		value: "pedrinho485",
	});
	assert.deepEqual(steamProvider.parseSteamIdInput("   "), { kind: "empty", value: "" });

	assert.equal(steamProvider.parseSteamAppIdInput("620"), 620);
	assert.equal(
		steamProvider.parseSteamAppIdInput("https://store.steampowered.com/app/1245620/ELDEN_RING/"),
		1245620
	);
	assert.equal(steamProvider.parseSteamAppIdInput("abc"), null);
	assert.equal(steamProvider.minutesToRoundedHours(745), 12.4);
	assert.equal(steamProvider.unixToIsoDate(1700000000), "2023-11-14");
});

test("computeSafeSteamPatch nunca diminui horas nem retrocede ultima_sessao", () => {
	const game = makeGame({
		title: "Hades",
		steam_appid: 1145360,
		tempo_jogado_horas: 40,
		ultima_sessao: "2026-05-10",
		plataforma: ["PC", "Steam"],
	});

	// Lower hours & older date -> no changes!
	const older = steamSync.computeSafeSteamPatch(game, {
		appId: 1145360,
		name: "Hades",
		playtimeMinutes: 600,
		playtimeHours: 10,
		lastPlayedUnix: 1700000000,
		lastPlayedIso: "2023-11-14",
		imgIconUrl: "",
	});
	assert.equal(older.hasChanges, false);
	assert.deepEqual(older.patch, {});

	// Higher hours & newer date -> applies safely!
	const newer = steamSync.computeSafeSteamPatch(game, {
		appId: 1145360,
		name: "Hades",
		playtimeMinutes: 2730,
		playtimeHours: 45.5,
		lastPlayedUnix: 1790000000,
		lastPlayedIso: "2026-09-21",
		imgIconUrl: "",
	});
	assert.equal(newer.hasChanges, true);
	assert.equal(newer.patch.tempoJogadoHoras, 45.5);
	assert.equal(newer.patch.ultimaSessao, "2026-09-21");
});

test("computeAchievementPatch salva progresso X/Y, preenche data_inicio vazia e marca 100% sem inventar data_fim", () => {
	const emptyStatusGame = makeGame({ title: "Portal 2", status: "", platinado: false, data_inicio: "" });
	const completed = steamSync.computeAchievementPatch(emptyStatusGame, {
		appId: 620,
		hasAchievements: true,
		total: 51,
		unlocked: 51,
		percent: 100,
		isCompleted: true,
		firstUnlockIso: "2024-01-12",
		lastUnlockIso: "2025-03-10",
	});
	assert.equal(completed.hasChanges, true);
	assert.equal(completed.patch.platinado, true);
	assert.equal(completed.patch.status, "Finalizado");
	assert.equal(completed.patch.steamAchievementsUnlocked, 51);
	assert.equal(completed.patch.steamAchievementsTotal, 51);
	assert.equal(completed.patch.dataInicio, "2024-01-12");
	assert.equal("dataFim" in completed.patch, false);

	// Não sobrescreve data_inicio nem status já preenchidos
	const playingGame = makeGame({
		title: "Elden Ring",
		status: "Rejogando",
		platinado: false,
		data_inicio: "2022-02-25",
	});
	const keepStatus = steamSync.computeAchievementPatch(playingGame, {
		appId: 1245620,
		hasAchievements: true,
		total: 42,
		unlocked: 42,
		percent: 100,
		isCompleted: true,
		firstUnlockIso: "2022-03-01",
		lastUnlockIso: "2025-06-01",
	});
	assert.equal(keepStatus.patch.platinado, true);
	assert.equal("status" in keepStatus.patch, false);
	assert.equal("dataInicio" in keepStatus.patch, false);

	// Progresso parcial grava X/Y e data_inicio sem marcar platinado
	const partial = steamSync.computeAchievementPatch(emptyStatusGame, {
		appId: 620,
		hasAchievements: true,
		total: 51,
		unlocked: 41,
		percent: 80,
		isCompleted: false,
		firstUnlockIso: "2024-02-01",
		lastUnlockIso: "2025-03-10",
	});
	assert.equal(partial.hasChanges, true);
	assert.equal(partial.patch.steamAchievementsUnlocked, 41);
	assert.equal(partial.patch.steamAchievementsTotal, 51);
	assert.equal(partial.patch.dataInicio, "2024-02-01");
	assert.equal("platinado" in partial.patch, false);

	// Quando já está sincronizado com os mesmos números e data_inicio, não gera diff
	const syncedGame = makeGame({
		title: "Portal 2",
		data_inicio: "2024-02-01",
		steam_conquistas_desbloqueadas: 41,
		steam_conquistas_total: 51,
	});
	const noOp = steamSync.computeAchievementPatch(syncedGame, {
		appId: 620,
		hasAchievements: true,
		total: 51,
		unlocked: 41,
		percent: 80,
		isCompleted: false,
		firstUnlockIso: "2024-02-01",
		lastUnlockIso: "2025-03-10",
	});
	assert.equal(noOp.hasChanges, false);
});

test("Steam Fase 2: Steam Deck, horas 14d, notas da comunidade e filtro Quase platinados (>=80%)", () => {
	const game = makeGame({
		title: "Hades",
		steam_appid: 1145360,
		tempo_jogado_horas: 20,
		plataforma: ["PC", "Steam"],
	});

	const deckAnd14d = steamSync.computeSafeSteamPatch(game, {
		appId: 1145360,
		name: "Hades",
		playtimeMinutes: 1500,
		playtimeHours: 25,
		playtime2WeeksMinutes: 270,
		playtime2WeeksHours: 4.5,
		playtimeDeckMinutes: 420,
		playtimeDeckHours: 7,
		lastPlayedUnix: 1790000000,
		lastPlayedIso: "2026-09-21",
		imgIconUrl: "",
	});
	assert.equal(deckAnd14d.hasChanges, true);
	assert.deepEqual(deckAnd14d.patch.plataformas, ["PC", "Steam", "Steam Deck"]);
	assert.equal(deckAnd14d.patch.steamPlaytime2WeeksHours, 4.5);

	// Limpa steam_horas_14d quando zerar atividade recente
	const stale14d = makeGame({
		title: "Hades",
		steam_appid: 1145360,
		tempo_jogado_horas: 25,
		steam_horas_14d: 4.5,
		ultima_sessao: "2026-09-21",
		plataforma: ["PC", "Steam", "Steam Deck"],
	});
	const cleared = steamSync.computeSafeSteamPatch(stale14d, {
		appId: 1145360,
		name: "Hades",
		playtimeMinutes: 1500,
		playtimeHours: 25,
		playtime2WeeksMinutes: 0,
		playtime2WeeksHours: 0,
		playtimeDeckMinutes: 420,
		playtimeDeckHours: 7,
		lastPlayedUnix: 1790000000,
		lastPlayedIso: "2026-09-21",
		imgIconUrl: "",
	});
	assert.equal(cleared.hasChanges, true);
	assert.equal(cleared.patch.steamPlaytime2WeeksHours, null);

	// Tradução, classificação oficial e patch de notas da comunidade
	assert.equal(steamProvider.translateSteamReviewDesc(9, "Overwhelmingly Positive"), "Extremamente Positivas");
	assert.equal(steamProvider.translateSteamReviewDesc(5, "Mixed"), "Neutras");
	assert.deepEqual(steamProvider.computeSteamReviewTier(96, 797792), {
		reviewScore: 9,
		descriptionPt: "Extremamente Positivas",
	});
	assert.deepEqual(steamProvider.computeSteamReviewTier(90, 894935), {
		reviewScore: 8,
		descriptionPt: "Muito Positivas",
	});
	assert.deepEqual(steamProvider.computeSteamReviewTier(72, 1200), {
		reviewScore: 6,
		descriptionPt: "Ligeiramente Positivas",
	});
	const revPatch = steamSync.computeSteamReviewPatch(game, {
		appId: 1145360,
		totalReviews: 250000,
		totalPositive: 245000,
		totalNegative: 5000,
		percent: 98,
		reviewScore: 9,
		descriptionPt: "Extremamente Positivas",
	});
	assert.equal(revPatch.hasChanges, true);
	assert.equal(revPatch.patch.steamReviewPercent, 98);
	assert.equal(revPatch.patch.steamReviewDesc, "Extremamente Positivas");
	assert.equal(revPatch.patch.steamReviewCount, 250000);

	// Filtro Quase platinados (>= 80% e ainda não platinado)
	const almost = makeGame({
		title: "Celeste",
		platinado: false,
		steam_conquistas_desbloqueadas: 26,
		steam_conquistas_total: 32,
	});
	const alreadyPlat = makeGame({
		title: "Hollow Knight",
		platinado: true,
		steam_conquistas_desbloqueadas: 63,
		steam_conquistas_total: 63,
	});
	const lowPct = makeGame({
		title: "Control",
		platinado: false,
		steam_conquistas_desbloqueadas: 10,
		steam_conquistas_total: 50,
	});
	assert.equal(steamSync.isAlmostPlatinumGame(almost), true);
	assert.equal(steamSync.isAlmostPlatinumGame(alreadyPlat), false);
	assert.equal(steamSync.isAlmostPlatinumGame(lowPct), false);
});

test("planSteamSync protege notas exclusivas de console, separa auto-match/revisão e respeita ignorados", () => {
	const vaultGames = [
		makeGame({
			title: "Grand Theft Auto V",
			plataforma: ["PS4", "PS5"],
			tempo_jogado_horas: 114,
		}),
		makeGame({
			title: "Portal 2",
			plataforma: ["PC", "Steam"],
			steam_appid: 620,
			tempo_jogado_horas: 10,
			ultima_sessao: "2024-01-01",
		}),
		makeGame({
			title: "Hollow Knight",
			plataforma: ["PC", "Steam"],
			tempo_jogado_horas: 0,
		}),
		makeGame({
			title: "The Witcher 3",
			plataforma: ["PC"],
			tempo_jogado_horas: 0,
		}),
	];

	const ownedGames = [
		{
			appId: 271590,
			name: "Grand Theft Auto V",
			playtimeMinutes: 120,
			playtimeHours: 2,
			lastPlayedUnix: 1700000000,
			lastPlayedIso: "2023-11-14",
			imgIconUrl: "",
		},
		{
			appId: 620,
			name: "Portal 2",
			playtimeMinutes: 900,
			playtimeHours: 15,
			lastPlayedUnix: 1750000000,
			lastPlayedIso: "2025-06-15",
			imgIconUrl: "",
		},
		{
			appId: 367520,
			name: "Hollow Knight™",
			playtimeMinutes: 1800,
			playtimeHours: 30,
			lastPlayedUnix: 1750000000,
			lastPlayedIso: "2025-06-15",
			imgIconUrl: "",
		},
		{
			appId: 292030,
			name: "The Witcher 3: Wild Hunt",
			playtimeMinutes: 3000,
			playtimeHours: 50,
			lastPlayedUnix: 1750000000,
			lastPlayedIso: "2025-06-15",
			imgIconUrl: "",
		},
		{
			appId: 431960,
			name: "Wallpaper Engine",
			playtimeMinutes: 6000,
			playtimeHours: 100,
			lastPlayedUnix: 1750000000,
			lastPlayedIso: "2025-06-15",
			imgIconUrl: "",
		},
	];

	const plan = steamSync.planSteamSync(vaultGames, ownedGames, [431960]);

	// Portal 2 already linked -> linkedUpdates
	assert.equal(plan.alreadyLinkedCount, 1);
	assert.equal(plan.linkedUpdates.length, 1);
	assert.equal(plan.linkedUpdates[0].game.title, "Portal 2");
	assert.equal(plan.linkedUpdates[0].patch.tempoJogadoHoras, 15);

	// Hollow Knight™ -> exact auto-match despite ™ symbol
	assert.equal(plan.autoMatches.length, 1);
	assert.equal(plan.autoMatches[0].game.title, "Hollow Knight");
	assert.equal(plan.autoMatches[0].patch.steamAppId, 367520);

	// The Witcher 3 vs The Witcher 3: Wild Hunt -> fuzzy review match (adds +Steam)
	assert.equal(plan.reviewMatches.length, 1);
	assert.equal(plan.reviewMatches[0].game.title, "The Witcher 3");
	assert.deepEqual(plan.reviewMatches[0].patch.plataformas, ["PC", "Steam"]);

	// GTA V (PS4/PS5 only) MUST NOT be auto-matched -> stays in missingFromVault!
	assert.deepEqual(
		plan.missingFromVault.map((g) => g.appId),
		[271590]
	);

	// Wallpaper Engine -> kept in ignoredFromVault!
	assert.deepEqual(
		plan.ignoredFromVault.map((g) => g.appId),
		[431960]
	);
});
