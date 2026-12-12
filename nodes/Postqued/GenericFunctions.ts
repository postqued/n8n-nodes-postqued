import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INode,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeOperationError } from 'n8n-workflow';

export type PostquedContext = IExecuteFunctions | ILoadOptionsFunctions;

export const CREDENTIAL_NAME = 'postquedApi';

export function compact(value: IDataObject): IDataObject {
	const result: IDataObject = {};
	for (const [key, entry] of Object.entries(value)) {
		if (entry === undefined || entry === '') continue;
		result[key] = entry;
	}
	return result;
}

function readResponseBody(error: IDataObject): IDataObject | undefined {
	const context = error.context as IDataObject | undefined;
	if (context?.data && typeof context.data === 'object') return context.data as IDataObject;
	const cause = error.cause as IDataObject | undefined;
	const response = (error.response ?? cause?.response) as IDataObject | undefined;
	const body = response?.data ?? response?.body;
	if (body && typeof body === 'object' && !Buffer.isBuffer(body)) return body as IDataObject;
	return undefined;
}

export function toPostquedError(node: INode, error: unknown, itemIndex?: number): NodeApiError {
	const source = error as IDataObject;
	const body = readResponseBody(source);
	const apiMessage =
		typeof body?.error === 'string'
			? body.error
			: typeof body?.message === 'string'
				? body.message
				: undefined;
	if (!apiMessage) {
		if (error instanceof NodeApiError) {
			if (itemIndex !== undefined) error.context.itemIndex = itemIndex;
			return error;
		}
		return new NodeApiError(node, source as JsonObject, { itemIndex });
	}
	const httpCode =
		typeof source.httpCode === 'string'
			? source.httpCode
			: typeof (source.response as IDataObject | undefined)?.status === 'number'
				? String((source.response as IDataObject).status)
				: undefined;
	const description = typeof body?.code === 'string' ? `Postqued code: ${body.code}` : undefined;
	return new NodeApiError(node, { message: apiMessage, ...(body ?? {}) } as JsonObject, {
		message: apiMessage,
		description,
		httpCode,
		itemIndex,
	});
}

export async function postquedApiRequest(
	this: PostquedContext,
	method: IHttpRequestMethods,
	endpoint: string,
	body?: IDataObject,
	qs?: IDataObject,
	extra: Partial<IHttpRequestOptions> = {},
): Promise<IDataObject> {
	const credentials = await this.getCredentials(CREDENTIAL_NAME);
	const baseUrl = String(credentials.baseUrl ?? '').replace(/\/+$/, '');
	const options: IHttpRequestOptions = {
		method,
		url: `${baseUrl}${endpoint}`,
		json: true,
		...extra,
	};
	if (qs) options.qs = compact(qs);
	if (body !== undefined) options.body = body;
	try {
		return await this.helpers.httpRequestWithAuthentication.call(this, CREDENTIAL_NAME, options);
	} catch (error) {
		throw toPostquedError(this.getNode(), error);
	}
}

export async function uploadToPresignedUrl(
	this: IExecuteFunctions,
	url: string,
	headers: IDataObject,
	data: Buffer,
	itemIndex: number,
): Promise<void> {
	try {
		await this.helpers.httpRequest({
			method: 'PUT',
			url,
			headers,
			body: data,
			json: false,
		});
	} catch (error) {
		throw new NodeApiError(this.getNode(), error as JsonObject, {
			message: 'The file could not be sent to Postqued storage',
			description: 'Try again. If it keeps happening, check that the file is a supported type.',
			itemIndex,
		});
	}
}

export function encodePath(value: string): string {
	return encodeURIComponent(value);
}

export function getWorkspaceId(this: IExecuteFunctions, itemIndex: number): string {
	const value = this.getNodeParameter('workspace', itemIndex, '', { extractValue: true }) as string;
	if (!value) {
		throw new NodeOperationError(this.getNode(), "Choose a workspace in 'Workspace'", {
			itemIndex,
		});
	}
	return value;
}

export function getLocatorValue(
	this: IExecuteFunctions,
	name: string,
	itemIndex: number,
	displayName: string,
): string {
	const value = this.getNodeParameter(name, itemIndex, '', { extractValue: true }) as string;
	if (!value) {
		throw new NodeOperationError(this.getNode(), `Set '${displayName}'`, { itemIndex });
	}
	return String(value).trim();
}

export function parseIdList(value: unknown): string[] {
	if (Array.isArray(value)) {
		return value.map((entry) => String(entry).trim()).filter((entry) => entry.length > 0);
	}
	if (typeof value !== 'string') return [];
	return value
		.split(',')
		.map((entry) => entry.trim())
		.filter((entry) => entry.length > 0);
}

export function parseJsonObject(
	this: IExecuteFunctions,
	value: unknown,
	displayName: string,
	itemIndex: number,
): IDataObject {
	if (value === undefined || value === null || value === '') return {};
	if (typeof value === 'object' && !Array.isArray(value)) return value as IDataObject;
	if (typeof value === 'string') {
		try {
			const parsed = JSON.parse(value);
			if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as IDataObject;
		} catch {
			throw new NodeOperationError(this.getNode(), `'${displayName}' is not valid JSON`, {
				itemIndex,
				description: 'Enter a JSON object, for example {"tiktok": {"privacyLevel": "SELF_ONLY"}}',
			});
		}
	}
	throw new NodeOperationError(this.getNode(), `'${displayName}' must be a JSON object`, {
		itemIndex,
	});
}

const DATE_TIME_WITHOUT_ZONE =
	/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?)?$/;

function zoneOffsetMs(instant: number, timeZone: string): number {
	const wholeSecond = Math.floor(instant / 1000) * 1000;
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: 'numeric',
		day: 'numeric',
		hour: 'numeric',
		minute: 'numeric',
		second: 'numeric',
	}).formatToParts(new Date(wholeSecond));
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		Number(parts.find((item) => item.type === type)?.value);
	const wallAsUtc = Date.UTC(
		part('year'),
		part('month') - 1,
		part('day'),
		part('hour'),
		part('minute'),
		part('second'),
	);
	return wallAsUtc - wholeSecond;
}

export function wallTimeToDate(value: string, timeZone: string): Date | null {
	const match = DATE_TIME_WITHOUT_ZONE.exec(value.trim());
	if (!match) return null;
	const [, year, month, day, hours = '0', minutes = '0', seconds = '0', millis = '0'] = match;
	const wallAsUtc = Date.UTC(
		Number(year),
		Number(month) - 1,
		Number(day),
		Number(hours),
		Number(minutes),
		Number(seconds),
		Number(millis.padEnd(3, '0')),
	);
	const guess = wallAsUtc - zoneOffsetMs(wallAsUtc, timeZone);
	return new Date(wallAsUtc - zoneOffsetMs(guess, timeZone));
}

export function toIsoString(
	this: IExecuteFunctions,
	value: unknown,
	displayName: string,
	itemIndex: number,
): string {
	const text = String(value ?? '');
	const date = wallTimeToDate(text, this.getTimezone()) ?? new Date(text);
	if (!value || Number.isNaN(date.getTime())) {
		throw new NodeOperationError(this.getNode(), `'${displayName}' is not a valid date and time`, {
			itemIndex,
		});
	}
	return date.toISOString();
}

export function sliceToLimit(
	this: IExecuteFunctions,
	entries: IDataObject[],
	itemIndex: number,
): IDataObject[] {
	const returnAll = this.getNodeParameter('returnAll', itemIndex, false) as boolean;
	if (returnAll) return entries;
	const limit = this.getNodeParameter('limit', itemIndex, 50) as number;
	return entries.slice(0, limit);
}
