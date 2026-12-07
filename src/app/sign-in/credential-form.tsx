'use client';

import { useActionState, useState } from 'react';

import { submitCredentials, type CredentialMode } from '@/auth/actions';
import {
	maximumPasswordLength,
	minimumPasswordLength
} from '@/auth/validation';
import { FillButton } from '@/components/buttons/fill-button';
import { InkInput } from '@/components/form/ink-input';

export function CredentialForm({
	mode,
	returnTo
}: {
	mode: CredentialMode;
	returnTo: string;
}) {
	const [state, action, pending] = useActionState(
		submitCredentials.bind(null, mode, returnTo),
		{}
	);
	const [name, setName] = useState('');
	const [email, setEmail] = useState('');
	const registering = mode === 'register';
	const submitLabel = registering ? 'Create account' : 'Sign in';
	const pendingLabel = registering ? 'Creating account…' : 'Signing in…';

	return (
		<form action={action} className="grid gap-4" aria-busy={pending}>
			{registering && (
				<div>
					<InkInput
						variant="outlined"
						label="Display name"
						name="name"
						value={name}
						onChange={event => setName(event.target.value)}
						autoComplete="nickname"
						required
						maxLength={64}
						aria-invalid={Boolean(state.errors?.name)}
						aria-describedby={state.errors?.name ? 'name-error' : undefined}
					/>
					<FieldError id="name-error" errors={state.errors?.name} />
				</div>
			)}
			<div>
				<InkInput
					variant="outlined"
					label="Email"
					name="email"
					type="email"
					value={email}
					onChange={event => setEmail(event.target.value)}
					autoComplete="email"
					required
					aria-invalid={Boolean(state.errors?.email)}
					aria-describedby={state.errors?.email ? 'email-error' : undefined}
				/>
				<FieldError id="email-error" errors={state.errors?.email} />
			</div>
			<div>
				<InkInput
					variant="outlined"
					label="Password"
					name="password"
					type="password"
					autoComplete={registering ? 'new-password' : 'current-password'}
					required
					minLength={registering ? minimumPasswordLength : undefined}
					maxLength={registering ? maximumPasswordLength : undefined}
					aria-invalid={Boolean(state.errors?.password)}
					aria-describedby={
						state.errors?.password ? 'password-error' : undefined
					}
				/>
				<FieldError id="password-error" errors={state.errors?.password} />
			</div>
			{state.message && (
				<p role="alert" className="text-sm">
					{state.message}
				</p>
			)}
			<FillButton type="submit" variant="accented" disabled={pending}>
				{pending ? pendingLabel : submitLabel}
			</FillButton>
		</form>
	);
}

function FieldError({ id, errors }: { id: string; errors?: string[] }) {
	return errors?.length ? (
		<p id={id} role="alert" className="mt-1 text-sm">
			{errors[0]}
		</p>
	) : null;
}
