import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const theme = await importTs("src/data/platformTheme.ts");

test("resolveHubPlatformTheme retorna cor padrão quando desativado, em Todos, Sem Plataforma ou na aba Listas", () => {
	const disabled = theme.resolveHubPlatformTheme({
		enabled: false,
		defaultAccent: "#e4a47e",
		activeTab: "library",
		family: "playstation",
		subConsole: "PS5",
	});
	assert.equal(disabled.active, false);
	assert.equal(disabled.accent, "#e4a47e");
	assert.equal(disabled.source, "default");

	const onAll = theme.resolveHubPlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		activeTab: "showcase",
		family: "all",
		subConsole: null,
	});
	assert.equal(onAll.active, false);
	assert.equal(onAll.accent, "#e4a47e");

	const onUnassigned = theme.resolveHubPlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		activeTab: "library",
		family: "unassigned",
		subConsole: null,
	});
	assert.equal(onUnassigned.active, false);

	const onLists = theme.resolveHubPlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		activeTab: "lists",
		family: "xbox",
		subConsole: "Xbox 360",
	});
	assert.equal(onLists.active, false);
	assert.equal(onLists.accent, "#e4a47e");
	assert.equal(onLists.source, "default");
});

test("resolveHubPlatformTheme aplica paleta da família e overrides de sub-consoles icônicos", () => {
	const psFamily = theme.resolveHubPlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		activeTab: "library",
		family: "playstation",
		subConsole: null,
	});
	assert.equal(psFamily.active, true);
	assert.equal(psFamily.source, "family");
	assert.equal(psFamily.accent, theme.FAMILY_THEME_PALETTES.playstation.accent);

	// Sub-console comum herda paleta da família
	const ps4 = theme.resolveHubPlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		activeTab: "library",
		family: "playstation",
		subConsole: "PS4",
	});
	assert.equal(ps4.active, true);
	assert.equal(ps4.source, "family");
	assert.equal(ps4.accent, theme.FAMILY_THEME_PALETTES.playstation.accent);

	// Sub-consoles icônicos recebem tom próprio
	const ps5 = theme.resolveHubPlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		activeTab: "showcase",
		family: "playstation",
		subConsole: "PS5",
	});
	assert.equal(ps5.active, true);
	assert.equal(ps5.source, "subconsole");
	assert.equal(ps5.accent, theme.SUBCONSOLE_THEME_OVERRIDES.PS5.accent);

	const gc = theme.resolveHubPlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		activeTab: "library",
		family: "nintendo",
		subConsole: "GameCube",
	});
	assert.equal(gc.active, true);
	assert.equal(gc.source, "subconsole");
	assert.equal(gc.accent, theme.SUBCONSOLE_THEME_OVERRIDES.GameCube.accent);

	const x360 = theme.resolveHubPlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		activeTab: "library",
		family: "xbox",
		subConsole: "Xbox 360",
	});
	assert.equal(x360.active, true);
	assert.equal(x360.source, "subconsole");
	assert.equal(x360.accent, theme.SUBCONSOLE_THEME_OVERRIDES["Xbox 360"].accent);
});

test("resolveGamePlatformTheme prioriza sub-console icônico e cai para a família principal do jogo", () => {
	// Multi-plataforma PC + Steam Deck → prioriza Steam Deck
	const deckGame = theme.resolveGamePlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		game: { plataformas: ["PC", "Steam", "Steam Deck"], consoleFamilies: ["pc"] },
	});
	assert.equal(deckGame.active, true);
	assert.equal(deckGame.source, "subconsole");
	assert.equal(deckGame.label, "Steam Deck");

	// Multi-plataforma PC + Steam (sem override) → usa família PC
	const steamGame = theme.resolveGamePlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		game: { plataformas: ["PC", "Steam"], consoleFamilies: ["pc"] },
	});
	assert.equal(steamGame.active, true);
	assert.equal(steamGame.source, "family");
	assert.equal(steamGame.accent, theme.FAMILY_THEME_PALETTES.pc.accent);

	// Jogo de console sem override (PS4) → herda PlayStation
	const ps4Game = theme.resolveGamePlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		game: { plataformas: ["PS4"], consoleFamilies: ["playstation"] },
	});
	assert.equal(ps4Game.active, true);
	assert.equal(ps4Game.source, "family");
	assert.equal(ps4Game.accent, theme.FAMILY_THEME_PALETTES.playstation.accent);

	// Jogo sem plataforma → cai para cor padrão
	const unassignedGame = theme.resolveGamePlatformTheme({
		enabled: true,
		defaultAccent: "#e4a47e",
		game: { plataformas: [], consoleFamilies: ["unassigned"] },
	});
	assert.equal(unassignedGame.active, false);
	assert.equal(unassignedGame.accent, "#e4a47e");

	// Toggle desligado → sempre cor padrão
	const disabledGame = theme.resolveGamePlatformTheme({
		enabled: false,
		defaultAccent: "#e4a47e",
		game: { plataformas: ["GameCube"], consoleFamilies: ["nintendo"] },
	});
	assert.equal(disabledGame.active, false);
	assert.equal(disabledGame.accent, "#e4a47e");
});

test("computeAccentForeground escolhe contraste escuro ou claro conforme luminância WCAG", () => {
	assert.equal(theme.computeAccentForeground("#e4a47e"), "#161412"); // pêssego claro
	assert.equal(theme.computeAccentForeground("#7dd3fc"), "#161412"); // azul-gelo PS5
	assert.equal(theme.computeAccentForeground("#84cc16"), "#161412"); // verde-lima Xbox 360
	assert.equal(theme.computeAccentForeground("#5b7cfa"), "#ffffff"); // azul cobalto PS2
	assert.equal(theme.computeAccentForeground("#8b7cf6"), "#ffffff"); // índigo GameCube
	assert.equal(theme.computeAccentForeground("#e85d5d"), "#ffffff"); // vermelho Nintendo
});
