import React, { useState } from "react";
import type { CardClickAction, GameVaultSettings, ViewMode } from "../../types/game";
import { DEFAULT_SETTINGS } from "../../types/game";
import { ACCENT_PRESETS } from "../../data/settingsHelpers";
import { PLATFORM_THEME_PREVIEW_ITEMS } from "../../data/platformTheme";
import {
	getCurrencySymbol,
	getSystemLanguage,
	resolveCurrency,
	resolveLocale,
	type CurrencyPreference,
	type LanguagePreference,
} from "../../i18n";
import { useI18n } from "../../i18n/react";
import {
	AlertTriangleIcon,
	CheckIcon,
	FileTextIcon,
	GridIcon,
	HomeIcon,
	HorizontalCardsIcon,
	ListIcon,
	PaletteIcon,
	RotateCcwIcon,
	SlidersIcon,
	SparklesIcon,
} from "../../ui/icons/ConsoleIcons";
import {
	SegmentedControl,
	SettingsCard,
	SettingsRow,
	ToggleSwitch,
} from "../components/SettingsPrimitives";

interface GeneralTabProps {
	settings: GameVaultSettings;
	onUpdate: (patch: Partial<GameVaultSettings>, immediate?: boolean) => void;
	onResetAll: (preserveApiKeys: boolean) => void;
}

const GlobeIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		strokeWidth="1.95"
		strokeLinecap="round"
		strokeLinejoin="round"
	>
		<circle cx="12" cy="12" r="10" />
		<line x1="2" y1="12" x2="22" y2="12" />
		<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
	</svg>
);

const ACCENT_PRESET_EN_NAMES: Record<string, string> = {
	"#e4a47e": "Warm Peach (Default)",
	"#5b9cf6": "PlayStation Blue",
	"#38bdf8": "Steam Sky",
	"#34d399": "Xbox Emerald",
	"#facc15": "Platinum Gold",
	"#f87171": "Nintendo Crimson",
	"#fb7185": "Favorite Rose",
	"#a78bfa": "Studio Lavender",
};

export const GeneralTab: React.FC<GeneralTabProps> = ({
	settings,
	onUpdate,
	onResetAll,
}) => {
	const { locale, isPt, t, L } = useI18n();
	const [confirmReset, setConfirmReset] = useState(false);
	const [preserveKeysOnReset, setPreserveKeysOnReset] = useState(true);

	const normalizedAccent = (settings.accentColor || DEFAULT_SETTINGS.accentColor).toLowerCase();
	const detectedLangLabel =
		resolveLocale("auto", getSystemLanguage()) === "pt-BR" ? "PT-BR" : "English";
	const autoCurrencySymbol = getCurrencySymbol(resolveCurrency("auto", locale));

	return (
		<div className="gvh-st-stack">
			{/* Language & Region Card */}
			<SettingsCard
				icon={<GlobeIcon size={16} />}
				title={t("settings.lang.title")}
				description={t("settings.lang.desc")}
			>
				<SettingsRow
					title={t("settings.lang.languageLabel")}
					description={t("settings.lang.languageDesc")}
					control={
						<SegmentedControl<LanguagePreference>
							value={settings.language ?? "auto"}
							onChange={(val) => onUpdate({ language: val }, true)}
							options={[
								{
									value: "auto",
									label: t("settings.lang.autoOption", {
										detected: detectedLangLabel,
									}),
								},
								{ value: "pt-BR", label: "Português (BR)" },
								{ value: "en", label: "English" },
							]}
						/>
					}
				/>

				<div className="gvh-st-divider" />

				<SettingsRow
					title={t("settings.lang.currencyLabel")}
					description={t("settings.lang.currencyDesc")}
					control={
						<SegmentedControl<CurrencyPreference>
							value={settings.currency ?? "auto"}
							onChange={(val) => onUpdate({ currency: val }, true)}
							options={[
								{
									value: "auto",
									label: t("settings.lang.currencyAuto", {
										symbol: autoCurrencySymbol,
									}),
								},
								{ value: "BRL", label: "BRL (R$)" },
								{ value: "USD", label: "USD ($)" },
								{ value: "EUR", label: "EUR (€)" },
							]}
						/>
					}
				/>
			</SettingsCard>

			{/* Accent Color Card */}
			<SettingsCard
				icon={<PaletteIcon size={16} />}
				title={L("Cor de destaque (Accent)", "Accent color")}
				description={L(
					"Define a cor quente usada nos botões ativos, abas, sliders e bordas de destaque do Hub.",
					"Sets the highlight color used for active buttons, tabs, sliders, and Hub accents."
				)}
				right={
					<span className="gvh-st-hex-badge">
						<span
							className="gvh-st-hex-dot"
							style={{ backgroundColor: normalizedAccent }}
						/>
						<code>{normalizedAccent.toUpperCase()}</code>
					</span>
				}
			>
				<div className="gvh-st-swatches-bar">
					<div className="gvh-st-swatches">
						{ACCENT_PRESETS.map((preset) => {
							const selected = normalizedAccent === preset.hex.toLowerCase();
							const presetLabel = isPt
								? preset.name
								: (ACCENT_PRESET_EN_NAMES[preset.hex.toLowerCase()] ?? preset.name);
							return (
								<button
									key={preset.hex}
									type="button"
									className={`gvh-st-swatch ${selected ? "is-selected" : ""}`}
									style={{ backgroundColor: preset.hex }}
									title={`${presetLabel} (${preset.hex})`}
									aria-label={presetLabel}
									aria-pressed={selected}
									onClick={() => onUpdate({ accentColor: preset.hex }, true)}
								>
									{selected && <CheckIcon size={13} className="gvh-st-swatch-check" />}
								</button>
							);
						})}
					</div>

					<div className="gvh-st-color-actions">
						<label className="gvh-st-custom-color-btn">
							<input
								type="color"
								value={normalizedAccent}
								onChange={(e) => onUpdate({ accentColor: e.target.value }, false)}
							/>
							<PaletteIcon size={14} />
							<span>{L("Cor personalizada", "Custom color")}</span>
						</label>

						{normalizedAccent !== DEFAULT_SETTINGS.accentColor.toLowerCase() && (
							<button
								type="button"
								className="gvh-st-ghost-btn"
								title={L(
									"Restaurar cor padrão (#e4a47e)",
									"Restore default color (#e4a47e)"
								)}
								onClick={() =>
									onUpdate({ accentColor: DEFAULT_SETTINGS.accentColor }, true)
								}
							>
								<RotateCcwIcon size={13} />
								<span>{t("common.default")}</span>
							</button>
						)}
					</div>
				</div>

				<div className="gvh-st-divider" />

				<SettingsRow
					icon={<SparklesIcon size={15} />}
					title={L("Tema dinâmico por plataforma", "Dynamic platform theme")}
					description={L(
						"Adapta o destaque e o brilho sutil do Hub e da ficha do jogo às cores da família ou console icônico selecionado (mantém sua cor padrão em Todos e Listas).",
						"Adapts the Hub and game sheet accent and subtle glow to the selected console family or iconic platform (keeps your default accent on All and Lists)."
					)}
					control={
						<ToggleSwitch
							checked={settings.dynamicPlatformTheme}
							ariaLabel={L("Tema dinâmico por plataforma", "Dynamic platform theme")}
							onChange={(val) => onUpdate({ dynamicPlatformTheme: val }, true)}
						/>
					}
				/>

				<div
					className={`gvh-st-platform-preview ${settings.dynamicPlatformTheme ? "is-enabled" : "is-disabled"}`}
					aria-label={L(
						"Prévia das cores do tema dinâmico por plataforma",
						"Preview of dynamic platform theme colors"
					)}
				>
					{PLATFORM_THEME_PREVIEW_ITEMS.map((item) => (
						<span
							key={item.id}
							className="gvh-st-platform-chip"
							style={
								{
									"--gvh-chip-accent": item.accent,
									"--gvh-chip-secondary": item.secondary,
								} as React.CSSProperties
							}
							title={`${item.label} (${item.accent.toUpperCase()})`}
						>
							<span className="gvh-st-platform-chip-dot" />
							<span>{item.label}</span>
						</span>
					))}
				</div>
			</SettingsCard>

			{/* Hub Home & View Behavior */}
			<SettingsCard
				icon={<HomeIcon size={16} />}
				title={L("Tela inicial e visualização", "Home screen & view")}
				description={L(
					"Controla como o Game Vault Hub abre por padrão ao clicar no ícone do menu lateral.",
					"Controls how Game Vault Hub opens by default when clicking the sidebar ribbon icon."
				)}
			>
				<SettingsRow
					icon={<SparklesIcon size={15} />}
					title={L("Abrir hub na Vitrine (estilo Steam)", "Open hub in Showcase (Steam-style)")}
					description={L(
						"Exibe primeiro o painel com Jogando Agora, Recentes, Mais Jogados e Platinas antes da grade completa.",
						"Shows the dashboard with Now Playing, Recent, Most Played, and Platinums before the full grid."
					)}
					control={
						<ToggleSwitch
							checked={settings.openInShowcase}
							ariaLabel={L("Abrir hub na Vitrine", "Open hub in Showcase")}
							onChange={(val) => onUpdate({ openInShowcase: val }, true)}
						/>
					}
				/>

				<div className="gvh-st-divider" />

				<SettingsRow
					icon={<GridIcon size={15} />}
					title={L("Visualização padrão da biblioteca", "Default library view")}
					description={L(
						"Formato inicial ao navegar pela coleção de jogos.",
						"Initial layout when browsing your game collection."
					)}
					control={
						<SegmentedControl<ViewMode>
							value={settings.defaultViewMode}
							onChange={(mode) => onUpdate({ defaultViewMode: mode }, true)}
							options={[
								{ value: "grid", label: t("toolbar.viewGrid"), icon: <GridIcon size={14} /> },
								{
									value: "horizontal",
									label: L("Horizontais", "Horizontal"),
									icon: <HorizontalCardsIcon size={14} />,
								},
								{ value: "list", label: t("toolbar.viewList"), icon: <ListIcon size={14} /> },
							]}
						/>
					}
				/>
			</SettingsCard>

			{/* Interaction & Filters */}
			<SettingsCard
				icon={<SlidersIcon size={16} />}
				title={L("Interação e filtros", "Interaction & filters")}
				description={L(
					"Ajusta o clique nos cards e o comportamento da barra de consoles.",
					"Adjusts card click behavior and platform bar visibility."
				)}
			>
				<SettingsRow
					icon={<FileTextIcon size={15} />}
					title={L("Ação ao clicar no card", "Card click action")}
					description={L(
						"Escolha se o clique principal abre o modal completo do jogo ou vai direto para a nota Markdown.",
						"Choose whether clicking a card opens the full game detail modal or jumps straight to the Markdown note."
					)}
					control={
						<SegmentedControl<CardClickAction>
							value={settings.cardClickAction}
							onChange={(action) => onUpdate({ cardClickAction: action }, true)}
							options={[
								{ value: "modal", label: L("Abrir Modal", "Open Modal") },
								{ value: "note", label: L("Abrir Nota .md", "Open .md Note") },
							]}
						/>
					}
				/>

				<div className="gvh-st-divider" />

				<SettingsRow
					title={L(
						"Ocultar plataformas e sub-consoles sem jogos",
						"Hide empty platforms & sub-consoles"
					)}
					description={L(
						"No dock de plataformas (ex.: Mobile) e na barra de sub-consoles (ex.: PS1–PS5), oculta automaticamente itens com 0 jogos e oferece um atalho discreto para revelá-los.",
						"In the platform dock (e.g., Mobile) and sub-console bar (e.g., PS1–PS5), automatically hides items with 0 games and provides a discreet toggle to reveal them."
					)}
					control={
						<ToggleSwitch
							checked={settings.hideEmptySubConsoles}
							ariaLabel={L(
								"Ocultar plataformas e sub-consoles sem jogos",
								"Hide empty platforms & sub-consoles"
							)}
							onChange={(val) => onUpdate({ hideEmptySubConsoles: val }, true)}
						/>
					}
				/>

				<div className="gvh-st-divider" />

				<SettingsRow
					title={L(
						"Ocultar DLCs e expansões da grade principal",
						"Hide DLCs & expansions from main grid"
					)}
					description={L(
						"Mantém DLCs, expansões e episódios vinculados agrupados dentro da ficha do Jogo Base, sem inflar a grade principal, as estatísticas e a Retrospectiva. Você ainda pode revelá-los nos Filtros ou no banner de Franquia.",
						"Keeps linked DLCs, expansions, and episodes grouped inside the Base Game sheet without inflating the main grid, statistics, or Wrapped. You can still reveal them via Filters or the Franchise banner."
					)}
					control={
						<ToggleSwitch
							checked={settings.hideDlcsFromLibrary}
							ariaLabel={L(
								"Ocultar DLCs e expansões da grade principal",
								"Hide DLCs & expansions from main grid"
							)}
							onChange={(val) => onUpdate({ hideDlcsFromLibrary: val }, true)}
						/>
					}
				/>
			</SettingsCard>

			{/* Reset to Defaults Card (Lorebase danger section) */}
			<SettingsCard
				icon={<AlertTriangleIcon size={16} />}
				title={L("Configurações padrão", "Default settings")}
				description={L(
					"Restaura aparência, grid, badges e preferências do Hub para os valores originais.",
					"Restores appearance, grid, badges, and Hub preferences to their default values."
				)}
				danger
				right={
					!confirmReset ? (
						<button
							type="button"
							className="gvh-st-danger-btn"
							onClick={() => setConfirmReset(true)}
						>
							<RotateCcwIcon size={14} />
							<span>{L("Restaurar padrões", "Reset to defaults")}</span>
						</button>
					) : null
				}
			>
				{confirmReset && (
					<div className="gvh-st-reset-confirm">
						<label className="gvh-st-checkbox-row">
							<input
								type="checkbox"
								checked={preserveKeysOnReset}
								onChange={(e) => setPreserveKeysOnReset(e.target.checked)}
							/>
							<span>
								{L(
									"Manter minhas chaves de API (RAWG, IGDB, SteamGridDB e Steam) salvas",
									"Keep my saved API keys (RAWG, IGDB, SteamGridDB & Steam)"
								)}
							</span>
						</label>
						<div className="gvh-st-reset-actions">
							<button
								type="button"
								className="gvh-st-danger-btn is-solid"
								onClick={() => {
									onResetAll(preserveKeysOnReset);
									setConfirmReset(false);
								}}
							>
								{L("Confirmar restauração", "Confirm reset")}
							</button>
							<button
								type="button"
								className="gvh-st-ghost-btn"
								onClick={() => setConfirmReset(false)}
							>
								{t("common.cancel")}
							</button>
						</div>
					</div>
				)}
			</SettingsCard>
		</div>
	);
};

