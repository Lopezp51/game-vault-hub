import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const rawg = await importTs("src/providers/rawgProvider.ts");
const sgdb = await importTs("src/providers/steamGridDbProvider.ts");

test("mapeia detalhes do RAWG preservando gêneros em inglês e inferindo modo", () => {
	const mapped = rawg.mapRawgGameDetails({
		id: 3498,
		slug: "grand-theft-auto-v",
		name: "Grand Theft Auto V",
		released: "2013-09-17",
		background_image: "https://media.rawg.io/gtav.jpg",
		metacritic: 92,
		rating: 4.47,
		description_raw: "Open world action game.",
		genres: [
			{ name: "Action" },
			{ name: "Role-Playing Games (RPG)" },
		],
		platforms: [
			{ platform: { name: "PlayStation 3" } },
			{ platform: { name: "PC" } },
			{ platform: { name: "Xbox 360" } },
		],
		developers: [{ name: "Rockstar North" }],
		publishers: [{ name: "Rockstar Games" }],
		tags: [{ name: "Singleplayer" }, { name: "Multiplayer" }],
	});

	assert.equal(mapped.name, "Grand Theft Auto V");
	assert.deepEqual(mapped.genres, ["Action", "RPG"]);
	assert.deepEqual(mapped.platforms, ["PS3", "PC", "Xbox 360"]);
	assert.deepEqual(mapped.developers, ["Rockstar North"]);
	assert.deepEqual(mapped.publishers, ["Rockstar Games"]);
	assert.equal(mapped.inferredMode, "Singleplayer");
});

test("mapeia resposta de jogos e grids do SteamGridDB", () => {
	const game = sgdb.mapSteamGridDbGame({
		id: 2254,
		name: "Portal",
		verified: true,
		release_date: 1191974400,
	});
	assert.equal(game.id, 2254);
	assert.equal(game.name, "Portal");
	assert.equal(game.verified, true);

	const img = sgdb.mapSteamGridDbImage({
		id: 99,
		url: "https://cdn2.steamgriddb.com/grid/portal.png",
		thumb: "https://cdn2.steamgriddb.com/thumb/portal.png",
		width: 600,
		height: 900,
		style: "alternate",
		score: 12,
		mime: "image/png",
	});
	assert.equal(img.width, 600);
	assert.equal(img.height, 900);
	assert.equal(img.score, 12);
});

