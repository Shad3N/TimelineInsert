import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';

import { listRegisteredUsers } from '@/admin/users/queries';
import { AccessDeniedError } from '@/auth/authorization';
import { signInHref } from '@/auth/return-path';
import { PaperCard } from '@/components/surfaces/paper-card';

import { RoleChangeForm } from './role-change-form';

const roleLabels = { user: 'User', admin: 'Admin', owner: 'Owner' };

export default function RolesPage() {
	return (
		<Suspense fallback={<output className="block">Loading roles…</output>}>
			<RolesContent />
		</Suspense>
	);
}

async function RolesContent() {
	const { canManage, accounts } = await listRegisteredUsers().catch(
		(error: unknown) => {
			if (error instanceof AccessDeniedError) {
				if (error.status === 401) redirect(signInHref('/admin/roles'));
				notFound();
			}
			throw error;
		}
	);

	return (
		<div className="flex flex-col gap-6">
			<h1 className="font-display text-4xl">Roles</h1>
			<PaperCard>
				<ul className="divide-rule divide-y">
					{accounts.map(account => (
						<li
							key={account.id}
							className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start"
						>
							<div className="min-w-0">
								<p className="font-display text-lg break-words">
									{account.name}
								</p>
								{canManage && (
									<p className="text-ink-muted break-all">{account.email}</p>
								)}
								<p className="text-ink-muted text-sm">
									{roleLabels[account.role]}
								</p>
							</div>
							{canManage && account.role === 'owner' && (
								<p className="text-ink-muted text-sm">Set by environment</p>
							)}
							{canManage && account.role !== 'owner' && (
								<RoleChangeForm
									userId={account.id}
									isAdmin={account.role === 'admin'}
								/>
							)}
						</li>
					))}
				</ul>
			</PaperCard>
		</div>
	);
}
