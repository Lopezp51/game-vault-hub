import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const nb = await importTs("src/data/gameNotebook.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");

test("campo opcional caderno inicia false e só grava caderno: true quando ativado", () => {
	const gOff = norm.normalizeFrontmatterToGame(
		{ type: "jogo", title: "Sample" },
		{ filePath: "Jogos/Sample.md", fileName: "Sample.md", mtime: 1, ctime: 1, coverUrl: null, heroUrl: null }
	);
	assert.equal(gOff.caderno, false);

	const fm = {};
	norm.applyEditableFieldsToFrontmatter(fm, { caderno: true });
	assert.equal(fm.caderno, true);

	norm.applyEditableFieldsToFrontmatter(fm, { caderno: false });
	assert.equal("caderno" in fm, false);
});

test("extractDisplayBody omite ## Minhas Observações duplicado do YAML e preserva demais seções", () => {
	const dupNote = [
		"---",
		"type: jogo",
		"title: Contra",
		"observacoes: Jogo clássico difícil.",
		"---",
		"",
		"# Contra",
		"",
		"## Minhas Observações",
		"",
		"Jogo clássico difícil.",
	].join("\n");

	assert.equal(nb.extractDisplayBody(dupNote, "Jogo clássico difícil."), "");

	const richNote = `${dupNote}\n\n## Sobre\n\nSinopse longa vinda da RAWG...\n\n## Diário de Campanha\n\n- **2026-12-12** · 📍 Cheguei na fase 4\n`;
	const display = nb.extractDisplayBody(richNote, "Jogo clássico difícil.");
	assert.equal(display.includes("Minhas Observações"), false);
	assert.equal(display.includes("Sobre"), false);
	assert.equal(display.includes("Sinopse longa"), false);
	assert.ok(display.includes("## Diário de Campanha"));
	assert.ok(display.includes("Cheguei na fase 4"));

	// Também omite ## Sobre / ## About mesmo quando observacoes está vazio
	const aboutOnly = "---\ntype: jogo\n---\n\n# Metroid\n\n## Sobre\n\nBrave the hostile terrain.\n";
	assert.equal(nb.extractDisplayBody(aboutOnly, ""), "");
	const aboutEn = "---\ntype: jogo\n---\n\n# Metroid\n\n## About\n\nSynopsis.\n\n## Campaign Diary\n\n- Boss down\n";
	assert.equal(nb.extractDisplayBody(aboutEn, ""), "## Campaign Diary\n\n- Boss down");
});

test("appendDiaryEntryToMarkdown cria seção e anexa preservando seções seguintes", () => {
	const base = "---\ntype: jogo\ntitle: Elden Ring\n---\n\n# Elden Ring\n\n## Setup Técnico & Mods\n\n- Seamless Co-op\n";

	const first = nb.appendDiaryEntryToMarkdown(base, {
		date: "2026-12-10",
		tag: "checkpoint",
		text: "Cheguei em Leyndell",
	});
	assert.ok(first.includes("## Diário de Campanha"));
	assert.ok(first.includes("- **2026-12-10** · 📍 Cheguei em Leyndell"));

	const second = nb.appendDiaryEntryToMarkdown(first, {
		date: "2026-12-12",
		tag: "milestone",
		text: "Derrotei Morgott!",
	});
	assert.ok(second.includes("- **2026-12-10** · 📍 Cheguei em Leyndell"));
	assert.ok(second.includes("- **2026-12-12** · 🏆 Derrotei Morgott!"));

	const latest = nb.extractLatestDiaryEntry(second);
	assert.deepEqual(latest, {
		date: "2026-12-12",
		icon: "🏆",
		tagLabel: "Marco",
		text: "Derrotei Morgott!",
	});
});

test("insertTemplateSection é idempotente e não duplica seções existentes", () => {
	const base = "---\ntype: jogo\ntitle: Fallout 4\n---\n\n# Fallout 4\n";
	const r1 = nb.insertTemplateSection(base, "tech");
	assert.equal(r1.inserted, true);
	assert.ok(r1.content.includes("## Setup Técnico & Mods"));
	assert.ok(r1.content.includes("Mods essenciais"));

	const r2 = nb.insertTemplateSection(r1.content, "tech");
	assert.equal(r2.inserted, false);
	assert.equal(r2.content, r1.content);

	const r3 = nb.insertTemplateSection(r1.content, "runs");
	assert.equal(r3.inserted, true);
	assert.ok(r3.content.includes("## Múltiplas Zeradas"));
	assert.ok(r3.content.includes("| Run | Ano | Console | Build / Dificuldade | Horas |"));
	assert.equal(r3.content.includes("| Nota |"), false);
	assert.equal(r3.content.includes("| Notas |"), false);
});

test("buildInitialGameCanvasJson e appendCanvasLinkToMarkdown geram JSON válido e link idempotente", () => {
	const path = nb.resolveGameCanvasPath("Jogos/2020s/Baldur's Gate 3.md", "Baldur's Gate 3");
	assert.equal(path, "Jogos/2020s/Baldur's Gate 3 - Mapa.canvas");

	const json = JSON.parse(nb.buildInitialGameCanvasJson("Baldur's Gate 3"));
	assert.equal(Array.isArray(json.nodes), true);
	assert.equal(json.nodes.length, 1);

	const base = "---\ntype: jogo\n---\n\n# Baldur's Gate 3\n";
	const linked = nb.appendCanvasLinkToMarkdown(base, path, "Baldur's Gate 3");
	assert.ok(linked.includes(`[[${path}|Mapa / Canvas — Baldur's Gate 3]]`));
	// Não duplica se chamar de novo
	assert.equal(nb.appendCanvasLinkToMarkdown(linked, path, "Baldur's Gate 3"), linked);
});
