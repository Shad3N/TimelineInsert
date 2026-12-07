/** How rare an achievement is, with the label and the Tailwind text colour class from the theme it is shown in. */
export const rarities = {
	common: { label: 'Common', color: 'text-ink' },
	rare: { label: 'Rare', color: 'text-stitch-blue' },
	unique: { label: 'Unique', color: 'text-stitch-green' },
	epic: { label: 'Epic', color: 'text-rarity-epic' },
	mythical: { label: 'Mythical', color: 'text-rarity-mythical' }
} as const;

export type Rarity = keyof typeof rarities;

/** An achievement a player can earn, shown with its icon in the colour of its rarity. */
export type Achievement = {
	title: string;
	description: string;
	/** Tailwind icon class of a Streamline Freehand icon. */
	icon: string;
	rarity: Rarity;
};

// TODO(backend): Serve the achievements from the database with their icon and
//   rarity.
export const achievements = {
	'first-steps': {
		title: 'First steps',
		description: 'Finished your first puzzle.',
		icon: 'icon-[streamline-freehand--learning-programming-flag]',
		rarity: 'common'
	},
	'week-in-time': {
		title: 'A week in time',
		description: 'Played seven days in a row.',
		icon: 'icon-[streamline-freehand--calendar-grid]',
		rarity: 'rare'
	},
	'sharp-eye': {
		title: 'Sharp eye',
		description: 'Placed ten cards correctly on the first try.',
		icon: 'icon-[streamline-freehand--view-eye-1]',
		rarity: 'unique'
	},
	'flawless': {
		title: 'Flawless',
		description: 'Placed every card correctly on the first try.',
		icon: 'icon-[streamline-freehand--select-target-crosshair-1]',
		rarity: 'mythical'
	},
	'swift': {
		title: 'Swift',
		description: 'Finished a puzzle in under a minute.',
		icon: 'icon-[streamline-freehand--time-stopwatch]',
		rarity: 'epic'
	}
} as const satisfies Record<string, Achievement>;

export type AchievementId = keyof typeof achievements;

export const achievementThresholds = {
	weekInTimeDays: 7,
	sharpEyeFirstTryCards: 10,
	swiftMilliseconds: 60_000
} as const;
