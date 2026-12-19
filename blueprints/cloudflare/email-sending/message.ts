// Generated from message.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  "attachments[].disposition": ["attachment", "inline"],
} as const;

/** The values of `attachments[].disposition`. */
export type MessageAttachmentsDisposition =
  (typeof values)["attachments[].disposition"][number];

/** The Email Sending message, with the fields of all of its calls. */
export type Message = {
  account_id: string;
  message_id: string;
  from?: { address?: string; name?: string };
  to?: Array<{ address?: string; name?: string }>;
  cc?: Array<{ address?: string; name?: string }>;
  bcc?: Array<{ address?: string; name?: string }>;
  reply_to?: { address?: string; name?: string };
  subject?: string;
  text?: string;
  html?: string;
  headers?: Record<string, string>;
  attachments?: Array<{
    content?: string;
    filename?: string;
    type?: string;
    disposition?: MessageAttachmentsDisposition;
    content_id?: string;
  }>;
};
