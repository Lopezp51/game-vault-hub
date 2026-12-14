import React, { useMemo, useRef, useState } from "react";
import { Notice } from "obsidian";
import type { GameRecord, GameVaultSettings } from "../../types/game";
import {
	computeVaultHealthSummary,
	exportGamesToCsv,
	exportGamesToJson,
	parseSettingsBackup,
	serializeSettingsBackup,
} from "../../data/settingsHelpers";
import { useI18n } from "../../i18n/react";
import {
	CheckIcon,
	DatabaseIcon,
	DownloadIcon,
	FileTextIcon,
	RefreshIcon,
	UploadIcon,
} from "../../ui/icons/ConsoleIcons";
import { SettingsCard } from "../components/SettingsPrimitives";

interface DataTabProps {
	settings: GameVaultSettings;
	games: GameRecord[];
	onImportSettings: (nextSettings: GameVaultSettings) => void;
	onReindex: () => void;
}

function triggerFileDownload(filename: string, content: string, mimeType: string): void {
	const blob = new Blob([content], { type: mimeType });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function todayStamp(): string {
	const d = new Date();
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${y}-${m}-${day}`;
}

const BACKUP_ERROR_EN_MAP: Record<string, string> = {
	"Arquivo JSON inválido ou corrompido.": "Invalid or corrupted JSON file.",
	"O arquivo não contém um objeto de configurações válido.":
		"The file does not contain a valid settings object.",
	"Formato não reconhecido como backup do Game Vault Hub.":
		"Unrecognized Game Vault Hub backup format.",
};

export const DataTab: React.FC<DataTabProps> = ({
	settings,
	games,
	onImportSettings,
	onReindex,
}) => {
	const { isPt, L, t, formatNumber } = useI18n();
	const [includeApiKeys, setIncludeApiKeys] = useState(false);
	const [importFeedback, setImportFeedback] = useState<{
		type: "ok" | "error";
		text: string;
	} | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const health = useMemo(() => computeVaultHealthSummary(games), [games]);

	const handleExportSettings = () => {
		const json = serializeSettingsBackup(settings, includeApiKeys);
		triggerFileDownload(
			`game-vault-hub-settings-${todayStamp()}.json`,
			json,
			"application/json;charset=utf-8"
		);
		new Notice(
			includeApiKeys
				? L(
						"Configurações exportadas com chaves de API incluídas.",
						"Settings exported with API keys included."
					)
				: L(
						"Configurações exportadas (chaves de API omitidas por segurança).",
						"Settings exported (API keys omitted for security)."
					),
			4000
		);
	};

	const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;

		try {
			const text = await file.text();
			const result = parseSettingsBackup(text, settings);
			if (!result.ok) {
				const errMsg = isPt
					? result.error
					: (BACKUP_ERROR_EN_MAP[result.error] ?? result.error);
				setImportFeedback({ type: "error", text: errMsg });
				new Notice(errMsg, 5000);
				return;
			}
			onImportSettings(result.settings);
			const msg = result.importedApiKeys
				? L(
						"Configurações e chaves de API importadas com sucesso.",
						"Settings and API keys imported successfully."
					)
				: L(
						"Configurações importadas! Suas chaves de API atuais foram mantidas.",
						"Settings imported! Your existing API keys were kept."
					);
			setImportFeedback({ type: "ok", text: msg });
			new Notice(msg, 4500);
		} catch {
			const msg = L(
				"Não foi possível ler o arquivo selecionado.",
				"Could not read the selected file."
			);
			setImportFeedback({ type: "error", text: msg });
			new Notice(msg, 5000);
		}
	};

	const handleExportCsv = () => {
		const csv = exportGamesToCsv(games);
		triggerFileDownload(
			`game-vault-catalog-${todayStamp()}.csv`,
			csv,
			"text/csv;charset=utf-8"
		);
		new Notice(
			L(
				`Biblioteca exportada em CSV (${games.length} jogos).`,
				`Library exported to CSV (${games.length} games).`
			),
			4000
		);
	};

	const handleExportJson = () => {
		const json = exportGamesToJson(games);
		triggerFileDownload(
			`game-vault-catalog-${todayStamp()}.json`,
			json,
			"application/json;charset=utf-8"
		);
		new Notice(
			L(
				`Biblioteca exportada em JSON (${games.length} jogos).`,
				`Library exported to JSON (${games.length} games).`
			),
			4000
		);
	};

	const coverPct =
		health.total > 0 ? Math.round((health.withCover / health.total) * 100) : 0;

	return (
		<div className="gvh-st-stack">
			{/* Live Vault Health Summary */}
			<SettingsCard
				icon={<DatabaseIcon size={16} />}
				title={L("Resumo do cofre indexado", "Indexed vault summary")}
				description={L(
					"Panorama instantâneo das suas notas Markdown reconhecidas pelo Game Vault Hub.",
					"Live overview of your Markdown notes recognized by Game Vault Hub."
				)}
				right={
					<button type="button" className="gvh-st-ghost-btn" onClick={onReindex}>
						<RefreshIcon size={13} />
						<span>{L("Reindexar cofre", "Reindex vault")}</span>
					</button>
				}
			>
				<div className="gvh-st-kpi-grid">
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.total}</span>
						<span className="gvh-st-kpi-label">{L("Total de jogos", "Total games")}</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">
							{health.withCover}
							<small> ({coverPct}%)</small>
						</span>
						<span className="gvh-st-kpi-label">{L("Com capa", "With cover")}</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.missingCover}</span>
						<span className="gvh-st-kpi-label">{t("common.noCover")}</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.withRating}</span>
						<span className="gvh-st-kpi-label">{L("Com nota", "Rated")}</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.favorites}</span>
						<span className="gvh-st-kpi-label">{t("common.favorites")}</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.platinum}</span>
						<span className="gvh-st-kpi-label">{L("Platinas", "Platinums")}</span>
					</div>
				</div>

				<div className="gvh-st-health-strip">
					<span>
						<strong>{formatNumber(health.totalHours, 1)}h</strong>{" "}
						{L("registradas no total", "logged in total")}
					</span>
					<span>·</span>
					<span>
						<strong>{health.rawgLinked}</strong> {L("vinculados à RAWG", "linked to RAWG")}
					</span>
					<span>·</span>
					<span>
						<strong>{health.missingRating}</strong> {L("sem avaliação", "unrated")}
					</span>
				</div>
			</SettingsCard>

			{/* Settings Backup & Restore */}
			<SettingsCard
				icon={<DownloadIcon size={16} />}
				title={L("Backup das configurações", "Settings backup")}
				description={L(
					"Salve suas preferências visuais, grid, badges e caminhos em um arquivo JSON ou restaure em outro dispositivo.",
					"Save your visual preferences, grid, badges, and folder paths to a JSON file, or restore them on another device."
				)}
			>
				<label className="gvh-st-checkbox-row">
					<input
						type="checkbox"
						checked={includeApiKeys}
						onChange={(e) => setIncludeApiKeys(e.target.checked)}
					/>
					<span>
						{L(
							"Incluir chaves de API (RAWG / IGDB / SteamGridDB / Steam) no arquivo exportado",
							"Include API keys (RAWG / IGDB / SteamGridDB / Steam) in the exported file"
						)}{" "}
						<small className="gvh-st-muted">
							{L("(desmarcado por padrão por segurança)", "(unchecked by default for security)")}
						</small>
					</span>
				</label>

				<div className="gvh-st-actions-row">
					<button
						type="button"
						className="gvh-st-accent-btn"
						onClick={handleExportSettings}
					>
						<DownloadIcon size={14} />
						<span>{L("Exportar configurações (.json)", "Export settings (.json)")}</span>
					</button>

					<button
						type="button"
						className="gvh-st-ghost-btn"
						onClick={() => fileInputRef.current?.click()}
					>
						<UploadIcon size={14} />
						<span>{L("Importar configurações (.json)", "Import settings (.json)")}</span>
					</button>

					<input
						ref={fileInputRef}
						type="file"
						accept="application/json,.json"
						className="gvh-st-hidden-input"
						onChange={(e) => void handleImportFile(e)}
					/>
				</div>

				{importFeedback && (
					<div className={`gvh-st-inline-status is-${importFeedback.type}`}>
						{importFeedback.type === "ok" && <CheckIcon size={14} />}
						<span>{importFeedback.text}</span>
					</div>
				)}
			</SettingsCard>

			{/* Export Full Game Library (CSV & JSON) */}
			<SettingsCard
				icon={<FileTextIcon size={16} />}
				title={L("Exportar catálogo de jogos", "Export game catalog")}
				description={L(
					"Gera uma cópia completa da sua coleção para abrir no Excel/Google Sheets ou guardar como backup externo.",
					"Generates a full copy of your collection to open in Excel/Google Sheets or keep as an external backup."
				)}
				right={
					<span className="gvh-st-pill-badge">
						{games.length} {games.length === 1 ? t("common.game") : t("common.games")}
					</span>
				}
			>
				<div className="gvh-st-export-grid">
					<div className="gvh-st-export-box">
						<div className="gvh-st-export-title">
							{L("Planilha CSV (Excel / Sheets)", "CSV spreadsheet (Excel / Sheets)")}
						</div>
						<div className="gvh-st-export-desc">
							{L(
								"Inclui 28 colunas com título, status, nota, Metacritic, horas, valores, datas e plataformas em UTF-8 com acentuação pronta para Excel.",
								"Includes 28 columns with title, status, rating, Metacritic, hours, prices, dates, and platforms in Excel-ready UTF-8."
							)}
						</div>
						<button
							type="button"
							className="gvh-st-ghost-btn"
							disabled={games.length === 0}
							onClick={handleExportCsv}
						>
							<DownloadIcon size={14} />
							<span>{L("Exportar biblioteca (.csv)", "Export library (.csv)")}</span>
						</button>
					</div>

					<div className="gvh-st-export-box">
						<div className="gvh-st-export-title">
							{L("Snapshot estruturado (.json)", "Structured snapshot (.json)")}
						</div>
						<div className="gvh-st-export-desc">
							{L(
								"Exporta todos os campos normalizados da coleção, incluindo observações, listas de gêneros, tags e caminhos de capas.",
								"Exports all normalized collection fields, including notes, genre lists, tags, and cover paths."
							)}
						</div>
						<button
							type="button"
							className="gvh-st-ghost-btn"
							disabled={games.length === 0}
							onClick={handleExportJson}
						>
							<DownloadIcon size={14} />
							<span>{L("Exportar biblioteca (.json)", "Export library (.json)")}</span>
						</button>
					</div>
				</div>
			</SettingsCard>
		</div>
	);
};

