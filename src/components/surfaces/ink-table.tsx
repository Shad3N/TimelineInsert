import type { ReactNode } from 'react';

import { InkRule } from '@/components/ornaments/strokes/ink-rule';

const headingRuleWidth = 2.25;

function RuledCell({
	as: Tag,
	rowIndex,
	columnIndex,
	isLastRow,
	isLastColumn,
	children
}: {
	as: 'th' | 'td';
	rowIndex: number;
	columnIndex: number;
	isLastRow: boolean;
	isLastColumn: boolean;
	children: ReactNode;
}) {
	const variant = rowIndex + columnIndex;
	return (
		<Tag
			scope={Tag === 'th' ? 'col' : undefined}
			className="relative px-4 py-2 text-left align-top"
		>
			{children}
			{!isLastRow && (
				<InkRule
					variant={variant}
					strokeWidth={Tag === 'th' ? headingRuleWidth : undefined}
				/>
			)}
			{!isLastColumn && <InkRule vertical variant={variant + 1} />}
		</Tag>
	);
}

export function InkTable({
	columns,
	rows
}: {
	columns: ReactNode[];
	rows: ReactNode[][];
}) {
	const lastColumnIndex = columns.length - 1;
	return (
		<div className="overflow-x-auto">
			<table className="w-full border-collapse [font-variant-numeric:lining-nums_tabular-nums]">
				<thead className="font-display">
					<tr>
						{columns.map((column, columnIndex) => (
							<RuledCell
								key={columnIndex}
								as="th"
								rowIndex={0}
								columnIndex={columnIndex}
								isLastRow={false}
								isLastColumn={columnIndex === lastColumnIndex}
							>
								{column}
							</RuledCell>
						))}
					</tr>
				</thead>
				<tbody className="font-sans">
					{rows.map((row, rowIndex) => (
						<tr key={rowIndex}>
							{row.map((cell, columnIndex) => (
								<RuledCell
									key={columnIndex}
									as="td"
									rowIndex={rowIndex + 1}
									columnIndex={columnIndex}
									isLastRow={rowIndex === rows.length - 1}
									isLastColumn={columnIndex === lastColumnIndex}
								>
									{cell}
								</RuledCell>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
