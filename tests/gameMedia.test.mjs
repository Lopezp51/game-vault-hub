import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const media = await importTs("src/data/gameMedia.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");
const settingsHelpers = await importTs("src/data/settingsHelpers.ts");

test("parseMediaEntry e formatMediaEntry suportam caminhos simples, legendas e wikilinks", () => {
	const simple = media.parseMediaEntry("assets/gallery/zelda/shot1.png");
	assert.equal(simple.src, "assets/gallery/zelda/shot1.png");
	assert.equal(simple.caption, "");
	assert.equal(simple.isExternal, false);

	const captioned = media.parseMediaEntry(
		"assets/gallery/zelda/boss.png | Ganon derrotado, sem dano"
	);
	assert.equal(captioned.src, "assets/gallery/zelda/boss.png");
	assert.equal(captioned.caption, "Ganon derrotado, sem dano");

	const wikiAlias = media.parseMediaEntry("[[assets/manuals/zelda.pdf|Manual Original]]");
	assert.equal(wikiAlias.src, "[[assets/manuals/zelda.pdf]]");
	assert.equal(wikiAlias.caption, "Manual Original");
	assert.equal(wikiAlias.isWikilink, true);

	const wikiPipe = media.parseMediaEntry("[[assets/manuals/zelda.pdf]] | Manual SNES");
	assert.equal(wikiPipe.src, "[[assets/manuals/zelda.pdf]]");
	assert.equal(wikiPipe.caption, "Manual SNES");

	assert.equal(
		media.formatMediaEntry("assets/manuals/zelda.pdf", ""),
		"assets/manuals/zelda.pdf"
	);
	assert.equal(
		media.formatMediaEntry("assets/manuals/zelda.pdf", "Manual | PT-BR\nEspecial"),
		"assets/manuals/zelda.pdf | Manual PT-BR Especial"
	);
});

test("extractYouTubeId reconhece todos os formatos de URL do YouTube", () => {
	const id = "dQw4w9WgXcQ";
	assert.equal(media.extractYouTubeId(`https://www.youtube.com/watch?v=${id}`), id);
	assert.equal(media.extractYouTubeId(`https://youtu.be/${id}?t=42`), id);
	assert.equal(media.extractYouTubeId(`https://youtube.com/shorts/${id}`), id);
	assert.equal(media.extractYouTubeId(`https://www.youtube.com/embed/${id}`), id);
	assert.equal(media.extractYouTubeId(`https://www.youtube.com/live/${id}?feature=share`), id);
	assert.equal(media.extractYouTubeId("https://example.com/watch?v=dQw4w9WgXcQ"), null);
	assert.equal(media.extractYouTubeId("assets/gallery/game/clip.mp4"), null);

	assert.equal(
		media.getYouTubeThumbnailUrl(id),
		`https://i.ytimg.com/vi/${id}/hqdefault.jpg`
	);
	assert.equal(
		media.getYouTubeEmbedUrl(id),
		`https://www.youtube-nocookie.com/embed/${id}?rel=0`
	);
});

test("classifyManualEntry e classifyVideoEntry classificam corretamente locais e externos", () => {
	const localPdf = media.classifyManualEntry("assets/manuals/chrono.pdf | Livreto SNES");
	assert.equal(localPdf?.kind, "local-pdf");
	assert.equal(localPdf?.displayLabel, "Livreto SNES");
	assert.equal(localPdf?.fileName, "chrono.pdf");

	const localImg = media.classifyManualEntry("assets/manuals/controls-card.webp");
	assert.equal(localImg?.kind, "local-image");
	assert.equal(localImg?.displayLabel, "controls-card.webp");

	const extPdf = media.classifyManualEntry("https://cdn.example.com/manuals/ff7.pdf");
	assert.equal(extPdf?.kind, "external-pdf");

	const extWeb = media.classifyManualEntry("https://manual.example.com/hollow-knight");
	assert.equal(extWeb?.kind, "external-web");

	const localVid = media.classifyVideoEntry("assets/gallery/elden/malenia.mp4 | Sem dano");
	assert.equal(localVid?.kind, "local");
	assert.equal(localVid?.caption, "Sem dano");

	const ytVid = media.classifyVideoEntry(
		"https://youtu.be/dQw4w9WgXcQ | Trailer de lançamento"
	);
	assert.equal(ytVid?.kind, "youtube");
	assert.equal(ytVid?.youtubeId, "dQw4w9WgXcQ");
	assert.ok(ytVid?.thumbUrl?.includes("hqdefault.jpg"));
	assert.ok(ytVid?.embedUrl?.includes("youtube-nocookie.com"));

	const twitchVid = media.classifyVideoEntry("https://clips.twitch.tv/ExampleClip");
	assert.equal(twitchVid?.kind, "twitch");
});

test("frontmatterNormalizer preserva vírgulas em legendas e omite campos vazios", () => {
	const game = norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Chrono Trigger",
			manual: "assets/manuals/chrono.pdf | Manual Original, Edição SNES",
			screenshots: [
				"assets/gallery/chrono/lavos.png | Chefe final, 100%",
				"assets/gallery/chrono/camp.png",
			],
			videos: "https://youtu.be/dQw4w9WgXcQ | Trilha sonora, versão orquestrada",
		},
		{
			filePath: "Jogos/1990s/Chrono Trigger.md",
			fileName: "Chrono Trigger.md",
			mtime: 1000,
			ctime: 1000,
			coverUrl: null,
			heroUrl: null,
		}
	);

	assert.equal(game.manual, "assets/manuals/chrono.pdf | Manual Original, Edição SNES");
	assert.deepEqual(game.screenshots, [
		"assets/gallery/chrono/lavos.png | Chefe final, 100%",
		"assets/gallery/chrono/camp.png",
	]);
	assert.deepEqual(game.videos, [
		"https://youtu.be/dQw4w9WgXcQ | Trilha sonora, versão orquestrada",
	]);

	const fm = {};
	norm.applyEditableFieldsToFrontmatter(fm, {
		manual: "assets/manuals/chrono.pdf",
		screenshots: ["assets/gallery/chrono/a.png | Legenda"],
		videos: [],
	});
	assert.equal(fm.manual, "assets/manuals/chrono.pdf");
	assert.deepEqual(fm.screenshots, ["assets/gallery/chrono/a.png | Legenda"]);
	assert.equal("videos" in fm, false);

	// Limpando os campos deve removê-los do frontmatter
	norm.applyEditableFieldsToFrontmatter(fm, {
		manual: "",
		screenshots: [],
	});
	assert.equal("manual" in fm, false);
	assert.equal("screenshots" in fm, false);

	const md = norm.buildNewGameMarkdown({
		...norm.createEmptyEditableFields(),
		title: "Chrono Trigger",
		manual: "assets/manuals/chrono.pdf | Manual SNES",
		screenshots: ["assets/gallery/chrono/a.png | Foto 1"],
		videos: ["https://youtu.be/dQw4w9WgXcQ | Clipe"],
	});
	assert.ok(md.includes('manual: "assets/manuals/chrono.pdf | Manual SNES"'));
	assert.ok(md.includes("screenshots:"));
	assert.ok(md.includes("videos:"));
});

test("normalizeSettings aplica defaults e normaliza manualsFolder e galleryFolder", () => {
	const defaults = settingsHelpers.normalizeSettings({});
	assert.equal(defaults.manualsFolder, "assets/manuals");
	assert.equal(defaults.galleryFolder, "assets/gallery");

	const custom = settingsHelpers.normalizeSettings({
		manualsFolder: "/docs/manuais/",
		galleryFolder: "media/prints/",
	});
	assert.equal(custom.manualsFolder, "docs/manuais");
	assert.equal(custom.galleryFolder, "media/prints");
});
