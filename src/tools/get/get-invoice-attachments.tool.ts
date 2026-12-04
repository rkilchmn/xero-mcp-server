import { z } from "zod";

import { getXeroInvoiceAttachments } from "../../handlers/get-xero-invoice-attachments.handler.js";
import { CreateXeroTool } from "../../helpers/create-xero-tool.js";

const GetInvoiceAttachmentsTool = CreateXeroTool(
  "get-invoice-attachments",
  `Retrieve attachments for a specific invoice in Xero.
If fileName or attachmentId is not provided, a metadata list of every attachment
(ID, file name, mime type, content length, and download URL) is returned.
If fileName or attachmentId is provided, the content of that single attachment is
returned as base64-encoded data along with its mime type and length.
Ask the user for the invoice ID, and whether they want the list or a specific file.`,
  {
    invoiceID: z.string().describe("The ID of the invoice to retrieve attachments for."),
    fileName: z
      .string()
      .optional()
      .describe(
        "If provided, the content of this attachment (by file name) is returned as base64.",
      ),
    attachmentId: z
      .string()
      .optional()
      .describe(
        "If provided, the content of this attachment (by unique attachment ID) is returned as base64. Takes precedence over fileName.",
      ),
    contentType: z
      .string()
      .optional()
      .describe(
        "The mime type of the attachment file you are retrieving i.e application/pdf, image/png. Defaults to application/octet-stream.",
      ),
  },
  async (params) => {
    const response = await getXeroInvoiceAttachments(params);

    if (response.isError) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error retrieving invoice attachments: ${response.error}`,
          },
        ],
      };
    }

    const result = response.result;

    if (result.kind === "content") {
      const content = result.content;

      return {
        content: [
          {
            type: "text" as const,
            text: [
              `Attachment: ${content.fileName}`,
              content.attachmentId ? `Attachment ID: ${content.attachmentId}` : null,
              `Content Type: ${content.contentType}`,
              `Content Length: ${content.contentLength}`,
              `Base64 Content: ${content.base64}`,
            ]
              .filter(Boolean)
              .join("\n"),
          },
        ],
      };
    }

    const attachments = result.attachments;

    if (!attachments || attachments.length === 0) {
      return {
        content: [
          {
            type: "text" as const,
            text: `No attachments found for invoice ID: ${params.invoiceID}`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: "text" as const,
          text: `Found ${attachments.length} attachments:`,
        },
        ...attachments.map((attachment) => ({
          type: "text" as const,
          text: [
            `Attachment ID: ${attachment.attachmentID}`,
            `File Name: ${attachment.fileName}`,
            attachment.mimeType ? `Mime Type: ${attachment.mimeType}` : null,
            attachment.contentLength
              ? `Content Length: ${attachment.contentLength}`
              : null,
            attachment.url ? `Url: ${attachment.url}` : null,
          ]
            .filter(Boolean)
            .join("\n"),
        })),
      ],
    };
  },
);

export default GetInvoiceAttachmentsTool;