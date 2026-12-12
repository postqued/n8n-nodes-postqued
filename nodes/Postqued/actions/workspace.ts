import type { IDataObject, IExecuteFunctions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { encodePath, postquedApiRequest, sliceToLimit } from '../GenericFunctions';

export async function executeWorkspace(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
): Promise<IDataObject | IDataObject[]> {
	const context = await postquedApiRequest.call(this, 'GET', '/v2/mcp/context');
	const organizations = (context.organizations as IDataObject[] | undefined) ?? [];

	if (operation === 'getAll') {
		const workspaces = organizations.flatMap((organization) =>
			((organization.workspaces as IDataObject[] | undefined) ?? []).map((workspace) => ({
				...workspace,
				organizationId: organization.id,
				organizationName: organization.name,
			})),
		);
		return sliceToLimit.call(this, workspaces, itemIndex);
	}

	if (operation === 'create') {
		const organization = organizations[0];
		if (!organization) {
			throw new NodeOperationError(this.getNode(), 'The API key has no organization', {
				itemIndex,
				description: 'Create a new API key in the Postqued app and update the credential',
			});
		}
		return await postquedApiRequest.call(
			this,
			'POST',
			`/v2/organizations/${encodePath(String(organization.id))}/workspaces`,
			{ name: this.getNodeParameter('name', itemIndex) as string },
		);
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}

export async function executeCollaborator(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
	workspaceId: string,
): Promise<IDataObject | IDataObject[]> {
	const base = `/v2/workspaces/${encodePath(workspaceId)}`;

	if (operation === 'getAll' || operation === 'getInvitations') {
		const response = await postquedApiRequest.call(this, 'GET', `${base}/collaborators`);
		const key = operation === 'getAll' ? 'members' : 'invitations';
		return sliceToLimit.call(this, (response[key] as IDataObject[] | undefined) ?? [], itemIndex);
	}

	if (operation === 'invite') {
		return await postquedApiRequest.call(this, 'POST', `${base}/invitations`, {
			email: this.getNodeParameter('email', itemIndex) as string,
			role: this.getNodeParameter('role', itemIndex) as string,
			membershipType: this.getNodeParameter('membershipType', itemIndex) as string,
		});
	}

	if (operation === 'revokeInvitation') {
		const invitationId = encodePath(
			(this.getNodeParameter('invitationId', itemIndex) as string).trim(),
		);
		return await postquedApiRequest.call(
			this,
			'POST',
			`${base}/invitations/${invitationId}/revoke`,
		);
	}

	const userId = encodePath(
		String(this.getNodeParameter('userId', itemIndex, '', { extractValue: true })).trim(),
	);

	if (operation === 'update') {
		return await postquedApiRequest.call(this, 'PATCH', `${base}/members/${userId}`, {
			role: this.getNodeParameter('role', itemIndex) as string,
			membershipType: this.getNodeParameter('membershipType', itemIndex) as string,
		});
	}

	if (operation === 'remove') {
		return await postquedApiRequest.call(this, 'DELETE', `${base}/members/${userId}`);
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}
