import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const consoles = await importTs("src/data/consoles.ts");

test("normaliza aliases de plataformas do vault e do RAWG", () => {
	assert.equal(consoles.normalizePlatformName("PlayStation 2"), "PS2");
	assert.equal(consoles.normalizePlatformName("Nintendo Entertainment System"), "NES");
	assert.equal(consoles.normalizePlatformName("Super Nintendo"), "SNES");
	assert.equal(consoles.normalizePlatformName("Nintendo Switch"), "Switch");
	assert.equal(consoles.normalizePlatformName("SEGA Genesis"), "Sega Mega Drive");
	assert.equal(consoles.normalizePlatformName("Xbox Series S/X"), "Xbox Series");
	assert.equal(consoles.normalizePlatformName("Emulator"), "Emulador");
	assert.equal(consoles.normalizePlatformName("Windows"), "PC");
	assert.equal(consoles.normalizePlatformName("Oculus Quest 2"), "Meta Quest 2");
	assert.equal(consoles.normalizePlatformName("Quest 3"), "Meta Quest 3");
	assert.equal(consoles.normalizePlatformName("SteamVR"), "PC VR");
	assert.equal(consoles.normalizePlatformName("PlayStation VR2"), "PSVR2");
});

test("mapeia todas as plataformas conhecidas para suas famílias corretas", () => {
	assert.equal(consoles.getFamilyForPlatform("PS2"), "playstation");
	assert.equal(consoles.getFamilyForPlatform("PS Vita"), "playstation");
	assert.equal(consoles.getFamilyForPlatform("SNES"), "nintendo");
	assert.equal(consoles.getFamilyForPlatform("Wii"), "nintendo");
	assert.equal(consoles.getFamilyForPlatform("Nintendo DS"), "nintendo");
	assert.equal(consoles.getFamilyForPlatform("Xbox 360"), "xbox");
	assert.equal(consoles.getFamilyForPlatform("Sega Mega Drive"), "sega");
	assert.equal(consoles.getFamilyForPlatform("Steam"), "pc");
	assert.equal(consoles.getFamilyForPlatform("Steam Deck"), "pc");
	assert.equal(consoles.getFamilyForPlatform("Android"), "mobile");
	assert.equal(consoles.getFamilyForPlatform("iOS"), "mobile");
	assert.equal(consoles.getFamilyForPlatform("Meta Quest"), "vr");
	assert.equal(consoles.getFamilyForPlatform("Meta Quest 2"), "vr");
	assert.equal(consoles.getFamilyForPlatform("Meta Quest 3"), "vr");
	assert.equal(consoles.getFamilyForPlatform("PC VR"), "vr");
	assert.equal(consoles.getFamilyForPlatform("PSVR2"), "vr");
	assert.equal(consoles.getFamilyForPlatform("Emulador"), "emulator");
	assert.equal(consoles.getFamilyForPlatform("Atari 2600"), "emulator");
	assert.equal(consoles.getFamilyForPlatform("Arcade"), "emulator");
	assert.equal(consoles.getFamilyForPlatform(""), "unassigned");
});

test("retorna múltiplas famílias para jogos multi-plataforma", () => {
	const families = consoles.getFamiliesForPlatforms(["PS2", "PC", "PS4"]);
	assert.deepEqual(families, ["playstation", "pc"]);
	assert.deepEqual(consoles.getFamiliesForPlatforms([]), ["unassigned"]);
});

test("normaliza gêneros do RAWG mantendo padrão em inglês", () => {
	assert.equal(consoles.normalizeRawgGenreName("Role-Playing Games (RPG)"), "RPG");
	assert.equal(consoles.normalizeRawgGenreName("Action"), "Action");
	assert.equal(consoles.normalizeRawgGenreName("Adventure"), "Adventure");
});

test("mapeia plataformas retornadas pelo RAWG sem duplicatas", () => {
	const mapped = consoles.mapRawgPlatformsToVault([
		"PC",
		"macOS",
		"PlayStation 4",
		"PlayStation 5",
		"Nintendo Switch",
		"iOS",
	]);
	assert.deepEqual(mapped, ["PC", "PS4", "PS5", "Switch", "iOS"]);
});

test("calcula tiers de cor progressivos para tempo jogado", () => {
	assert.equal(consoles.getPlaytimeTier(0).label, "Não iniciado");
	assert.equal(consoles.getPlaytimeTier(5).label, "Início");
	assert.equal(consoles.getPlaytimeTier(20).label, "Engajado");
	assert.equal(consoles.getPlaytimeTier(49).label, "Dedicado");
	assert.equal(consoles.getPlaytimeTier(80).label, "Veterano");
	assert.equal(consoles.getPlaytimeTier(150).label, "Lendário");
	assert.equal(consoles.getPlaytimeTier(300).label, "Mítico");
});

test("reconhece Live Service tanto em status quanto em modo", () => {
	assert.ok(consoles.GAME_STATUSES.some((s) => s.value === "Live Service"));
	assert.ok(consoles.GAME_MODES.includes("Live Service"));
	assert.equal(consoles.getStatusDef("Live Service").color, "#2dd4bf");

	assert.equal(consoles.isLiveServiceGame({ status: "Live Service", modo: "Multiplayer" }), true);
	assert.equal(consoles.isLiveServiceGame({ status: "Finalizado", modo: "Live Service" }), true);
	assert.equal(consoles.isLiveServiceGame({ status: "live service", modo: "" }), true);
	assert.equal(consoles.isLiveServiceGame({ status: "Jogando", modo: "Singleplayer" }), false);
	assert.equal(consoles.isLiveServiceGame({}), false);
	assert.ok(consoles.GAME_STATUSES.some((s) => s.value === "Biblioteca"));
	assert.equal(consoles.getStatusDef("Biblioteca").color, "#94a3b8");
});

