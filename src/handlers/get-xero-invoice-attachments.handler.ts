import { Attachment } from "xero-node";

import { xeroClient } from "../clients/xero-client.js";
import { formatError } from "../helpers/format-error.js";
import { getClientHeaders } from "../helpers/get-client-headers.js";
import { XeroClientResponse } from "../types/tool-response.js";

export interface InvoiceAttachmentContent {
  fileName: string;
  attachmentId?: string;
  contentType: string;
  contentLength: number;
  base64: string;
}

export type InvoiceAttachmentResult =
  | { kind: "list"; attachments: Attachment[] }
  | { kind: "content"; content: InvoiceAttachmentContent };

export interface GetInvoiceAttachmentsParams {
  invoiceID: string;
  fileName?: string;
  attachmentId?: string;
  contentType?: string;
}

async function listAttachments(invoiceID: string): Promise<Attachment[]> {
  await xeroClient.authenticate();

  const response = await xeroClient.accountingApi.getInvoiceAttachments(
    xeroClient.tenantId,
    invoiceID,
    getClientHeaders(),
  );

  return response.body.attachments ?? [];
}

async function getAttachmentContent(
  params: GetInvoiceAttachmentsParams,
): Promise<InvoiceAttachmentContent> {
  await xeroClient.authenticate();

  const contentType = params.contentType ?? "application/octet-stream";
  const headers = getClientHeaders();

  let buffer: Buffer;

  if (params.attachmentId) {
    const response = await xeroClient.accountingApi.getInvoiceAttachmentById(
      xeroClient.tenantId,
      params.invoiceID,
      params.attachmentId,
      contentType,
      headers,
    );
    buffer = response.body;
  } else {
    const response = await xeroClient.accountingApi.getInvoiceAttachmentByFileName(
      xeroClient.tenantId,
      params.invoiceID,
      params.fileName!,
      contentType,
      headers,
    );
    buffer = response.body;
  }

  return {
    fileName: params.fileName ?? params.attachmentId!,
    attachmentId: params.attachmentId,
    contentType,
    contentLength: buffer.byteLength,
    base64: buffer.toString("base64"),
  };
}

/**
 * List attachments for an invoice, or download the content of a single
 * attachment when a fileName or attachmentId is supplied.
 */
export async function getXeroInvoiceAttachments(
  params: GetInvoiceAttachmentsParams,
): Promise<XeroClientResponse<InvoiceAttachmentResult>> {
  try {
    if (params.fileName || params.attachmentId) {
      const content = await getAttachmentContent(params);

      return {
        result: { kind: "content", content },
        isError: false,
        error: null,
      };
    }

    const attachments = await listAttachments(params.invoiceID);

    return {
      result: { kind: "list", attachments },
      isError: false,
      error: null,
    };
  } catch (error) {
    return {
      result: null,
      isError: true,
      error: formatError(error),
    };
  }
}