import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const typesMod = await importTs("src/types/game.ts");
const hist = await importTs("src/data/hubHistory.ts");

function makeSnap(overrides = {}) {
	return {
		activeTab: "showcase",
		filter: { ...typesMod.DEFAULT_FILTER_STATE, ...(overrides.filter ?? {}) },
		selectedListPath: null,
		activeDetailPath: null,
		detailInitialTab: "geral",
		...overrides,
		filter: {
			...typesMod.DEFAULT_FILTER_STATE,
			statuses: [],
			genres: [],
			...(overrides.filter ?? {}),
		},
	};
}

test("hubHistory navega entre aba, modal e filtro de franquia restaurando o modal ao voltar", () => {
	const s0 = makeSnap({ activeTab: "showcase" });
	let stack = hist.createHubHistory(s0);
	assert.equal(hist.canGoBack(stack), false);
	assert.equal(hist.canGoForward(stack), false);
	assert.equal(hist.stepHubHistoryBack(stack), null);

	// 1. Abre modal do Metroid a partir da Vitrine
	const s1 = makeSnap({
		activeTab: "showcase",
		activeDetailPath: "Jogos/2010s/Metroid Samus Returns.md",
	});
	stack = hist.pushHubHistory(stack, s1);

	// 2. Clica na franquia Metroid dentro do modal (fecha modal, vai para Library filtrada)
	const s2 = makeSnap({
		activeTab: "library",
		filter: { franquia: "Metroid" },
		activeDetailPath: null,
	});
	stack = hist.pushHubHistory(stack, s2);
	assert.equal(stack.entries.length, 3);
	assert.equal(hist.canGoBack(stack), true);
	assert.equal(hist.canGoForward(stack), false);

	// Volta 1x → restaura exatamente o modal do Metroid aberto!
	const back1 = hist.stepHubHistoryBack(stack);
	assert.ok(back1);
	stack = back1.stack;
	assert.equal(back1.snapshot.activeTab, "showcase");
	assert.equal(back1.snapshot.activeDetailPath, "Jogos/2010s/Metroid Samus Returns.md");
	assert.equal(back1.snapshot.filter.franquia, null);
	assert.equal(hist.canGoForward(stack), true);

	// Volta 2x → fecha modal e volta para Vitrine limpa
	const back2 = hist.stepHubHistoryBack(stack);
	assert.ok(back2);
	stack = back2.stack;
	assert.equal(back2.snapshot.activeDetailPath, null);
	assert.equal(hist.canGoBack(stack), false);

	// Na raiz (index 0), stepHubHistoryBack devolve null para o Obsidian assumir o Voltar nativo
	assert.equal(hist.stepHubHistoryBack(stack), null);

	// Avança 2x → volta para o filtro de franquia Metroid
	const fwd1 = hist.stepHubHistoryForward(stack);
	assert.ok(fwd1);
	const fwd2 = hist.stepHubHistoryForward(fwd1.stack);
	assert.ok(fwd2);
	assert.equal(fwd2.snapshot.activeTab, "library");
	assert.equal(fwd2.snapshot.filter.franquia, "Metroid");
	assert.equal(hist.canGoForward(fwd2.stack), false);
});

test("hubHistory ignora duplicatas consecutivas e agrupa digitação incremental na busca", () => {
	let stack = hist.createHubHistory(makeSnap({ activeTab: "library" }));

	// Duplicata idêntica não entra
	stack = hist.pushHubHistory(stack, makeSnap({ activeTab: "library" }));
	assert.equal(stack.entries.length, 1);

	// Digitação na busca: "" → "m" cria 1 entrada; "me" e "metroid" coalescem na mesma entrada
	stack = hist.pushHubHistory(stack, makeSnap({ activeTab: "library", filter: { search: "m" } }));
	stack = hist.pushHubHistory(stack, makeSnap({ activeTab: "library", filter: { search: "me" } }));
	stack = hist.pushHubHistory(stack, makeSnap({ activeTab: "library", filter: { search: "metroid" } }));
	assert.equal(stack.entries.length, 2);
	assert.equal(stack.entries[1].filter.search, "metroid");

	// Um único Voltar limpa a busca voltando ao estado anterior
	const back = hist.stepHubHistoryBack(stack);
	assert.ok(back);
	assert.equal(back.snapshot.filter.search, "");
});

test("hubHistory trunca ramo forward ao navegar após voltar, respeita limite máximo e clona arrays", () => {
	let stack = hist.createHubHistory(makeSnap({ activeTab: "showcase" }));
	const genres = ["RPG"];
	stack = hist.pushHubHistory(stack, makeSnap({ activeTab: "library", filter: { genres } }));
	// Mutar array original não pode corromper o snapshot salvo
	genres.push("Horror");
	assert.deepEqual(stack.entries[1].filter.genres, ["RPG"]);

	stack = hist.pushHubHistory(stack, makeSnap({ activeTab: "lists", selectedListPath: "Listas/Top 10.md" }));
	const back = hist.stepHubHistoryBack(stack);
	assert.ok(back);
	// Nova navegação descarta a cauda forward ("lists")
	stack = hist.pushHubHistory(back.stack, makeSnap({ activeTab: "library", filter: { family: "nintendo" } }));
	assert.equal(stack.entries.length, 3);
	assert.equal(hist.canGoForward(stack), false);
	assert.equal(stack.entries[2].filter.family, "nintendo");

	// Limite máximo de entradas
	let capped = hist.createHubHistory(makeSnap({ activeTab: "library", filter: { minRating: 1 } }));
	for (let r = 2; r <= 10; r += 1) {
		capped = hist.pushHubHistory(
			capped,
			makeSnap({ activeTab: "library", filter: { minRating: r } }),
			5
		);
	}
	assert.equal(capped.entries.length, 5);
	assert.equal(capped.index, 4);
	assert.equal(capped.entries[0].filter.minRating, 6);
	assert.equal(capped.entries[4].filter.minRating, 10);
});
