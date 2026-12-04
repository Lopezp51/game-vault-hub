import React, { useState } from "react";
import { Notice } from "obsidian";
import type { GameVaultSettings } from "../../types/game";
import { testRawgConnection } from "../../providers/rawgProvider";
import { testSteamGridDbConnection } from "../../providers/steamGridDbProvider";
import {
	CheckIcon,
	ExternalLinkIcon,
	EyeIcon,
	EyeOffIcon,
	GamepadIcon,
	PlugIcon,
	RefreshIcon,
	ShieldIcon,
	SparklesIcon,
} from "../../ui/icons/ConsoleIcons";
import { SegmentedControl, SettingsCard } from "../components/SettingsPrimitives";

interface IntegrationsTabProps {
	settings: GameVaultSettings;
	onUpdate: (patch: Partial<GameVaultSettings>, immediate?: boolean) => void;
}

type IntegrationSubTab = "providers" | "sync";
type ProviderId = "rawg" | "steamgriddb" | "steam";

interface TestResultState {
	status: "idle" | "testing" | "ok" | "error";
	message: string;
}

export const IntegrationsTab: React.FC<IntegrationsTabProps> = ({ settings, onUpdate }) => {
	const [subTab, setSubTab] = useState<IntegrationSubTab>("providers");
	const [selectedProvider, setSelectedProvider] = useState<ProviderId>("rawg");
	const [revealRawg, setRevealRawg] = useState(false);
	const [revealSgdb, setRevealSgdb] = useState(false);

	const [rawgTest, setRawgTest] = useState<TestResultState>({ status: "idle", message: "" });
	const [sgdbTest, setSgdbTest] = useState<TestResultState>({ status: "idle", message: "" });

	const rawgConfigured = settings.rawgApiKey.trim().length > 0;
	const sgdbConfigured = settings.steamGridDbApiKey.trim().length > 0;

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
						title="Provedores de metadados e arte"
						description="Clique em um provedor abaixo para configurar a chave de API e testar a conexão."
						right={
							<span className="gvh-st-pill-badge">
								{(rawgConfigured ? 1 : 0) + (sgdbConfigured ? 1 : 0)}/2 configurados
							</span>
						}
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
										className={`gvh-st-provider-pill is-upcoming ${selectedProvider === "steam" ? "is-selected" : ""}`}
										onClick={() => setSelectedProvider("steam")}
									>
										<span className="gvh-st-status-dot is-muted" />
										<span>Steam Web API</span>
										<span className="gvh-st-soon-tag">Em breve</span>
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
							icon={<SparklesIcon size={16} />}
							title="Steam Web API"
							description="Espaço reservado para a próxima etapa do roadmap: integração direta com sua conta Steam."
							right={<span className="gvh-st-pill-badge">Em breve</span>}
						>
							<div className="gvh-st-upcoming-body">
								<p>
									Quando ativada, a integração com a Steam permitirá conectar jogos pelo{" "}
									<code>steam_appid</code> e manter suas notas Markdown atualizadas com:
								</p>
								<ul>
									<li>Horas jogadas sincronizadas automaticamente</li>
									<li>Data da última sessão jogada</li>
									<li>Detecção de 100% de conquistas (marcação de Platina)</li>
									<li>Importação assistida de jogos da biblioteca Steam</li>
								</ul>
							</div>
						</SettingsCard>
					)}
				</>
			) : (
				<SettingsCard
					icon={<RefreshIcon size={16} />}
					title="Sincronização de bibliotecas"
					description="Painel preparado para sincronizar tempo jogado, sessões recentes e conquistas com plataformas externas."
					right={<span className="gvh-st-pill-badge">Próxima fase</span>}
				>
					<div className="gvh-st-upcoming-body">
						<p>
							A sincronização com a <strong>Steam Web API</strong> será encaixada aqui com
							controle de intervalo, pré-visualização antes de gravar no frontmatter e opção de
							atualizar apenas jogos já vinculados ao cofre.
						</p>
					</div>
				</SettingsCard>
			)}
		</div>
	);
};

