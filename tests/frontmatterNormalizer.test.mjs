import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const norm = await importTs("src/data/frontmatterNormalizer.ts");

test("normaliza nota real estilo D:\\Obsidian\\Jogos com todos os 25 campos", () => {
	const game = norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Alan Wake Remastered",
			franquia: "Alan Wake",
			generos: ["Horror", "Action"],
			modo: "Singleplayer",
			status: "Finalizado",
			nota: 9.5,
			"data_lançamento": new Date("2021-10-05T00:00:00.000Z"),
			dev: "Remedy Entertainment",
			pub: "Epic Games Publishing",
			tempo_jogado_horas: 38,
			data_inicio: "2022-11-08",
			data_fim: "2022-10-15",
			data_compra: "2020-05-14",
			tags: ["jogo"],
			plataforma: "PC",
			favorito: true,
			platinado: true,
			ultima_sessao: "2022-11-02",
			observacoes: "Incrível o jogo.",
			valor_jogo: 37.99,
			valor_pago: 3.79,
			vezes_que_zerei: 1,
			midia_jogo: "Digital",
			cover: "assets/covers/alan-wake.png",
		},
		{
			filePath: "Jogos/2020s/Alan Wake Remastered.md",
			fileName: "Alan Wake Remastered.md",
			mtime: 1000,
			ctime: 900,
			coverUrl: "app://local/alan-wake.png",
			heroUrl: null,
		}
	);

	assert.equal(game.title, "Alan Wake Remastered");
	assert.equal(game.dataLancamento, "2021-10-05");
	assert.equal(game.releaseYear, 2021);
	assert.equal(game.decade, "2020s");
	assert.deepEqual(game.plataformas, ["PC"]);
	assert.deepEqual(game.consoleFamilies, ["pc"]);
	assert.deepEqual(game.dev, ["Remedy Entertainment"]);
	assert.equal(game.nota, 9.5);
	assert.equal(game.favorito, true);
	assert.equal(game.platinado, true);
	assert.equal(game.valorJogo, 37.99);
	assert.equal(game.valorPago, 3.79);
});

test("suporta múltiplas plataformas e serialização inteligente no frontmatter", () => {
	const fm = {};
	norm.applyEditableFieldsToFrontmatter(fm, {
		title: "Resident Evil 4",
		plataformas: ["PS2", "PC"],
		dataLancamento: "2005-01-11",
		nota: 10,
		hero: "",
	});

	assert.deepEqual(fm.plataforma, ["PS2", "PC"]);
	assert.equal(fm["data_lançamento"], "2005-01-11");
	assert.equal(fm.nota, 10);
	assert.equal("hero" in fm, false);

	// Quando volta para 1 plataforma, grava como string simples
	norm.applyEditableFieldsToFrontmatter(fm, {
		plataformas: ["PS2"],
		hero: "assets/heroes/re4-hero.png",
	});
	assert.equal(fm.plataforma, "PS2");
	assert.equal(fm.hero, "assets/heroes/re4-hero.png");
});

test("resolve pasta de destino por década, família ou plana", () => {
	assert.equal(
		norm.resolveGameTargetFolder(
			{ dataLancamento: "1998-11-21", plataformas: ["Nintendo 64"] },
			{ gamesFolder: "Jogos", subfolderRule: "decade" }
		),
		"Jogos/1990s"
	);
	assert.equal(
		norm.resolveGameTargetFolder(
			{ dataLancamento: "", plataformas: ["PS2"] },
			{ gamesFolder: "Jogos", subfolderRule: "decade" }
		),
		"Jogos/Sem Data"
	);
	assert.equal(
		norm.resolveGameTargetFolder(
			{ dataLancamento: "2001-09-24", plataformas: ["PS2"] },
			{ gamesFolder: "Jogos", subfolderRule: "family" }
		),
		"Jogos/PlayStation"
	);
	assert.equal(
		norm.resolveGameTargetFolder(
			{ dataLancamento: "2023-05-12", plataformas: ["Switch"] },
			{ gamesFolder: "Jogos", subfolderRule: "flat" }
		),
		"Jogos"
	);
});

test("gera Markdown válido com YAML seguro para caracteres especiais", () => {
	const fields = {
		...norm.createEmptyEditableFields(),
		title: "The Legend of Zelda: Ocarina of Time",
		plataformas: ["Nintendo 64"],
		generos: ["Action", "Adventure"],
		dataLancamento: "1998-11-21",
		nota: 10,
		observacoes: "Obra-prima: melhor jogo do N64",
	};
	const md = norm.buildNewGameMarkdown(fields, "Classic adventure game.");
	assert.match(md, /^---\n/);
	assert.match(md, /title: "The Legend of Zelda: Ocarina of Time"/);
	assert.match(md, /data_lançamento: 1998-11-21/);
	assert.match(md, /plataforma: Nintendo 64/);
	assert.match(md, /# The Legend of Zelda: Ocarina of Time/);
});

test("resolveUniqueMediaPath separa capas de notas com mesmo título e nunca sobrescreve arte de outro jogo", () => {
	// 1. Nota única normal mantém slug limpo
	assert.equal(
		norm.resolveUniqueMediaPath({
			targetFolder: "assets/covers",
			title: "Grand Theft Auto VI",
			noteFilePath: "Jogos/2020s/Grand Theft Auto VI.md",
			kind: "cover",
			ext: "png",
			usedByOtherNotes: [],
		}),
		"assets/covers/grand-theft-auto-vi.png"
	);

	// 2. Duas notas separadas do mesmo jogo geram arquivos de capa distintos pelo nome da nota
	assert.equal(
		norm.resolveUniqueMediaPath({
			targetFolder: "assets/covers",
			title: "Grand Theft Auto V",
			noteFilePath: "Jogos/2010s/Grand Theft Auto V (360).md",
			kind: "cover",
			ext: "jpg",
			usedByOtherNotes: ["assets/covers/grand-theft-auto-v.jpg"],
		}),
		"assets/covers/grand-theft-auto-v-360.jpg"
	);

	assert.equal(
		norm.resolveUniqueMediaPath({
			targetFolder: "assets/heroes",
			title: "Grand Theft Auto V",
			noteFilePath: "Jogos/2010s/Grand Theft Auto V (PS4).md",
			kind: "hero",
			ext: "jpg",
			usedByOtherNotes: ["assets/heroes/grand-theft-auto-v-hero.jpg"],
		}),
		"assets/heroes/grand-theft-auto-v-ps4-hero.jpg"
	);

	// 3. Mesmo stem colidindo com imagem já referenciada por outra nota incrementa sufixo (-2, -3)
	assert.equal(
		norm.resolveUniqueMediaPath({
			targetFolder: "assets/covers",
			title: "Grand Theft Auto V",
			noteFilePath: "Jogos/2010s/Grand Theft Auto V.md",
			kind: "cover",
			ext: "jpg",
			usedByOtherNotes: [
				"assets/covers/grand-theft-auto-v.jpg",
				"[[grand-theft-auto-v-2.jpg]]",
			],
		}),
		"assets/covers/grand-theft-auto-v-3.jpg"
	);

	// 4. Quando apenas a própria nota usa o arquivo (não está em usedByOtherNotes), reaproveita o nome limpo
	assert.equal(
		norm.resolveUniqueMediaPath({
			targetFolder: "assets/covers",
			title: "Grand Theft Auto V",
			noteFilePath: "Jogos/2010s/Grand Theft Auto V.md",
			kind: "cover",
			ext: "jpg",
			usedByOtherNotes: ["assets/covers/grand-theft-auto-v-360.jpg"],
		}),
		"assets/covers/grand-theft-auto-v.jpg"
	);
});


