import React from "react";
import { useI18n } from "../../i18n/react";
import {
	ClockIcon,
	DatabaseIcon,
	GamepadIcon,
	InfoIcon,
	LayersIcon,
	ShieldIcon,
	SteamIcon,
} from "../../ui/icons/ConsoleIcons";
import { SettingsCard } from "../components/SettingsPrimitives";

interface AboutTabProps {
	version: string;
	minAppVersion: string;
}

export const AboutTab: React.FC<AboutTabProps> = ({ version, minAppVersion }) => {
	const { L } = useI18n();

	return (
		<div className="gvh-st-stack">
			{/* Brand Hero Card (Lorebase About layout) */}
			<SettingsCard>
				<div className="gvh-st-about-hero">
					<div className="gvh-st-about-brand">
						<span className="gvh-st-about-emblem">
							<GamepadIcon size={24} />
						</span>
						<div>
							<div className="gvh-st-about-name-row">
								<span className="gvh-st-about-name">Game Vault Hub</span>
								<span className="gvh-st-pill-badge">v{version}</span>
							</div>
							<p className="gvh-st-about-desc">
								{L(
									"Hub visual de coleção de jogos para Obsidian, 100% baseado em notas Markdown e arquivos locais — com organização por família de console, Vitrine estilo Steam, modal de detalhes widescreen e integração com RAWG, IGDB, SteamGridDB e Steam Web API.",
									"Visual game collection hub for Obsidian, 100% powered by local Markdown notes and assets — featuring console family organization, Steam-style Showcase, widescreen detail modal, and RAWG, IGDB, SteamGridDB & Steam Web API integrations."
								)}
							</p>
						</div>
					</div>

					<div className="gvh-st-about-meta-grid">
						<div className="gvh-st-about-meta-item">
							<LayersIcon size={15} className="gvh-st-card-icon" />
							<div>
								<span className="gvh-st-about-meta-label">
									{L("Armazenamento", "Storage")}
								</span>
								<strong>100% Markdown + YAML</strong>
							</div>
						</div>
						<div className="gvh-st-about-meta-item">
							<InfoIcon size={15} className="gvh-st-card-icon" />
							<div>
								<span className="gvh-st-about-meta-label">
									{L("Obsidian mínimo", "Minimum Obsidian")}
								</span>
								<strong>{minAppVersion}+</strong>
							</div>
						</div>
						<div className="gvh-st-about-meta-item">
							<GamepadIcon size={15} className="gvh-st-card-icon" />
							<div>
								<span className="gvh-st-about-meta-label">
									{L("Plataformas", "Platforms")}
								</span>
								<strong>Desktop & Mobile</strong>
							</div>
						</div>
					</div>
				</div>
			</SettingsCard>

			{/* Data Sources and Attribution */}
			<SettingsCard
				icon={<DatabaseIcon size={16} />}
				title={L("Fontes de dados e atribuição", "Data sources & attribution")}
				description={L(
					"Serviços externos opcionais utilizados para enriquecer metadados e artes do seu cofre.",
					"Optional external services used to enrich metadata and artwork in your vault."
				)}
			>
				<div className="gvh-st-attrib-list">
					<div className="gvh-st-attrib-row">
						<span className="gvh-st-attrib-cat">
							<GamepadIcon size={14} /> {L("Metadados", "Metadata")}
						</span>
						<span className="gvh-st-attrib-val">RAWG Video Games Database</span>
					</div>
					<div className="gvh-st-attrib-row">
						<span className="gvh-st-attrib-cat">
							<ClockIcon size={14} /> {L("Tempos estimados", "Estimated playtime")}
						</span>
						<span className="gvh-st-attrib-val">
							IGDB API (Twitch OAuth2 · game_time_to_beats)
						</span>
					</div>
					<div className="gvh-st-attrib-row">
						<span className="gvh-st-attrib-cat">
							<LayersIcon size={14} /> {L("Pôsteres e banners", "Posters & banners")}
						</span>
						<span className="gvh-st-attrib-val">SteamGridDB (Grids 600×900 & Heroes)</span>
					</div>
					<div className="gvh-st-attrib-row">
						<span className="gvh-st-attrib-cat">
							<SteamIcon size={14} />{" "}
							{L("Sincronização & Comunidade", "Sync & Community")}
						</span>
						<span className="gvh-st-attrib-val">
							{L(
								"Steam Web API (horas, conquistas & análises)",
								"Steam Web API (playtime, achievements & reviews)"
							)}
						</span>
					</div>
				</div>

				{/* Rights to Materials Callout */}
				<div className="gvh-st-rights-box">
					<div className="gvh-st-rights-title">
						<ShieldIcon size={14} />
						<span>{L("DIREITOS SOBRE MATERIAIS", "RIGHTS TO MATERIALS")}</span>
					</div>
					<p>
						{L(
							"Capas, banners, títulos, marcas e metadados pertencem aos seus respectivos criadores, estúdios e detentores de direitos. O Game Vault Hub é um projeto independente focado na catalogação pessoal local dentro do Obsidian e não possui vínculo oficial ou endosso de RAWG, IGDB/Twitch, SteamGridDB, Valve/Steam ou fabricantes de consoles.",
							"Covers, banners, titles, trademarks, and metadata belong to their respective creators, studios, and rights holders. Game Vault Hub is an independent project focused on personal local cataloging inside Obsidian and is not officially affiliated with or endorsed by RAWG, IGDB/Twitch, SteamGridDB, Valve/Steam, or console manufacturers."
						)}
					</p>
				</div>
			</SettingsCard>
		</div>
	);
};

