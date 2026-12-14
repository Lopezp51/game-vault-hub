import React from "react";
import type { GameVaultSettings, SubfolderRule } from "../../types/game";
import { MEDIA_CATEGORIES } from "../../data/settingsHelpers";
import { useI18n } from "../../i18n/react";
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
	const { L } = useI18n();
	const base = settings.gamesFolder || "Jogos";
	const sampleNote = L("Jogo.md", "Game.md");

	const subfolderOptions: SubfolderOption[] = [
		{
			id: "decade",
			title: L("Por década", "By decade"),
			example: `${base}/2020s/${sampleNote}`,
			desc: L(
				"Agrupa lançamentos por década (1990s, 2000s, 2010s, 2020s).",
				"Groups releases by decade (1990s, 2000s, 2010s, 2020s)."
			),
			icon: <CalendarIcon size={15} />,
		},
		{
			id: "family",
			title: L("Por família de console", "By console family"),
			example: `${base}/PlayStation/${sampleNote}`,
			desc: L(
				"Organiza automaticamente pela família principal do jogo.",
				"Automatically organizes notes by the game's primary console family."
			),
			icon: <GamepadIcon size={15} />,
		},
		{
			id: "flat",
			title: L("Pasta única", "Single folder"),
			example: `${base}/${sampleNote}`,
			desc: L(
				"Salva todas as novas notas diretamente na pasta raiz.",
				"Saves all new game notes directly in the root folder."
			),
			icon: <FolderIcon size={15} />,
		},
	];

	return (
		<div className="gvh-st-stack">
			{/* Active Libraries Card — modular loop over MEDIA_CATEGORIES for future multi-media extensibility */}
			<SettingsCard
				icon={<LayersIcon size={16} />}
				title={L("Bibliotecas do cofre", "Vault libraries")}
				description={L(
					"Defina onde suas notas e imagens são armazenadas. Clique em um caminho para ver sugestões de pastas existentes no vault.",
					"Choose where your notes and media assets are stored. Click a path to see suggestions from existing vault folders."
				)}
				right={
					<span className="gvh-st-pill-badge">
						{totalGames}{" "}
						{totalGames === 1
							? L("jogo indexado", "indexed game")
							: L("jogos indexados", "indexed games")}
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
											{category.id === "games"
												? L("Jogos", "Games")
												: category.pluralLabel}
										</div>
										<div className="gvh-st-library-sub">
											{category.id === "games"
												? L(
														"Biblioteca principal de jogos por console, década, status, horas jogadas e capas locais.",
														"Main game library organized by console, decade, status, playtime, and local covers."
													)
												: category.description}
										</div>
									</div>
								</div>
								<span className="gvh-st-status-chip is-green">
									<span className="gvh-st-status-dot" />
									{L("Ativa", "Active")}
								</span>
							</div>

							<div className="gvh-st-folder-grid">
								<FolderAutocompleteInput
									label={L("Pasta principal dos jogos", "Main games folder")}
									description={L(
										"Onde novas notas de jogos serão criadas.",
										"Where new game notes will be created."
									)}
									value={settings.gamesFolder}
									placeholder={category.defaultFolder}
									folders={folders}
									onChange={(val) => onUpdate({ gamesFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label={L(
										"Pasta de capas (pôsteres 600×900)",
										"Covers folder (600×900 posters)"
									)}
									description={L(
										"Onde capas baixadas do SteamGridDB serão salvas.",
										"Where covers downloaded from SteamGridDB or Steam CDN are saved."
									)}
									value={settings.coversFolder}
									placeholder={category.defaultCoversFolder}
									folders={folders}
									onChange={(val) => onUpdate({ coversFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label={L(
										"Pasta de banners hero (opcional)",
										"Hero banners folder (optional)"
									)}
									description={L(
										"Onde banners horizontais opcionais serão salvos.",
										"Where optional horizontal hero banners are saved."
									)}
									value={settings.heroesFolder}
									placeholder={category.defaultHeroesFolder}
									folders={folders}
									onChange={(val) => onUpdate({ heroesFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label={L(
										"Pasta de manuais (PDF / livretos)",
										"Manuals folder (PDF / booklets)"
									)}
									description={L(
										"Onde manuais anexados aos jogos serão armazenados.",
										"Where manuals attached to games are stored."
									)}
									value={settings.manualsFolder}
									placeholder={category.defaultManualsFolder}
									folders={folders}
									onChange={(val) => onUpdate({ manualsFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label={L(
										"Pasta da galeria (screenshots e vídeos)",
										"Gallery folder (screenshots & videos)"
									)}
									description={L(
										"Onde prints e clipes locais serão organizados por jogo.",
										"Where local screenshots and clips are organized per game."
									)}
									value={settings.galleryFolder}
									placeholder={category.defaultGalleryFolder}
									folders={folders}
									onChange={(val) => onUpdate({ galleryFolder: val }, true)}
								/>

								<FolderAutocompleteInput
									label={L(
										"Pasta de listas curadas (prateleiras & GOTY)",
										"Curated lists folder (shelves & GOTY)"
									)}
									description={L(
										"Onde suas notas Markdown de listas e rankings (type: lista) são salvas.",
										"Where your Markdown list and ranking notes (type: lista) are saved."
									)}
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
				title={L("Organização em subpastas", "Subfolder organization")}
				description={L(
					"Regra aplicada ao criar novas notas de jogos pelo botão + Novo jogo.",
					"Rule applied when creating new game notes via the + New Game button."
				)}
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
				title={L("Escopo de indexação", "Indexing scope")}
			>
				<SettingsRow
					title={L(
						"Indexar todas as notas com type: jogo",
						"Index all notes with type: jogo"
					)}
					description={L(
						"Quando ativo, inclui no Hub qualquer nota do vault cujo frontmatter tenha 'type: jogo', mesmo que esteja fora da pasta principal.",
						"When enabled, includes any vault note whose frontmatter has 'type: jogo', even if it lives outside the main games folder."
					)}
					control={
						<ToggleSwitch
							checked={settings.indexAllTypeJogo}
							ariaLabel={L(
								"Indexar todas as notas com type: jogo",
								"Index all notes with type: jogo"
							)}
							onChange={(val) => onUpdate({ indexAllTypeJogo: val }, true)}
						/>
					}
				/>
			</SettingsCard>
		</div>
	);
};

