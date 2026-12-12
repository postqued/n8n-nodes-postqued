import type { INodeProperties } from 'n8n-workflow';
import { idLocator, returnAllAndLimit } from './common';

const show = (operation: string[]) => ({ resource: ['collaborator'], operation });

const roleField: INodeProperties = {
	displayName: 'Role',
	name: 'role',
	type: 'options',
	required: true,
	default: 'editor',
	options: [
		{ name: 'Admin', value: 'admin' },
		{ name: 'Editor', value: 'editor' },
		{ name: 'Reviewer', value: 'reviewer' },
		{ name: 'Viewer', value: 'viewer' },
	],
	description: 'What the person can do in the workspace',
};

const membershipField: INodeProperties = {
	displayName: 'Membership Type',
	name: 'membershipType',
	type: 'options',
	required: true,
	default: 'team',
	options: [
		{ name: 'Team', value: 'team', description: 'Someone on your team' },
		{ name: 'External', value: 'external', description: 'A client or other outside reviewer' },
	],
};

export const collaboratorOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['collaborator'] } },
		options: [
			{
				name: 'Get Invitations',
				value: 'getInvitations',
				description: 'List the pending invitations to the workspace',
				action: 'Get invitations to the workspace',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				description: 'Retrieve a list of the members of the workspace',
				action: 'Get many collaborators',
			},
			{
				name: 'Invite',
				value: 'invite',
				description: 'Email someone an invitation to join the workspace',
				action: 'Invite a collaborator',
			},
			{
				name: 'Remove',
				value: 'remove',
				description: 'Suspend a member’s access to the workspace',
				action: 'Remove a collaborator',
			},
			{
				name: 'Revoke Invitation',
				value: 'revokeInvitation',
				description: 'Cancel a pending invitation to the workspace',
				action: 'Revoke an invitation to the workspace',
			},
			{
				name: 'Update',
				value: 'update',
				description: 'Change a member’s role and membership type',
				action: 'Update a collaborator',
			},
		],
		default: 'getAll',
	},
];

export const collaboratorFields: INodeProperties[] = [
	...returnAllAndLimit(show(['getAll', 'getInvitations'])),
	{
		displayName: 'Email',
		name: 'email',
		type: 'string',
		placeholder: 'e.g. nathan@example.com',
		required: true,
		default: '',
		description: 'The email address to send the invitation to',
		displayOptions: { show: show(['invite']) },
	},
	idLocator({
		name: 'userId',
		displayName: 'Member',
		description: 'The workspace member',
		searchListMethod: 'searchMembers',
		uuid: false,
		placeholder: 'e.g. 8YbQ2kLm4N',
		show: show(['remove', 'update']),
	}),
	{ ...roleField, displayOptions: { show: show(['invite', 'update']) } },
	{ ...membershipField, displayOptions: { show: show(['invite', 'update']) } },
	{
		displayName: 'Invitation ID',
		name: 'invitationId',
		type: 'string',
		required: true,
		default: '',
		description: "The ID of the invitation, from 'Get Invitations'",
		displayOptions: { show: show(['revokeInvitation']) },
	},
];
