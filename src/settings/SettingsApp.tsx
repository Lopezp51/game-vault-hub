import React, { useCallback, useEffect, useRef, useState } from "react";
import { Notice } from "obsidian";
import type GameVaultHubPlugin from "../main";
import type { GameRecord, GameVaultSettings, SettingsLayoutMode, SettingsTabId } from "../types/game";
import { DEFAULT_SETTINGS } from "../types/game";
import { normalizeSettings, resetSettingsPreservingKeys } from "../data/settingsHelpers";
import {
	DatabaseIcon,
	FolderIcon,
	GamepadIcon,
	GridIcon,
	InfoIcon,
	ListIcon,
	PlugIcon,
	SettingsIcon,
} from "../ui/icons/ConsoleIcons";
import { GeneralTab } from "./tabs/GeneralTab";
import { CardsTab } from "./tabs/CardsTab";
import { LibraryTab } from "./tabs/LibraryTab";
import { IntegrationsTab } from "./tabs/IntegrationsTab";
import { DataTab } from "./tabs/DataTab";
import { AboutTab } from "./tabs/AboutTab";
import { I18nProvider, useI18n } from "../i18n/react";
import type { TranslationKey } from "../i18n";

interface SettingsAppProps {
	plugin: GameVaultHubPlugin;
}

interface TabDef {
	id: SettingsTabId;
	labelKey: TranslationKey;
	icon: React.ReactNode;
}

const SETTINGS_TABS: TabDef[] = [
	{ id: "general", labelKey: "settings.tab.general", icon: <SettingsIcon size={15} /> },
	{ id: "cards", labelKey: "settings.tab.cards", icon: <GridIcon size={15} /> },
	{ id: "library", labelKey: "settings.tab.library", icon: <FolderIcon size={15} /> },
	{ id: "integrations", labelKey: "settings.tab.integrations", icon: <PlugIcon size={15} /> },
	{ id: "data", labelKey: "settings.tab.data", icon: <DatabaseIcon size={15} /> },
	{ id: "about", labelKey: "settings.tab.about", icon: <InfoIcon size={15} /> },
];

export const SettingsApp: React.FC<SettingsAppProps> = ({ plugin }) => {
	const [settings, setSettings] = useState<GameVaultSettings>(() => ({ ...plugin.settings }));
	return (
		<I18nProvider
			language={settings.language}
			currency={settings.currency}
			systemLanguage={plugin.getObsidianLanguage()}
		>
			<SettingsAppInner
				plugin={plugin}
				settings={settings}
				setSettings={setSettings}
			/>
		</I18nProvider>
	);
};

interface SettingsAppInnerProps {
	plugin: GameVaultHubPlugin;
	settings: GameVaultSettings;
	setSettings: React.Dispatch<React.SetStateAction<GameVaultSettings>>;
}

const SettingsAppInner: React.FC<SettingsAppInnerProps> = ({
	plugin,
	settings,
	setSettings,
}) => {
	const { t, L } = useI18n();
	const [activeTab, setActiveTab] = useState<SettingsTabId>("general");
	const [games, setGames] = useState<GameRecord[]>(() => plugin.indexService.getAllGames());
	const [folders, setFolders] = useState<string[]>(() => plugin.getVaultFolderPaths());

	const saveTimerRef = useRef<number | null>(null);
	const latestSettingsRef = useRef<GameVaultSettings>(settings);
	latestSettingsRef.current = settings;

	const persistNow = useCallback(
		(next: GameVaultSettings) => {
			if (saveTimerRef.current !== null) {
				window.clearTimeout(saveTimerRef.current);
				saveTimerRef.current = null;
			}
			plugin.settings = normalizeSettings(next);
			void plugin.saveSettings();
		},
		[plugin]
	);

	// Flush any pending debounced slider/text save on unmount so closing Settings never drops edits
	useEffect(() => {
		return () => {
			if (saveTimerRef.current !== null) {
				window.clearTimeout(saveTimerRef.current);
				saveTimerRef.current = null;
				plugin.settings = normalizeSettings(latestSettingsRef.current);
				void plugin.saveSettings();
			}
		};
	}, [plugin]);

	const handleUpdate = useCallback(
		(patch: Partial<GameVaultSettings>, immediate = false) => {
			const affectsIndex = "gamesFolder" in patch || "indexAllTypeJogo" in patch;
			setSettings((prev) => {
				const next = normalizeSettings({ ...prev, ...patch });
				latestSettingsRef.current = next;
				if (immediate) {
					persistNow(next);
					if (affectsIndex) {
						setGames(plugin.indexService.getAllGames());
					}
				} else {
					if (saveTimerRef.current !== null) {
						window.clearTimeout(saveTimerRef.current);
					}
					saveTimerRef.current = window.setTimeout(() => {
						saveTimerRef.current = null;
						plugin.settings = normalizeSettings(latestSettingsRef.current);
						void plugin.saveSettings();
						if (affectsIndex) {
							setGames(plugin.indexService.getAllGames());
						}
					}, 120);
				}
				return next;
			});
		},
		[persistNow, plugin]
	);

	const handleResetAll = useCallback(
		(preserveApiKeys: boolean) => {
			const reset = resetSettingsPreservingKeys(latestSettingsRef.current, preserveApiKeys);
			setSettings(reset);
			latestSettingsRef.current = reset;
			persistNow(reset);
			new Notice(
				preserveApiKeys
					? L(
							"Configurações restauradas para o padrão (chaves de API preservadas).",
							"Settings restored to defaults (API keys preserved)."
						)
					: L(
							"Todas as configurações foram restauradas para o padrão.",
							"All settings have been restored to defaults."
						),
				4000
			);
		},
		[persistNow, L]
	);

	const handleImportSettings = useCallback(
		(imported: GameVaultSettings) => {
			setSettings(imported);
			latestSettingsRef.current = imported;
			persistNow(imported);
			setGames(plugin.indexService.getAllGames());
			setFolders(plugin.getVaultFolderPaths());
		},
		[persistNow, plugin]
	);

	const handleReindex = useCallback(() => {
		const freshGames = plugin.indexService.getAllGames();
		setGames(freshGames);
		setFolders(plugin.getVaultFolderPaths());
		plugin.refreshAllViews();
		new Notice(
			L(
				`Cofre reindexado: ${freshGames.length} jogos encontrados.`,
				`Vault reindexed: ${freshGames.length} games found.`
			),
			3500
		);
	}, [plugin, L]);

	const layoutMode: SettingsLayoutMode = settings.settingsLayoutMode ?? "tabs";
	const version = plugin.manifest.version || "0.1.0";
	const minAppVersion = plugin.manifest.minAppVersion || "1.7.0";

	const activeTabDef = SETTINGS_TABS.find((t) => t.id === activeTab) ?? SETTINGS_TABS[0];

	const renderTabBody = (tabId: SettingsTabId) => {
		switch (tabId) {
			case "general":
				return (
					<GeneralTab
						settings={settings}
						onUpdate={handleUpdate}
						onResetAll={handleResetAll}
					/>
				);
			case "cards":
				return <CardsTab settings={settings} games={games} onUpdate={handleUpdate} />;
			case "library":
				return (
					<LibraryTab
						settings={settings}
						folders={folders}
						totalGames={games.length}
						onUpdate={handleUpdate}
					/>
				);
			case "integrations":
				return (
					<IntegrationsTab
						settings={settings}
						steamSyncService={plugin.steamSyncService}
						onUpdate={handleUpdate}
						onAfterVaultChange={() => {
							setGames(plugin.indexService.getAllGames());
						}}
					/>
				);
			case "data":
				return (
					<DataTab
						settings={settings}
						games={games}
						onImportSettings={handleImportSettings}
						onReindex={handleReindex}
					/>
				);
			case "about":
				return <AboutTab version={version} minAppVersion={minAppVersion} />;
		}
	};

	return (
		<div
			className="gvh-settings-root"
			style={
				{
					"--gvh-accent": settings.accentColor || DEFAULT_SETTINGS.accentColor,
					"--gvh-card-radius": `${settings.cardBorderRadius ?? 13}px`,
				} as React.CSSProperties
			}
		>
			{/* Sticky Top Header (Lorebase Settings style) */}
			<div className="gvh-st-topbar">
				<div className="gvh-st-brand">
					<span className="gvh-st-brand-icon">
						<GamepadIcon size={18} />
					</span>
					<div className="gvh-st-brand-text">
						<span className="gvh-st-brand-title">Game Vault Hub</span>
						<span className="gvh-st-brand-sub">{t("toolbar.settings")}</span>
					</div>
				</div>

				<div className="gvh-st-topbar-right">
					<span className="gvh-st-version-pill">v{version}</span>

					<div
						className="gvh-st-layout-switch"
						role="radiogroup"
						aria-label={L("Modo de exibição das configurações", "Settings layout mode")}
					>
						<button
							type="button"
							role="radio"
							aria-checked={layoutMode === "tabs"}
							className={`gvh-st-layout-btn ${layoutMode === "tabs" ? "is-active" : ""}`}
							title={L("Visualização em abas", "Tabbed view")}
							onClick={() => handleUpdate({ settingsLayoutMode: "tabs" }, true)}
						>
							<GridIcon size={15} />
						</button>
						<button
							type="button"
							role="radio"
							aria-checked={layoutMode === "list"}
							className={`gvh-st-layout-btn ${layoutMode === "list" ? "is-active" : ""}`}
							title={L("Visualização em lista corrida", "Continuous list view")}
							onClick={() => handleUpdate({ settingsLayoutMode: "list" }, true)}
						>
							<ListIcon size={15} />
						</button>
					</div>
				</div>
			</div>

			{/* Mode A: Horizontal Pill Tab Bar */}
			{layoutMode === "tabs" ? (
				<>
					<nav
						className="gvh-st-nav"
						role="tablist"
						aria-label={L("Seções de configuração", "Settings sections")}
					>
						{SETTINGS_TABS.map((tab) => {
							const active = tab.id === activeTab;
							return (
								<button
									key={tab.id}
									type="button"
									role="tab"
									aria-selected={active}
									className={`gvh-st-nav-pill ${active ? "is-active" : ""}`}
									onClick={() => setActiveTab(tab.id)}
								>
									{tab.icon}
									<span>{t(tab.labelKey)}</span>
								</button>
							);
						})}
					</nav>

					<div className="gvh-st-section-heading">
						<span className="gvh-st-section-icon">{activeTabDef.icon}</span>
						<span>{t(activeTabDef.labelKey)}</span>
					</div>

					<div className="gvh-st-content" role="tabpanel">
						{renderTabBody(activeTab)}
					</div>
				</>
			) : (
				/* Mode B: Continuous List View (all 6 sections stacked cleanly) */
				<div className="gvh-st-list-all">
					{SETTINGS_TABS.map((tab) => (
						<section key={tab.id} className="gvh-st-list-section">
							<div className="gvh-st-section-heading">
								<span className="gvh-st-section-icon">{tab.icon}</span>
								<span>{t(tab.labelKey)}</span>
							</div>
							{renderTabBody(tab.id)}
						</section>
					))}
				</div>
			)}
		</div>
	);
};
