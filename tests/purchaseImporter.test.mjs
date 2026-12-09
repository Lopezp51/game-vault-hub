import test from "node:test";
import assert from "node:assert/strict";
import { importTs } from "./_loader.mjs";

const importer = await importTs("src/data/purchaseImporter.ts");
const norm = await importTs("src/data/frontmatterNormalizer.ts");

function makeGame(overrides = {}) {
	return norm.normalizeFrontmatterToGame(
		{
			type: "jogo",
			title: "Sample",
			status: "Backlog",
			plataforma: ["PC", "Steam"],
			valor_pago: null,
			data_compra: "",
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

test("parsePurchaseDate e parsePurchaseAmount interpretam datas Steam PT-BR/EN e moedas BRL/USD", () => {
	assert.equal(importer.parsePurchaseDate("20 de jun. de 2026"), "2026-06-20");
	assert.equal(importer.parsePurchaseDate("9 jul. 2025"), "2025-07-09");
	assert.equal(importer.parsePurchaseDate("Dec 25, 2023"), "2023-12-25");
	assert.equal(importer.parsePurchaseDate("Comprado em: 14 de fev. às 19:20", 2025), "2025-02-14");
	assert.equal(importer.parsePurchaseDate("05/11/2024"), "2024-11-05");
	assert.equal(importer.parsePurchaseDate("2026-01-30"), "2026-01-30");

	assert.equal(importer.parsePurchaseAmount("R$ 24,90"), 24.9);
	assert.equal(importer.parsePurchaseAmount("R$ 1.299,00"), 1299);
	assert.equal(importer.parsePurchaseAmount("R$ 135,27 Crédito"), 135.27);
	assert.equal(importer.parsePurchaseAmount("$19.99"), 19.99);
	assert.equal(importer.parsePurchaseAmount("Gratuito"), null);
});

test("parsePurchaseJsonFiles combina histórico Steam + recibos, filtra reembolsos, presentes e mercado", () => {
	const history = JSON.stringify([
		{
			transid: "1001",
			date: "20 de jun. de 2026",
			items: ["Dead Space", "RoboCop: Rogue City"],
			type: "Compra",
			total: "R$ 38,89",
		},
		{
			transid: "1002",
			date: "10 de mai. de 2026",
			items: ["Hollow Knight"],
			type: "Compra",
			total: "R$ 23,49",
		},
		{
			transid: "1003",
			date: "02 de mai. de 2026",
			items: ["TaleSpire"],
			type: "Reembolso",
			total: "R$ 49,99",
		},
		{
			transid: "1004",
			date: "01 de mai. de 2026",
			items: ["TaleSpire"],
			type: "Compra",
			total: "R$ 49,99",
		},
		{
			transid: "1005",
			date: "15 de abr. de 2026",
			items: ["Presente enviado a Amigo", "Celeste"],
			type: "Compra",
			total: "R$ 14,99",
		},
		{
			transid: "1006",
			date: "10 de abr. de 2026",
			items: ["Mercado da Comunidade Steam"],
			type: "Transação do Mercado",
			total: "R$ 2,50",
		},
	]);

	const receipts = JSON.stringify([
		{
			transid: "1001",
			lines: [
				"Comprado em: 20 de jun. às 8:55",
				"Dead Space - R$ 24,90",
				"RoboCop: Rogue City - R$ 13,99",
				"Subtotal",
				"Total - R$ 38,89",
			],
		},
	]);

	const parsed = importer.parsePurchaseJsonFiles(history, receipts);
	assert.equal(parsed.formatDetected, "steam-combined");
	assert.equal(parsed.skippedMultiCartCount, 0);
	assert.equal(parsed.ignoredTransactionsCount, 4); // refund + refunded purchase + gift + market
	assert.deepEqual(
		parsed.entries.map((e) => ({ title: e.title, amount: e.amount, dateIso: e.dateIso })),
		[
			{ title: "Dead Space", amount: 24.9, dateIso: "2026-06-20" },
			{ title: "RoboCop: Rogue City", amount: 13.99, dateIso: "2026-06-20" },
			{ title: "Hollow Knight", amount: 23.49, dateIso: "2026-05-10" },
		]
	);
});

test("planPurchaseImport protege notas de console na Steam, remove sufixo - PC e respeita overwriteExisting", () => {
	const vaultGames = [
		makeGame({
			title: "Dead Space",
			plataforma: ["PS5"],
			valor_pago: null,
		}),
		makeGame({
			title: "Hollow Knight - PC",
			plataforma: ["PC", "Steam"],
			steam_appid: 367520,
			valor_pago: null,
			data_compra: "",
		}),
		makeGame({
			title: "Baldur's Gate 3",
			plataforma: ["PC", "Steam"],
			steam_appid: 1086940,
			valor_pago: 179.99,
			data_compra: "2023-12-25",
		}),
		makeGame({
			title: "Alan Wake 2",
			plataforma: ["PS5"],
			valor_pago: null,
			data_compra: "",
		}),
	];

	const entries = [
		{
			id: "steam-1",
			title: "Dead Space",
			dateIso: "2026-06-20",
			amount: 24.9,
			platform: "Steam",
			source: "steam-receipt",
		},
		{
			id: "steam-2",
			title: "Hollow Knight",
			dateIso: "2026-05-10",
			amount: 23.49,
			platform: "Steam",
			source: "steam-history",
		},
		{
			id: "steam-3",
			title: "Baldur's Gate 3",
			dateIso: "2023-12-25",
			amount: 199.99,
			platform: "Steam",
			source: "steam-history",
		},
		{
			id: "psn-1",
			title: "Alan Wake 2",
			dateIso: "2025-11-28",
			amount: 129.9,
			platform: "PS5",
			source: "generic-json",
		},
	];

	// Modo seguro padrão (overwriteExisting = false)
	const safePlan = importer.planPurchaseImport(vaultGames, entries, { overwriteExisting: false });
	// Dead Space PS5 NÃO pode receber preço da Steam -> vai para unmatched
	assert.deepEqual(
		safePlan.unmatched.map((u) => u.title),
		["Dead Space"]
	);
	// Hollow Knight - PC casa com Hollow Knight; Alan Wake 2 genérico PS5 casa com PS5
	assert.deepEqual(
		safePlan.exactMatches.map((m) => ({
			note: m.game.title,
			valor: m.patch.valorPago,
			data: m.patch.dataCompra,
		})),
		[
			{ note: "Hollow Knight - PC", valor: 23.49, data: "2026-05-10" },
			{ note: "Alan Wake 2", valor: 129.9, data: "2025-11-28" },
		]
	);
	// Baldur's Gate 3 já tinha valor_pago e data_compra -> contado em alreadyFilledCount
	assert.equal(safePlan.alreadyFilledCount, 1);

	// Modo sobrescrita (overwriteExisting = true) atualiza Baldur's Gate 3
	const overwritePlan = importer.planPurchaseImport(vaultGames, entries, {
		overwriteExisting: true,
	});
	const bg3 = overwritePlan.exactMatches.find((m) => m.game.title === "Baldur's Gate 3");
	assert.ok(bg3);
	assert.equal(bg3.patch.valorPago, 199.99);
});

test("parsePurchaseJsonFiles aceita lista JSON genérica (PSN, Nuuvem, Epic)", () => {
	const generic = JSON.stringify([
		{ title: "Alan Wake 2", valor_pago: 129.9, data_compra: "2025-11-28", plataforma: "PS5" },
		{ titulo: "Cyberpunk 2077", price: "R$ 99,90", date: "10/01/2025", store: "GOG" },
	]);
	const res = importer.parsePurchaseJsonFiles(generic);
	assert.equal(res.formatDetected, "generic-json");
	assert.equal(res.entries.length, 2);
	assert.equal(res.entries[0].amount, 129.9);
	assert.equal(res.entries[1].amount, 99.9);
	assert.equal(res.entries[1].dateIso, "2025-01-10");
	assert.equal(res.entries[1].platform, "GOG");
});
