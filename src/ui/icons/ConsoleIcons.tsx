import React from "react";
import type { ConsoleFamilyId } from "../../types/game";

interface IconProps {
	size?: number;
	className?: string;
}

export const GamepadIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<line x1="6" y1="11" x2="10" y2="11" />
		<line x1="8" y1="9" x2="8" y2="13" />
		<line x1="15" y1="12" x2="15.01" y2="12" />
		<line x1="18" y1="10" x2="18.01" y2="10" />
		<path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
	</svg>
);

export const PcIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="2" y="3" width="20" height="14" rx="2" />
		<line x1="8" y1="21" x2="16" y2="21" />
		<line x1="12" y1="17" x2="12" y2="21" />
	</svg>
);

export const PlayStationIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		{/* Iconic 4 PlayStation face buttons arranged cleanly */}
		<polygon points="12,3.2 9.4,7.8 14.6,7.8" />
		<circle cx="18.2" cy="12" r="2.5" />
		<rect x="3.5" y="9.6" width="4.8" height="4.8" rx="0.6" />
		<line x1="9.7" y1="16.3" x2="14.3" y2="20.9" />
		<line x1="14.3" y1="16.3" x2="9.7" y2="20.9" />
	</svg>
);

export const NintendoIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		{/* Iconic Switch-style dual Joy-Con silhouette */}
		<path d="M10 4H7.5A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20H10V4z" />
		<path d="M14 4h2.5A3.5 3.5 0 0 1 20 7.5v9a3.5 3.5 0 0 1-3.5 3.5H14V4z" />
		<circle cx="7" cy="9.5" r="1.2" fill="currentColor" stroke="none" />
		<circle cx="17" cy="14.5" r="1.2" fill="currentColor" stroke="none" />
	</svg>
);

export const XboxIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="12" cy="12" r="9.2" />
		<path d="M6.8 6.8c2.6 1.5 6.8 5.2 10.4 10.4" />
		<path d="M17.2 6.8c-2.6 1.5-6.8 5.2-10.4 10.4" />
	</svg>
);

export const SegaIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		{/* Stylized retro Sega "S" wave inside emblem */}
		<path d="M17.5 6.5c0-1.6-1.8-2.5-5.2-2.5-3.2 0-5.3 1.2-5.3 3.4 0 2.3 2 3.2 5.3 3.9 3.4.7 5.2 1.7 5.2 4.1 0 2.6-2.2 4.1-5.7 4.1-3.4 0-5.3-1.2-5.3-3" />
	</svg>
);

export const EmulatorIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		{/* Arcade joystick */}
		<circle cx="12" cy="6.5" r="3" />
		<line x1="12" y1="9.5" x2="12" y2="15" />
		<rect x="4" y="15" width="16" height="5" rx="1.8" />
		<circle cx="8" cy="17.5" r="0.8" fill="currentColor" stroke="none" />
		<circle cx="16.5" cy="17.5" r="0.8" fill="currentColor" stroke="none" />
	</svg>
);

export const MobileIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="6" y="2.5" width="12" height="19" rx="2.4" />
		<line x1="10.5" y1="18.2" x2="13.5" y2="18.2" />
	</svg>
);

export const VrIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v6a2.5 2.5 0 0 1-2.5 2.5h-2.7a1.5 1.5 0 0 1-1.34-.83l-.72-1.44a.82.82 0 0 0-1.48 0l-.72 1.44a1.5 1.5 0 0 1-1.34.83H6.5A2.5 2.5 0 0 1 4 14.5v-6Z" />
		<circle cx="8.5" cy="11.5" r="1.4" />
		<circle cx="15.5" cy="11.5" r="1.4" />
	</svg>
);

export const UnassignedIcon: React.FC<IconProps> = ({ size = 18, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="12" cy="12" r="9" />
		<path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7" />
		<circle cx="12" cy="17.3" r="0.7" fill="currentColor" stroke="none" />
	</svg>
);

export const ConsoleFamilyIcon: React.FC<{ family: ConsoleFamilyId; size?: number; className?: string }> = ({
	family,
	size = 18,
	className,
}) => {
	switch (family) {
		case "pc":
			return <PcIcon size={size} className={className} />;
		case "playstation":
			return <PlayStationIcon size={size} className={className} />;
		case "nintendo":
			return <NintendoIcon size={size} className={className} />;
		case "xbox":
			return <XboxIcon size={size} className={className} />;
		case "sega":
			return <SegaIcon size={size} className={className} />;
		case "mobile":
			return <MobileIcon size={size} className={className} />;
		case "vr":
			return <VrIcon size={size} className={className} />;
		case "emulator":
			return <EmulatorIcon size={size} className={className} />;
		case "unassigned":
			return <UnassignedIcon size={size} className={className} />;
		case "all":
		default:
			return <GamepadIcon size={size} className={className} />;
	}
};

export const SlidersIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<line x1="4" y1="6" x2="20" y2="6" />
		<line x1="4" y1="12" x2="20" y2="12" />
		<line x1="4" y1="18" x2="20" y2="18" />
		<circle cx="9" cy="6" r="2" fill="currentColor" />
		<circle cx="15" cy="12" r="2" fill="currentColor" />
		<circle cx="10" cy="18" r="2" fill="currentColor" />
	</svg>
);

export const TagIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
		<circle cx="7" cy="7" r="1.3" fill="currentColor" stroke="none" />
	</svg>
);

export const CalendarIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="3" y="4" width="18" height="18" rx="2" />
		<line x1="16" y1="2" x2="16" y2="6" />
		<line x1="8" y1="2" x2="8" y2="6" />
		<line x1="3" y1="10" x2="21" y2="10" />
	</svg>
);

export const GridIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="3" y="3" width="7" height="7" rx="1.2" />
		<rect x="14" y="3" width="7" height="7" rx="1.2" />
		<rect x="3" y="14" width="7" height="7" rx="1.2" />
		<rect x="14" y="14" width="7" height="7" rx="1.2" />
	</svg>
);

export const HorizontalCardsIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="3" y="4" width="18" height="7" rx="1.5" />
		<rect x="3" y="13" width="18" height="7" rx="1.5" />
	</svg>
);

export const ListIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<line x1="8" y1="6" x2="21" y2="6" />
		<line x1="8" y1="12" x2="21" y2="12" />
		<line x1="8" y1="18" x2="21" y2="18" />
		<circle cx="4" cy="6" r="1" fill="currentColor" />
		<circle cx="4" cy="12" r="1" fill="currentColor" />
		<circle cx="4" cy="18" r="1" fill="currentColor" />
	</svg>
);

export const BarChartIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<line x1="18" y1="20" x2="18" y2="10" />
		<line x1="12" y1="20" x2="12" y2="4" />
		<line x1="6" y1="20" x2="6" y2="14" />
	</svg>
);

export const SearchIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="11" cy="11" r="8" />
		<line x1="21" y1="21" x2="16.65" y2="16.65" />
	</svg>
);

export const PlusIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<line x1="12" y1="5" x2="12" y2="19" />
		<line x1="5" y1="12" x2="19" y2="12" />
	</svg>
);

export const XIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<line x1="18" y1="6" x2="6" y2="18" />
		<line x1="6" y1="6" x2="18" y2="18" />
	</svg>
);

export const StarIcon: React.FC<IconProps & { filled?: boolean }> = ({ size = 13, filled = true, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
	</svg>
);

export const HeartIcon: React.FC<IconProps & { filled?: boolean }> = ({ size = 13, filled = true, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
	</svg>
);

export const TrophyIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
		<path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
		<path d="M4 22h16" />
		<path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
		<path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
		<path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
	</svg>
);

export const ClockIcon: React.FC<IconProps> = ({ size = 12, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="12" cy="12" r="10" />
		<polyline points="12 6 12 12 16 14" />
	</svg>
);

export const ImageIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="3" y="3" width="18" height="18" rx="2" />
		<circle cx="8.5" cy="8.5" r="1.5" />
		<polyline points="21 15 16 10 5 21" />
	</svg>
);

export const FileTextIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
		<polyline points="14 2 14 8 20 8" />
		<line x1="16" y1="13" x2="8" y2="13" />
		<line x1="16" y1="17" x2="8" y2="17" />
	</svg>
);

export const EditIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
		<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
	</svg>
);

export const TrashIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="3 6 5 6 21 6" />
		<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
		<path d="M10 11v6" />
		<path d="M14 11v6" />
		<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
	</svg>
);

export const RefreshIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M21 12a9 9 0 1 1-2.64-6.36" />
		<polyline points="21 3 21 9 15 9" />
	</svg>
);

export const SwapIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="17 1 21 5 17 9" />
		<path d="M3 11V9a4 4 0 0 1 4-4h14" />
		<polyline points="7 23 3 19 7 15" />
		<path d="M21 13v2a4 4 0 0 1-4 4H3" />
	</svg>
);

export const ExternalLinkIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
		<polyline points="15 3 21 3 21 9" />
		<line x1="10" y1="14" x2="21" y2="3" />
	</svg>
);

export const LinkIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
		<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
	</svg>
);

export const HomeIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M3 10.5L12 3l9 7.5" />
		<path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5" />
	</svg>
);

export const ChevronLeftIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="15 18 9 12 15 6" />
	</svg>
);

export const ChevronRightIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="9 18 15 12 9 6" />
	</svg>
);

export const ChevronDownIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="6 9 12 15 18 9" />
	</svg>
);

export const SettingsIcon: React.FC<IconProps> = ({ size = 17, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="12" cy="12" r="3" />
		<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
	</svg>
);

export const FolderIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
	</svg>
);

export const PlugIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M12 22v-5" />
		<path d="M9 8V2" />
		<path d="M15 8V2" />
		<path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
	</svg>
);

export const DatabaseIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<ellipse cx="12" cy="5" rx="9" ry="3" />
		<path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3" />
		<path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
	</svg>
);

export const InfoIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="12" cy="12" r="10" />
		<line x1="12" y1="16" x2="12" y2="12" />
		<line x1="12" y1="8" x2="12.01" y2="8" />
	</svg>
);

export const PaletteIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="13.5" cy="6.5" r=".7" fill="currentColor" />
		<circle cx="17.5" cy="10.5" r=".7" fill="currentColor" />
		<circle cx="8.5" cy="7.5" r=".7" fill="currentColor" />
		<circle cx="6.5" cy="12.5" r=".7" fill="currentColor" />
		<path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
	</svg>
);

export const RotateCcwIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
		<path d="M3 3v5h5" />
	</svg>
);

export const EyeIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
		<circle cx="12" cy="12" r="3" />
	</svg>
);

export const EyeOffIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
		<line x1="1" y1="1" x2="23" y2="23" />
	</svg>
);

export const DownloadIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
		<polyline points="7 10 12 15 17 10" />
		<line x1="12" y1="15" x2="12" y2="3" />
	</svg>
);

export const UploadIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
		<polyline points="17 8 12 3 7 8" />
		<line x1="12" y1="3" x2="12" y2="15" />
	</svg>
);

export const CheckIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="20 6 9 17 4 12" />
	</svg>
);

export const ShieldIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
	</svg>
);

export const ColumnsIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="3" y="3" width="18" height="18" rx="2" />
		<line x1="9" y1="3" x2="9" y2="21" />
		<line x1="15" y1="3" x2="15" y2="21" />
	</svg>
);

export const LayersIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polygon points="12 2 2 7 12 12 22 7 12 2" />
		<polyline points="2 17 12 22 22 17" />
		<polyline points="2 12 12 17 22 12" />
	</svg>
);

export const SparklesIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" />
	</svg>
);

export const ShuffleIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="16 3 21 3 21 8" />
		<line x1="4" y1="20" x2="21" y2="3" />
		<polyline points="21 16 21 21 16 21" />
		<line x1="15" y1="15" x2="21" y2="21" />
		<line x1="4" y1="4" x2="9" y2="9" />
	</svg>
);

export const AlertTriangleIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
		<line x1="12" y1="9" x2="12" y2="13" />
		<line x1="12" y1="17" x2="12.01" y2="17" />
	</svg>
);

export const InfinityIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z" />
	</svg>
);

export const SteamIcon: React.FC<IconProps> = ({ size = 15, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
		<path d="M12 2a10 10 0 0 0-9.95 9.07l5.39 2.23a2.84 2.84 0 0 1 1.6-.49l2.43-3.52v-.05a3.8 3.8 0 1 1 3.8 3.8h-.09l-3.46 2.47a2.85 2.85 0 0 1-5.64.54L2.37 14.5A10 10 0 1 0 12 2Zm-3.68 14.9-1.22-.5a2.14 2.14 0 0 0 3.92-.1 2.14 2.14 0 0 0-1.15-2.8l1.26.52a1.57 1.57 0 1 1-1.2 2.9l-1.61-.02Zm9.48-7.66a2.54 2.54 0 1 0-2.54 2.54 2.54 2.54 0 0 0 2.54-2.54Zm-4.44 0a1.9 1.9 0 1 1 1.9 1.9 1.9 1.9 0 0 1-1.9-1.9Z" />
	</svg>
);

export const PlayIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polygon points="6.5 4.5 19.5 12 6.5 19.5 6.5 4.5" />
	</svg>
);

export const CheckCircleIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="12" cy="12" r="9.5" />
		<polyline points="8.5 12.2 11 14.7 15.8 9.6" />
	</svg>
);

export const BookmarkIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
	</svg>
);

export const ArchiveBoxIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="3" y="4" width="18" height="4" rx="1" />
		<path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8" />
		<line x1="10" y1="13" x2="14" y2="13" />
	</svg>
);

export const RepeatIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="17 2 21 6 17 10" />
		<path d="M3 11V9a4 4 0 0 1 4-4h14" />
		<polyline points="7 22 3 18 7 14" />
		<path d="M21 13v2a4 4 0 0 1-4 4H3" />
	</svg>
);

export const HourglassIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M5 3h14" />
		<path d="M5 21h14" />
		<path d="M7 3v3.5a5 5 0 0 0 2.2 4.15L12 12.5l2.8-1.85A5 5 0 0 0 17 6.5V3" />
		<path d="M17 21v-3.5a5 5 0 0 0-2.2-4.15L12 11.5l-2.8 1.85A5 5 0 0 0 7 17.5V21" />
	</svg>
);

export const XCircleIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<circle cx="12" cy="12" r="9.5" />
		<line x1="15" y1="9" x2="9" y2="15" />
		<line x1="9" y1="9" x2="15" y2="15" />
	</svg>
);

export const GiftIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="20 12 20 22 4 22 4 12" />
		<rect x="2" y="7" width="20" height="5" rx="1" />
		<line x1="12" y1="22" x2="12" y2="7" />
		<path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
		<path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
	</svg>
);

export const CircleDashedIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3.2 3.2" className={className}>
		<circle cx="12" cy="12" r="9" />
	</svg>
);

export const CrownIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4L3 18z" />
	</svg>
);

export const BookOpenIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
		<path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
	</svg>
);

export const FilmIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<rect x="2" y="4" width="20" height="16" rx="2" />
		<line x1="7" y1="4" x2="7" y2="20" />
		<line x1="17" y1="4" x2="17" y2="20" />
		<line x1="2" y1="9" x2="7" y2="9" />
		<line x1="2" y1="15" x2="7" y2="15" />
		<line x1="17" y1="9" x2="22" y2="9" />
		<line x1="17" y1="15" x2="22" y2="15" />
	</svg>
);

export const ArrowUpIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="18 15 12 9 6 15" />
	</svg>
);

export const ArrowDownIcon: React.FC<IconProps> = ({ size = 13, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polyline points="6 9 12 15 18 9" />
	</svg>
);

export const ListChecksIcon: React.FC<IconProps> = ({ size = 16, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<path d="M3 7l2 2 4-4" />
		<path d="M3 17l2 2 4-4" />
		<line x1="13" y1="6" x2="21" y2="6" />
		<line x1="13" y1="12" x2="21" y2="12" />
		<line x1="13" y1="18" x2="21" y2="18" />
	</svg>
);

export const ZapIcon: React.FC<IconProps> = ({ size = 14, className }) => (
	<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
		<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
	</svg>
);

export const StatusIcon: React.FC<{
	status: string;
	size?: number;
	color?: string;
	className?: string;
}> = ({ status, size = 12, color, className }) => {
	const key = status.trim().toLowerCase();
	const cls = className ? `gvh-status-icon ${className}` : "gvh-status-icon";
	let icon: React.ReactNode;
	switch (key) {
		case "jogando":
			icon = <PlayIcon size={size} />;
			break;
		case "finalizado":
			icon = <CheckCircleIcon size={size} />;
			break;
		case "backlog":
			icon = <BookmarkIcon size={size} />;
			break;
		case "biblioteca":
			icon = <ArchiveBoxIcon size={size} />;
			break;
		case "live service":
			icon = <InfinityIcon size={size} />;
			break;
		case "rejogando":
			icon = <RepeatIcon size={size} />;
			break;
		case "rejogar":
			icon = <RotateCcwIcon size={size} />;
			break;
		case "infância| incompleto":
		case "infância | incompleto":
		case "infancia| incompleto":
		case "infancia | incompleto":
			icon = <HourglassIcon size={size} />;
			break;
		case "dropado":
			icon = <XCircleIcon size={size} />;
			break;
		case "wishlist":
			icon = <GiftIcon size={size} />;
			break;
		default:
			icon = <CircleDashedIcon size={size} />;
			break;
	}
	return (
		<span className={cls} style={color ? { color } : undefined} aria-hidden="true">
			{icon}
		</span>
	);
};


