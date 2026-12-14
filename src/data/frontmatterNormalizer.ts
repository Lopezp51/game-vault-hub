import type {
	GameEditableFields,
	GameEntryType,
	GameRecord,
	GameVaultSettings,
} from "../types/game";
import { getFamiliesForPlatforms, getFamilyDef, normalizePlatformName } from "./consoles";

export const UNKNOWN_DECADE = "Sem Data";

export function parseDateString(value: unknown): string {
	if (value === null || value === undefined) return "";
	if (value instanceof Date && !Number.isNaN(value.getTime())) {
		const y = value.getUTCFullYear();
		const m = String(value.getUTCMonth() + 1).padStart(2, "0");
		const d = String(value.getUTCDate()).padStart(2, "0");
		return `${y}-${m}-${d}`;
	}
	const str = String(value).trim();
	if (!str || str === '""' || str === "''") return "";
	return str;
}

export function extractReleaseYear(dateStr: string): number | null {
	if (!dateStr) return null;
	const match = dateStr.match(/\b(19\d{2}|20\d{2}|21\d{2})\b/);
	if (!match) return null;
	const year = Number(match[1]);
	return Number.isFinite(year) ? year : null;
}

export function computeDecade(dateStr: string): string {
	const year = extractReleaseYear(dateStr);
	if (year === null) return UNKNOWN_DECADE;
	const decadeStart = Math.floor(year / 10) * 10;
	return `${decadeStart}s`;
}

export function parseStringArray(value: unknown): string[] {
	if (value === null || value === undefined) return [];
	if (Array.isArray(value)) {
		const out: string[] = [];
		const seen = new Set<string>();
		for (const item of value) {
			const s = String(item ?? "").trim();
			if (s && !seen.has(s)) {
				seen.add(s);
				out.push(s);
			}
		}
		return out;
	}
	const str = String(value).trim();
	if (!str) return [];
	if (str.includes(",")) {
		return parseStringArray(str.split(","));
	}
	return [str];
}

export function parseMediaEntryList(value: unknown): string[] {
	if (value === null || value === undefined) return [];
	if (Array.isArray(value)) {
		const out: string[] = [];
		const seen = new Set<string>();
		for (const item of value) {
			const s = String(item ?? "").trim();
			if (s && !seen.has(s)) {
				seen.add(s);
				out.push(s);
			}
		}
		return out;
	}
	const str = String(value).trim();
	return str ? [str] : [];
}

export function parsePlatformsArray(value: unknown): string[] {
	const rawList = parseStringArray(value);
	const out: string[] = [];
	const seen = new Set<string>();
	for (const item of rawList) {
		const normalized = normalizePlatformName(item);
		if (normalized && !seen.has(normalized)) {
			seen.add(normalized);
			out.push(normalized);
		}
	}
	return out;
}

export function parseNullableNumber(value: unknown): number | null {
	if (value === null || value === undefined || value === "") return null;
	if (typeof value === "number") return Number.isFinite(value) ? value : null;
	const cleaned = String(value).trim().replace(",", ".");
	if (!cleaned) return null;
	const n = Number(cleaned);
	return Number.isFinite(n) ? n : null;
}

export function parseNumberOrZero(value: unknown): number {
	const n = parseNullableNumber(value);
	return n ?? 0;
}

export function parseBoolean(value: unknown): boolean {
	if (typeof value === "boolean") return value;
	if (typeof value === "number") return value !== 0;
	if (typeof value === "string") {
		const low = value.trim().toLowerCase();
		return low === "true" || low === "sim" || low === "yes" || low === "1";
	}
	return false;
}

export function parseEntryType(value: unknown): GameEntryType {
	const clean = parseCleanString(value)
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
	if (clean === "dlc") return "dlc";
	if (clean === "expansao" || clean === "expansion") return "expansao";
	if (clean === "episodio" || clean === "episode" || clean === "capitulo") return "episodio";
	return "";
}

export function parseCleanString(value: unknown): string {
	if (value === null || value === undefined) return "";
	return String(value).trim();
}

export interface FileMetaInput {
	filePath: string;
	fileName: string;
	mtime: number;
	ctime: number;
	coverUrl: string | null;
	heroUrl: string | null;
}

const BILINGUAL_STATUS_ALIASES: Record<string, string> = {
	playing: "Jogando",
	completed: "Finalizado",
	finished: "Finalizado",
	beaten: "Finalizado",
	backlog: "Backlog",
	library: "Biblioteca",
	"live service": "Live Service",
	replaying: "Rejogando",
	replay: "Rejogar",
	"childhood | incomplete": "Infância| Incompleto",
	"childhood| incomplete": "Infância| Incompleto",
	"infância | incompleto": "Infância| Incompleto",
	dropped: "Dropado",
	wishlist: "Wishlist",
};

export function normalizeBilingualStatus(raw: unknown): string {
	const cleaned = parseCleanString(raw);
	if (!cleaned) return "";
	return BILINGUAL_STATUS_ALIASES[cleaned.toLowerCase()] ?? cleaned;
}

export function normalizeBilingualMedia(raw: unknown): string {
	const cleaned = parseCleanString(raw);
	if (!cleaned) return "";
	const lower = cleaned.toLowerCase();
	if (lower === "physical" || lower === "fisica") return "Física";
	if (lower === "digital") return "Digital";
	return cleaned;
}

export function normalizeFrontmatterToGame(
	fm: Record<string, unknown>,
	meta: FileMetaInput
): GameRecord {
	const title = parseCleanString(fm.title) || meta.fileName.replace(/\.md$/i, "");
	const dataLancamento = parseDateString(fm["data_lançamento"] ?? fm["data_lancamento"]);
	const dataFim = parseDateString(fm.data_fim);
	const plataformas = parsePlatformsArray(fm.plataforma ?? fm.plataformas);
	const consoleFamilies = getFamiliesForPlatforms(plataformas);
	const releaseYear = extractReleaseYear(dataLancamento);
	const decade = computeDecade(dataLancamento);
	const finishedYear = extractReleaseYear(dataFim);

	return {
		filePath: meta.filePath,
		fileName: meta.fileName,
		mtime: meta.mtime,
		ctime: meta.ctime,
		type: parseCleanString(fm.type) || "jogo",
		title,
		franquia: parseCleanString(fm.franquia),
		tipoEntrada: parseEntryType(fm.tipo_entrada),
		jogoBase: parseCleanString(fm.jogo_base),
		generos: parseStringArray(fm.generos),
		modo: parseCleanString(fm.modo),
		status: normalizeBilingualStatus(fm.status),
		nota: parseNullableNumber(fm.nota),
		metacritic: parseNullableNumber(fm.metacritic),
		tempoEstimadoHoras: parseNullableNumber(fm.tempo_estimado_horas),
		tempoEstimadoRapido: parseNullableNumber(fm.tempo_estimado_rapido),
		tempoEstimado100: parseNullableNumber(fm.tempo_estimado_100),
		rawgId: parseNullableNumber(fm.rawg_id),
		rawgSlug: parseCleanString(fm.rawg_slug),
		rawgRating: parseNullableNumber(fm.rawg_rating),
		rawgRatingsCount: parseNullableNumber(fm.rawg_ratings_count),
		igdbId: parseNullableNumber(fm.igdb_id),
		igdbSlug: parseCleanString(fm.igdb_slug),
		steamAppId: parseNullableNumber(fm.steam_appid),
		steamReviewPercent: parseNullableNumber(fm.steam_review_percent),
		steamReviewDesc: parseCleanString(fm.steam_review_desc),
		steamReviewCount: parseNullableNumber(fm.steam_review_count),
		steamAchievementsUnlocked: parseNullableNumber(fm.steam_conquistas_desbloqueadas),
		steamAchievementsTotal: parseNullableNumber(fm.steam_conquistas_total),
		steamPlaytime2WeeksHours: parseNullableNumber(fm.steam_horas_14d),
		dataLancamento,
		releaseYear,
		decade,
		finishedYear,
		dev: parseStringArray(fm.dev),
		pub: parseStringArray(fm.pub),
		tempoJogadoHoras: parseNumberOrZero(fm.tempo_jogado_horas),
		dataInicio: parseDateString(fm.data_inicio),
		dataFim,
		dataCompra: parseDateString(fm.data_compra),
		tags: parseStringArray(fm.tags),
		colecoes: parseStringArray(fm.colecoes),
		plataformas,
		consoleFamilies,
		favorito: parseBoolean(fm.favorito),
		platinado: parseBoolean(fm.platinado),
		caderno: parseBoolean(fm.caderno),
		ultimaSessao: parseDateString(fm.ultima_sessao),
		observacoes: parseCleanString(fm.observacoes),
		valorJogo: parseNullableNumber(fm.valor_jogo),
		valorPago: parseNullableNumber(fm.valor_pago),
		vezesQueZerei: Math.max(0, Math.round(parseNumberOrZero(fm.vezes_que_zerei))),
		midiaJogo: normalizeBilingualMedia(fm.midia_jogo),
		cover: parseCleanString(fm.cover),
		coverUrl: meta.coverUrl,
		hero: parseCleanString(fm.hero),
		heroUrl: meta.heroUrl,
		manual: parseCleanString(fm.manual),
		screenshots: parseMediaEntryList(fm.screenshots),
		videos: parseMediaEntryList(fm.videos),
	};
}

export function applyEditableFieldsToFrontmatter(
	fm: Record<string, unknown>,
	fields: Partial<GameEditableFields>
): void {
	if (!fm.type) fm.type = "jogo";

	if (fields.title !== undefined) fm.title = fields.title.trim();
	if (fields.franquia !== undefined) fm.franquia = fields.franquia.trim();
	if (fields.tipoEntrada !== undefined) {
		const te = parseEntryType(fields.tipoEntrada);
		if (te) fm.tipo_entrada = te;
		else delete fm.tipo_entrada;
	}
	if (fields.jogoBase !== undefined) {
		const jb = fields.jogoBase.trim();
		if (jb) fm.jogo_base = jb;
		else delete fm.jogo_base;
	}
	if (fields.generos !== undefined) fm.generos = fields.generos;
	if (fields.modo !== undefined) fm.modo = fields.modo.trim();
	if (fields.status !== undefined) fm.status = fields.status.trim();
	if (fields.nota !== undefined) fm.nota = fields.nota === null ? "" : fields.nota;
	if (fields.metacritic !== undefined) {
		if (fields.metacritic === null) delete fm.metacritic;
		else fm.metacritic = Math.round(fields.metacritic);
	}
	if (fields.tempoEstimadoHoras !== undefined) {
		if (fields.tempoEstimadoHoras === null || fields.tempoEstimadoHoras <= 0) {
			delete fm.tempo_estimado_horas;
		} else {
			fm.tempo_estimado_horas = Math.round(fields.tempoEstimadoHoras * 10) / 10;
		}
	}
	if (fields.tempoEstimadoRapido !== undefined) {
		if (fields.tempoEstimadoRapido === null || fields.tempoEstimadoRapido <= 0) {
			delete fm.tempo_estimado_rapido;
		} else {
			fm.tempo_estimado_rapido = Math.round(fields.tempoEstimadoRapido * 10) / 10;
		}
	}
	if (fields.tempoEstimado100 !== undefined) {
		if (fields.tempoEstimado100 === null || fields.tempoEstimado100 <= 0) {
			delete fm.tempo_estimado_100;
		} else {
			fm.tempo_estimado_100 = Math.round(fields.tempoEstimado100 * 10) / 10;
		}
	}
	if (fields.igdbId !== undefined) {
		if (fields.igdbId === null || fields.igdbId <= 0) delete fm.igdb_id;
		else fm.igdb_id = Math.round(fields.igdbId);
	}
	if (fields.igdbSlug !== undefined) {
		const slug = fields.igdbSlug.trim();
		if (slug) fm.igdb_slug = slug;
		else delete fm.igdb_slug;
	}
	if (fields.rawgId !== undefined) {
		if (fields.rawgId === null) delete fm.rawg_id;
		else fm.rawg_id = Math.round(fields.rawgId);
	}
	if (fields.rawgSlug !== undefined) {
		const slug = fields.rawgSlug.trim();
		if (slug) fm.rawg_slug = slug;
		else delete fm.rawg_slug;
	}
	if (fields.rawgRating !== undefined) {
		if (fields.rawgRating === null) delete fm.rawg_rating;
		else fm.rawg_rating = Math.round(fields.rawgRating * 100) / 100;
	}
	if (fields.rawgRatingsCount !== undefined) {
		if (fields.rawgRatingsCount === null) delete fm.rawg_ratings_count;
		else fm.rawg_ratings_count = Math.round(fields.rawgRatingsCount);
	}
	if (fields.steamAppId !== undefined) {
		if (fields.steamAppId === null || fields.steamAppId <= 0) delete fm.steam_appid;
		else fm.steam_appid = Math.round(fields.steamAppId);
	}
	if (fields.steamReviewPercent !== undefined) {
		if (fields.steamReviewPercent === null) delete fm.steam_review_percent;
		else fm.steam_review_percent = Math.max(0, Math.min(100, Math.round(fields.steamReviewPercent)));
	}
	if (fields.steamReviewDesc !== undefined) {
		const desc = fields.steamReviewDesc.trim();
		if (desc) fm.steam_review_desc = desc;
		else delete fm.steam_review_desc;
	}
	if (fields.steamReviewCount !== undefined) {
		if (fields.steamReviewCount === null || fields.steamReviewCount <= 0) delete fm.steam_review_count;
		else fm.steam_review_count = Math.round(fields.steamReviewCount);
	}
	if (fields.steamAchievementsUnlocked !== undefined) {
		if (fields.steamAchievementsUnlocked === null || fields.steamAchievementsUnlocked < 0) {
			delete fm.steam_conquistas_desbloqueadas;
		} else {
			fm.steam_conquistas_desbloqueadas = Math.round(fields.steamAchievementsUnlocked);
		}
	}
	if (fields.steamAchievementsTotal !== undefined) {
		if (fields.steamAchievementsTotal === null || fields.steamAchievementsTotal <= 0) {
			delete fm.steam_conquistas_total;
		} else {
			fm.steam_conquistas_total = Math.round(fields.steamAchievementsTotal);
		}
	}
	if (fields.steamPlaytime2WeeksHours !== undefined) {
		if (fields.steamPlaytime2WeeksHours === null || fields.steamPlaytime2WeeksHours <= 0) {
			delete fm.steam_horas_14d;
		} else {
			fm.steam_horas_14d = Math.round(fields.steamPlaytime2WeeksHours * 10) / 10;
		}
	}
	if (fields.dataLancamento !== undefined) {
		fm["data_lançamento"] = fields.dataLancamento.trim();
	}
	if (fields.dev !== undefined) {
		fm.dev = fields.dev.length === 0 ? "" : fields.dev.length === 1 ? fields.dev[0] : fields.dev;
	}
	if (fields.pub !== undefined) {
		fm.pub = fields.pub.length === 0 ? "" : fields.pub.length === 1 ? fields.pub[0] : fields.pub;
	}
	if (fields.tempoJogadoHoras !== undefined) fm.tempo_jogado_horas = fields.tempoJogadoHoras;
	if (fields.dataInicio !== undefined) fm.data_inicio = fields.dataInicio.trim();
	if (fields.dataFim !== undefined) fm.data_fim = fields.dataFim.trim();
	if (fields.dataCompra !== undefined) fm.data_compra = fields.dataCompra.trim();
	if (fields.tags !== undefined) {
		const tags = fields.tags.length > 0 ? fields.tags : ["jogo"];
		fm.tags = tags;
	}
	if (fields.colecoes !== undefined) {
		const clean = Array.from(
			new Set(fields.colecoes.map((c) => c.trim()).filter(Boolean))
		);
		if (clean.length > 0) fm.colecoes = clean;
		else delete fm.colecoes;
	}
	if (fields.plataformas !== undefined) {
		if (fields.plataformas.length === 0) fm.plataforma = "";
		else if (fields.plataformas.length === 1) fm.plataforma = fields.plataformas[0];
		else fm.plataforma = fields.plataformas;
	}
	if (fields.favorito !== undefined) fm.favorito = fields.favorito;
	if (fields.platinado !== undefined) fm.platinado = fields.platinado;
	if (fields.caderno !== undefined) {
		if (fields.caderno) fm.caderno = true;
		else delete fm.caderno;
	}
	if (fields.ultimaSessao !== undefined) fm.ultima_sessao = fields.ultimaSessao.trim();
	if (fields.observacoes !== undefined) fm.observacoes = fields.observacoes.trim();
	if (fields.valorJogo !== undefined) fm.valor_jogo = fields.valorJogo === null ? "" : fields.valorJogo;
	if (fields.valorPago !== undefined) fm.valor_pago = fields.valorPago === null ? "" : fields.valorPago;
	if (fields.vezesQueZerei !== undefined) fm.vezes_que_zerei = fields.vezesQueZerei;
	if (fields.midiaJogo !== undefined) fm.midia_jogo = fields.midiaJogo.trim();
	if (fields.cover !== undefined) fm.cover = fields.cover.trim();
	if (fields.hero !== undefined) {
		const h = fields.hero.trim();
		if (h) fm.hero = h;
		else delete fm.hero;
	}
	if (fields.manual !== undefined) {
		const m = fields.manual.trim();
		if (m) fm.manual = m;
		else delete fm.manual;
	}
	if (fields.screenshots !== undefined) {
		const clean = fields.screenshots.map((s) => s.trim()).filter(Boolean);
		if (clean.length > 0) fm.screenshots = clean;
		else delete fm.screenshots;
	}
	if (fields.videos !== undefined) {
		const clean = fields.videos.map((v) => v.trim()).filter(Boolean);
		if (clean.length > 0) fm.videos = clean;
		else delete fm.videos;
	}
}

function yamlScalar(val: string | number | boolean | null): string {
	if (val === null || val === "") return '""';
	if (typeof val === "number" || typeof val === "boolean") return String(val);
	const str = String(val);
	if (
		/[:#\[\]{}&*!|>'"%@`,?]/.test(str) ||
		/^\s|\s$/.test(str) ||
		/^(true|false|yes|no|null|~)$/i.test(str) ||
		/^\d+(\.\d+)?$/.test(str) ||
		str.includes("\n")
	) {
		return JSON.stringify(str);
	}
	return str;
}

function yamlList(key: string, items: string[]): string[] {
	if (items.length === 0) return [`${key}: []`];
	return [`${key}:`, ...items.map((item) => `  - ${yamlScalar(item)}`)];
}

export function buildNewGameMarkdown(fields: GameEditableFields, description?: string): string {
	const tags = fields.tags.length > 0 ? fields.tags : ["jogo"];
	const lines: string[] = ["---"];
	lines.push("type: jogo");
	lines.push(`title: ${yamlScalar(fields.title.trim())}`);
	lines.push(`franquia: ${fields.franquia.trim() ? yamlScalar(fields.franquia.trim()) : ""}`);
	if (fields.tipoEntrada) {
		lines.push(`tipo_entrada: ${yamlScalar(fields.tipoEntrada)}`);
	}
	if (fields.jogoBase.trim()) {
		lines.push(`jogo_base: ${yamlScalar(fields.jogoBase.trim())}`);
	}
	lines.push(...yamlList("generos", fields.generos));
	lines.push(`modo: ${fields.modo.trim() ? yamlScalar(fields.modo.trim()) : ""}`);
	lines.push(`status: ${fields.status.trim() ? yamlScalar(fields.status.trim()) : ""}`);
	lines.push(`nota: ${fields.nota === null ? "" : fields.nota}`);
	if (fields.metacritic !== null) {
		lines.push(`metacritic: ${Math.round(fields.metacritic)}`);
	}
	if (fields.tempoEstimadoHoras !== null && fields.tempoEstimadoHoras > 0) {
		lines.push(`tempo_estimado_horas: ${Math.round(fields.tempoEstimadoHoras * 10) / 10}`);
	}
	if (fields.tempoEstimadoRapido !== null && fields.tempoEstimadoRapido > 0) {
		lines.push(`tempo_estimado_rapido: ${Math.round(fields.tempoEstimadoRapido * 10) / 10}`);
	}
	if (fields.tempoEstimado100 !== null && fields.tempoEstimado100 > 0) {
		lines.push(`tempo_estimado_100: ${Math.round(fields.tempoEstimado100 * 10) / 10}`);
	}
	if (fields.igdbId !== null && fields.igdbId > 0) {
		lines.push(`igdb_id: ${Math.round(fields.igdbId)}`);
	}
	if (fields.igdbSlug.trim()) {
		lines.push(`igdb_slug: ${yamlScalar(fields.igdbSlug.trim())}`);
	}
	if (fields.rawgId !== null) {
		lines.push(`rawg_id: ${Math.round(fields.rawgId)}`);
	}
	if (fields.rawgSlug.trim()) {
		lines.push(`rawg_slug: ${yamlScalar(fields.rawgSlug.trim())}`);
	}
	if (fields.rawgRating !== null && fields.rawgRating > 0) {
		lines.push(`rawg_rating: ${Math.round(fields.rawgRating * 100) / 100}`);
	}
	if (fields.rawgRatingsCount !== null && fields.rawgRatingsCount > 0) {
		lines.push(`rawg_ratings_count: ${Math.round(fields.rawgRatingsCount)}`);
	}
	if (fields.steamAppId !== null && fields.steamAppId > 0) {
		lines.push(`steam_appid: ${Math.round(fields.steamAppId)}`);
	}
	if (fields.steamReviewPercent !== null) {
		lines.push(`steam_review_percent: ${Math.max(0, Math.min(100, Math.round(fields.steamReviewPercent)))}`);
	}
	if (fields.steamReviewDesc.trim()) {
		lines.push(`steam_review_desc: ${yamlScalar(fields.steamReviewDesc.trim())}`);
	}
	if (fields.steamReviewCount !== null && fields.steamReviewCount > 0) {
		lines.push(`steam_review_count: ${Math.round(fields.steamReviewCount)}`);
	}
	if (fields.steamAchievementsUnlocked !== null && fields.steamAchievementsUnlocked >= 0) {
		lines.push(`steam_conquistas_desbloqueadas: ${Math.round(fields.steamAchievementsUnlocked)}`);
	}
	if (fields.steamAchievementsTotal !== null && fields.steamAchievementsTotal > 0) {
		lines.push(`steam_conquistas_total: ${Math.round(fields.steamAchievementsTotal)}`);
	}
	if (fields.steamPlaytime2WeeksHours !== null && fields.steamPlaytime2WeeksHours > 0) {
		lines.push(`steam_horas_14d: ${Math.round(fields.steamPlaytime2WeeksHours * 10) / 10}`);
	}
	lines.push(`data_lançamento: ${fields.dataLancamento.trim()}`);
	if (fields.dev.length <= 1) {
		lines.push(`dev: ${fields.dev[0] ? yamlScalar(fields.dev[0]) : ""}`);
	} else {
		lines.push(...yamlList("dev", fields.dev));
	}
	if (fields.pub.length <= 1) {
		lines.push(`pub: ${fields.pub[0] ? yamlScalar(fields.pub[0]) : ""}`);
	} else {
		lines.push(...yamlList("pub", fields.pub));
	}
	lines.push(`tempo_jogado_horas: ${fields.tempoJogadoHoras ?? 0}`);
	lines.push(`data_inicio: ${fields.dataInicio.trim()}`);
	lines.push(`data_fim: ${fields.dataFim.trim()}`);
	lines.push(`data_compra: ${fields.dataCompra.trim()}`);
	lines.push(...yamlList("tags", tags));
	const cleanColecoes = Array.from(
		new Set((fields.colecoes ?? []).map((c) => c.trim()).filter(Boolean))
	);
	if (cleanColecoes.length > 0) {
		lines.push(...yamlList("colecoes", cleanColecoes));
	}
	if (fields.plataformas.length <= 1) {
		lines.push(`plataforma: ${fields.plataformas[0] ? yamlScalar(fields.plataformas[0]) : ""}`);
	} else {
		lines.push(...yamlList("plataforma", fields.plataformas));
	}
	lines.push(`favorito: ${fields.favorito ? "true" : "false"}`);
	lines.push(`platinado: ${fields.platinado ? "true" : "false"}`);
	if (fields.caderno) {
		lines.push("caderno: true");
	}
	lines.push(`ultima_sessao: ${fields.ultimaSessao.trim()}`);
	lines.push(`observacoes: ${fields.observacoes.trim() ? yamlScalar(fields.observacoes.trim()) : ""}`);
	lines.push(`valor_jogo: ${fields.valorJogo === null ? "" : fields.valorJogo}`);
	lines.push(`valor_pago: ${fields.valorPago === null ? "" : fields.valorPago}`);
	lines.push(`vezes_que_zerei: ${fields.vezesQueZerei ?? 0}`);
	lines.push(`midia_jogo: ${fields.midiaJogo.trim() ? yamlScalar(fields.midiaJogo.trim()) : ""}`);
	lines.push(`cover: ${fields.cover.trim() ? yamlScalar(fields.cover.trim()) : ""}`);
	if (fields.hero.trim()) {
		lines.push(`hero: ${yamlScalar(fields.hero.trim())}`);
	}
	if (fields.manual.trim()) {
		lines.push(`manual: ${yamlScalar(fields.manual.trim())}`);
	}
	const cleanScreenshots = fields.screenshots.map((s) => s.trim()).filter(Boolean);
	if (cleanScreenshots.length > 0) {
		lines.push(...yamlList("screenshots", cleanScreenshots));
	}
	const cleanVideos = fields.videos.map((v) => v.trim()).filter(Boolean);
	if (cleanVideos.length > 0) {
		lines.push(...yamlList("videos", cleanVideos));
	}
	lines.push("---");
	lines.push("");
	lines.push(`# ${fields.title.trim()}`);
	if (description && description.trim()) {
		lines.push("");
		lines.push("## Sobre");
		lines.push("");
		lines.push(description.trim());
	}
	if (fields.observacoes.trim()) {
		lines.push("");
		lines.push("## Minhas Observações");
		lines.push("");
		lines.push(fields.observacoes.trim());
	}
	lines.push("");
	return lines.join("\n");
}

export function sanitizeFileName(title: string): string {
	return (
		title
			.replace(/[\\/:*?"<>|]/g, " ")
			.replace(/\s+/g, " ")
			.trim()
			.replace(/\.+$/, "") || "Novo Jogo"
	);
}

export function slugifyFileName(title: string): string {
	return (
		title
			.normalize("NFD")
			.replace(/[\u0300-\u036f]/g, "")
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, "-")
			.replace(/^-+|-+$/g, "") || "game-cover"
	);
}

export function extractNoteStem(filePath?: string): string {
	if (!filePath) return "";
	const normalized = filePath.replace(/\\/g, "/").trim();
	const base = normalized.split("/").pop() ?? "";
	return base.replace(/\.md$/i, "").trim();
}

export function normalizeMediaRefKey(ref: string): string {
	const trimmed = ref.trim();
	if (!trimmed) return "";
	const wiki = trimmed.match(/^\[\[([^\]|]+)(?:\|[^\]]+)?\]\]$/);
	const raw = (wiki ? wiki[1] : trimmed).replace(/\\/g, "/").replace(/^\.?\//, "").trim();
	return raw.toLowerCase();
}

export interface ResolveUniqueMediaPathParams {
	targetFolder: string;
	title: string;
	noteFilePath?: string;
	kind: "cover" | "hero";
	ext: string;
	usedByOtherNotes?: Iterable<string>;
	avoidExistingFiles?: Iterable<string>;
}

/**
 * Resolves a conflict-free cover/hero path inside targetFolder.
 * - Uses the note's filename stem when available so separate editions/platforms
 *   with the same `title` (e.g. "Grand Theft Auto V (360).md" vs "(PS4).md")
 *   naturally save to distinct files.
 * - Never reuses a path already referenced by another game note (or listed in avoidExistingFiles).
 */
export function resolveUniqueMediaPath(params: ResolveUniqueMediaPathParams): string {
	const folder = params.targetFolder.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
	const stem = extractNoteStem(params.noteFilePath) || params.title;
	const slug = slugifyFileName(stem);
	const suffix = params.kind === "hero" ? "-hero" : "";
	const cleanExt = params.ext.replace(/^\.+/, "").toLowerCase() || "png";

	const blockedFull = new Set<string>();
	const blockedBaseNames = new Set<string>();

	const registerBlocked = (ref: string) => {
		const key = normalizeMediaRefKey(ref);
		if (!key) return;
		blockedFull.add(key);
		if (!key.includes("/")) {
			blockedBaseNames.add(key);
		}
	};

	if (params.usedByOtherNotes) {
		for (const ref of params.usedByOtherNotes) registerBlocked(ref);
	}
	if (params.avoidExistingFiles) {
		for (const ref of params.avoidExistingFiles) registerBlocked(ref);
	}

	const isBlocked = (candidate: string): boolean => {
		const norm = candidate.replace(/\\/g, "/").replace(/^\/+/, "").toLowerCase();
		const baseName = norm.split("/").pop() ?? norm;
		return blockedFull.has(norm) || blockedBaseNames.has(baseName);
	};

	const buildCandidate = (index: number): string => {
		const numSuffix = index === 1 ? "" : `-${index}`;
		const fileName = `${slug}${numSuffix}${suffix}.${cleanExt}`;
		return folder ? `${folder}/${fileName}` : fileName;
	};

	let counter = 1;
	let candidate = buildCandidate(counter);
	while (isBlocked(candidate)) {
		counter += 1;
		candidate = buildCandidate(counter);
	}
	return candidate;
}

export function resolveGameTargetFolder(
	fields: Pick<GameEditableFields, "dataLancamento" | "plataformas">,
	settings: Pick<GameVaultSettings, "gamesFolder" | "subfolderRule">
): string {
	const root = settings.gamesFolder.replace(/^\/+|\/+$/g, "") || "Jogos";
	if (settings.subfolderRule === "flat") {
		return root;
	}
	if (settings.subfolderRule === "family") {
		const families = getFamiliesForPlatforms(fields.plataformas);
		const familyDef = getFamilyDef(families[0]);
		return `${root}/${familyDef.label}`;
	}
	const decade = computeDecade(fields.dataLancamento);
	return `${root}/${decade}`;
}

export function createEmptyEditableFields(): GameEditableFields {
	return {
		title: "",
		franquia: "",
		tipoEntrada: "",
		jogoBase: "",
		generos: [],
		modo: "",
		status: "Backlog",
		nota: null,
		metacritic: null,
		tempoEstimadoHoras: null,
		tempoEstimadoRapido: null,
		tempoEstimado100: null,
		rawgId: null,
		rawgSlug: "",
		rawgRating: null,
		rawgRatingsCount: null,
		igdbId: null,
		igdbSlug: "",
		steamAppId: null,
		steamReviewPercent: null,
		steamReviewDesc: "",
		steamReviewCount: null,
		steamAchievementsUnlocked: null,
		steamAchievementsTotal: null,
		steamPlaytime2WeeksHours: null,
		dataLancamento: "",
		dev: [],
		pub: [],
		tempoJogadoHoras: 0,
		dataInicio: "",
		dataFim: "",
		dataCompra: "",
		tags: ["jogo"],
		colecoes: [],
		plataformas: [],
		favorito: false,
		platinado: false,
		caderno: false,
		ultimaSessao: "",
		observacoes: "",
		valorJogo: null,
		valorPago: null,
		vezesQueZerei: 0,
		midiaJogo: "",
		cover: "",
		hero: "",
		manual: "",
		screenshots: [],
		videos: [],
	};
}

export function getTodayIsoDate(): string {
	const now = new Date();
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, "0");
	const d = String(now.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}
