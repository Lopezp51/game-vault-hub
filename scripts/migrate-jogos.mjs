#!/usr/bin/env node
/**
 * Script de Migração Segura — Fase 3 (D:\Obsidian\Jogos → D:\Obsidian\Game Vault)
 *
 * Modos:
 *   node scripts/migrate-jogos.mjs --dry-run   (padrão: somente leitura, não grava nada)
 *   node scripts/migrate-jogos.mjs --apply     (executa migração + salva manifesto de rollback + valida)
 *   node scripts/migrate-jogos.mjs --verify    (valida todas as notas existentes no destino)
 *   node scripts/migrate-jogos.mjs --rollback  (reverte exatamente os arquivos criados pelo --apply)
 *
 * Garantias:
 *   - Origem (D:\Obsidian\Jogos) é 100% SOMENTE LEITURA.
 *   - Nunca sobrescreve notas ou capas já existentes no destino.
 *   - Usa as funções reais do plugin (frontmatterNormalizer.ts / consoles.ts) para zero divergência.
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = path.resolve(__dirname, "..");
const MANIFEST_PATH = path.join(pluginRoot, ".migration-manifest.json");

const DEFAULT_SRC_VAULT = "D:\\Obsidian\\Jogos";
const DEFAULT_DST_VAULT = "d:\\Obsidian\\Game Vault";

const PT_TO_EN_GENRES = {
	"ação": "Action",
	"acao": "Action",
	"aventura": "Adventure",
	"plataforma": "Platformer",
	"corrida": "Racing",
	"esporte": "Sports",
	"esportes": "Sports",
	"estratégia": "Strategy",
	"estrategia": "Strategy",
	"estratégia em tempo real": "Strategy",
	"estrategia em tempo real": "Strategy",
	"turno": "Turn-Based",
	"luta": "Fighting",
	"terror": "Horror",
	"simulador": "Simulation",
	"simulador de vida": "Simulation",
	"fantasia": "Fantasy",
	"histórico": "Historical",
	"historico": "Historical",
	"mundo aberto": "Open World",
	"rítmico": "Rhythm",
	"ritmico": "Rhythm",
	"mmo": "Massively Multiplayer",
};

const KNOWN_DATE_TYPOS = {
	"2016-079-13": "2016-09-13", // BioShock The Collection (lançamento real: 13/09/2016)
};

async function importPluginTs(relPath) {
	const entry = path.resolve(pluginRoot, relPath);
	const result = await esbuild.build({
		entryPoints: [entry],
		bundle: true,
		write: false,
		format: "esm",
		platform: "node",
	});
	const code = result.outputFiles[0].text;
	const dataUrl = `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
	return await import(dataUrl);
}

function parseArgs(argv) {
	const args = {
		mode: "dry-run",
		srcVault: DEFAULT_SRC_VAULT,
		dstVault: DEFAULT_DST_VAULT,
		autoMatchCovers: true,
	};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === "--apply") args.mode = "apply";
		else if (a === "--dry-run") args.mode = "dry-run";
		else if (a === "--verify") args.mode = "verify";
		else if (a === "--rollback") args.mode = "rollback";
		else if (a === "--no-auto-covers") args.autoMatchCovers = false;
		else if (a === "--src" && argv[i + 1]) args.srcVault = argv[++i];
		else if (a === "--dst" && argv[i + 1]) args.dstVault = argv[++i];
	}
	return args;
}

function walkMarkdownFiles(dir, out = []) {
	if (!fs.existsSync(dir)) return out;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) walkMarkdownFiles(full, out);
		else if (entry.name.toLowerCase().endsWith(".md")) out.push(full);
	}
	return out;
}

function unquoteYamlScalar(raw) {
	const s = raw.trim();
	if (!s) return "";
	if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
		try {
			return JSON.parse(s);
		} catch {
			return s.slice(1, -1);
		}
	}
	if (s.startsWith("'") && s.endsWith("'") && s.length >= 2) {
		return s.slice(1, -1).replace(/''/g, "'");
	}
	return s;
}

function parseSimpleYamlValue(raw) {
	const trimmed = raw.trim();
	if (!trimmed || trimmed === '""' || trimmed === "''") return "";
	if (trimmed === "[]") return [];
	if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
		const inner = trimmed.slice(1, -1).trim();
		if (!inner) return [];
		return inner
			.split(",")
			.map((part) => unquoteYamlScalar(part))
			.filter(Boolean);
	}
	if (trimmed === "true") return true;
	if (trimmed === "false") return false;
	if (/^-?\d+(\.\d+)?$/.test(trimmed)) return Number(trimmed);
	return unquoteYamlScalar(trimmed);
}

/**
 * Parses YAML frontmatter block cleanly for Obsidian notes.
 */
function parseNoteFrontmatter(rawText) {
	const match = rawText.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!match) {
		return { fm: null, body: rawText };
	}
	const fmLines = match[1].split(/\r?\n/);
	const body = rawText.slice(match[0].length);
	const fm = {};
	let currentListKey = null;

	for (const line of fmLines) {
		if (!line.trim()) continue;
		const listMatch = line.match(/^\s+-\s+(.*)$/);
		if (listMatch && currentListKey) {
			if (!Array.isArray(fm[currentListKey])) fm[currentListKey] = [];
			const itemVal = unquoteYamlScalar(listMatch[1]);
			if (itemVal !== "") fm[currentListKey].push(itemVal);
			continue;
		}
		const kvMatch = line.match(/^([A-Za-zÀ-ÿ0-9_\-]+)\s*:\s*(.*)$/);
		if (!kvMatch) {
			currentListKey = null;
			continue;
		}
		const key = kvMatch[1];
		const rawVal = kvMatch[2].trim();
		if (rawVal === "") {
			fm[key] = "";
			currentListKey = key;
		} else {
			fm[key] = parseSimpleYamlValue(rawVal);
			currentListKey = null;
		}
	}

	return { fm, body };
}

function extractExtraBodyBelowTemplate(body) {
	const revIdx = body.indexOf("INPUT[textArea");
	if (revIdx !== -1) {
		const nl = body.indexOf("\n", revIdx);
		const tail = (nl !== -1 ? body.slice(nl + 1) : "").replace(/^[\s\-*`]+$/gm, "").trim();
		return tail;
	}
	if (body.includes("meta-bind")) return "";
	return body.trim();
}

function normalizeMatchKey(name) {
	return name
		.replace(/\.(md|png|jpg|jpeg|webp)$/i, "")
		.replace(/\s*-\s*(pc|ps1|ps2|ps3|ps4|ps5|xbox 360|wii|nes|snes|n64|ds)$/i, "")
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "");
}

function translateGenresToEnglish(rawGenres) {
	const out = [];
	const seen = new Set();
	const translatedLog = [];

	for (const g of rawGenres) {
		const trimmed = g.trim();
		if (!trimmed) continue;
		const mapped = PT_TO_EN_GENRES[trimmed.toLowerCase()] ?? trimmed;
		if (mapped !== trimmed) {
			translatedLog.push(`${trimmed} -> ${mapped}`);
		}
		const low = mapped.toLowerCase();
		if (!seen.has(low)) {
			seen.add(low);
			out.push(mapped);
		}
	}
	return { genres: out, translatedLog };
}

function buildCoverLookup(srcVault) {
	const mGamesDir = path.join(srcVault, "assets", "media", "m-games");
	const byKey = new Map();
	if (!fs.existsSync(mGamesDir)) return byKey;

	for (const fn of fs.readdirSync(mGamesDir)) {
		if (!/\.(png|jpe?g|webp)$/i.test(fn)) continue;
		const key = normalizeMatchKey(fn);
		if (key && !byKey.has(key)) {
			byKey.set(key, {
				fileName: fn,
				absPath: path.join(mGamesDir, fn),
				relSource: `assets/media/m-games/${fn}`,
			});
		}
	}
	return byKey;
}

async function runMigration(args) {
	const norm = await importPluginTs("src/data/frontmatterNormalizer.ts");
	const consoles = await importPluginTs("src/data/consoles.ts");

	const srcGamesDir = path.join(args.srcVault, "Databases", "Jogos");
	if (!fs.existsSync(srcGamesDir)) {
		throw new Error(`Pasta de origem não encontrada: ${srcGamesDir}`);
	}

	const srcFiles = walkMarkdownFiles(srcGamesDir).sort();
	const coverLookup = buildCoverLookup(args.srcVault);

	const plannedNotes = [];
	const plannedCovers = new Map(); // dstAbs -> srcAbs
	const skippedExistingNotes = [];
	const skippedExistingCovers = [];
	const autoMatchedCovers = [];
	const fixedDates = [];
	const renamedFiles = [];
	const brokenCovers = [];
	const genreTranslationCounts = new Map();
	const decadeCounts = new Map();
	const familyCounts = new Map();
	const statusCounts = new Map();
	let withoutCoverCount = 0;
	let withoutPlatformCount = 0;
	let withoutRatingCount = 0;
	let parseErrors = 0;

	const usedDstNotePaths = new Set();

	for (const srcFile of srcFiles) {
		const raw = fs.readFileSync(srcFile, "utf8");
		const { fm, body } = parseNoteFrontmatter(raw);
		if (!fm) {
			parseErrors++;
			console.error(`[ERRO] Sem frontmatter: ${srcFile}`);
			continue;
		}

		// Fix known date typo before normalizing
		const rawDate = String(fm["data_lançamento"] ?? fm["data_lancamento"] ?? "").trim();
		if (rawDate && KNOWN_DATE_TYPOS[rawDate]) {
			fixedDates.push({
				file: path.basename(srcFile),
				from: rawDate,
				to: KNOWN_DATE_TYPOS[rawDate],
			});
			fm["data_lançamento"] = KNOWN_DATE_TYPOS[rawDate];
		}

		const origBaseName = path.basename(srcFile);
		const cleanBaseName = origBaseName.replace(/\s+\.md$/i, ".md");
		if (cleanBaseName !== origBaseName) {
			renamedFiles.push({ from: origBaseName, to: cleanBaseName });
		}

		// Normalize using plugin's own frontmatterNormalizer
		const record = norm.normalizeFrontmatterToGame(fm, {
			filePath: cleanBaseName,
			fileName: cleanBaseName,
			mtime: 0,
			ctime: 0,
			coverUrl: null,
			heroUrl: null,
		});

		// Translate genres to RAWG English standard
		const { genres: enGenres, translatedLog } = translateGenresToEnglish(record.generos);
		for (const t of translatedLog) {
			genreTranslationCounts.set(t, (genreTranslationCounts.get(t) ?? 0) + 1);
		}

		// Resolve cover (referenced OR safe exact auto-match from m-games)
		let finalCoverRel = "";
		if (record.cover && !/^https?:\/\//i.test(record.cover)) {
			const srcCoverAbs = path.join(args.srcVault, record.cover);
			if (fs.existsSync(srcCoverAbs)) {
				const coverFileName = path.basename(srcCoverAbs);
				finalCoverRel = `assets/covers/${coverFileName}`;
				const dstCoverAbs = path.join(args.dstVault, "assets", "covers", coverFileName);
				if (fs.existsSync(dstCoverAbs)) {
					skippedExistingCovers.push(finalCoverRel);
				} else {
					plannedCovers.set(dstCoverAbs, srcCoverAbs);
				}
			} else {
				brokenCovers.push({ file: origBaseName, cover: record.cover });
			}
		} else if (record.cover && /^https?:\/\//i.test(record.cover)) {
			finalCoverRel = record.cover;
		} else if (args.autoMatchCovers) {
			const titleKey = normalizeMatchKey(record.title);
			const fileKey = normalizeMatchKey(cleanBaseName);
			const match = coverLookup.get(titleKey) ?? coverLookup.get(fileKey);
			if (match) {
				finalCoverRel = `assets/covers/${match.fileName}`;
				const dstCoverAbs = path.join(args.dstVault, "assets", "covers", match.fileName);
				if (!fs.existsSync(dstCoverAbs)) {
					plannedCovers.set(dstCoverAbs, match.absPath);
				}
				autoMatchedCovers.push({
					game: record.title,
					cover: match.fileName,
				});
			}
		}

		if (!finalCoverRel) withoutCoverCount++;
		if (record.plataformas.length === 0) withoutPlatformCount++;
		if (record.nota === null) withoutRatingCount++;

		// Resolve destination decade folder
		const srcParentDecade = path.basename(path.dirname(srcFile));
		const computedDecade = norm.computeDecade(record.dataLancamento);
		const targetDecade =
			computedDecade !== norm.UNKNOWN_DECADE
				? computedDecade
				: /^\d{4}s$/.test(srcParentDecade)
					? srcParentDecade
					: norm.UNKNOWN_DECADE;

		decadeCounts.set(targetDecade, (decadeCounts.get(targetDecade) ?? 0) + 1);
		for (const fam of record.consoleFamilies) {
			const label = consoles.getFamilyDef(fam).label;
			familyCounts.set(label, (familyCounts.get(label) ?? 0) + 1);
		}
		const stKey = record.status || "Sem status";
		statusCounts.set(stKey, (statusCounts.get(stKey) ?? 0) + 1);

		const dstNoteRel = path.posix.join("Jogos", targetDecade, cleanBaseName);
		const dstNoteAbs = path.join(args.dstVault, "Jogos", targetDecade, cleanBaseName);

		if (usedDstNotePaths.has(dstNoteRel.toLowerCase())) {
			console.error(`[COLISÃO INTERNA] ${dstNoteRel}`);
			continue;
		}
		usedDstNotePaths.add(dstNoteRel.toLowerCase());

		if (fs.existsSync(dstNoteAbs)) {
			skippedExistingNotes.push(dstNoteRel);
			continue;
		}

		const editableFields = {
			title: record.title,
			franquia: record.franquia,
			generos: enGenres,
			modo: record.modo,
			status: record.status,
			nota: record.nota,
			metacritic: record.metacritic,
			tempoEstimadoHoras: record.tempoEstimadoHoras,
			rawgId: record.rawgId,
			rawgSlug: record.rawgSlug,
			rawgRating: record.rawgRating,
			rawgRatingsCount: record.rawgRatingsCount,
			dataLancamento: record.dataLancamento,
			dev: record.dev,
			pub: record.pub,
			tempoJogadoHoras: record.tempoJogadoHoras,
			dataInicio: record.dataInicio,
			dataFim: record.dataFim,
			dataCompra: record.dataCompra,
			tags: record.tags.length > 0 ? record.tags : ["jogo"],
			plataformas: record.plataformas,
			favorito: record.favorito,
			platinado: record.platinado,
			ultimaSessao: record.ultimaSessao,
			observacoes: record.observacoes,
			valorJogo: record.valorJogo,
			valorPago: record.valorPago,
			vezesQueZerei: record.vezesQueZerei,
			midiaJogo: record.midiaJogo,
			cover: finalCoverRel,
			hero: record.hero,
		};

		let markdown = norm.buildNewGameMarkdown(editableFields);
		const extraBody = extractExtraBodyBelowTemplate(body);
		if (extraBody) {
			markdown += `\n## Notas Adicionais\n\n${extraBody}\n`;
		}

		// In-memory round-trip check BEFORE writing anything
		const reParsed = parseNoteFrontmatter(markdown);
		if (!reParsed.fm || !reParsed.fm.title) {
			parseErrors++;
			console.error(`[ERRO ROUND-TRIP] Falha ao re-parsear saída de ${srcFile}`);
			continue;
		}

		plannedNotes.push({
			srcFile,
			dstNoteAbs,
			dstNoteRel,
			markdown,
		});
	}

	// Print comprehensive report
	console.log("================================================================");
	console.log(`  GAME VAULT HUB — MIGRAÇÃO FASE 3 (${args.mode.toUpperCase()})`);
	console.log("================================================================");
	console.log(`Origem (somente leitura): ${args.srcVault}`);
	console.log(`Destino:                  ${args.dstVault}`);
	console.log("----------------------------------------------------------------");
	console.log(`Notas lidas na origem:          ${srcFiles.length}`);
	console.log(`Notas a criar no destino:       ${plannedNotes.length}`);
	console.log(`Notas já existentes (puladas):  ${skippedExistingNotes.length}`);
	console.log(`Capas novas a copiar:           ${plannedCovers.size}`);
	console.log(`Capas já existentes (puladas):  ${skippedExistingCovers.length}`);
	console.log(`Capas auto-vinculadas (m-games):${autoMatchedCovers.length}`);
	console.log(`Capas quebradas na origem:      ${brokenCovers.length}`);
	console.log(`Erros de parse/round-trip:      ${parseErrors}`);
	console.log("----------------------------------------------------------------");
	console.log("Distribuição por Década:");
	for (const [k, v] of [...decadeCounts.entries()].sort()) {
		console.log(`  ${k.padEnd(12)} ${v}`);
	}
	console.log("Distribuição por Família de Console:");
	for (const [k, v] of [...familyCounts.entries()].sort((a, b) => b[1] - a[1])) {
		console.log(`  ${k.padEnd(18)} ${v}`);
	}
	console.log("Distribuição por Status:");
	for (const [k, v] of [...statusCounts.entries()].sort((a, b) => b[1] - a[1])) {
		console.log(`  ${k.padEnd(22)} ${v}`);
	}
	console.log("----------------------------------------------------------------");
	console.log("Gêneros traduzidos (PT -> EN RAWG):");
	for (const [k, v] of [...genreTranslationCounts.entries()].sort((a, b) => b[1] - a[1])) {
		console.log(`  ${k.padEnd(32)} (${v}x)`);
	}
	if (renamedFiles.length > 0) {
		console.log("----------------------------------------------------------------");
		console.log("Arquivos com espaço corrigido:");
		for (const r of renamedFiles) console.log(`  "${r.from}" -> "${r.to}"`);
	}
	if (fixedDates.length > 0) {
		console.log("----------------------------------------------------------------");
		console.log("Datas com typo corrigidas:");
		for (const d of fixedDates) console.log(`  ${d.file}: ${d.from} -> ${d.to}`);
	}
	if (autoMatchedCovers.length > 0) {
		console.log("----------------------------------------------------------------");
		console.log(`Capas extras de m-games reconectadas (${autoMatchedCovers.length}):`);
		for (const a of autoMatchedCovers) console.log(`  ${a.game}  <--  ${a.cover}`);
	}
	if (skippedExistingNotes.length > 0) {
		console.log("----------------------------------------------------------------");
		console.log("Notas já existentes preservadas (não sobrescritas):");
		for (const s of skippedExistingNotes) console.log(`  ${s}`);
	}
	console.log("----------------------------------------------------------------");
	console.log("Resumo para curadoria futura no Hub:");
	console.log(`  Sem capa (completar no SteamGridDB): ${withoutCoverCount}`);
	console.log(`  Sem plataforma:                      ${withoutPlatformCount}`);
	console.log(`  Sem nota pessoal:                    ${withoutRatingCount}`);
	console.log("================================================================");

	if (parseErrors > 0 || brokenCovers.length > 0) {
		throw new Error("Encontrados erros na validação pré-migração. Abortando escrita.");
	}

	if (args.mode === "dry-run") {
		console.log("\n[DRY-RUN] Nenhum arquivo foi escrito ou copiado.");
		console.log("Para aplicar a migração de verdade, rode com --apply.");
		return;
	}

	// APPLY MODE
	const createdNotes = [];
	const createdCovers = [];

	// 1. Copy covers
	for (const [dstCoverAbs, srcCoverAbs] of plannedCovers.entries()) {
		fs.mkdirSync(path.dirname(dstCoverAbs), { recursive: true });
		if (!fs.existsSync(dstCoverAbs)) {
			fs.copyFileSync(srcCoverAbs, dstCoverAbs);
			createdCovers.push(dstCoverAbs);
		}
	}

	// 2. Write migrated notes
	for (const item of plannedNotes) {
		fs.mkdirSync(path.dirname(item.dstNoteAbs), { recursive: true });
		if (!fs.existsSync(item.dstNoteAbs)) {
			fs.writeFileSync(item.dstNoteAbs, item.markdown, "utf8");
			createdNotes.push(item.dstNoteAbs);
		}
	}

	// 3. Save rollback manifest
	const manifest = {
		createdAt: new Date().toISOString(),
		srcVault: args.srcVault,
		dstVault: args.dstVault,
		createdNotes,
		createdCovers,
	};
	fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");

	console.log(`\n[APPLY] Gravadas ${createdNotes.length} notas e copiadas ${createdCovers.length} capas.`);
	console.log(`[APPLY] Manifesto de rollback salvo em: ${MANIFEST_PATH}`);

	// 4. Automatic post-migration round-trip verification
	await runVerify(args);
}

async function runVerify(args) {
	const norm = await importPluginTs("src/data/frontmatterNormalizer.ts");
	const dstGamesDir = path.join(args.dstVault, "Jogos");
	const dstFiles = walkMarkdownFiles(dstGamesDir);

	let ok = 0;
	let missingTitle = 0;
	let brokenCoverLinks = [];
	let remainingPtGenres = [];

	for (const f of dstFiles) {
		const raw = fs.readFileSync(f, "utf8");
		const { fm } = parseNoteFrontmatter(raw);
		if (!fm) {
			missingTitle++;
			continue;
		}
		const rec = norm.normalizeFrontmatterToGame(fm, {
			filePath: path.relative(args.dstVault, f).replace(/\\/g, "/"),
			fileName: path.basename(f),
			mtime: 0,
			ctime: 0,
			coverUrl: null,
			heroUrl: null,
		});
		if (!rec.title) missingTitle++;
		if (rec.cover && !/^https?:\/\//i.test(rec.cover)) {
			const abs = path.join(args.dstVault, rec.cover);
			if (!fs.existsSync(abs)) {
				brokenCoverLinks.push({ file: path.basename(f), cover: rec.cover });
			}
		}
		for (const g of rec.generos) {
			if (PT_TO_EN_GENRES[g.toLowerCase()]) {
				remainingPtGenres.push({ file: path.basename(f), genre: g });
			}
		}
		ok++;
	}

	console.log("\n================================================================");
	console.log("  VALIDAÇÃO PÓS-MIGRAÇÃO (ROUND-TRIP NO DESTINO)");
	console.log("================================================================");
	console.log(`Total de notas válidas em Jogos/: ${ok} / ${dstFiles.length}`);
	console.log(`Notas sem título / frontmatter:   ${missingTitle}`);
	console.log(`Capas quebradas no destino:       ${brokenCoverLinks.length}`);
	console.log(`Gêneros PT remanescentes:         ${remainingPtGenres.length}`);
	if (brokenCoverLinks.length > 0) console.log("Capas quebradas:", brokenCoverLinks.slice(0, 10));
	if (remainingPtGenres.length > 0) console.log("Gêneros PT:", remainingPtGenres.slice(0, 10));
	console.log("================================================================");

	if (missingTitle > 0 || brokenCoverLinks.length > 0 || remainingPtGenres.length > 0) {
		process.exitCode = 1;
	}
}

function runRollback() {
	if (!fs.existsSync(MANIFEST_PATH)) {
		console.log("Nenhum manifesto de migração encontrado (.migration-manifest.json). Nada a reverter.");
		return;
	}
	const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
	let removedNotes = 0;
	let removedCovers = 0;

	for (const p of manifest.createdNotes ?? []) {
		if (fs.existsSync(p)) {
			fs.unlinkSync(p);
			removedNotes++;
		}
	}
	for (const p of manifest.createdCovers ?? []) {
		if (fs.existsSync(p)) {
			fs.unlinkSync(p);
			removedCovers++;
		}
	}

	// Clean empty decade folders under Jogos/ (never touches folders that still have files)
	const jogosDir = path.join(manifest.dstVault, "Jogos");
	if (fs.existsSync(jogosDir)) {
		for (const entry of fs.readdirSync(jogosDir, { withFileTypes: true })) {
			if (entry.isDirectory()) {
				const sub = path.join(jogosDir, entry.name);
				if (fs.readdirSync(sub).length === 0) {
					fs.rmdirSync(sub);
				}
			}
		}
	}

	fs.unlinkSync(MANIFEST_PATH);
	console.log("================================================================");
	console.log("  ROLLBACK CONCLUÍDO");
	console.log("================================================================");
	console.log(`Notas removidas: ${removedNotes}`);
	console.log(`Capas removidas: ${removedCovers}`);
	console.log("Notas pré-existentes (ex.: Grand Theft Auto VI.md) foram mantidas intactas.");
	console.log("================================================================");
}

const args = parseArgs(process.argv.slice(2));
if (args.mode === "rollback") {
	runRollback();
} else if (args.mode === "verify") {
	await runVerify(args);
} else {
	await runMigration(args);
}

