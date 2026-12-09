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

test("computeAchievementPatch marca platinado e status Finalizado se vazio sem inventar data_fim", () => {
	const emptyStatusGame = makeGame({ title: "Portal 2", status: "", platinado: false });
	const completed = steamSync.computeAchievementPatch(emptyStatusGame, {
		appId: 620,
		hasAchievements: true,
		total: 51,
		unlocked: 51,
		isCompleted: true,
		lastUnlockIso: "2025-03-10",
	});
	assert.equal(completed.hasChanges, true);
	assert.equal(completed.patch.platinado, true);
	assert.equal(completed.patch.status, "Finalizado");
	assert.equal("dataFim" in completed.patch, false);

	const playingGame = makeGame({ title: "Elden Ring", status: "Rejogando", platinado: false });
	const keepStatus = steamSync.computeAchievementPatch(playingGame, {
		appId: 1245620,
		hasAchievements: true,
		total: 42,
		unlocked: 42,
		isCompleted: true,
		lastUnlockIso: "2025-06-01",
	});
	assert.equal(keepStatus.patch.platinado, true);
	assert.equal("status" in keepStatus.patch, false);

	const partial = steamSync.computeAchievementPatch(emptyStatusGame, {
		appId: 620,
		hasAchievements: true,
		total: 51,
		unlocked: 40,
		isCompleted: false,
		lastUnlockIso: "2025-03-10",
	});
	assert.equal(partial.hasChanges, false);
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
