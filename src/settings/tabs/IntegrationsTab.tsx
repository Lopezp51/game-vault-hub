import React, { useMemo, useRef, useState } from "react";
import { Notice } from "obsidian";
import type { GameVaultSettings, SteamOwnedGame } from "../../types/game";
import { testRawgConnection } from "../../providers/rawgProvider";
import { testSteamGridDbConnection } from "../../providers/steamGridDbProvider";
import { getSteamStoreUrl, testSteamConnection } from "../../providers/steamProvider";
import type { SteamSyncCandidate, SteamSyncPlan } from "../../data/steamSync";
import type {
	SteamAchievementCandidate,
	SteamSyncService,
} from "../../data/steamSyncService";
import {
	CheckIcon,
	ExternalLinkIcon,
	EyeIcon,
	EyeOffIcon,
	GamepadIcon,
	PlugIcon,
	RefreshIcon,
	SearchIcon,
	ShieldIcon,
	SteamIcon,
	TrophyIcon,
} from "../../ui/icons/ConsoleIcons";
import { SegmentedControl, SettingsCard } from "../components/SettingsPrimitives";

interface IntegrationsTabProps {
	settings: GameVaultSettings;
	steamSyncService: SteamSyncService;
	onUpdate: (patch: Partial<GameVaultSettings>, immediate?: boolean) => void;
	onAfterVaultChange: () => void;
}

type IntegrationSubTab = "providers" | "sync";
type ProviderId = "rawg" | "steamgriddb" | "steam";

interface TestResultState {
	status: "idle" | "testing" | "ok" | "error";
	message: string;
}

function formatSyncTimestamp(iso: string): string {
	if (!iso) return "Nunca sincronizado";
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleString("pt-BR", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}

export const IntegrationsTab: React.FC<IntegrationsTabProps> = ({
	settings,
	steamSyncService,
	onUpdate,
	onAfterVaultChange,
}) => {
	const [subTab, setSubTab] = useState<IntegrationSubTab>("providers");
	const [selectedProvider, setSelectedProvider] = useState<ProviderId>("rawg");
	const [revealRawg, setRevealRawg] = useState(false);
	const [revealSgdb, setRevealSgdb] = useState(false);
	const [revealSteam, setRevealSteam] = useState(false);

	const [rawgTest, setRawgTest] = useState<TestResultState>({ status: "idle", message: "" });
	const [sgdbTest, setSgdbTest] = useState<TestResultState>({ status: "idle", message: "" });
	const [steamTest, setSteamTest] = useState<TestResultState>({ status: "idle", message: "" });

	// Sync state
	const [analyzing, setAnalyzing] = useState(false);
	const [syncError, setSyncError] = useState<string | null>(null);
	const [plan, setPlan] = useState<SteamSyncPlan | null>(null);
	const [selectedSyncKeys, setSelectedSyncKeys] = useState<Set<string>>(new Set());
	const [applyingSync, setApplyingSync] = useState(false);

	// Achievements batch state
	const [checkingAch, setCheckingAch] = useState(false);
	const [achProgress, setAchProgress] = useState<{ cur: number; total: number; title: string }>({
		cur: 0,
		total: 0,
		title: "",
	});
	const [achCheckedTotal, setAchCheckedTotal] = useState<number | null>(null);
	const [achCandidates, setAchCandidates] = useState<SteamAchievementCandidate[]>([]);
	const [selectedAchPaths, setSelectedAchPaths] = useState<Set<string>>(new Set());
	const [applyingAch, setApplyingAch] = useState(false);
	const cancelAchRef = useRef(false);

	// Missing games import state
	const [missingSearch, setMissingSearch] = useState("");
	const [missingOnlyPlayed, setMissingOnlyPlayed] = useState(true);
	const [selectedImportIds, setSelectedImportIds] = useState<Set<number>>(new Set());
	const [importing, setImporting] = useState(false);
	const [importProgress, setImportProgress] = useState<{ cur: number; total: number; title: string }>({
		cur: 0,
		total: 0,
		title: "",
	});
	const cancelImportRef = useRef(false);

	const rawgConfigured = settings.rawgApiKey.trim().length > 0;
	const sgdbConfigured = settings.steamGridDbApiKey.trim().length > 0;
	const steamConfigured =
		settings.steamApiKey.trim().length > 0 &&
		(settings.steamResolvedId64.trim().length > 0 || settings.steamId.trim().length > 0);
	const configuredCount =
		(rawgConfigured ? 1 : 0) + (sgdbConfigured ? 1 : 0) + (steamConfigured ? 1 : 0);

	const getDotClass = (configured: boolean, test: TestResultState): string => {
		if (test.status === "ok") return "is-green";
		if (test.status === "error") return "is-red";
		if (configured) return "is-yellow";
		return "is-red";
	};

	const handleTestRawg = async () => {
		setRawgTest({ status: "testing", message: "Testando conexão com a RAWG..." });
		const res = await testRawgConnection(settings.rawgApiKey);
		setRawgTest({ status: res.ok ? "ok" : "error", message: res.message });
		new Notice(res.message, 4500);
	};

	const handleTestSgdb = async () => {
		setSgdbTest({ status: "testing", message: "Testando conexão com o SteamGridDB..." });
		const res = await testSteamGridDbConnection(settings.steamGridDbApiKey);
		setSgdbTest({ status: res.ok ? "ok" : "error", message: res.message });
		new Notice(res.message, 4500);
	};

	const handleTestSteam = async () => {
		setSteamTest({ status: "testing", message: "Validando chave e perfil na Steam..." });
		const res = await testSteamConnection(settings.steamApiKey, settings.steamId);
		setSteamTest({ status: res.ok ? "ok" : "error", message: res.message });
		if (res.steamId64) {
			onUpdate(
				{
					steamResolvedId64: res.steamId64,
					steamProfileName: res.personaName ?? settings.steamProfileName,
				},
				true
			);
		}
		new Notice(res.message, 5000);
	};

	const candidateKey = (c: SteamSyncCandidate) => `${c.game.filePath}::${c.owned.appId}`;

	const allSyncCandidates = useMemo(() => {
		if (!plan) return [];
		return [...plan.linkedUpdates, ...plan.autoMatches, ...plan.reviewMatches];
	}, [plan]);

	const handleAnalyzeSteam = async () => {
		setAnalyzing(true);
		setSyncError(null);
		try {
			const res = await steamSyncService.analyzeLibrary();
			setPlan(res.plan);
			// Auto-select high-confidence linked updates & exact auto-matches; leave reviewMatches unchecked!
			const defaults = new Set<string>();
			for (const c of res.plan.linkedUpdates) defaults.add(candidateKey(c));
			for (const c of res.plan.autoMatches) defaults.add(candidateKey(c));
			setSelectedSyncKeys(defaults);
			setSelectedImportIds(new Set());
			new Notice(
				`Biblioteca Steam analisada: ${res.plan.totalOwnedGames} jogos encontrados.`,
				3500
			);
		} catch (err) {
			const msg = err instanceof Error ? err.message : "Erro ao analisar biblioteca Steam.";
			setSyncError(msg);
			new Notice(msg, 5000);
		} finally {
			setAnalyzing(false);
		}
	};

	const toggleSyncKey = (key: string) => {
		setSelectedSyncKeys((prev) => {
			const next = new Set(prev);
			if (next.has(key)) next.delete(key);
			else next.add(key);
			return next;
		});
	};

	const handleApplySelectedSync = async () => {
		if (!plan || applyingSync) return;
		const chosen = allSyncCandidates.filter((c) => selectedSyncKeys.has(candidateKey(c)));
		if (chosen.length === 0) return;
		setApplyingSync(true);
		try {
			const count = await steamSyncService.applySyncCandidates(chosen);
			onAfterVaultChange();
			new Notice(`Steam: ${count} nota(s) atualizada(s) com sucesso!`, 4500);
			await handleAnalyzeSteam();
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao aplicar atualizações.", 5000);
		} finally {
			setApplyingSync(false);
		}
	};

	const handleCheckAchievements = async () => {
		if (checkingAch) return;
		cancelAchRef.current = false;
		setCheckingAch(true);
		setAchCandidates([]);
		setSelectedAchPaths(new Set());
		setAchCheckedTotal(null);
		try {
			const res = await steamSyncService.checkAchievementsBatch(
				(cur, total, title) => setAchProgress({ cur, total, title }),
				() => cancelAchRef.current
			);
			setAchCheckedTotal(res.checked);
			setAchCandidates(res.candidates);
			setSelectedAchPaths(new Set(res.candidates.map((c) => c.game.filePath)));
			new Notice(
				res.candidates.length > 0
					? `${res.candidates.length} jogo(s) com novidades de conquistas/comunidade (${res.checked} verificados)!`
					: `Tudo em dia — nenhuma novidade em conquistas ou notas (${res.checked} verificados).`,
				4500
			);
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao verificar conquistas.", 5000);
		} finally {
			setCheckingAch(false);
		}
	};

	const handleApplyAchievements = async () => {
		if (applyingAch) return;
		const chosen = achCandidates.filter((c) => selectedAchPaths.has(c.game.filePath));
		if (chosen.length === 0) return;
		setApplyingAch(true);
		try {
			const count = await steamSyncService.applyAchievementCandidates(chosen);
			onAfterVaultChange();
			setAchCandidates((prev) => prev.filter((c) => !selectedAchPaths.has(c.game.filePath)));
			setSelectedAchPaths(new Set());
			new Notice(`${count} nota(s) atualizadas com conquistas e notas da Steam!`, 4500);
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro ao aplicar platinas.", 5000);
		} finally {
			setApplyingAch(false);
		}
	};

	const visibleMissingGames = useMemo<SteamOwnedGame[]>(() => {
		if (!plan) return [];
		const q = missingSearch.trim().toLowerCase();
		return plan.missingFromVault.filter((g) => {
			if (missingOnlyPlayed && g.playtimeMinutes <= 0) return false;
			if (q && !g.name.toLowerCase().includes(q) && !String(g.appId).includes(q)) return false;
			return true;
		});
	}, [plan, missingSearch, missingOnlyPlayed]);

	const toggleImportId = (appId: number) => {
		setSelectedImportIds((prev) => {
			const next = new Set(prev);
			if (next.has(appId)) next.delete(appId);
			else next.add(appId);
			return next;
		});
	};

	const handleIgnoreApp = (appId: number) => {
		const nextIgnored = Array.from(new Set([...settings.steamIgnoredAppIds, appId]));
		onUpdate({ steamIgnoredAppIds: nextIgnored }, true);
		setSelectedImportIds((prev) => {
			const next = new Set(prev);
			next.delete(appId);
			return next;
		});
		setPlan((prev) => {
			if (!prev) return prev;
			const target = prev.missingFromVault.find((g) => g.appId === appId);
			if (!target) return prev;
			return {
				...prev,
				missingFromVault: prev.missingFromVault.filter((g) => g.appId !== appId),
				ignoredFromVault: [...prev.ignoredFromVault, target],
			};
		});
	};

	const handleRestoreIgnoredApp = (appId: number) => {
		const nextIgnored = settings.steamIgnoredAppIds.filter((id) => id !== appId);
		onUpdate({ steamIgnoredAppIds: nextIgnored }, true);
		setPlan((prev) => {
			if (!prev) return prev;
			const target = prev.ignoredFromVault.find((g) => g.appId === appId);
			if (!target) return prev;
			return {
				...prev,
				ignoredFromVault: prev.ignoredFromVault.filter((g) => g.appId !== appId),
				missingFromVault: [target, ...prev.missingFromVault].sort(
					(a, b) => b.playtimeMinutes - a.playtimeMinutes
				),
			};
		});
	};

	const handleImportSelected = async () => {
		if (!plan || importing) return;
		const chosen = plan.missingFromVault.filter((g) => selectedImportIds.has(g.appId));
		if (chosen.length === 0) return;

		cancelImportRef.current = false;
		setImporting(true);
		try {
			const results = await steamSyncService.importSteamGames(
				chosen,
				(cur, total, title) => setImportProgress({ cur, total, title }),
				() => cancelImportRef.current
			);
			const okCount = results.filter((r) => r.ok).length;
			const failCount = results.length - okCount;
			onAfterVaultChange();
			new Notice(
				`Importação concluída: ${okCount} jogo(s) criados no Vault${
					failCount > 0 ? ` (${failCount} falha(s))` : ""
				}.`,
				5000
			);
			setSelectedImportIds(new Set());
			await handleAnalyzeSteam();
		} catch (err) {
			new Notice(err instanceof Error ? err.message : "Erro durante importação.", 5000);
		} finally {
			setImporting(false);
		}
	};

	return (
		<div className="gvh-st-stack">
			{/* Security Callout Banner (Lorebase style) */}
			<div className="gvh-st-callout">
				<ShieldIcon size={16} className="gvh-st-callout-icon" />
				<div className="gvh-st-callout-text">
					Suas chaves de API ficam salvas localmente em{" "}
					<code>.obsidian/plugins/game-vault-hub/data.json</code> (já ignorado no Git).
					Evite compartilhar esse arquivo publicamente.
				</div>
			</div>

			{/* Sub-tabs: Providers | Sync */}
			<div className="gvh-st-subtabs-row">
				<SegmentedControl<IntegrationSubTab>
					compact
					value={subTab}
					onChange={setSubTab}
					options={[
						{ value: "providers", label: "Provedores", icon: <PlugIcon size={14} /> },
						{ value: "sync", label: "Sincronização", icon: <RefreshIcon size={14} /> },
					]}
				/>
			</div>

			{subTab === "providers" ? (
				<>
					{/* Provider Status Matrix Card */}
					<SettingsCard
						icon={<PlugIcon size={16} />}
						title="Provedores de metadados, arte e bibliotecas"
						description="Clique em um provedor abaixo para configurar a chave de API e testar a conexão."
						right={<span className="gvh-st-pill-badge">{configuredCount}/3 configurados</span>}
					>
						<div className="gvh-st-provider-matrix">
							<div className="gvh-st-provider-row">
								<span className="gvh-st-provider-cat">
									<GamepadIcon size={15} />
									<span>Jogos</span>
								</span>
								<div className="gvh-st-provider-pills">
									<button
										type="button"
										className={`gvh-st-provider-pill ${selectedProvider === "rawg" ? "is-selected" : ""}`}
										onClick={() => setSelectedProvider("rawg")}
									>
										<span
											className={`gvh-st-status-dot ${getDotClass(rawgConfigured, rawgTest)}`}
										/>
										<span>RAWG</span>
									</button>

									<button
										type="button"
										className={`gvh-st-provider-pill ${selectedProvider === "steamgriddb" ? "is-selected" : ""}`}
										onClick={() => setSelectedProvider("steamgriddb")}
									>
										<span
											className={`gvh-st-status-dot ${getDotClass(sgdbConfigured, sgdbTest)}`}
										/>
										<span>SteamGridDB</span>
									</button>

									<button
										type="button"
										className={`gvh-st-provider-pill ${selectedProvider === "steam" ? "is-selected" : ""}`}
										onClick={() => setSelectedProvider("steam")}
									>
										<span
											className={`gvh-st-status-dot ${getDotClass(steamConfigured, steamTest)}`}
										/>
										<span>Steam Web API</span>
									</button>
								</div>
							</div>

							<div className="gvh-st-status-legend">
								<span>
									<span className="gvh-st-status-dot is-green" /> Validado
								</span>
								<span>
									<span className="gvh-st-status-dot is-yellow" /> Chave salva
								</span>
								<span>
									<span className="gvh-st-status-dot is-red" /> Não configurado / erro
								</span>
							</div>
						</div>
					</SettingsCard>

					{/* Selected Provider Detail Card */}
					{selectedProvider === "rawg" && (
						<SettingsCard
							icon={<PlugIcon size={16} />}
							title="RAWG Video Games Database"
							description="Busca automática de metadados: título, lançamento, gêneros (EN), Metacritic, tempo estimado, desenvolvedora, publicadora e plataformas."
							right={
								<a
									className="gvh-st-ext-link"
									href="https://rawg.io/apidocs"
									target="_blank"
									rel="noopener noreferrer"
								>
									<span>Obter chave</span>
									<ExternalLinkIcon size={13} />
								</a>
							}
						>
							<div className="gvh-st-key-row">
								<div className="gvh-st-secret-wrap">
									<input
										type={revealRawg ? "text" : "password"}
										className="gvh-st-secret-input"
										placeholder="Cole sua RAWG API key..."
										value={settings.rawgApiKey}
										onChange={(e) => {
											setRawgTest({ status: "idle", message: "" });
											onUpdate({ rawgApiKey: e.target.value.trim() }, false);
										}}
									/>
									<button
										type="button"
										className="gvh-st-eye-btn"
										title={revealRawg ? "Ocultar chave" : "Mostrar chave"}
										aria-label={revealRawg ? "Ocultar chave" : "Mostrar chave"}
										onClick={() => setRevealRawg((v) => !v)}
									>
										{revealRawg ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
									</button>
								</div>

								<button
									type="button"
									className="gvh-st-accent-btn"
									disabled={rawgTest.status === "testing"}
									onClick={() => void handleTestRawg()}
								>
									{rawgTest.status === "testing" ? "Testando..." : "Testar conexão"}
								</button>
							</div>

							{rawgTest.message && (
								<div className={`gvh-st-inline-status is-${rawgTest.status}`}>
									{rawgTest.status === "ok" && <CheckIcon size={14} />}
									<span>{rawgTest.message}</span>
								</div>
							)}
						</SettingsCard>
					)}

					{selectedProvider === "steamgriddb" && (
						<SettingsCard
							icon={<PlugIcon size={16} />}
							title="SteamGridDB"
							description="Busca capas verticais 600×900 (pôsteres sem texto cortado) e banners horizontais (heroes) salvos localmente no seu cofre."
							right={
								<a
									className="gvh-st-ext-link"
									href="https://www.steamgriddb.com/profile/preferences/api"
									target="_blank"
									rel="noopener noreferrer"
								>
									<span>Obter chave</span>
									<ExternalLinkIcon size={13} />
								</a>
							}
						>
							<div className="gvh-st-key-row">
								<div className="gvh-st-secret-wrap">
									<input
										type={revealSgdb ? "text" : "password"}
										className="gvh-st-secret-input"
										placeholder="Cole sua SteamGridDB API key..."
										value={settings.steamGridDbApiKey}
										onChange={(e) => {
											setSgdbTest({ status: "idle", message: "" });
											onUpdate({ steamGridDbApiKey: e.target.value.trim() }, false);
										}}
									/>
									<button
										type="button"
										className="gvh-st-eye-btn"
										title={revealSgdb ? "Ocultar chave" : "Mostrar chave"}
										aria-label={revealSgdb ? "Ocultar chave" : "Mostrar chave"}
										onClick={() => setRevealSgdb((v) => !v)}
									>
										{revealSgdb ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
									</button>
								</div>

								<button
									type="button"
									className="gvh-st-accent-btn"
									disabled={sgdbTest.status === "testing"}
									onClick={() => void handleTestSgdb()}
								>
									{sgdbTest.status === "testing" ? "Testando..." : "Testar conexão"}
								</button>
							</div>

							{sgdbTest.message && (
								<div className={`gvh-st-inline-status is-${sgdbTest.status}`}>
									{sgdbTest.status === "ok" && <CheckIcon size={14} />}
									<span>{sgdbTest.message}</span>
								</div>
							)}
						</SettingsCard>
					)}

					{selectedProvider === "steam" && (
						<SettingsCard
							icon={<SteamIcon size={16} />}
							title="Steam Web API"
							description="Sincronize horas jogadas, última sessão, conquistas 100% (platina) e importe jogos faltantes diretamente da sua conta Steam."
							right={
								<a
									className="gvh-st-ext-link"
									href="https://steamcommunity.com/dev/apikey"
									target="_blank"
									rel="noopener noreferrer"
								>
									<span>Obter API Key</span>
									<ExternalLinkIcon size={13} />
								</a>
							}
						>
							<div className="gvh-st-steam-form">
								<label className="gvh-st-field-block">
									<span className="gvh-st-field-label">Steam Web API Key</span>
									<div className="gvh-st-secret-wrap">
										<input
											type={revealSteam ? "text" : "password"}
											className="gvh-st-secret-input"
											placeholder="Cole sua Steam Web API key..."
											value={settings.steamApiKey}
											onChange={(e) => {
												setSteamTest({ status: "idle", message: "" });
												onUpdate({ steamApiKey: e.target.value.trim() }, false);
											}}
										/>
										<button
											type="button"
											className="gvh-st-eye-btn"
											title={revealSteam ? "Ocultar chave" : "Mostrar chave"}
											aria-label={revealSteam ? "Ocultar chave" : "Mostrar chave"}
											onClick={() => setRevealSteam((v) => !v)}
										>
											{revealSteam ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
										</button>
									</div>
								</label>

								<label className="gvh-st-field-block">
									<span className="gvh-st-field-label">
										SteamID64, Vanity Name ou URL do Perfil
									</span>
									<div className="gvh-st-key-row">
										<input
											type="text"
											className="gvh-st-text-input"
											placeholder="Ex.: 76561198... ou https://steamcommunity.com/id/seu_perfil"
											value={settings.steamId}
											onChange={(e) => {
												setSteamTest({ status: "idle", message: "" });
												onUpdate(
													{
														steamId: e.target.value.trim(),
														steamResolvedId64: "",
													},
													false
												);
											}}
										/>
										<button
											type="button"
											className="gvh-st-accent-btn"
											disabled={steamTest.status === "testing"}
											onClick={() => void handleTestSteam()}
										>
											{steamTest.status === "testing" ? "Testando..." : "Testar conexão"}
										</button>
									</div>
								</label>

								{settings.steamResolvedId64 && (
									<div className="gvh-st-steam-resolved">
										<span>
											Perfil:{" "}
											<strong>{settings.steamProfileName || settings.steamResolvedId64}</strong>
										</span>
										<code>ID64: {settings.steamResolvedId64}</code>
										<button
											type="button"
											className="gvh-link-btn"
											onClick={() => setSubTab("sync")}
										>
											Ir para Sincronização →
										</button>
									</div>
								)}

								{steamTest.message && (
									<div className={`gvh-st-inline-status is-${steamTest.status}`}>
										{steamTest.status === "ok" && <CheckIcon size={14} />}
										<span>{steamTest.message}</span>
									</div>
								)}
							</div>
						</SettingsCard>
					)}
				</>
			) : (
				/* ==================== SYNC SUB-TAB ==================== */
				<div className="gvh-st-stack">
					<SettingsCard
						icon={<SteamIcon size={16} />}
						title="Sincronização Steam Web API"
						description={
							steamConfigured
								? `Conta: ${settings.steamProfileName || settings.steamId} · Último sync: ${formatSyncTimestamp(settings.steamLastSyncAt)}`
								: "Configure sua Steam Web API Key e SteamID na aba Provedores para habilitar a sincronização."
						}
						right={
							steamConfigured ? (
								<button
									type="button"
									className="gvh-st-accent-btn"
									disabled={analyzing || applyingSync || importing}
									onClick={() => void handleAnalyzeSteam()}
								>
									<RefreshIcon size={13} />
									<span>{analyzing ? "Analisando..." : "Analisar biblioteca"}</span>
								</button>
							) : (
								<button
									type="button"
									className="gvh-st-accent-btn"
									onClick={() => {
										setSelectedProvider("steam");
										setSubTab("providers");
									}}
								>
									Configurar Steam →
								</button>
							)
						}
					>
						{syncError && (
							<div className="gvh-st-inline-status is-error">
								<span>{syncError}</span>
							</div>
						)}

						{!plan ? (
							<div className="gvh-st-upcoming-body">
								<p>
									Clique em <strong>Analisar biblioteca</strong> para cruzar seus jogos da
									Steam com o Vault sem modificar nada ainda. Você revisa o preview antes de
									gravar:
								</p>
								<ul>
									<li>
										<strong>Horas e última sessão:</strong> 1 casa decimal, nunca diminui horas
										existentes nem retrocede <code>ultima_sessao</code>.
									</li>
									<li>
										<strong>Auto-vínculo seguro:</strong> vincula <code>steam_appid</code>{" "}
										apenas em notas PC/Steam ou sem plataforma (notas de console nunca são
										tocadas).
									</li>
									<li>
										<strong>Importação híbrida:</strong> cria notas faltantes com metadados
										RAWG + capa vertical 600×900 e hero direto do CDN da Steam.
									</li>
								</ul>
							</div>
						) : (
							<div className="gvh-st-sync-kpis">
								<div className="gvh-st-sync-kpi">
									<span>Na Steam</span>
									<strong>{plan.totalOwnedGames}</strong>
								</div>
								<div className="gvh-st-sync-kpi">
									<span>Vinculados</span>
									<strong>{plan.alreadyLinkedCount}</strong>
								</div>
								<div className="gvh-st-sync-kpi is-accent">
									<span>Atualizações</span>
									<strong>{plan.linkedUpdates.length}</strong>
								</div>
								<div className="gvh-st-sync-kpi is-green">
									<span>Auto-match</span>
									<strong>{plan.autoMatches.length}</strong>
								</div>
								<div className="gvh-st-sync-kpi is-amber">
									<span>Revisar</span>
									<strong>{plan.reviewMatches.length}</strong>
								</div>
								<div className="gvh-st-sync-kpi">
									<span>Fora do Vault</span>
									<strong>{plan.missingFromVault.length}</strong>
								</div>
							</div>
						)}
					</SettingsCard>

					{/* BLOCK 1: Linked Updates + Auto-Matches + Review Matches */}
					{plan && allSyncCandidates.length > 0 && (
						<SettingsCard
							icon={<RefreshIcon size={16} />}
							title="Vínculos & Atualizações (Horas / Última Sessão)"
							description={`${selectedSyncKeys.size} de ${allSyncCandidates.length} selecionado(s) para gravar no frontmatter.`}
							right={
								<div className="gvh-st-sync-actions">
									<button
										type="button"
										className="gvh-st-ghost-btn"
										onClick={() => {
											const safe = new Set<string>();
											for (const c of plan.linkedUpdates) safe.add(candidateKey(c));
											for (const c of plan.autoMatches) safe.add(candidateKey(c));
											setSelectedSyncKeys(safe);
										}}
									>
										Seguros
									</button>
									<button
										type="button"
										className="gvh-st-ghost-btn"
										onClick={() => setSelectedSyncKeys(new Set())}
									>
										Nenhum
									</button>
									<button
										type="button"
										className="gvh-st-accent-btn"
										disabled={selectedSyncKeys.size === 0 || applyingSync}
										onClick={() => void handleApplySelectedSync()}
									>
										{applyingSync
											? "Gravando..."
											: `Aplicar (${selectedSyncKeys.size})`}
									</button>
								</div>
							}
						>
							<div className="gvh-st-sync-list">
								{allSyncCandidates.map((item) => {
									const key = candidateKey(item);
									const checked = selectedSyncKeys.has(key);
									return (
										<label
											key={key}
											className={`gvh-st-sync-row ${checked ? "is-checked" : ""}`}
										>
											<input
												type="checkbox"
												checked={checked}
												onChange={() => toggleSyncKey(key)}
											/>
											<div className="gvh-st-sync-row-main">
												<div className="gvh-st-sync-row-title">
													<strong>{item.game.title}</strong>
													{item.kind === "linked-update" && (
														<span className="gvh-st-sync-tag is-update">Atualização</span>
													)}
													{item.kind === "auto-match" && (
														<span className="gvh-st-sync-tag is-auto">Match exato</span>
													)}
													{item.kind === "review-match" && (
														<span className="gvh-st-sync-tag is-review">
															Revisar ({Math.round(item.confidence * 100)}%)
														</span>
													)}
													{item.owned.playtime2WeeksHours > 0 && (
														<span className="gvh-st-sync-tag is-recent">
															🔥 {item.owned.playtime2WeeksHours}h (14d)
														</span>
													)}
												</div>
												{item.game.title.toLowerCase() !== item.owned.name.toLowerCase() && (
													<div className="gvh-st-sync-sub">
														Steam: {item.owned.name} (AppID {item.owned.appId})
													</div>
												)}
												<div className="gvh-st-sync-changes">
													{item.changes.join(" · ")}
												</div>
											</div>
										</label>
									);
								})}
							</div>
						</SettingsCard>
					)}

					{/* BLOCK 2: Achievements Progress + Community Reviews Batch Updater */}
					{steamConfigured && (
						<SettingsCard
							icon={<TrophyIcon size={16} />}
							title="Conquistas & Comunidade Steam"
							description="Sincroniza progresso de conquistas (X/Y · %), marca 100% como platinado, preenche data_inicio vazia pela 1ª conquista e busca a nota da comunidade Steam em PT-BR."
							right={
								checkingAch ? (
									<button
										type="button"
										className="gvh-st-ghost-btn"
										onClick={() => {
											cancelAchRef.current = true;
										}}
									>
										Cancelar
									</button>
								) : (
									<button
										type="button"
										className="gvh-st-accent-btn"
										disabled={applyingAch || analyzing}
										onClick={() => void handleCheckAchievements()}
									>
										<TrophyIcon size={13} />
										<span>Atualizar conquistas e notas</span>
									</button>
								)
							}
						>
							{checkingAch && (
								<div className="gvh-st-progress-box">
									<div className="gvh-st-progress-head">
										<span>
											Verificando {achProgress.cur}/{achProgress.total}:{" "}
											<strong>{achProgress.title}</strong>
										</span>
										<span>
											{achProgress.total > 0
												? `${Math.round((achProgress.cur / achProgress.total) * 100)}%`
												: "0%"}
										</span>
									</div>
									<div className="gvh-st-progress-track">
										<div
											className="gvh-st-progress-fill"
											style={{
												width:
													achProgress.total > 0
														? `${(achProgress.cur / achProgress.total) * 100}%`
														: "0%",
											}}
										/>
									</div>
								</div>
							)}

							{!checkingAch && achCheckedTotal !== null && achCandidates.length === 0 && (
								<div className="gvh-st-inline-status is-ok">
									<CheckIcon size={14} />
									<span>
										{achCheckedTotal} jogo(s) verificados — conquistas e notas da comunidade já estão em dia.
									</span>
								</div>
							)}

							{achCandidates.length > 0 && (
								<div className="gvh-st-stack">
									<div className="gvh-st-sync-list">
										{achCandidates.map((item) => {
											const checked = selectedAchPaths.has(item.game.filePath);
											const sum = item.summary;
											const rev = item.review;
											return (
												<label
													key={item.game.filePath}
													className={`gvh-st-sync-row ${checked ? "is-checked" : ""}`}
												>
													<input
														type="checkbox"
														checked={checked}
														onChange={() =>
															setSelectedAchPaths((prev) => {
																const next = new Set(prev);
																if (next.has(item.game.filePath))
																	next.delete(item.game.filePath);
																else next.add(item.game.filePath);
																return next;
															})
														}
													/>
													<div className="gvh-st-sync-row-main">
														<div className="gvh-st-sync-row-title">
															<strong>{item.game.title}</strong>
															{sum && sum.hasAchievements && (
																<span
																	className={`gvh-st-sync-tag ${
																		sum.isCompleted
																			? "is-plat"
																			: sum.percent >= 80
																				? "is-almost"
																				: "is-update"
																	}`}
																>
																	{sum.isCompleted ? "🏆 " : sum.percent >= 80 ? "🎯 " : ""}
																	{sum.unlocked}/{sum.total} ({sum.percent}%)
																</span>
															)}
															{rev && (
																<span className="gvh-st-sync-tag is-auto">
																	Steam {rev.percent}% · {rev.descriptionPt}
																</span>
															)}
														</div>
														<div className="gvh-st-sync-changes">
															{item.changes.join(" · ")}
														</div>
													</div>
												</label>
											);
										})}
									</div>

									<div className="gvh-st-inline-footer">
										<button
											type="button"
											className="gvh-st-accent-btn"
											disabled={selectedAchPaths.size === 0 || applyingAch}
											onClick={() => void handleApplyAchievements()}
										>
											{applyingAch
												? "Salvando..."
												: `Aplicar selecionados (${selectedAchPaths.size})`}
										</button>
									</div>
								</div>
							)}
						</SettingsCard>
					)}

					{/* BLOCK 3: Missing Steam Games (Hybrid Import + Ignore List) */}
					{plan && (plan.missingFromVault.length > 0 || plan.ignoredFromVault.length > 0) && (
						<SettingsCard
							icon={<GamepadIcon size={16} />}
							title="Jogos da Steam fora do Vault"
							description="Importação híbrida: metadados via RAWG + capa vertical 600×900 e hero direto do CDN da Steam (fallback SteamGridDB)."
							right={
								importing ? (
									<button
										type="button"
										className="gvh-st-ghost-btn"
										onClick={() => {
											cancelImportRef.current = true;
										}}
									>
										Cancelar
									</button>
								) : (
									<button
										type="button"
										className="gvh-st-accent-btn"
										disabled={selectedImportIds.size === 0}
										onClick={() => void handleImportSelected()}
									>
										Importar ({selectedImportIds.size})
									</button>
								)
							}
						>
							{importing && (
								<div className="gvh-st-progress-box">
									<div className="gvh-st-progress-head">
										<span>
											Importando {importProgress.cur}/{importProgress.total}:{" "}
											<strong>{importProgress.title}</strong>
										</span>
										<span>
											{importProgress.total > 0
												? `${Math.round((importProgress.cur / importProgress.total) * 100)}%`
												: "0%"}
										</span>
									</div>
									<div className="gvh-st-progress-track">
										<div
											className="gvh-st-progress-fill"
											style={{
												width:
													importProgress.total > 0
														? `${(importProgress.cur / importProgress.total) * 100}%`
														: "0%",
											}}
										/>
									</div>
								</div>
							)}

							<div className="gvh-st-sync-toolbar">
								<div className="gvh-st-sync-search">
									<SearchIcon size={13} />
									<input
										type="text"
										placeholder="Filtrar jogos fora do Vault..."
										value={missingSearch}
										onChange={(e) => setMissingSearch(e.target.value)}
									/>
								</div>
								<button
									type="button"
									className={`gvh-chip ${missingOnlyPlayed ? "is-active" : ""}`}
									onClick={() => setMissingOnlyPlayed((v) => !v)}
								>
									Só jogados (&gt;0h)
								</button>
								<button
									type="button"
									className="gvh-st-ghost-btn"
									onClick={() =>
										setSelectedImportIds(
											new Set(visibleMissingGames.slice(0, 25).map((g) => g.appId))
										)
									}
									title="Seleciona até 25 jogos visíveis"
								>
									Selecionar 25
								</button>
								{selectedImportIds.size > 0 && (
									<button
										type="button"
										className="gvh-st-ghost-btn"
										onClick={() => setSelectedImportIds(new Set())}
									>
										Limpar
									</button>
								)}
							</div>

							{visibleMissingGames.length === 0 ? (
								<div className="gvh-muted-note">
									Nenhum jogo encontrado neste filtro ({plan.missingFromVault.length} no total fora do
									Vault).
								</div>
							) : (
								<div className="gvh-st-sync-list">
									{visibleMissingGames.slice(0, 120).map((og) => {
										const checked = selectedImportIds.has(og.appId);
										return (
											<div
												key={og.appId}
												className={`gvh-st-sync-row ${checked ? "is-checked" : ""}`}
											>
												<input
													type="checkbox"
													checked={checked}
													onChange={() => toggleImportId(og.appId)}
												/>
												<div className="gvh-st-sync-row-main">
													<div className="gvh-st-sync-row-title">
														<strong>{og.name}</strong>
														<span className="gvh-st-sync-sub-pill">
															{og.playtimeHours > 0 ? `${og.playtimeHours}h` : "0h"}
														</span>
														{og.lastPlayedIso && (
															<span className="gvh-st-sync-sub-pill">
																Últ. {og.lastPlayedIso}
															</span>
														)}
													</div>
													<div className="gvh-st-sync-sub">AppID {og.appId}</div>
												</div>
												<div className="gvh-st-sync-row-btns">
													<a
														className="gvh-mini-square-btn"
														href={getSteamStoreUrl(og.appId)}
														target="_blank"
														rel="noopener noreferrer"
														title="Abrir na loja Steam"
													>
														<ExternalLinkIcon size={12} />
													</a>
													<button
														type="button"
														className="gvh-st-ghost-btn"
														onClick={() => handleIgnoreApp(og.appId)}
														title="Ocultar este AppID de futuras sincronizações"
													>
														Ignorar
													</button>
												</div>
											</div>
										);
									})}
									{visibleMissingGames.length > 120 && (
										<div className="gvh-muted-note">
											Exibindo os primeiros 120 de {visibleMissingGames.length} jogos. Use a busca
											acima para filtrar.
										</div>
									)}
								</div>
							)}

							{plan.ignoredFromVault.length > 0 && (
								<details className="gvh-st-ignored-details">
									<summary>
										Jogos ignorados ({plan.ignoredFromVault.length}) — clique para gerenciar
									</summary>
									<div className="gvh-st-sync-list is-compact">
										{plan.ignoredFromVault.map((ig) => (
											<div key={ig.appId} className="gvh-st-sync-row">
												<div className="gvh-st-sync-row-main">
													<strong>{ig.name}</strong>
													<span className="gvh-st-sync-sub">AppID {ig.appId}</span>
												</div>
												<button
													type="button"
													className="gvh-st-ghost-btn"
													onClick={() => handleRestoreIgnoredApp(ig.appId)}
												>
													Restaurar
												</button>
											</div>
										))}
									</div>
								</details>
							)}
						</SettingsCard>
					)}
				</div>
			)}
		</div>
	);
};
