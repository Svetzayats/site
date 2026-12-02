export interface BingoDefinition {
	/** Stable id — used as the localStorage key, so don't change it once in use. */
	id: string;
	/** Meeting name, shown on the tab. */
	name: string;
	/** Pre-suggested cards (1 point each when marked). */
	cards: string[];
}

export const BINGOS: BingoDefinition[] = [
	{
		id: '2027-preview-q1-deep-dive',
		name: '2027 Preview with a Q1 Deep Dive',
		cards: [
			'cross-sell',
			'we are our own customer',
			'persona',
			'Heartbeat of the business',
			'Enterprise Product Platform',
			'Developer Portal',
			'Universal API',
			'One API for everyone',
			'Re-platforming',
			'Re-architected',
			'$8M in expenses',
			'like-for-like, minus the bugs',
			'break-fix mode',
			'reverse-engineer with AI',
			'agree on vocabulary',
		],
	},
];
