import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const i18n = await importTs("src/i18n/index.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");
const notebook = await importTs("src/data/gameNotebook.ts");
const wrapped = await importTs("src/data/annualWrapped.ts");
const lists = await importTs("src/data/curatedLists.ts");

function extractPlaceholders(str) {
	return Array.from(str.matchAll(/\{([a-zA-Z0-9_]+)\}/g), (m) => m[1]).sort();
}

test("dicionários pt-BR e en têm 100% de paridade de chaves, valores não-vazios e mesmos placeholders", () => {
	const ptKeys = Object.keys(i18n.ptBR).sort();
	const enKeys = Object.keys(i18n.en).sort();
	assert.deepEqual(enKeys, ptKeys);

	for (const key of ptKeys) {
		const ptVal = i18n.ptBR[key];
		const enVal = i18n.en[key];
		assert.ok(typeof ptVal === "string" && ptVal.trim().length > 0, `Empty pt-BR key: ${key}`);
		assert.ok(typeof enVal === "string" && enVal.trim().length > 0, `Empty en key: ${key}`);
		assert.deepEqual(
			extractPlaceholders(enVal),
			extractPlaceholders(ptVal),
			`Placeholder mismatch on key: ${key}`
		);
	}
});

test("resolveLocale e resolveCurrency seguem modo Auto e overrides manuais", () => {
	assert.equal(i18n.resolveLocale("auto", "pt"), "pt-BR");
	assert.equal(i18n.resolveLocale("auto", "pt-BR"), "pt-BR");
	assert.equal(i18n.resolveLocale("auto", "pt_BR"), "pt-BR");
	assert.equal(i18n.resolveLocale("auto", "en"), "en");
	assert.equal(i18n.resolveLocale("auto", "es"), "en");
	assert.equal(i18n.resolveLocale("pt-BR", "en"), "pt-BR");
	assert.equal(i18n.resolveLocale("en", "pt-BR"), "en");

	assert.equal(i18n.resolveCurrency("auto", "pt-BR"), "BRL");
	assert.equal(i18n.resolveCurrency("auto", "en"), "USD");
	assert.equal(i18n.resolveCurrency("EUR", "pt-BR"), "EUR");
	assert.equal(i18n.resolveCurrency("BRL", "en"), "BRL");
});

test("formatadores regionais e tradutores de domínio respeitam idioma e moeda", () => {
	assert.equal(i18n.formatCurrency(14.82, "BRL", "pt-BR"), "R$ 14,82");
	assert.equal(i18n.formatCurrency(14.82, "USD", "en"), "$14.82");
	assert.equal(i18n.formatCurrency(14.82, "EUR", "en"), "€14.82");
	assert.equal(i18n.formatCurrencyPerHour(2.5, "USD", "en"), "$2.50/h");

	assert.equal(i18n.getStatusLabel("Finalizado", "pt-BR"), "Finalizado");
	assert.equal(i18n.getStatusLabel("Finalizado", "en"), "Completed");
	assert.equal(i18n.getStatusLabel("Jogando", "en"), "Playing");
	assert.equal(i18n.getStatusLabel("Biblioteca", "en"), "Library");
	assert.equal(i18n.getStatusLabel("Dropado", "en"), "Dropped");
	assert.equal(i18n.getMediaLabel("Física", "en"), "Physical");
	assert.equal(i18n.getFamilyLabel("emulator", false, "en"), "Emulator & Retro");
	assert.equal(i18n.getSteamReviewLabel("Extremamente Positivas", "en"), "Overwhelmingly Positive");
	assert.equal(i18n.getSteamReviewLabel("Very Positive", "pt-BR"), "Muito Positivas");
});

test("frontmatterNormalizer lê status e mídia em inglês preservando valores canônicos", () => {
	const game = norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Hades",
			status: "Completed",
			midia_jogo: "Physical",
			plataforma: ["Switch"],
		},
		{
			filePath: "Jogos/2020s/Hades.md",
			fileName: "Hades.md",
			mtime: 1000,
			ctime: 1000,
			coverUrl: null,
			heroUrl: null,
		}
	);
	assert.equal(game.status, "Finalizado");
	assert.equal(game.midiaJogo, "Física");
	assert.equal(norm.normalizeBilingualStatus("Playing"), "Jogando");
	assert.equal(norm.normalizeBilingualStatus("Dropped"), "Dropado");
	assert.equal(norm.normalizeBilingualStatus("Library"), "Biblioteca");
});

test("geradores Markdown (Notebook, Wrapped, Curated Lists) suportam geração localizada em English", () => {
	// Notebook diary in English + cross-locale idempotency
	assert.equal(notebook.getDiaryTagDefs("en").checkpoint.label, "Where I left off");
	const mdEn = notebook.appendDiaryEntryToMarkdown(
		"---\ntype: jogo\n---\n\n# Elden Ring\n",
		{ tag: "checkpoint", text: "Reached Leyndell", date: "2026-05-10" },
		"en"
	);
	assert.ok(mdEn.includes("## Campaign Diary"));
	assert.ok(mdEn.includes("📍") && mdEn.includes("Reached Leyndell"));
	const latest = notebook.extractLatestDiaryEntry(mdEn, "en");
	assert.ok(latest && latest.text.includes("Reached Leyndell"));

	// Wrapped path & markdown in English
	assert.equal(wrapped.resolveWrappedNotePath(2026, "en"), "Retrospectives/Wrapped 2026.md");
	assert.equal(wrapped.resolveWrappedNotePath("all", "en"), "Retrospectives/Wrapped All Years.md");

	// Curated list templates in English
	const enPresets = lists.getCuratedListTemplates(2026, "en");
	assert.ok(enPresets.some((p) => p.title === "All-Time Top 10"));
	assert.ok(enPresets.some((p) => p.title === "GOTY 2026"));
});
