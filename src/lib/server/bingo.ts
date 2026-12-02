export interface BingoCard {
	id: string;
	text: string;
}

export async function getCards(db: D1Database): Promise<BingoCard[]> {
	const result = await db
		.prepare('SELECT id, text FROM bingo_cards ORDER BY created_at ASC')
		.all<BingoCard>();
	return result.results;
}
