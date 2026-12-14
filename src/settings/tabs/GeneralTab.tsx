import React, { useState } from "react";
import type { CardClickAction, GameVaultSettings, ViewMode } from "../../types/game";
import { DEFAULT_SETTINGS } from "../../types/game";
import { ACCENT_PRESETS } from "../../data/settingsHelpers";
import { PLATFORM_THEME_PREVIEW_ITEMS } from "../../data/platformTheme";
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

export const GeneralTab: React.FC<GeneralTabProps> = ({
	settings,
	onUpdate,
	onResetAll,
}) => {
	const [confirmReset, setConfirmReset] = useState(false);
	const [preserveKeysOnReset, setPreserveKeysOnReset] = useState(true);

	const normalizedAccent = (settings.accentColor || DEFAULT_SETTINGS.accentColor).toLowerCase();

	return (
		<div className="gvh-st-stack">
			{/* Accent Color Card */}
			<SettingsCard
				icon={<PaletteIcon size={16} />}
				title="Cor de destaque (Accent)"
				description="Define a cor quente usada nos botões ativos, abas, sliders e bordas de destaque do Hub."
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
							return (
								<button
									key={preset.hex}
									type="button"
									className={`gvh-st-swatch ${selected ? "is-selected" : ""}`}
									style={{ backgroundColor: preset.hex }}
									title={`${preset.name} (${preset.hex})`}
									aria-label={preset.name}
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
							<span>Cor personalizada</span>
						</label>

						{normalizedAccent !== DEFAULT_SETTINGS.accentColor.toLowerCase() && (
							<button
								type="button"
								className="gvh-st-ghost-btn"
								title="Restaurar cor padrão (#e4a47e)"
								onClick={() =>
									onUpdate({ accentColor: DEFAULT_SETTINGS.accentColor }, true)
								}
							>
								<RotateCcwIcon size={13} />
								<span>Padrão</span>
							</button>
						)}
					</div>
				</div>

				<div className="gvh-st-divider" />

				<SettingsRow
					icon={<SparklesIcon size={15} />}
					title="Tema dinâmico por plataforma"
					description="Adapta o destaque e o brilho sutil do Hub e da ficha do jogo às cores da família ou console icônico selecionado (mantém sua cor padrão em Todos e Listas)."
					control={
						<ToggleSwitch
							checked={settings.dynamicPlatformTheme}
							ariaLabel="Tema dinâmico por plataforma"
							onChange={(val) => onUpdate({ dynamicPlatformTheme: val }, true)}
						/>
					}
				/>

				<div
					className={`gvh-st-platform-preview ${settings.dynamicPlatformTheme ? "is-enabled" : "is-disabled"}`}
					aria-label="Prévia das cores do tema dinâmico por plataforma"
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
				title="Tela inicial e visualização"
				description="Controla como o Game Vault Hub abre por padrão ao clicar no ícone do menu lateral."
			>
				<SettingsRow
					icon={<SparklesIcon size={15} />}
					title="Abrir hub na Vitrine (estilo Steam)"
					description="Exibe primeiro o painel com Jogando Agora, Recentes, Mais Jogados e Platinas antes da grade completa."
					control={
						<ToggleSwitch
							checked={settings.openInShowcase}
							ariaLabel="Abrir hub na Vitrine"
							onChange={(val) => onUpdate({ openInShowcase: val }, true)}
						/>
					}
				/>

				<div className="gvh-st-divider" />

				<SettingsRow
					icon={<GridIcon size={15} />}
					title="Visualização padrão da biblioteca"
					description="Formato inicial ao navegar pela coleção de jogos."
					control={
						<SegmentedControl<ViewMode>
							value={settings.defaultViewMode}
							onChange={(mode) => onUpdate({ defaultViewMode: mode }, true)}
							options={[
								{ value: "grid", label: "Pôsteres 2:3", icon: <GridIcon size={14} /> },
								{
									value: "horizontal",
									label: "Horizontais",
									icon: <HorizontalCardsIcon size={14} />,
								},
								{ value: "list", label: "Lista", icon: <ListIcon size={14} /> },
							]}
						/>
					}
				/>
			</SettingsCard>

			{/* Interaction & Filters */}
			<SettingsCard
				icon={<SlidersIcon size={16} />}
				title="Interação e filtros"
				description="Ajusta o clique nos cards e o comportamento da barra de consoles."
			>
				<SettingsRow
					icon={<FileTextIcon size={15} />}
					title="Ação ao clicar no card"
					description="Escolha se o clique principal abre o modal completo do jogo ou vai direto para a nota Markdown."
					control={
						<SegmentedControl<CardClickAction>
							value={settings.cardClickAction}
							onChange={(action) => onUpdate({ cardClickAction: action }, true)}
							options={[
								{ value: "modal", label: "Abrir Modal" },
								{ value: "note", label: "Abrir Nota .md" },
							]}
						/>
					}
				/>

				<div className="gvh-st-divider" />

				<SettingsRow
					title="Ocultar plataformas e sub-consoles sem jogos"
					description="No dock de plataformas (ex.: Mobile) e na barra de sub-consoles (ex.: PS1–PS5), oculta automaticamente itens com 0 jogos e oferece um atalho discreto para revelá-los."
					control={
						<ToggleSwitch
							checked={settings.hideEmptySubConsoles}
							ariaLabel="Ocultar plataformas e sub-consoles sem jogos"
							onChange={(val) => onUpdate({ hideEmptySubConsoles: val }, true)}
						/>
					}
				/>

				<div className="gvh-st-divider" />

				<SettingsRow
					title="Ocultar DLCs e expansões da grade principal"
					description="Mantém DLCs, expansões e episódios vinculados agrupados dentro da ficha do Jogo Base, sem inflar a grade principal, as estatísticas e a Retrospectiva. Você ainda pode revelá-los nos Filtros ou no banner de Franquia."
					control={
						<ToggleSwitch
							checked={settings.hideDlcsFromLibrary}
							ariaLabel="Ocultar DLCs e expansões da grade principal"
							onChange={(val) => onUpdate({ hideDlcsFromLibrary: val }, true)}
						/>
					}
				/>
			</SettingsCard>

			{/* Reset to Defaults Card (Lorebase danger section) */}
			<SettingsCard
				icon={<AlertTriangleIcon size={16} />}
				title="Configurações padrão"
				description="Restaura aparência, grid, badges e preferências do Hub para os valores originais."
				danger
				right={
					!confirmReset ? (
						<button
							type="button"
							className="gvh-st-danger-btn"
							onClick={() => setConfirmReset(true)}
						>
							<RotateCcwIcon size={14} />
							<span>Restaurar padrões</span>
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
							<span>Manter minhas chaves de API (RAWG e SteamGridDB) salvas</span>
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
								Confirmar restauração
							</button>
							<button
								type="button"
								className="gvh-st-ghost-btn"
								onClick={() => setConfirmReset(false)}
							>
								Cancelar
							</button>
						</div>
					</div>
				)}
			</SettingsCard>
		</div>
	);
};

