/** Formats a duration as m:ss, or h:mm:ss from one hour on. */
export function formatDuration(milliseconds: number) {
	const totalSeconds = Math.floor(milliseconds / 1000);
	const hours = Math.floor(totalSeconds / 3600);
	const seconds = String(totalSeconds % 60).padStart(2, '0');
	const minutes = Math.floor(totalSeconds / 60) % 60;
	return hours > 0
		? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
		: `${minutes}:${seconds}`;
}

/** Formats a number of points with an explicit sign; a negative one uses a true minus. */
export function formatSigned(points: number) {
	return points < 0 ? `−${-points}` : points > 0 ? `+${points}` : '0';
}
