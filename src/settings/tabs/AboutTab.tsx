import React from "react";
import {
	DatabaseIcon,
	GamepadIcon,
	InfoIcon,
	LayersIcon,
	RefreshIcon,
	ShieldIcon,
} from "../../ui/icons/ConsoleIcons";
import { SettingsCard } from "../components/SettingsPrimitives";

interface AboutTabProps {
	version: string;
	minAppVersion: string;
}

export const AboutTab: React.FC<AboutTabProps> = ({ version, minAppVersion }) => (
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
							Hub visual de coleção de jogos para Obsidian, 100% baseado em notas Markdown
							e arquivos locais — com organização por família de console, Vitrine estilo
							Steam, modal de detalhes widescreen e integração com RAWG e SteamGridDB.
						</p>
					</div>
				</div>

				<div className="gvh-st-about-meta-grid">
					<div className="gvh-st-about-meta-item">
						<LayersIcon size={15} className="gvh-st-card-icon" />
						<div>
							<span className="gvh-st-about-meta-label">Armazenamento</span>
							<strong>100% Markdown + YAML</strong>
						</div>
					</div>
					<div className="gvh-st-about-meta-item">
						<InfoIcon size={15} className="gvh-st-card-icon" />
						<div>
							<span className="gvh-st-about-meta-label">Obsidian mínimo</span>
							<strong>{minAppVersion}+</strong>
						</div>
					</div>
					<div className="gvh-st-about-meta-item">
						<GamepadIcon size={15} className="gvh-st-card-icon" />
						<div>
							<span className="gvh-st-about-meta-label">Plataformas</span>
							<strong>Desktop & Mobile</strong>
						</div>
					</div>
				</div>
			</div>
		</SettingsCard>

		{/* Data Sources and Attribution */}
		<SettingsCard
			icon={<DatabaseIcon size={16} />}
			title="Fontes de dados e atribuição"
			description="Serviços externos opcionais utilizados para enriquecer metadados e artes do seu cofre."
		>
			<div className="gvh-st-attrib-list">
				<div className="gvh-st-attrib-row">
					<span className="gvh-st-attrib-cat">
						<GamepadIcon size={14} /> Metadados
					</span>
					<span className="gvh-st-attrib-val">RAWG Video Games Database</span>
				</div>
				<div className="gvh-st-attrib-row">
					<span className="gvh-st-attrib-cat">
						<LayersIcon size={14} /> Pôsteres e banners
					</span>
					<span className="gvh-st-attrib-val">SteamGridDB (Grids 600×900 & Heroes)</span>
				</div>
				<div className="gvh-st-attrib-row">
					<span className="gvh-st-attrib-cat">
						<RefreshIcon size={14} /> Sincronização
					</span>
					<span className="gvh-st-attrib-val">
						Steam Web API <span className="gvh-st-soon-tag">Em breve</span>
					</span>
				</div>
			</div>

			{/* Rights to Materials Callout */}
			<div className="gvh-st-rights-box">
				<div className="gvh-st-rights-title">
					<ShieldIcon size={14} />
					<span>DIREITOS SOBRE MATERIAIS</span>
				</div>
				<p>
					Capas, banners, títulos, marcas e metadados pertencem aos seus respectivos
					criadores, estúdios e detentores de direitos. O Game Vault Hub é um projeto
					independente focado na catalogação pessoal local dentro do Obsidian e não possui
					vínculo oficial ou endosso de RAWG, SteamGridDB, Valve/Steam ou fabricantes de
					consoles.
				</p>
			</div>
		</SettingsCard>
	</div>
);

