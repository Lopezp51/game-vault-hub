import type { GameEditableFields, GameRecord } from "../types/game";
import { bi, formatCurrency } from "../i18n";
import { isSteamEligibleNote, normalizeTitleForMatch } from "./steamSync";

export type PurchaseSourceKind = "steam-history" | "steam-receipt" | "generic-json";

export interface ParsedPurchaseEntry {
	id: string;
	title: string;
	dateIso: string;
	amount: number | null;
	platform?: string;
	source: PurchaseSourceKind;
	transId?: string;
}

export interface PurchaseParseSummary {
	entries: ParsedPurchaseEntry[];
	formatDetected: "steam-history" | "steam-receipts" | "steam-combined" | "generic-json" | "unknown";
	totalRawRecords: number;
	ignoredTransactionsCount: number;
	skippedMultiCartCount: number;
	skippedMultiCartIds: string[];
	warnings: string[];
}

export interface PurchaseImportCandidate {
	kind: "exact-match" | "review-match";
	entry: ParsedPurchaseEntry;
	game: GameRecord;
	patch: Partial<GameEditableFields>;
	changes: string[];
	confidence: number;
}

export interface PurchaseImportPlan {
	exactMatches: PurchaseImportCandidate[];
	reviewMatches: PurchaseImportCandidate[];
	alreadyFilledCount: number;
	unmatched: ParsedPurchaseEntry[];
	totalMatchedValue: number;
}

const MONTH_MAP: Record<string, number> = {
	jan: 1,
	janeiro: 1,
	january: 1,
	fev: 2,
	feb: 2,
	fevereiro: 2,
	february: 2,
	mar: 3,
	marco: 3,
	march: 3,
	abr: 4,
	apr: 4,
	abril: 4,
	april: 4,
	mai: 5,
	may: 5,
	maio: 5,
	jun: 6,
	junho: 6,
	june: 6,
	jul: 7,
	julho: 7,
	july: 7,
	ago: 8,
	aug: 8,
	agosto: 8,
	august: 8,
	set: 9,
	sep: 9,
	sept: 9,
	setembro: 9,
	september: 9,
	out: 10,
	oct: 10,
	outubro: 10,
	october: 10,
	nov: 11,
	novembro: 11,
	november: 11,
	dez: 12,
	dec: 12,
	dezembro: 12,
	december: 12,
};

function pad2(n: number): string {
	return String(n).padStart(2, "0");
}

function stripAccents(s: string): string {
	return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Parses ISO dates, BR dd/mm/yyyy, Steam PT-BR ("20 de jun. de 2026", "9 jul. 2025"),
 * and Steam EN ("Dec 25, 2023", "25 Dec, 2023") into strict YYYY-MM-DD.
 */
export function parsePurchaseDate(raw: unknown, fallbackYear?: number): string {
	if (raw === null || raw === undefined) return "";
	const str = String(raw).trim();
	if (!str) return "";

	// Direct ISO YYYY-MM-DD
	const isoMatch = str.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
	if (isoMatch) {
		return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
	}

	// DD/MM/YYYY
	const brSlash = str.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
	if (brSlash) {
		const d = Number(brSlash[1]);
		const m = Number(brSlash[2]);
		const y = Number(brSlash[3]);
		if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
			return `${y}-${pad2(m)}-${pad2(d)}`;
		}
	}

	const norm = stripAccents(str).toLowerCase().replace(/\./g, "").replace(/,/g, " ");

	// Pattern 1: "20 de jun de 2026" | "9 jul 2025" | "25/dez/2023" | "20 de jun as 8:55"
	const dayFirst = norm.match(
		/\b(\d{1,2})\s*(?:de\s+|\/|\s)+([a-z]{3,10})(?:\s*(?:de\s+|\/|\s)+(\d{4}))?/i
	);
	if (dayFirst) {
		const day = Number(dayFirst[1]);
		const month = MONTH_MAP[dayFirst[2].toLowerCase()];
		const year = dayFirst[3] ? Number(dayFirst[3]) : fallbackYear;
		if (month && year && day >= 1 && day <= 31 && year >= 1990 && year <= 2100) {
			return `${year}-${pad2(month)}-${pad2(day)}`;
		}
	}

	// Pattern 2: "dec 25 2023" (Steam EN)
	const monthFirst = norm.match(/\b([a-z]{3,10})\s+(\d{1,2})(?:\s+(\d{4}))?/i);
	if (monthFirst) {
		const month = MONTH_MAP[monthFirst[1].toLowerCase()];
		const day = Number(monthFirst[2]);
		const year = monthFirst[3] ? Number(monthFirst[3]) : fallbackYear;
		if (month && year && day >= 1 && day <= 31 && year >= 1990 && year <= 2100) {
			return `${year}-${pad2(month)}-${pad2(day)}`;
		}
	}

	return "";
}

/**
 * Parses currency strings like "R$ 24,90", "R$ 1.299,00", "$19.99", or plain numbers.
 */
export function parsePurchaseAmount(raw: unknown): number | null {
	if (raw === null || raw === undefined || raw === "") return null;
	if (typeof raw === "number") {
		return Number.isFinite(raw) && raw >= 0 ? Math.round(raw * 100) / 100 : null;
	}
	const str = String(raw).trim();
	if (!str || /^(gratuito|free|gr[aá]tis|—|-)$/i.test(str)) return null;

	const match = str.match(/(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})|\d+(?:[.,]\d{1,2})?)/);
	if (!match) return null;

	let token = match[1];
	const hasComma = token.includes(",");
	const hasDot = token.includes(".");

	if (hasComma && hasDot) {
		// Determine decimal separator by whichever appears last
		if (token.lastIndexOf(",") > token.lastIndexOf(".")) {
			token = token.replace(/\./g, "").replace(",", ".");
		} else {
			token = token.replace(/,/g, "");
		}
	} else if (hasComma) {
		// BRL decimal comma ("24,90") vs thousands ("1,000")
		const parts = token.split(",");
		if (parts.length === 2 && parts[1].length <= 2) {
			token = `${parts[0]}.${parts[1]}`;
		} else {
			token = token.replace(/,/g, "");
		}
	}

	const n = Number(token);
	if (!Number.isFinite(n) || n < 0) return null;
	return Math.round(n * 100) / 100;
}

interface RawSteamHistoryRow {
	transid?: string | number | null;
	date?: string;
	items?: string[];
	type?: string;
	total?: string;
}

interface RawSteamReceiptRow {
	transid?: string | number | null;
	lines?: string[];
	error?: string;
}

const NOISE_TYPE_REGEX = /reembolso|refund|mercado|market|compra no jogo|in-game|microtransa/i;
const NOISE_ITEM_REGEX =
	/mercado da comunidade|community market|vale-presente|cr[eé]dito p\/ carteira|presente digital|carteira steam|steam wallet|gift card|steam deck deposit/i;
const GIFT_ITEM_REGEX = /^(presente enviado a|gift sent to)\b/i;
const RECEIPT_SUMMARY_LINE_REGEX =
	/^(subtotal|total|desconto|discount|imposto|tax|carteira steam|steam wallet|visa|mastercard|pix|boacompra|paypal|amex|saldo)/i;

function isSteamHistoryArray(arr: unknown[]): arr is RawSteamHistoryRow[] {
	if (arr.length === 0) return false;
	const sample = arr.find((x) => x && typeof x === "object") as Record<string, unknown> | undefined;
	if (!sample) return false;
	return Array.isArray(sample.items) && ("total" in sample || "type" in sample || "transid" in sample);
}

function isSteamReceiptArray(arr: unknown[]): arr is RawSteamReceiptRow[] {
	if (arr.length === 0) return false;
	const sample = arr.find((x) => x && typeof x === "object") as Record<string, unknown> | undefined;
	if (!sample) return false;
	return Array.isArray(sample.lines) && "transid" in sample;
}

/**
 * Extracts per-item purchases from a Steam receipt's text lines ("Comprado em:" .. "Subtotal").
 */
export function parseSteamReceiptLines(
	lines: string[],
	transId: string,
	fallbackDateIso = ""
): ParsedPurchaseEntry[] {
	const cleaned = lines.map((l) => String(l ?? "").replace(/\s+/g, " ").trim()).filter(Boolean);
	if (cleaned.length === 0) return [];

	const fallbackYear = fallbackDateIso
		? Number(fallbackDateIso.slice(0, 4))
		: new Date().getFullYear();

	let dateIso = fallbackDateIso;
	let startIdx = 0;
	let endIdx = cleaned.length;

	for (let i = 0; i < cleaned.length; i++) {
		const line = cleaned[i];
		if (/^(comprado em|purchased):/i.test(line)) {
			const parsed = parsePurchaseDate(line, fallbackYear);
			if (parsed && !dateIso) dateIso = parsed;
			startIdx = i + 1;
		} else if (startIdx > 0 && /^(subtotal|total\b)/i.test(line)) {
			endIdx = i;
			break;
		}
	}

	const slice = cleaned.slice(startIdx, endIdx);
	const out: ParsedPurchaseEntry[] = [];
	const priceLineRegex = /^(.+?)\s+[-–—]\s+(?:R\$|\$|€|£)\s*([\d.,]+.*)$/i;

	for (let i = 0; i < slice.length; i++) {
		const line = slice[i];
		if (RECEIPT_SUMMARY_LINE_REGEX.test(line)) continue;
		const m = line.match(priceLineRegex);
		if (!m) continue;
		const title = m[1].trim();
		if (!title || RECEIPT_SUMMARY_LINE_REGEX.test(title) || NOISE_ITEM_REGEX.test(title)) {
			continue;
		}
		const amount = parsePurchaseAmount(m[2]);
		if (amount === null) continue;
		out.push({
			id: `receipt:${transId}:${i}`,
			title,
			dateIso,
			amount,
			platform: "Steam",
			source: "steam-receipt",
			transId,
		});
	}

	return out;
}

function parseGenericPurchaseArray(arr: unknown[]): ParsedPurchaseEntry[] {
	const entries: ParsedPurchaseEntry[] = [];
	for (let i = 0; i < arr.length; i++) {
		const raw = arr[i];
		if (!raw || typeof raw !== "object") continue;
		const obj = raw as Record<string, unknown>;
		const title = String(obj.title ?? obj.titulo ?? obj.name ?? obj.jogo ?? "").trim();
		if (!title) continue;

		const amount = parsePurchaseAmount(
			obj.valor_pago ?? obj.valorPago ?? obj.price ?? obj.valor ?? obj.amount ?? obj.total
		);
		const dateIso = parsePurchaseDate(
			obj.data_compra ?? obj.dataCompra ?? obj.date ?? obj.data ?? ""
		);
		const platformRaw = String(obj.plataforma ?? obj.platform ?? obj.store ?? "").trim();
		if (amount === null && !dateIso) continue;

		entries.push({
			id: `generic:${i}`,
			title,
			dateIso,
			amount,
			platform: platformRaw || undefined,
			source: "generic-json",
		});
	}
	return entries;
}

/**
 * Parses primary purchase JSON (Steam history, standalone Steam receipts, or generic JSON)
 * optionally enriched with a secondary steam_receipts.json for multi-game Steam carts.
 */
export function parsePurchaseJsonFiles(
	primaryJsonText: string,
	receiptsJsonText?: string
): PurchaseParseSummary {
	const warnings: string[] = [];
	let primaryData: unknown;
	try {
		primaryData = JSON.parse(primaryJsonText);
	} catch {
		throw new Error(
			bi(
				"Arquivo principal inválido: o conteúdo não é um JSON válido.",
				"Invalid primary file: content is not valid JSON."
			)
		);
	}

	const primaryArray = Array.isArray(primaryData)
		? primaryData
		: primaryData &&
			  typeof primaryData === "object" &&
			  Array.isArray((primaryData as Record<string, unknown>).purchases)
			? ((primaryData as Record<string, unknown>).purchases as unknown[])
			: null;

	if (!primaryArray) {
		throw new Error(
			bi(
				"JSON não reconhecido: envie um array de transações (steam_purchase_history.json, steam_receipts.json ou lista JSON genérica).",
				"Unrecognized JSON: upload a transaction array (steam_purchase_history.json, steam_receipts.json, or a generic JSON list)."
			)
		);
	}

	// Optional secondary receipts map by transid
	const receiptsByTransId = new Map<string, RawSteamReceiptRow>();
	if (receiptsJsonText && receiptsJsonText.trim()) {
		let secData: unknown;
		try {
			secData = JSON.parse(receiptsJsonText);
		} catch {
			throw new Error(
				bi(
					"Arquivo de recibos inválido: o conteúdo não é um JSON válido.",
					"Invalid receipts file: content is not valid JSON."
				)
			);
		}
		if (!Array.isArray(secData) || !isSteamReceiptArray(secData)) {
			throw new Error(
				bi(
					"Arquivo de recibos não reconhecido: esperado o formato steam_receipts.json ([{ transid, lines }]).",
					"Unrecognized receipts file: expected steam_receipts.json format ([{ transid, lines }])."
				)
			);
		}
		for (const row of secData) {
			if (row.transid !== null && row.transid !== undefined) {
				receiptsByTransId.set(String(row.transid), row);
			}
		}
	}

	// Case A: Primary file is steam_receipts.json uploaded standalone
	if (isSteamReceiptArray(primaryArray)) {
		const entries: ParsedPurchaseEntry[] = [];
		for (const row of primaryArray) {
			const tid = String(row.transid ?? "");
			if (row.error) {
				warnings.push(bi(`Recibo ${tid}: ${row.error}`, `Receipt ${tid}: ${row.error}`));
				continue;
			}
			entries.push(...parseSteamReceiptLines(row.lines ?? [], tid));
		}
		return {
			entries,
			formatDetected: "steam-receipts",
			totalRawRecords: primaryArray.length,
			ignoredTransactionsCount: 0,
			skippedMultiCartCount: 0,
			skippedMultiCartIds: [],
			warnings,
		};
	}

	// Case B: Primary file is steam_purchase_history.json (+ optional steam_receipts.json)
	if (isSteamHistoryArray(primaryArray)) {
		const refundedTitles = new Set<string>();
		for (const tx of primaryArray) {
			const typeL = String(tx.type ?? "").toLowerCase();
			if (/reembolso|refund/.test(typeL)) {
				for (const item of tx.items ?? []) {
					const norm = normalizeTitleForMatch(item);
					if (norm) refundedTitles.add(norm);
				}
			}
		}

		const entries: ParsedPurchaseEntry[] = [];
		let ignoredTransactionsCount = 0;
		const skippedMultiCartIds: string[] = [];

		for (let i = 0; i < primaryArray.length; i++) {
			const tx = primaryArray[i];
			const typeStr = String(tx.type ?? "");
			const items = (tx.items ?? []).map((x) => String(x ?? "").trim()).filter(Boolean);
			const joined = items.join(" ");

			if (
				items.length === 0 ||
				NOISE_TYPE_REGEX.test(typeStr) ||
				NOISE_ITEM_REGEX.test(joined) ||
				items.some((it) => GIFT_ITEM_REGEX.test(it))
			) {
				ignoredTransactionsCount++;
				continue;
			}

			const dateIso = parsePurchaseDate(tx.date ?? "");
			const transId = tx.transid !== null && tx.transid !== undefined ? String(tx.transid) : "";

			// Multi-item cart: itemize using steam_receipts.json when available
			if (items.length > 1) {
				const receipt = transId ? receiptsByTransId.get(transId) : undefined;
				if (receipt && Array.isArray(receipt.lines) && receipt.lines.length > 0) {
					const receiptEntries = parseSteamReceiptLines(receipt.lines, transId, dateIso).filter(
						(e) => !refundedTitles.has(normalizeTitleForMatch(e.title))
					);
					if (receiptEntries.length > 0) {
						entries.push(...receiptEntries);
						continue;
					}
				}
				if (transId) skippedMultiCartIds.push(transId);
				else skippedMultiCartIds.push(`row-${i}`);
				continue;
			}

			// Single-item purchase
			const title = items[0];
			if (refundedTitles.has(normalizeTitleForMatch(title))) {
				ignoredTransactionsCount++;
				continue;
			}
			const amount = parsePurchaseAmount(tx.total ?? "");
			if (amount === null && !dateIso) {
				ignoredTransactionsCount++;
				continue;
			}
			entries.push({
				id: `history:${transId || i}`,
				title,
				dateIso,
				amount,
				platform: "Steam",
				source: "steam-history",
				transId: transId || undefined,
			});
		}

		return {
			entries,
			formatDetected: receiptsByTransId.size > 0 ? "steam-combined" : "steam-history",
			totalRawRecords: primaryArray.length,
			ignoredTransactionsCount,
			skippedMultiCartCount: skippedMultiCartIds.length,
			skippedMultiCartIds,
			warnings,
		};
	}

	// Case C: Generic purchase JSON (PSN, Nuuvem, Epic, GOG, manual)
	const genericEntries = parseGenericPurchaseArray(primaryArray);
	return {
		entries: genericEntries,
		formatDetected: genericEntries.length > 0 ? "generic-json" : "unknown",
		totalRawRecords: primaryArray.length,
		ignoredTransactionsCount: Math.max(0, primaryArray.length - genericEntries.length),
		skippedMultiCartCount: 0,
		skippedMultiCartIds: [],
		warnings,
	};
}

function normalizeVaultTitleForPurchase(title: string): string {
	// Strip trailing "- PC", "(PC)", "(Steam)" suffixes used to separate multi-platform notes
	const stripped = title
		.replace(/\s*[-–—]\s*pc\s*$/i, "")
		.replace(/\s*\((pc|steam)\)\s*$/i, "")
		.trim();
	return normalizeTitleForMatch(stripped);
}

function computeTitleSimilarity(normA: string, normB: string): number {
	if (!normA || !normB) return 0;
	if (normA === normB) return 1;

	const tokensA = normA.split(/\s+/).filter(Boolean);
	const tokensB = normB.split(/\s+/).filter(Boolean);
	if (tokensA.length === 0 || tokensB.length === 0) return 0;

	const setA = new Set(tokensA);
	const setB = new Set(tokensB);
	let inter = 0;
	for (const t of setA) {
		if (setB.has(t)) inter++;
	}
	const union = new Set([...setA, ...setB]).size;
	const jaccard = union > 0 ? inter / union : 0;

	const shorter = normA.length <= normB.length ? normA : normB;
	const longer = normA.length <= normB.length ? normB : normA;
	let containment = 0;
	if (
		shorter.length >= 6 &&
		(longer.startsWith(`${shorter} `) || longer.endsWith(` ${shorter}`))
	) {
		containment = Math.min(0.92, shorter.length / longer.length + 0.25);
	}

	return Math.max(jaccard, containment);
}

function formatMoneyShort(val: number): string {
	return formatCurrency(val);
}

export function computePurchasePatch(
	game: Pick<GameRecord, "valorPago" | "dataCompra">,
	entry: ParsedPurchaseEntry,
	overwriteExisting = false
): { patch: Partial<GameEditableFields>; changes: string[]; hasChanges: boolean } {
	const patch: Partial<GameEditableFields> = {};
	const changes: string[] = [];

	const hasPrice = game.valorPago !== null && game.valorPago !== undefined;
	const hasDate = Boolean((game.dataCompra ?? "").trim());

	if (entry.amount !== null) {
		if (!hasPrice) {
			patch.valorPago = entry.amount;
			changes.push(`valor_pago: — → ${formatMoneyShort(entry.amount)}`);
		} else if (overwriteExisting && Math.abs((game.valorPago ?? 0) - entry.amount) >= 0.01) {
			patch.valorPago = entry.amount;
			changes.push(
				`valor_pago: ${formatMoneyShort(game.valorPago ?? 0)} → ${formatMoneyShort(entry.amount)}`
			);
		}
	}

	if (entry.dateIso) {
		if (!hasDate) {
			patch.dataCompra = entry.dateIso;
			changes.push(`data_compra: — → ${entry.dateIso}`);
		} else if (overwriteExisting && game.dataCompra.trim() !== entry.dateIso) {
			patch.dataCompra = entry.dateIso;
			changes.push(`data_compra: ${game.dataCompra.trim()} → ${entry.dateIso}`);
		}
	}

	return { patch, changes, hasChanges: changes.length > 0 };
}

/**
 * Matches parsed purchase entries against Vault notes safely (protecting console-only notes on Steam imports).
 */
export function planPurchaseImport(
	vaultGames: GameRecord[],
	entries: ParsedPurchaseEntry[],
	options?: { overwriteExisting?: boolean }
): PurchaseImportPlan {
	const overwriteExisting = options?.overwriteExisting === true;

	const indexed = vaultGames.map((game) => ({
		game,
		normTitle: normalizeVaultTitleForPurchase(game.title),
		hasSteamAppId: game.steamAppId !== null && game.steamAppId > 0,
		hasSteamTag: game.plataformas.some((p) => p.trim().toLowerCase() === "steam"),
		steamEligible: isSteamEligibleNote(game),
	}));

	const exactMatches: PurchaseImportCandidate[] = [];
	const reviewMatches: PurchaseImportCandidate[] = [];
	const unmatched: ParsedPurchaseEntry[] = [];
	const claimedFilePaths = new Set<string>();
	let alreadyFilledCount = 0;
	let totalMatchedValue = 0;

	const scorePreference = (
		item: (typeof indexed)[number],
		entry: ParsedPurchaseEntry
	): number => {
		let score = 0;
		if (entry.source !== "generic-json") {
			if (item.hasSteamAppId) score += 4;
			if (item.hasSteamTag) score += 2;
		} else if (entry.platform) {
			const target = entry.platform.toLowerCase();
			if (item.game.plataformas.some((p) => p.trim().toLowerCase() === target)) {
				score += 5;
			}
		}
		if (item.game.valorPago === null) score += 1;
		return score;
	};

	for (const entry of entries) {
		const normEntry = normalizeTitleForMatch(entry.title);
		if (!normEntry) continue;

		const isSteamPurchase = entry.source === "steam-history" || entry.source === "steam-receipt";
		const eligiblePool = indexed.filter(
			(it) => !claimedFilePaths.has(it.game.filePath) && (!isSteamPurchase || it.steamEligible)
		);

		// 1. Exact normalized title match
		const exactBucket = eligiblePool.filter((it) => it.normTitle === normEntry);
		if (exactBucket.length > 0) {
			exactBucket.sort((a, b) => scorePreference(b, entry) - scorePreference(a, entry));
			const best = exactBucket[0];
			claimedFilePaths.add(best.game.filePath);

			const res = computePurchasePatch(best.game, entry, overwriteExisting);
			if (res.hasChanges) {
				exactMatches.push({
					kind: "exact-match",
					entry,
					game: best.game,
					patch: res.patch,
					changes: res.changes,
					confidence: 1,
				});
				if (entry.amount !== null) totalMatchedValue += entry.amount;
			} else {
				alreadyFilledCount++;
			}
			continue;
		}

		// 2. Fuzzy similarity match for manual review
		let bestFuzzy: { item: (typeof indexed)[number]; score: number } | null = null;
		if (normEntry.length >= 5) {
			for (const item of eligiblePool) {
				if (!item.normTitle) continue;
				const score = computeTitleSimilarity(normEntry, item.normTitle);
				if (score >= 0.78 && (!bestFuzzy || score > bestFuzzy.score)) {
					bestFuzzy = { item, score };
				}
			}
		}

		if (bestFuzzy) {
			claimedFilePaths.add(bestFuzzy.item.game.filePath);
			const res = computePurchasePatch(bestFuzzy.item.game, entry, overwriteExisting);
			if (res.hasChanges) {
				reviewMatches.push({
					kind: "review-match",
					entry,
					game: bestFuzzy.item.game,
					patch: res.patch,
					changes: res.changes,
					confidence: Math.round(bestFuzzy.score * 100) / 100,
				});
				if (entry.amount !== null) totalMatchedValue += entry.amount;
			} else {
				alreadyFilledCount++;
			}
		} else {
			unmatched.push(entry);
		}
	}

	return {
		exactMatches,
		reviewMatches,
		alreadyFilledCount,
		unmatched,
		totalMatchedValue: Math.round(totalMatchedValue * 100) / 100,
	};
}

/**
 * Built-in Console snippets (matching docs/steam-purchase-history.md) for 1-click copy in Settings UI.
 */
export function getSteamHistorySnippetStep1(): string {
	const logLabel = bi("Carrinhos múltiplos", "Multi-game carts");
	return `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  while (true) {
    const btn = document.getElementById("load_more_button");
    const loading = document.getElementById("wallet_history_loading");
    if (!btn || btn.style.display === "none") break;
    if (loading && loading.style.display !== "none") { await sleep(600); continue; }
    btn.click();
    await sleep(1400);
  }
  const data = [...document.querySelectorAll("tr.wallet_table_row")].map((tr) => {
    const m = (tr.getAttribute("onclick") || "").match(/transid=(\\d+)/);
    return {
      transid: m ? m[1] : null,
      date: tr.querySelector(".wht_date")?.textContent.replace(/\\s+/g, " ").trim() || "",
      items: [...tr.querySelectorAll(".wht_items > div")].map((d) => d.textContent.replace(/\\s+/g, " ").trim()).filter(Boolean),
      type: tr.querySelector(".wht_type")?.textContent.replace(/\\s+/g, " ").trim() || "",
      total: tr.querySelector(".wht_total")?.textContent.replace(/\\s+/g, " ").trim() || ""
    };
  });
  const multiCartIds = data.filter((tx) => {
    const t = tx.type.toLowerCase(), j = tx.items.join(" ").toLowerCase();
    if (/reembolso|refund|mercado|market|compra no jogo|in-game/.test(t)) return false;
    if (/mercado da comunidade|community market|vale-presente|crédito p\\/ carteira|presente digital|steam wallet|gift card/.test(j)) return false;
    if (tx.items.some((i) => /^(presente enviado a|gift sent to)\\b/i.test(i))) return false;
    return tx.items.length > 1 && tx.transid;
  }).map((tx) => tx.transid);
  console.log("${logLabel} (" + multiCartIds.length + "):", JSON.stringify(multiCartIds));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = "steam_purchase_history.json";
  a.click();
})();`;
}

export function getSteamReceiptsSnippetStep2(): string {
	const placeholderComment = bi(
		"Cole aqui os IDs impressos no Passo 1",
		"Paste the IDs printed in Step 1 here"
	);
	const helpLang = bi("pt-br", "en");
	return `(async () => {
  const transIds = [ /* ${placeholderComment} */ ];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const parser = new DOMParser();
  const results = [];
  for (let i = 0; i < transIds.length; i++) {
    const transid = transIds[i];
    try {
      const res = await fetch("/${helpLang}/wizard/HelpWithTransaction?transid=" + transid, { credentials: "include" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const doc = parser.parseFromString(await res.text(), "text/html");
      const root = doc.querySelector("#wizard_contents") || doc.body;
      const lines = (root.innerText || root.textContent || "").split(/\\r?\\n/).map((l) => l.replace(/\\s+/g, " ").trim()).filter(Boolean);
      results.push({ transid, lines });
    } catch (err) {
      results.push({ transid, error: String(err), lines: [] });
    }
    if (i < transIds.length - 1) await sleep(1200);
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(results, null, 2)], { type: "application/json" }));
  a.download = "steam_receipts.json";
  a.click();
})();`;
}

export const STEAM_HISTORY_SNIPPET_STEP1 = getSteamHistorySnippetStep1();
export const STEAM_RECEIPTS_SNIPPET_STEP2 = getSteamReceiptsSnippetStep2();
