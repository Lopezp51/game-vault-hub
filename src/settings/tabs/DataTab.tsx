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

export const DataTab: React.FC<DataTabProps> = ({
	settings,
	games,
	onImportSettings,
	onReindex,
}) => {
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
				? "Configurações exportadas com chaves de API incluídas."
				: "Configurações exportadas (chaves de API omitidas por segurança).",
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
				setImportFeedback({ type: "error", text: result.error });
				new Notice(result.error, 5000);
				return;
			}
			onImportSettings(result.settings);
			const msg = result.importedApiKeys
				? "Configurações e chaves de API importadas com sucesso."
				: "Configurações importadas! Suas chaves de API atuais foram mantidas.";
			setImportFeedback({ type: "ok", text: msg });
			new Notice(msg, 4500);
		} catch {
			const msg = "Não foi possível ler o arquivo selecionado.";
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
		new Notice(`Biblioteca exportada em CSV (${games.length} jogos).`, 4000);
	};

	const handleExportJson = () => {
		const json = exportGamesToJson(games);
		triggerFileDownload(
			`game-vault-catalog-${todayStamp()}.json`,
			json,
			"application/json;charset=utf-8"
		);
		new Notice(`Biblioteca exportada em JSON (${games.length} jogos).`, 4000);
	};

	const coverPct =
		health.total > 0 ? Math.round((health.withCover / health.total) * 100) : 0;

	return (
		<div className="gvh-st-stack">
			{/* Live Vault Health Summary */}
			<SettingsCard
				icon={<DatabaseIcon size={16} />}
				title="Resumo do cofre indexado"
				description="Panorama instantâneo das suas notas Markdown reconhecidas pelo Game Vault Hub."
				right={
					<button type="button" className="gvh-st-ghost-btn" onClick={onReindex}>
						<RefreshIcon size={13} />
						<span>Reindexar cofre</span>
					</button>
				}
			>
				<div className="gvh-st-kpi-grid">
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.total}</span>
						<span className="gvh-st-kpi-label">Total de jogos</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">
							{health.withCover}
							<small> ({coverPct}%)</small>
						</span>
						<span className="gvh-st-kpi-label">Com capa</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.missingCover}</span>
						<span className="gvh-st-kpi-label">Sem capa</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.withRating}</span>
						<span className="gvh-st-kpi-label">Com nota</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.favorites}</span>
						<span className="gvh-st-kpi-label">Favoritos</span>
					</div>
					<div className="gvh-st-kpi">
						<span className="gvh-st-kpi-val">{health.platinum}</span>
						<span className="gvh-st-kpi-label">Platinas</span>
					</div>
				</div>

				<div className="gvh-st-health-strip">
					<span>
						<strong>{health.totalHours.toLocaleString("pt-BR")}h</strong> registradas no
						total
					</span>
					<span>·</span>
					<span>
						<strong>{health.rawgLinked}</strong> vinculados à RAWG
					</span>
					<span>·</span>
					<span>
						<strong>{health.missingRating}</strong> sem avaliação
					</span>
				</div>
			</SettingsCard>

			{/* Settings Backup & Restore */}
			<SettingsCard
				icon={<DownloadIcon size={16} />}
				title="Backup das configurações"
				description="Salve suas preferências visuais, grid, badges e caminhos em um arquivo JSON ou restaure em outro dispositivo."
			>
				<label className="gvh-st-checkbox-row">
					<input
						type="checkbox"
						checked={includeApiKeys}
						onChange={(e) => setIncludeApiKeys(e.target.checked)}
					/>
					<span>
						Incluir chaves de API (RAWG / SteamGridDB) no arquivo exportado{" "}
						<small className="gvh-st-muted">(desmarcado por padrão por segurança)</small>
					</span>
				</label>

				<div className="gvh-st-actions-row">
					<button
						type="button"
						className="gvh-st-accent-btn"
						onClick={handleExportSettings}
					>
						<DownloadIcon size={14} />
						<span>Exportar configurações (.json)</span>
					</button>

					<button
						type="button"
						className="gvh-st-ghost-btn"
						onClick={() => fileInputRef.current?.click()}
					>
						<UploadIcon size={14} />
						<span>Importar configurações (.json)</span>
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
				title="Exportar catálogo de jogos"
				description="Gera uma cópia completa da sua coleção para abrir no Excel/Google Sheets ou guardar como backup externo."
				right={
					<span className="gvh-st-pill-badge">
						{games.length} {games.length === 1 ? "jogo" : "jogos"}
					</span>
				}
			>
				<div className="gvh-st-export-grid">
					<div className="gvh-st-export-box">
						<div className="gvh-st-export-title">Planilha CSV (Excel / Sheets)</div>
						<div className="gvh-st-export-desc">
							Inclui 27 colunas com título, status, nota, Metacritic, horas, valores,
							datas e plataformas em UTF-8 com acentuação pronta para Excel.
						</div>
						<button
							type="button"
							className="gvh-st-ghost-btn"
							disabled={games.length === 0}
							onClick={handleExportCsv}
						>
							<DownloadIcon size={14} />
							<span>Exportar biblioteca (.csv)</span>
						</button>
					</div>

					<div className="gvh-st-export-box">
						<div className="gvh-st-export-title">Snapshot estruturado (.json)</div>
						<div className="gvh-st-export-desc">
							Exporta todos os campos normalizados da coleção, incluindo observações,
							listas de gêneros, tags e caminhos de capas.
						</div>
						<button
							type="button"
							className="gvh-st-ghost-btn"
							disabled={games.length === 0}
							onClick={handleExportJson}
						>
							<DownloadIcon size={14} />
							<span>Exportar biblioteca (.json)</span>
						</button>
					</div>
				</div>
			</SettingsCard>
		</div>
	);
};

