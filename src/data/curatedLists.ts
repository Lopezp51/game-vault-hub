import type { CuratedListDraft, CuratedListItem, CuratedListRecord, GameRecord } from "../types/game";
import { bi, getActiveLocale, type ResolvedLocale } from "../i18n";
import { getTodayIsoDate, sanitizeFileName } from "./frontmatterNormalizer";
import { normalizeGameLinkKey } from "./franchiseAndDlc";

export interface CuratedListTemplate {
	id: string;
	title: string;
	descricao: string;
	icone: string;
	ranked: boolean;
	destaque: boolean;
}

export const LIST_ICON_PRESETS: string[] = [
	"🏆",
	"⭐",
	"🔥",
	"🎮",
	"👑",
	"💎",
	"🕰️",
	"🤝",
	"🎯",
	"📚",
	"⚡",
	"❤️",
];

export function getCuratedListTemplates(
	currentYear = new Date().getFullYear(),
	locale: ResolvedLocale = getActiveLocale()
): CuratedListTemplate[] {
	return [
		{
			id: "top-all-time",
			title: bi("Top 10 da Vida", "All-Time Top 10", locale),
			descricao: bi(
				"Os jogos mais inesquecíveis que marcaram minha trajetória.",
				"The unforgettable games that defined my gaming journey.",
				locale
			),
			icone: "👑",
			ranked: true,
			destaque: true,
		},
		{
			id: "goty-year",
			title: `GOTY ${currentYear}`,
			descricao: bi(
				`Meu ranking pessoal de melhores experiências jogadas em ${currentYear}.`,
				`My personal ranking of the best experiences played in ${currentYear}.`,
				locale
			),
			icone: "🏆",
			ranked: true,
			destaque: true,
		},
		{
			id: "weekend-short",
			title: bi("Para Zerar num Fim de Semana", "Beat in a Weekend", locale),
			descricao: bi(
				"Jogos curtos e marcantes perfeitos para uma maratona rápida.",
				"Short, memorable games perfect for a quick weekend marathon.",
				locale
			),
			icone: "⚡",
			ranked: false,
			destaque: false,
		},
		{
			id: "coop-friends",
			title: bi("Co-op com Amigos", "Co-op with Friends", locale),
			descricao: bi(
				"Campanhas e jogos ideais para dividir tela ou jogar em grupo.",
				"Campaigns and games ideal for couch co-op or playing with friends.",
				locale
			),
			icone: "🤝",
			ranked: false,
			destaque: false,
		},
		{
			id: "childhood-classics",
			title: bi("Clássicos da Infância", "Childhood Classics", locale),
			descricao: bi(
				"Nostalgia pura: jogos que moldaram meu gosto desde cedo.",
				"Pure nostalgia: the games that shaped my taste early on.",
				locale
			),
			icone: "🕰️",
			ranked: false,
			destaque: false,
		},
	];
}

function yamlScalar(val: string | boolean): string {
	if (typeof val === "boolean") return val ? "true" : "false";
	const str = val.trim();
	if (!str) return '""';
	if (
		/[:#\[\]{}&*!|>'"%@`,?]/.test(str) ||
		/^(true|false|yes|no|null|~)$/i.test(str) ||
		/^\d+(\.\d+)?$/.test(str) ||
		str.includes("\n")
	) {
		return JSON.stringify(str);
	}
	return str;
}

function unquoteYamlString(raw: string): string {
	const trimmed = raw.trim();
	if (!trimmed) return "";
	if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
		try {
			return JSON.parse(trimmed);
		} catch {
			return trimmed.slice(1, -1);
		}
	}
	if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
		return trimmed.slice(1, -1).replace(/''/g, "'");
	}
	return trimmed;
}

export function cleanLinkTarget(raw: string): string {
	let s = raw.trim();
	const wiki = s.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
	if (wiki) s = wiki[1];
	const slash = s.lastIndexOf("/");
	if (slash >= 0) s = s.slice(slash + 1);
	return s.replace(/\.md$/i, "").trim();
}

export function getGameLinkStem(game: Pick<GameRecord, "fileName" | "title">): string {
	const stem = game.fileName.replace(/\.md$/i, "").trim();
	return stem || game.title.trim();
}

export function normalizeCuratedListItems(items: CuratedListItem[]): CuratedListItem[] {
	const seen = new Set<string>();
	const out: CuratedListItem[] = [];
	for (const item of items) {
		const target = cleanLinkTarget(item.linkTarget);
		if (!target) continue;
		const key = normalizeGameLinkKey(target);
		if (!key || seen.has(key)) continue;
		seen.add(key);
		out.push({
			linkTarget: target,
			note: (item.note ?? "").replace(/\r?\n/g, " ").trim(),
		});
	}
	return out;
}

/**
 * Serializes a curated list into a clean, Obsidian-native Markdown note (`type: lista`)
 * whose ordered `[[wikilinks]]` are both human-readable and indexed in the Graph View.
 */
export function buildCuratedListMarkdown(
	draft: CuratedListDraft,
	updatedAt = getTodayIsoDate(),
	locale: ResolvedLocale = getActiveLocale()
): string {
	const title = draft.title.trim() || bi("Nova Lista", "New List", locale);
	const descricao = draft.descricao.trim();
	const icone = (draft.icone || "🏆").trim();
	const items = normalizeCuratedListItems(draft.items);

	const lines: string[] = [
		"---",
		"type: lista",
		`title: ${yamlScalar(title)}`,
		`descricao: ${yamlScalar(descricao)}`,
		`ranked: ${yamlScalar(Boolean(draft.ranked))}`,
		`icone: ${yamlScalar(icone)}`,
		`destaque: ${yamlScalar(Boolean(draft.destaque))}`,
		`updated_at: ${yamlScalar(updatedAt)}`,
		"---",
		"",
		`# ${icone ? `${icone} ` : ""}${title}`,
	];

	if (descricao) {
		lines.push("");
		lines.push(descricao);
	}

	lines.push("");
	if (items.length === 0) {
		lines.push(
			bi(
				"<!-- Adicione jogos usando o Game Vault Hub ou como [[wikilinks]] abaixo -->",
				"<!-- Add games via Game Vault Hub or as [[wikilinks]] below -->",
				locale
			)
		);
	} else {
		items.forEach((item, idx) => {
			const prefix = draft.ranked ? `${idx + 1}. ` : "- ";
			const noteSuffix = item.note ? ` — ${item.note}` : "";
			lines.push(`${prefix}[[${item.linkTarget}]]${noteSuffix}`);
		});
	}
	lines.push("");

	return lines.join("\n");
}

export interface ParsedCuratedListMeta {
	filePath: string;
	fileName: string;
	mtime: number;
	frontmatter?: Record<string, unknown>;
}

/**
 * Parses a `type: lista` Markdown note back into a `CuratedListRecord`.
 * Supports both ordered (`1. [[Game]] — note`) and bullet (`- [[Game]] — note`) syntax,
 * and falls back gracefully if edited manually in Obsidian.
 */
export function parseCuratedListMarkdown(
	content: string,
	meta: ParsedCuratedListMeta,
	locale: ResolvedLocale = getActiveLocale()
): CuratedListRecord | null {
	const rawText = content.replace(/^\uFEFF/, "");
	let body = rawText;
	const parsedFm: Record<string, string> = {};

	const fmMatch = rawText.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
	if (fmMatch) {
		body = rawText.slice(fmMatch[0].length);
		for (const line of fmMatch[1].split(/\r?\n/)) {
			const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
			if (kv) {
				parsedFm[kv[1].toLowerCase()] = unquoteYamlString(kv[2]);
			}
		}
	}

	const fm = meta.frontmatter ?? {};
	const typeVal = (
		typeof fm.type === "string" ? fm.type : parsedFm.type || ""
	)
		.trim()
		.toLowerCase();

	if (typeVal && typeVal !== "lista") {
		return null;
	}

	const fallbackTitle =
		meta.fileName.replace(/\.md$/i, "").trim() || bi("Lista sem título", "Untitled List", locale);
	const title =
		(typeof fm.title === "string" && fm.title.trim()) ||
		parsedFm.title ||
		fallbackTitle;
	const descricao =
		typeof fm.descricao === "string"
			? fm.descricao.trim()
			: parsedFm.descricao || "";
	const ranked =
		typeof fm.ranked === "boolean"
			? fm.ranked
			: /^(true|yes|1)$/i.test(parsedFm.ranked || "");
	const icone =
		(typeof fm.icone === "string" && fm.icone.trim()) ||
		parsedFm.icone ||
		(ranked ? "🏆" : "📚");
	const destaque =
		typeof fm.destaque === "boolean"
			? fm.destaque
			: /^(true|yes|1)$/i.test(parsedFm.destaque || "");
	const updatedAt =
		(typeof fm.updated_at === "string" && fm.updated_at.trim()) ||
		parsedFm.updated_at ||
		"";

	const items: CuratedListItem[] = [];
	const seen = new Set<string>();

	for (const line of body.split(/\r?\n/)) {
		const trimmed = line.trim();
		if (!trimmed) continue;
		// Match list items: "1. [[Game]] — note" or "- [[Game]] - note" or "* [[Game]]"
		const itemMatch = trimmed.match(
			/^(?:[-*+]|\d+[.)])\s+\[\[([^\]|]+)(?:\|[^\]]+)?\]\](?:\s*(?:—|–|-|:)\s*(.*))?$/
		);
		if (!itemMatch) continue;
		const target = cleanLinkTarget(itemMatch[1]);
		if (!target) continue;
		const key = normalizeGameLinkKey(target);
		if (!key || seen.has(key)) continue;
		seen.add(key);
		items.push({
			linkTarget: target,
			note: (itemMatch[2] ?? "").trim(),
		});
	}

	return {
		filePath: meta.filePath,
		fileName: meta.fileName,
		title,
		descricao,
		ranked,
		icone,
		destaque,
		updatedAt,
		items,
		mtime: meta.mtime,
	};
}

export interface ResolvedCuratedListEntry {
	index: number;
	item: CuratedListItem;
	game: GameRecord | null;
}

export function resolveCuratedListEntries(
	items: CuratedListItem[],
	allGames: GameRecord[]
): ResolvedCuratedListEntry[] {
	const byStem = new Map<string, GameRecord>();
	const byTitle = new Map<string, GameRecord>();

	for (const g of allGames) {
		const stemKey = normalizeGameLinkKey(g.fileName);
		if (stemKey && !byStem.has(stemKey)) byStem.set(stemKey, g);
		const titleKey = normalizeGameLinkKey(g.title);
		if (titleKey && !byTitle.has(titleKey)) byTitle.set(titleKey, g);
	}

	return items.map((item, index) => {
		const key = normalizeGameLinkKey(item.linkTarget);
		const game = byStem.get(key) ?? byTitle.get(key) ?? null;
		return { index, item, game };
	});
}

export interface CuratedListStats {
	totalItems: number;
	resolvedCount: number;
	finishedCount: number;
	completionPercent: number;
	totalHours: number;
	averageRating: number | null;
	mosaicCovers: string[];
	backdropUrl: string | null;
}

export function computeCuratedListStats(
	entries: ResolvedCuratedListEntry[]
): CuratedListStats {
	let resolvedCount = 0;
	let finishedCount = 0;
	let totalHours = 0;
	let ratingSum = 0;
	let ratedCount = 0;
	const mosaicCovers: string[] = [];
	let backdropUrl: string | null = null;

	for (const entry of entries) {
		const g = entry.game;
		if (!g) continue;
		resolvedCount++;
		if (g.status.toLowerCase() === "finalizado") finishedCount++;
		totalHours += g.tempoJogadoHoras || 0;
		if (g.nota !== null) {
			ratingSum += g.nota;
			ratedCount++;
		}
		if (g.coverUrl && mosaicCovers.length < 4) {
			mosaicCovers.push(g.coverUrl);
		}
		if (!backdropUrl && (g.heroUrl || g.coverUrl)) {
			backdropUrl = g.heroUrl || g.coverUrl;
		}
	}

	const totalItems = entries.length;
	const completionPercent =
		resolvedCount > 0 ? Math.round((finishedCount / resolvedCount) * 100) : 0;

	return {
		totalItems,
		resolvedCount,
		finishedCount,
		completionPercent,
		totalHours: Math.round(totalHours * 10) / 10,
		averageRating: ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 10) / 10 : null,
		mosaicCovers,
		backdropUrl,
	};
}

export function toggleGameInCollectionArray(
	current: string[],
	listTitle: string,
	include: boolean
): string[] {
	const cleanTarget = listTitle.trim();
	if (!cleanTarget) return [...current];
	const targetLow = cleanTarget.toLowerCase();
	const filtered = current.filter((c) => c.trim().toLowerCase() !== targetLow);
	if (include) {
		return [...filtered, cleanTarget];
	}
	return filtered;
}

export interface CollectionSyncUpdate {
	filePath: string;
	colecoes: string[];
}

/**
 * Computes the minimal set of game note `colecoes` updates needed when a list is saved.
 * Pure reordering or editing per-item notes produces ZERO game note updates (`[]`).
 */
export function computeCollectionSyncDiff(
	previousTitle: string | null,
	nextTitle: string,
	previousItems: CuratedListItem[],
	nextItems: CuratedListItem[],
	allGames: GameRecord[]
): CollectionSyncUpdate[] {
	const prevEntries = resolveCuratedListEntries(previousItems, allGames);
	const nextEntries = resolveCuratedListEntries(nextItems, allGames);

	const prevPaths = new Set<string>();
	for (const e of prevEntries) {
		if (e.game) prevPaths.add(e.game.filePath);
	}
	const nextPaths = new Set<string>();
	for (const e of nextEntries) {
		if (e.game) nextPaths.add(e.game.filePath);
	}

	const cleanPrevTitle = (previousTitle ?? "").trim();
	const cleanNextTitle = nextTitle.trim();
	const renamed =
		cleanPrevTitle.length > 0 &&
		cleanNextTitle.length > 0 &&
		cleanPrevTitle.toLowerCase() !== cleanNextTitle.toLowerCase();

	const byPath = new Map<string, GameRecord>();
	for (const g of allGames) byPath.set(g.filePath, g);

	const affectedPaths = new Set<string>([...prevPaths, ...nextPaths]);
	const updates: CollectionSyncUpdate[] = [];

	for (const fp of affectedPaths) {
		const game = byPath.get(fp);
		if (!game) continue;

		const wasIn = prevPaths.has(fp);
		const isIn = nextPaths.has(fp);

		let nextColecoes = [...game.colecoes];
		if (renamed && cleanPrevTitle) {
			nextColecoes = toggleGameInCollectionArray(nextColecoes, cleanPrevTitle, false);
		}
		if (isIn && cleanNextTitle) {
			nextColecoes = toggleGameInCollectionArray(nextColecoes, cleanNextTitle, true);
		} else if (wasIn && !isIn) {
			const toRemove = cleanPrevTitle || cleanNextTitle;
			if (toRemove) {
				nextColecoes = toggleGameInCollectionArray(nextColecoes, toRemove, false);
			}
		}

		const same =
			nextColecoes.length === game.colecoes.length &&
			nextColecoes.every((v, i) => v === game.colecoes[i]);
		if (!same) {
			updates.push({ filePath: fp, colecoes: nextColecoes });
		}
	}

	return updates;
}

export function reorderListItems<T>(items: T[], fromIndex: number, toIndex: number): T[] {
	if (
		fromIndex === toIndex ||
		fromIndex < 0 ||
		toIndex < 0 ||
		fromIndex >= items.length ||
		toIndex >= items.length
	) {
		return [...items];
	}
	const next = [...items];
	const [moved] = next.splice(fromIndex, 1);
	next.splice(toIndex, 0, moved);
	return next;
}

export function resolveCuratedListFilePath(
	listsFolder: string,
	title: string,
	locale: ResolvedLocale = getActiveLocale()
): string {
	const folder = listsFolder.trim().replace(/^\/+|\/+$/g, "") || "Listas";
	const safeName = sanitizeFileName(title || bi("Nova Lista", "New List", locale));
	return `${folder}/${safeName}.md`;
}

export function isGameInCuratedList(
	list: Pick<CuratedListRecord, "items">,
	game: Pick<GameRecord, "fileName" | "title">
): boolean {
	const stemKey = normalizeGameLinkKey(game.fileName);
	const titleKey = normalizeGameLinkKey(game.title);
	return list.items.some((item) => {
		const key = normalizeGameLinkKey(item.linkTarget);
		return (stemKey.length > 0 && key === stemKey) || (titleKey.length > 0 && key === titleKey);
	});
}
