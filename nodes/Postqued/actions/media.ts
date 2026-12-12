import type { IDataObject, IExecuteFunctions, INodeExecutionData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import {
	encodePath,
	getLocatorValue,
	postquedApiRequest,
	uploadToPresignedUrl,
} from '../GenericFunctions';
import { simplifyMedia } from './simplify';

function maybeSimplify(this: IExecuteFunctions, asset: IDataObject, itemIndex: number): IDataObject {
	const simplify = this.getNodeParameter('simplify', itemIndex, true) as boolean;
	return simplify ? simplifyMedia(asset) : asset;
}

export async function executeMedia(
	this: IExecuteFunctions,
	operation: string,
	itemIndex: number,
	workspaceId: string,
): Promise<IDataObject | IDataObject[] | INodeExecutionData> {
	if (operation === 'upload') {
		const binaryPropertyName = this.getNodeParameter('binaryPropertyName', itemIndex) as string;
		const binary = this.helpers.assertBinaryData(itemIndex, binaryPropertyName);
		const data = await this.helpers.getBinaryDataBuffer(itemIndex, binaryPropertyName);
		const options = this.getNodeParameter('uploadOptions', itemIndex, {}) as IDataObject;
		const filename = String(options.fileName || binary.fileName || '').trim();
		if (!filename) {
			throw new NodeOperationError(this.getNode(), "The file has no name. Set 'File Name'.", {
				itemIndex,
			});
		}
		const contentType = binary.mimeType;
		const started = await postquedApiRequest.call(this, 'POST', '/v2/content/upload', {
			workspaceId,
			filename,
			contentType,
			fileSize: data.length,
		});
		const upload = (started.upload as IDataObject | undefined) ?? {};
		await uploadToPresignedUrl.call(
			this,
			String(upload.url),
			(upload.headers as IDataObject | undefined) ?? { 'Content-Type': contentType },
			data,
			itemIndex,
		);
		const body: IDataObject = {
			workspaceId,
			contentId: started.contentId,
			key: upload.key,
			filename,
			contentType,
			size: data.length,
		};
		for (const field of ['width', 'height', 'durationMs']) {
			const value = Number(options[field] ?? 0);
			if (value > 0) body[field] = value;
		}
		const completed = await postquedApiRequest.call(this, 'POST', '/v2/content/upload/complete', body);
		const content = (completed.content as IDataObject | null | undefined) ?? { id: started.contentId };
		return maybeSimplify.call(this, content, itemIndex);
	}

	if (operation === 'getAll') {
		const returnAll = this.getNodeParameter('returnAll', itemIndex) as boolean;
		const limit = returnAll ? undefined : (this.getNodeParameter('limit', itemIndex) as number);
		const filters = this.getNodeParameter('filters', itemIndex, {}) as IDataObject;
		const assets: IDataObject[] = [];
		let page = 1;
		let pages = 1;
		do {
			const response = await postquedApiRequest.call(this, 'GET', '/v2/content', undefined, {
				workspaceId,
				page: String(page),
				search: filters.search,
				mediaType: filters.mediaType,
			});
			assets.push(...((response.content as IDataObject[] | undefined) ?? []));
			pages = Number((response.pagination as IDataObject | undefined)?.pages ?? page);
			page += 1;
		} while (page <= pages && (limit === undefined || assets.length < limit));
		const result = limit === undefined ? assets : assets.slice(0, limit);
		return result.map((asset) => maybeSimplify.call(this, asset, itemIndex));
	}

	const mediaId = encodePath(getLocatorValue.call(this, 'mediaId', itemIndex, 'Media File'));
	const base = `/v2/content/${mediaId}`;

	if (operation === 'get') {
		const response = await postquedApiRequest.call(this, 'GET', base, undefined, { workspaceId });
		return maybeSimplify.call(this, (response.content as IDataObject) ?? {}, itemIndex);
	}

	if (operation === 'update') {
		const updates = this.getNodeParameter('updateFields', itemIndex, {}) as IDataObject;
		const response = await postquedApiRequest.call(this, 'PATCH', base, { workspaceId, ...updates });
		return (response.content as IDataObject) ?? response;
	}

	if (operation === 'delete') {
		await postquedApiRequest.call(this, 'DELETE', base, undefined, { workspaceId });
		return { deleted: true };
	}

	if (operation === 'download') {
		const details = await postquedApiRequest.call(this, 'GET', base, undefined, { workspaceId });
		const asset = (details.content as IDataObject | undefined) ?? {};
		const file = (await postquedApiRequest.call(this, 'GET', `${base}/file`, undefined, { workspaceId }, {
			json: false,
			encoding: 'arraybuffer',
		})) as unknown as ArrayBuffer;
		const binaryPropertyName = this.getNodeParameter('binaryPropertyName', itemIndex) as string;
		const binary = await this.helpers.prepareBinaryData(
			Buffer.from(file),
			asset.filename ? String(asset.filename) : undefined,
			asset.mimeType ? String(asset.mimeType) : undefined,
		);
		return { json: asset, binary: { [binaryPropertyName]: binary } };
	}

	throw new NodeOperationError(this.getNode(), `The operation '${operation}' is not supported`, {
		itemIndex,
	});
}
