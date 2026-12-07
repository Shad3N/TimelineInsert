import { openScriptDatabase } from '../card-bank/script-database';
import { createLocalDemoPuzzle } from './create-local-demo-puzzle';

async function main() {
	const result = await createLocalDemoPuzzle(
		openScriptDatabase({ localOnly: true })
	);
	if (result.status === 'already-active') {
		console.info(`A daily puzzle is already open (${result.puzzleId}).`);
		return;
	}
	console.info(
		`Created local daily puzzle ${result.puzzleId}, open until ${result.closesAt.toISOString()}.`
	);
}

main().catch((error: unknown) => {
	console.error(error);
	process.exitCode = 1;
});
