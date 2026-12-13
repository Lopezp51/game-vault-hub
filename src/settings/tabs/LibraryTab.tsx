import React from "react";
import type { GameVaultSettings, SubfolderRule } from "../../types/game";
import { MEDIA_CATEGORIES } from "../../data/settingsHelpers";
import {
	CalendarIcon,
	FolderIcon,
	GamepadIcon,
	LayersIcon,
	SearchIcon,
} from "../../ui/icons/ConsoleIcons";
import {
	FolderAutocompleteInput,
	SettingsCard,
	SettingsRow,
	ToggleSwitch,
} from "../components/SettingsPrimitives";

interface LibraryTabProps {
	settings: GameVaultSettings;
	folders: string[];
	totalGames: number;
	onUpdate: (patch: Partial<GameVaultSettings>, immediate?: boolean) => void;
}

interface SubfolderOption {
	id: SubfolderRule;
	title: string;
	example: string;
	desc: string;
	icon: React.ReactNode;
}

export const LibraryTab: React.FC<LibraryTabProps> = ({
	settings,
	folders,
	totalGames,
	onUpdate,
}) => {
	const base = settings.gamesFolder || "Jogos";

	const subfolderOptions: SubfolderOption[] = [
		{
			id: "decade",
			title: "Por década",
			example: `${base}/2020s/Jogo.md`,
			desc: "Agrupa lançamentos por década (1990s, 2000s, 2010s, 2020s).",
			icon: <CalendarIcon size={15} />,
		},
		{
			id: "family",
			title: "Por família de console",
			example: `${base}/PlayStation/Jogo.md`,
			desc: "Organiza automaticamente pela família principal do jogo.",
			icon: <GamepadIcon size={15} />,
		},
		{
			id: "flat",
			title: "Pasta única",
			example: `${base}/Jogo.md`,
			desc: "Salva todas as novas notas diretamente na pasta raiz.",
			icon: <FolderIcon size={15} />,
		},
	];

	return (
		<div className="gvh-st-stack">
			{/* Active Libraries Card — modular loop over MEDIA_CATEGORIES for future multi-media extensibility */}
			<SettingsCard
				icon={<LayersIcon size={16} />}
				title="Bibliotecas do cofre"
				description="Defina onde suas notas e imagens são armazenadas. Clique em um caminho para ver sugestões de pastas existentes no vault."
				right={
					<span className="gvh-st-pill-badge">
						{totalGames} {totalGames === 1 ? "jogo indexado" : "jogos indexados"}
					</span>
				}
			>
				<div
					className={`gvh-st-libraries-grid ${MEDIA_CATEGORIES.length > 1 ? "is-multi" : ""}`}
				>
					{MEDIA_CATEGORIES.map((category) => (
						<div key={category.id} className="gvh-st-library-box">
							<div className="gvh-st-library-head">
								<div className="gvh-st-library-id">
									<span className="gvh-st-library-badge-icon">
										<GamepadIcon size={16} />
									</span>
									<div>
										<div className="gvh-st-library-name">
											{category.pluralLabel}
										</div>
										<div className="gvh-st-library-sub">
											{category.description}
										</div>
									</div>
								</div>
								<span className="gvh-st-status-chip is-green">
									<span className="gvh-st-status-dot" />
									Ativa
								</span>
							</div>

							<div className="gvh-st-folder-grid">
								<FolderAutocompleteInput
									label="Pasta principal dos jogos"
									description="Onde novas notas de jogos serão criadas."
									value={settings.gamesFolder}
									placeholder={category.defaultFolder}
									folders={folders}
									onChange={(val) => onUpdate({ gamesFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label="Pasta de capas (pôsteres 600×900)"
									description="Onde capas baixadas do SteamGridDB serão salvas."
									value={settings.coversFolder}
									placeholder={category.defaultCoversFolder}
									folders={folders}
									onChange={(val) => onUpdate({ coversFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label="Pasta de banners hero (opcional)"
									description="Onde banners horizontais opcionais serão salvos."
									value={settings.heroesFolder}
									placeholder={category.defaultHeroesFolder}
									folders={folders}
									onChange={(val) => onUpdate({ heroesFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label="Pasta de manuais (PDF / livretos)"
									description="Onde manuais anexados aos jogos serão armazenados."
									value={settings.manualsFolder}
									placeholder={category.defaultManualsFolder}
									folders={folders}
									onChange={(val) => onUpdate({ manualsFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label="Pasta da galeria (screenshots e vídeos)"
									description="Onde prints e clipes locais serão organizados por jogo."
									value={settings.galleryFolder}
									placeholder={category.defaultGalleryFolder}
									folders={folders}
									onChange={(val) => onUpdate({ galleryFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label="Pasta de listas curadas (prateleiras & GOTY)"
									description="Onde suas notas Markdown de listas e rankings (type: lista) são salvas."
									value={settings.listsFolder}
									placeholder="Listas"
									folders={folders}
									onChange={(val) => onUpdate({ listsFolder: val }, true)}
								/>
							</div>
						</div>
					))}
				</div>
			</SettingsCard>

			{/* Subfolder Organization Radio Cards (Lorebase Write Mode aesthetic) */}
			<SettingsCard
				icon={<FolderIcon size={16} />}
				title="Organização em subpastas"
				description="Regra aplicada ao criar novas notas de jogos pelo botão + Novo jogo."
			>
				<div className="gvh-st-radio-cards">
					{subfolderOptions.map((opt) => {
						const active = settings.subfolderRule === opt.id;
						return (
							<button
								key={opt.id}
								type="button"
								role="radio"
								aria-checked={active}
								className={`gvh-st-radio-card ${active ? "is-active" : ""}`}
								onClick={() => onUpdate({ subfolderRule: opt.id }, true)}
							>
								<div className="gvh-st-radio-card-head">
									<span className="gvh-st-radio-card-icon">{opt.icon}</span>
									<span className="gvh-st-radio-card-title">{opt.title}</span>
								</div>
								<div className="gvh-st-radio-card-desc">{opt.desc}</div>
								<code className="gvh-st-radio-card-example">{opt.example}</code>
							</button>
						);
					})}
				</div>
			</SettingsCard>

			{/* Global Indexing Scope */}
			<SettingsCard
				icon={<SearchIcon size={16} />}
				title="Escopo de indexação"
			>
				<SettingsRow
					title="Indexar todas as notas com type: jogo"
					description="Quando ativo, inclui no Hub qualquer nota do vault cujo frontmatter tenha 'type: jogo', mesmo que esteja fora da pasta principal."
					control={
						<ToggleSwitch
							checked={settings.indexAllTypeJogo}
							ariaLabel="Indexar todas as notas com type: jogo"
							onChange={(val) => onUpdate({ indexAllTypeJogo: val }, true)}
						/>
					}
				/>
			</SettingsCard>
		</div>
	);
};

