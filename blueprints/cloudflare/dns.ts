// Generated from the blueprints of cloudflare/dns by `pok generate`. Do not edit.

import type { ErrorEntry } from "@notation/blueprints-core";
import {
  CloudflareClient,
  answerMethod,
  method,
  pagedMethod,
} from "./client.ts";
import type * as dnssec from "./dns/dnssec.ts";
import type * as record from "./dns/record.ts";
import type * as zoneDnsSettings from "./dns/zone-dns-settings.ts";

// The errors that the blueprints list for each call. A method looks up
// the error that its call throws in them.
const errors = {
  getDnssec: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateDnssec: [],
  deleteDnssec: [],
  listZoneSigningKeys: [],
  createRecord: [
    {
      kind: "invalid input",
      code: "9000",
      status: 400,
      message: "DNS name is invalid.",
    },
    {
      kind: "invalid input",
      code: "9002",
      status: 400,
      message: 'DNS record type "{type}" is invalid.',
    },
    {
      kind: "already exists",
      code: "81058",
      status: 400,
      message: "An identical record already exists.",
    },
    {
      kind: "already exists",
      code: "81053",
      status: 400,
      message:
        "An A, AAAA, or CNAME record with that host already exists. For more details, refer to <{url}>.",
    },
    {
      kind: "already exists",
      code: "81054",
      status: 400,
      message:
        "A CNAME record with that host already exists. For more details, refer to <{url}>.",
    },
    {
      kind: "already exists",
      code: "81062",
      status: 400,
      message: "A DNS record managed by Workers already exists on that host.",
    },
    {
      kind: "invalid input",
      code: "9021",
      status: 400,
      message: "TTL must be between 60 and 86400 seconds, or 1 for Automatic.",
    },
    {
      kind: "invalid input",
      code: "9004",
      status: 400,
      message: "This record type cannot be proxied.",
    },
    {
      kind: "invalid input",
      code: "9003",
      status: 400,
      message: "Target {content} is not allowed for a proxied record.",
    },
    {
      kind: "invalid input",
      code: "9005",
      status: 400,
      message: "Content for A record must be a valid IPv4 address.",
    },
    {
      kind: "invalid input",
      code: "9006",
      status: 400,
      message: "Content for AAAA record must be a valid IPv6 address.",
    },
    {
      kind: "invalid input",
      code: "9009",
      status: 400,
      message:
        "Change the content of your MX record to be a hostname (and not an IP address). For more details, refer to <{url}>.",
    },
    {
      kind: "invalid input",
      code: "9007",
      status: 400,
      message: "Content for {type} record is invalid.",
    },
    {
      kind: "invalid input",
      code: "9015",
      status: 400,
      message:
        "Record content exceeds the allowed length of 4096 wire format bytes.",
    },
    {
      kind: "invalid input",
      code: "9039",
      status: 400,
      message: "CNAME content cannot reference itself.",
    },
    {
      kind: "invalid input",
      code: "9100",
      status: 400,
      message: "priority is a required field.",
    },
    {
      kind: "invalid input",
      code: "9101",
      status: 400,
      message: "{member} is a required data field.",
    },
    {
      kind: "invalid input",
      code: "9012",
      status: 400,
      message: "Value for {type} record is invalid.",
    },
    {
      kind: "invalid input",
      code: "9215",
      status: 400,
      message:
        "{type} {member} is not a valid hexadecimal string of even length.",
    },
    {
      kind: "invalid input",
      code: "9216",
      status: 400,
      message: "CERT certificate is not a valid Base64 string with padding.",
    },
    {
      kind: "invalid input",
      code: "9333",
      status: 400,
      message:
        'Data field "{member}" contains non-printable characters. Use a zone file escape sequence (RFC 1035 section 5.1) instead.',
    },
    {
      kind: "refused",
      code: "9210",
      status: 400,
      message: "DS record must have a corresponding NS record at {name}.",
    },
    {
      kind: "invalid input",
      code: "9222",
      status: 400,
      message: "DNSKEY records must appear at a zone apex.",
    },
    {
      kind: "invalid input",
      code: "9313",
      status: 400,
      message:
        "DNS record comment exceeds the maximum length of 100 characters.",
    },
    {
      kind: "invalid input",
      code: "9311",
      status: 400,
      message: "DNS record comment must only contain graphic characters.",
    },
    {
      kind: "quota",
      code: "9300",
      status: 400,
      message: "DNS record has {count} tags, exceeding the quota of {quota}.",
    },
    {
      kind: "refused",
      code: "9227",
      status: 400,
      message:
        "The IPv4 Only and IPv6 Only settings are not available to this zone.",
    },
    {
      kind: "refused",
      code: "9226",
      status: 400,
      message: "CNAME flattening is not available to this zone.",
    },
    {
      kind: "refused",
      code: "9231",
      status: 400,
      message: "Private routing is not available to this account.",
    },
  ],
  getRecord: [
    {
      kind: "not found",
      code: "81044",
      status: 404,
      message: "Record does not exist.",
    },
  ],
  listRecords: [
    {
      kind: "invalid input",
      code: "9002",
      status: 400,
      message: 'DNS record type "{type}" is invalid.',
    },
    {
      kind: "invalid input",
      code: "9241",
      status: 400,
      message:
        "Supply either cursor or a nonempty prev_cursor once, without page.",
    },
    {
      kind: "invalid input",
      code: "9240",
      status: 400,
      message: "Cursor does not match the account, zone, filters, or ordering.",
    },
    {
      kind: "invalid input",
      code: "9238",
      status: 400,
      message:
        "Invalid cursor. Start a new traversal with an empty cursor parameter.",
    },
    {
      kind: "invalid input",
      code: "9205",
      status: 400,
      message: "per_page must be a number between 1 and 5000000.",
    },
    {
      kind: "invalid input",
      code: "9236",
      status: 400,
      message: "shadowed_by_name requires include_shadow_metadata=true.",
    },
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateRecord: [
    {
      kind: "not found",
      code: "81044",
      status: 404,
      message: "Record does not exist.",
    },
    {
      kind: "invalid input",
      code: "9000",
      status: 400,
      message: "DNS name is invalid.",
    },
    {
      kind: "invalid input",
      code: "9002",
      status: 400,
      message: 'DNS record type "{type}" is invalid.',
    },
    {
      kind: "already exists",
      code: "81058",
      status: 400,
      message: "An identical record already exists.",
    },
    {
      kind: "already exists",
      code: "81053",
      status: 400,
      message:
        "An A, AAAA, or CNAME record with that host already exists. For more details, refer to <{url}>.",
    },
    { kind: "refused", code: "1043", status: 400 },
    { kind: "refused", code: "1046", status: 400 },
    {
      kind: "invalid input",
      code: "9021",
      status: 400,
      message: "TTL must be between 60 and 86400 seconds, or 1 for Automatic.",
    },
    {
      kind: "invalid input",
      code: "9003",
      status: 400,
      message: "Target {content} is not allowed for a proxied record.",
    },
    {
      kind: "invalid input",
      code: "9005",
      status: 400,
      message: "Content for A record must be a valid IPv4 address.",
    },
    {
      kind: "invalid input",
      code: "9006",
      status: 400,
      message: "Content for AAAA record must be a valid IPv6 address.",
    },
    {
      kind: "invalid input",
      code: "9009",
      status: 400,
      message:
        "Change the content of your MX record to be a hostname (and not an IP address). For more details, refer to <{url}>.",
    },
    {
      kind: "invalid input",
      code: "9007",
      status: 400,
      message: "Content for {type} record is invalid.",
    },
    {
      kind: "invalid input",
      code: "9015",
      status: 400,
      message:
        "Record content exceeds the allowed length of 4096 wire format bytes.",
    },
    {
      kind: "invalid input",
      code: "9012",
      status: 400,
      message: "Value for {type} record is invalid.",
    },
    {
      kind: "invalid input",
      code: "9215",
      status: 400,
      message:
        "{type} {member} is not a valid hexadecimal string of even length.",
    },
    {
      kind: "invalid input",
      code: "9216",
      status: 400,
      message: "CERT certificate is not a valid Base64 string with padding.",
    },
    {
      kind: "invalid input",
      code: "9333",
      status: 400,
      message:
        'Data field "{member}" contains non-printable characters. Use a zone file escape sequence (RFC 1035 section 5.1) instead.',
    },
    {
      kind: "invalid input",
      code: "9313",
      status: 400,
      message:
        "DNS record comment exceeds the maximum length of 100 characters.",
    },
    {
      kind: "invalid input",
      code: "9311",
      status: 400,
      message: "DNS record comment must only contain graphic characters.",
    },
    {
      kind: "quota",
      code: "9300",
      status: 400,
      message: "DNS record has {count} tags, exceeding the quota of {quota}.",
    },
    {
      kind: "refused",
      code: "9227",
      status: 400,
      message:
        "The IPv4 Only and IPv6 Only settings are not available to this zone.",
    },
    {
      kind: "refused",
      code: "9231",
      status: 400,
      message: "Private routing is not available to this account.",
    },
  ],
  replaceRecord: [
    {
      kind: "not found",
      code: "81044",
      status: 404,
      message: "Record does not exist.",
    },
    {
      kind: "invalid input",
      code: "9000",
      status: 400,
      message: "DNS name is invalid.",
    },
    {
      kind: "invalid input",
      code: "9002",
      status: 400,
      message: 'DNS record type "{type}" is invalid.',
    },
    {
      kind: "already exists",
      code: "81058",
      status: 400,
      message: "An identical record already exists.",
    },
    { kind: "refused", code: "1043", status: 400 },
    { kind: "refused", code: "1046", status: 400 },
    {
      kind: "invalid input",
      code: "9021",
      status: 400,
      message: "TTL must be between 60 and 86400 seconds, or 1 for Automatic.",
    },
    {
      kind: "invalid input",
      code: "9003",
      status: 400,
      message: "Target {content} is not allowed for a proxied record.",
    },
    {
      kind: "invalid input",
      code: "9005",
      status: 400,
      message: "Content for A record must be a valid IPv4 address.",
    },
    {
      kind: "invalid input",
      code: "9006",
      status: 400,
      message: "Content for AAAA record must be a valid IPv6 address.",
    },
    {
      kind: "invalid input",
      code: "9009",
      status: 400,
      message:
        "Change the content of your MX record to be a hostname (and not an IP address). For more details, refer to <{url}>.",
    },
    {
      kind: "invalid input",
      code: "9007",
      status: 400,
      message: "Content for {type} record is invalid.",
    },
    {
      kind: "invalid input",
      code: "9015",
      status: 400,
      message:
        "Record content exceeds the allowed length of 4096 wire format bytes.",
    },
    {
      kind: "invalid input",
      code: "9101",
      status: 400,
      message: "{member} is a required data field.",
    },
    {
      kind: "invalid input",
      code: "9012",
      status: 400,
      message: "Value for {type} record is invalid.",
    },
    {
      kind: "invalid input",
      code: "9215",
      status: 400,
      message:
        "{type} {member} is not a valid hexadecimal string of even length.",
    },
    {
      kind: "invalid input",
      code: "9216",
      status: 400,
      message: "CERT certificate is not a valid Base64 string with padding.",
    },
    {
      kind: "invalid input",
      code: "9333",
      status: 400,
      message:
        'Data field "{member}" contains non-printable characters. Use a zone file escape sequence (RFC 1035 section 5.1) instead.',
    },
    {
      kind: "invalid input",
      code: "9313",
      status: 400,
      message:
        "DNS record comment exceeds the maximum length of 100 characters.",
    },
    {
      kind: "invalid input",
      code: "9311",
      status: 400,
      message: "DNS record comment must only contain graphic characters.",
    },
    {
      kind: "quota",
      code: "9300",
      status: 400,
      message: "DNS record has {count} tags, exceeding the quota of {quota}.",
    },
    {
      kind: "refused",
      code: "9227",
      status: 400,
      message:
        "The IPv4 Only and IPv6 Only settings are not available to this zone.",
    },
    {
      kind: "refused",
      code: "9231",
      status: 400,
      message: "Private routing is not available to this account.",
    },
  ],
  deleteRecord: [
    {
      kind: "not found",
      code: "81044",
      status: 404,
      message: "Record does not exist.",
    },
    { kind: "refused", code: "1043", status: 400 },
    { kind: "refused", code: "1046", status: 400 },
  ],
  batchRecords: [
    {
      kind: "already exists",
      code: "81058",
      status: 400,
      message: "An identical record already exists.",
      callMayHaveApplied: false,
    },
    {
      kind: "not found",
      code: "81044",
      status: 404,
      message: "Record ID {id} does not exist.",
    },
    {
      kind: "already exists",
      code: "81058",
      status: 400,
      message:
        "failed to {method} record with name {name} and type {type}. The error was: An identical record already exists.",
      callMayHaveApplied: false,
    },
    { kind: "refused", code: "1043", status: 400 },
    { kind: "refused", code: "1046", status: 400 },
    {
      kind: "invalid input",
      code: "9207",
      status: 400,
      message: "Request body is invalid.",
    },
    {
      kind: "quota",
      code: "1057",
      status: 400,
      message: "batch size surpasses max batch size of {max}",
    },
  ],
  importRecords: [
    {
      kind: "invalid input",
      code: "9209",
      status: 400,
      message: "Error while parsing zone file: {reason}",
      callMayHaveApplied: false,
    },
    {
      kind: "invalid input",
      code: "9225",
      status: 400,
      message:
        "Failed to read zone file; submitted form must contain a part named 'file'.",
    },
  ],
  exportRecords: [],
  getRecordUsage: [],
  scanRecords: [],
  listScannedRecords: [],
  reviewScannedRecords: [
    {
      kind: "not found",
      code: "81044",
      status: 404,
      message: "Record ID {id} does not exist.",
    },
    {
      kind: "invalid input",
      code: "9207",
      status: 400,
      message: "Request body is invalid.",
    },
  ],
  getDnsSettings: [
    {
      kind: "permission",
      code: "10000",
      status: 403,
      message: "Authentication error",
    },
  ],
  updateDnsSettings: [],
} as const satisfies Record<string, readonly ErrorEntry[]>;

type Errors<M extends keyof typeof errors> = (typeof errors)[M][number];

/** The input of the method `getDnssec`. */
export type GetDnssecInput = { zone_id: string };

/** What the method `getDnssec` returns. */
export type GetDnssecOutput = {
  status: dnssec.DnssecStatus;
  algorithm: string | null;
  digest: string | null;
  digest_algorithm: string | null;
  digest_type: string | null;
  ds: string | null;
  flags: number | null;
  key_tag: number | null;
  key_type: string | null;
  public_key: string | null;
  modified_on?: string;
  dnssec_multi_signer?: boolean;
  dnssec_presigned?: boolean;
  dnssec_use_nsec3?: boolean;
};

/** The input of the method `updateDnssec`. */
export type UpdateDnssecInput = {
  zone_id: string;
  status?: Exclude<
    dnssec.DnssecStatus,
    "pending" | "pending-disabled" | "error"
  >;
  dnssec_multi_signer?: boolean;
  dnssec_presigned?: boolean;
  dnssec_use_nsec3?: boolean;
};

/** What the method `updateDnssec` returns. */
export type UpdateDnssecOutput = {
  status: dnssec.DnssecStatus;
  algorithm: string | null;
  digest: string | null;
  digest_algorithm: string | null;
  digest_type: string | null;
  ds: string | null;
  flags: number | null;
  key_tag: number | null;
  key_type: string | null;
  public_key: string | null;
  modified_on?: string;
  dnssec_multi_signer?: boolean;
  dnssec_presigned?: boolean;
  dnssec_use_nsec3?: boolean;
};

/** The input of the method `deleteDnssec`. */
export type DeleteDnssecInput = { zone_id: string };

/** What the method `deleteDnssec` returns. */
export type DeleteDnssecOutput = string;

/** The input of the method `listZoneSigningKeys`. */
export type ListZoneSigningKeysInput = { zone_id: string };

/** What the method `listZoneSigningKeys` returns. */
export type ListZoneSigningKeysOutput = Array<{
  Name: string;
  Tag: "active" | "publish" | "external" | "retired" | "revoked" | "removed";
  Location: string;
  DNSKEY: Record<string, unknown>;
  SigningKey: { pubkey: string; kek: string; privkey: string };
}>;

/** The input of the method `createRecord`. */
export type CreateRecordInput = {
  zone_id: string;
  type: record.RecordType;
  name: string;
  content?: string;
  data?: {
    flags?: unknown;
    tag?: string;
    value?: string;
    priority?: number;
    weight?: number;
    port?: number;
    target?: string;
    algorithm?: number;
    certificate?: string;
    key_tag?: number;
    type?: number;
    protocol?: number;
    public_key?: string;
    digest?: string;
    digest_type?: number;
    fingerprint?: string;
    usage?: number;
    selector?: number;
    matching_type?: number;
    order?: number;
    preference?: number;
    service?: string;
    regex?: string;
    replacement?: string;
    lat_degrees?: number;
    lat_minutes?: number;
    lat_seconds?: number;
    long_degrees?: number;
    long_minutes?: number;
    long_seconds?: number;
    altitude?: number;
    size?: number;
    precision_horz?: number;
    precision_vert?: number;
    lat_direction?: record.RecordDataLatDirection;
    long_direction?: record.RecordDataLongDirection;
  };
  priority?: number;
  ttl?: number;
  proxied?: boolean;
  comment?: string;
  tags?: Array<string>;
  settings?: {
    ipv4_only?: boolean;
    ipv6_only?: boolean;
    flatten_cname?: boolean;
  };
  private_routing?: boolean;
};

/** What the method `createRecord` returns. */
export type CreateRecordOutput = {
  id: string;
  type: record.RecordType;
  name: string;
  content?: string;
  priority?: number;
  ttl: number;
  proxied: boolean;
  proxiable: boolean;
  comment: string | null;
  comment_modified_on?: string;
  tags: Array<string>;
  created_on: string;
  modified_on: string;
  data: {
    flags?: unknown;
    tag?: string;
    value?: string;
    priority?: number;
    weight?: number;
    port?: number;
    target?: string;
    algorithm?: number;
    certificate?: string;
    key_tag?: number;
    type?: number;
    protocol?: number;
    public_key?: string;
    digest?: string;
    digest_type?: number;
    fingerprint?: string;
    usage?: number;
    selector?: number;
    matching_type?: number;
    order?: number;
    preference?: number;
    service?: string;
    regex?: string;
    replacement?: string;
    lat_degrees?: number;
    lat_minutes?: number;
    lat_seconds?: number;
    long_degrees?: number;
    long_minutes?: number;
    long_seconds?: number;
    altitude?: number;
    size?: number;
    precision_horz?: number;
    precision_vert?: number;
    lat_direction?: record.RecordDataLatDirection;
    long_direction?: record.RecordDataLongDirection;
  };
  settings: { flatten_cname?: boolean };
  meta: {
    read_only: boolean;
    origin_worker_id: string;
    email_routing: boolean;
    shadowed_by: Array<string>;
    shadowed_records_count: number;
  };
};

/** The input of the method `getRecord`. */
export type GetRecordInput = {
  zone_id: string;
  dns_record_id: string;
  include_shadow_metadata?: boolean;
};

/** What the method `getRecord` returns. */
export type GetRecordOutput = {
  id: string;
  type: record.RecordType;
  name: string;
  content?: string;
  priority?: number;
  ttl: number;
  proxied: boolean;
  proxiable: boolean;
  comment: string | null;
  comment_modified_on?: string;
  tags: Array<string>;
  created_on: string;
  modified_on: string;
  data: {
    flags?: unknown;
    tag?: string;
    value?: string;
    priority?: number;
    weight?: number;
    port?: number;
    target?: string;
    algorithm?: number;
    certificate?: string;
    key_tag?: number;
    type?: number;
    protocol?: number;
    public_key?: string;
    digest?: string;
    digest_type?: number;
    fingerprint?: string;
    usage?: number;
    selector?: number;
    matching_type?: number;
    order?: number;
    preference?: number;
    service?: string;
    regex?: string;
    replacement?: string;
    lat_degrees?: number;
    lat_minutes?: number;
    lat_seconds?: number;
    long_degrees?: number;
    long_minutes?: number;
    long_seconds?: number;
    altitude?: number;
    size?: number;
    precision_horz?: number;
    precision_vert?: number;
    lat_direction?: record.RecordDataLatDirection;
    long_direction?: record.RecordDataLongDirection;
  };
  settings: { flatten_cname?: boolean };
  meta: {
    read_only: boolean;
    origin_worker_id: string;
    email_routing: boolean;
    shadowed_by: Array<string>;
    shadowed_records_count: number;
  };
};

/** The input of the method `listRecords`. */
export type ListRecordsInput = {
  zone_id: string;
  type?:
    | "A"
    | "AAAA"
    | "CAA"
    | "CERT"
    | "CNAME"
    | "DNSKEY"
    | "DS"
    | "HTTPS"
    | "LOC"
    | "MX"
    | "NAPTR"
    | "NS"
    | "OPENPGPKEY"
    | "PTR"
    | "SMIMEA"
    | "SRV"
    | "SSHFP"
    | "SVCB"
    | "TLSA"
    | "TXT"
    | "URI";
  proxied?: boolean;
  name?: {
    exact?: string;
    contains?: string;
    startswith?: string;
    endswith?: string;
  };
  content?: {
    exact?: string;
    contains?: string;
    startswith?: string;
    endswith?: string;
  };
  comment?: {
    exact?: string;
    contains?: string;
    startswith?: string;
    endswith?: string;
    present?: string;
    absent?: string;
  };
  tag?: string;
  match?: "any" | "all";
  tag_match?: "any" | "all";
  search?: string;
  include_shadow_metadata?: boolean;
  shadowed_by_name?: string;
  shadowing_name?: string;
  order?:
    | "type"
    | "name"
    | "content"
    | "ttl"
    | "proxied"
    | "created_on"
    | "modified_on";
  direction?: "asc" | "desc";
  page?: number;
  per_page?: number;
  cursor?: string;
};

/** What the method `listRecords` returns. */
export type ListRecordsOutput = {
  result: Array<{
    id: string;
    type: record.RecordType;
    name: string;
    content?: string;
    priority?: number;
    ttl: number;
    proxied: boolean;
    proxiable: boolean;
    comment: string | null;
    comment_modified_on?: string;
    tags: Array<string>;
    created_on: string;
    modified_on: string;
    data: {
      flags?: unknown;
      tag?: string;
      value?: string;
      priority?: number;
      weight?: number;
      port?: number;
      target?: string;
      algorithm?: number;
      certificate?: string;
      key_tag?: number;
      type?: number;
      protocol?: number;
      public_key?: string;
      digest?: string;
      digest_type?: number;
      fingerprint?: string;
      usage?: number;
      selector?: number;
      matching_type?: number;
      order?: number;
      preference?: number;
      service?: string;
      regex?: string;
      replacement?: string;
      lat_degrees?: number;
      lat_minutes?: number;
      lat_seconds?: number;
      long_degrees?: number;
      long_minutes?: number;
      long_seconds?: number;
      altitude?: number;
      size?: number;
      precision_horz?: number;
      precision_vert?: number;
      lat_direction?: record.RecordDataLatDirection;
      long_direction?: record.RecordDataLongDirection;
    };
    settings: { flatten_cname?: boolean };
    meta: {
      read_only: boolean;
      origin_worker_id: string;
      email_routing: boolean;
      shadowed_by: Array<string>;
      shadowed_records_count: number;
    };
  }>;
  result_info: {
    count: number;
    per_page: number;
    page?: number;
    total_count?: number;
    total_pages?: number;
    cursor?: string;
  };
};

/** The input of the method `updateRecord`. */
export type UpdateRecordInput = {
  zone_id: string;
  dns_record_id: string;
  type?: record.RecordType;
  name?: string;
  content?: string;
  data?: {
    flags?: unknown;
    tag?: string;
    value?: string;
    priority?: number;
    weight?: number;
    port?: number;
    target?: string;
    algorithm?: number;
    certificate?: string;
    key_tag?: number;
    type?: number;
    protocol?: number;
    public_key?: string;
    digest?: string;
    digest_type?: number;
    fingerprint?: string;
    usage?: number;
    selector?: number;
    matching_type?: number;
    order?: number;
    preference?: number;
    service?: string;
    regex?: string;
    replacement?: string;
    lat_degrees?: number;
    lat_minutes?: number;
    lat_seconds?: number;
    long_degrees?: number;
    long_minutes?: number;
    long_seconds?: number;
    altitude?: number;
    size?: number;
    precision_horz?: number;
    precision_vert?: number;
    lat_direction?: record.RecordDataLatDirection;
    long_direction?: record.RecordDataLongDirection;
  };
  priority?: number;
  ttl?: number;
  proxied?: boolean;
  comment?: string | null;
  tags?: Array<string>;
  settings?: {
    ipv4_only?: boolean;
    ipv6_only?: boolean;
    flatten_cname?: boolean;
  };
  private_routing?: boolean;
};

/** What the method `updateRecord` returns. */
export type UpdateRecordOutput = {
  id: string;
  type: record.RecordType;
  name: string;
  content?: string;
  priority?: number;
  ttl: number;
  proxied: boolean;
  proxiable: boolean;
  comment: string | null;
  comment_modified_on?: string;
  tags: Array<string>;
  created_on: string;
  modified_on: string;
  data: {
    flags?: unknown;
    tag?: string;
    value?: string;
    priority?: number;
    weight?: number;
    port?: number;
    target?: string;
    algorithm?: number;
    certificate?: string;
    key_tag?: number;
    type?: number;
    protocol?: number;
    public_key?: string;
    digest?: string;
    digest_type?: number;
    fingerprint?: string;
    usage?: number;
    selector?: number;
    matching_type?: number;
    order?: number;
    preference?: number;
    service?: string;
    regex?: string;
    replacement?: string;
    lat_degrees?: number;
    lat_minutes?: number;
    lat_seconds?: number;
    long_degrees?: number;
    long_minutes?: number;
    long_seconds?: number;
    altitude?: number;
    size?: number;
    precision_horz?: number;
    precision_vert?: number;
    lat_direction?: record.RecordDataLatDirection;
    long_direction?: record.RecordDataLongDirection;
  };
  settings: { flatten_cname?: boolean };
  meta: {
    read_only: boolean;
    origin_worker_id: string;
    email_routing: boolean;
    shadowed_by: Array<string>;
    shadowed_records_count: number;
  };
};

/** The input of the method `replaceRecord`. */
export type ReplaceRecordInput = {
  zone_id: string;
  dns_record_id: string;
  type: record.RecordType;
  name: string;
  content?: string;
  data?: {
    flags?: unknown;
    tag?: string;
    value?: string;
    priority?: number;
    weight?: number;
    port?: number;
    target?: string;
    algorithm?: number;
    certificate?: string;
    key_tag?: number;
    type?: number;
    protocol?: number;
    public_key?: string;
    digest?: string;
    digest_type?: number;
    fingerprint?: string;
    usage?: number;
    selector?: number;
    matching_type?: number;
    order?: number;
    preference?: number;
    service?: string;
    regex?: string;
    replacement?: string;
    lat_degrees?: number;
    lat_minutes?: number;
    lat_seconds?: number;
    long_degrees?: number;
    long_minutes?: number;
    long_seconds?: number;
    altitude?: number;
    size?: number;
    precision_horz?: number;
    precision_vert?: number;
    lat_direction?: record.RecordDataLatDirection;
    long_direction?: record.RecordDataLongDirection;
  };
  priority?: number;
  ttl?: number;
  proxied?: boolean;
  comment?: string;
  tags?: Array<string>;
  settings?: {
    ipv4_only?: boolean;
    ipv6_only?: boolean;
    flatten_cname?: boolean;
  };
  private_routing?: boolean;
};

/** What the method `replaceRecord` returns. */
export type ReplaceRecordOutput = {
  id: string;
  type: record.RecordType;
  name: string;
  content?: string;
  priority?: number;
  ttl: number;
  proxied: boolean;
  proxiable: boolean;
  comment: string | null;
  comment_modified_on?: string;
  tags: Array<string>;
  created_on: string;
  modified_on: string;
  data: {
    flags?: unknown;
    tag?: string;
    value?: string;
    priority?: number;
    weight?: number;
    port?: number;
    target?: string;
    algorithm?: number;
    certificate?: string;
    key_tag?: number;
    type?: number;
    protocol?: number;
    public_key?: string;
    digest?: string;
    digest_type?: number;
    fingerprint?: string;
    usage?: number;
    selector?: number;
    matching_type?: number;
    order?: number;
    preference?: number;
    service?: string;
    regex?: string;
    replacement?: string;
    lat_degrees?: number;
    lat_minutes?: number;
    lat_seconds?: number;
    long_degrees?: number;
    long_minutes?: number;
    long_seconds?: number;
    altitude?: number;
    size?: number;
    precision_horz?: number;
    precision_vert?: number;
    lat_direction?: record.RecordDataLatDirection;
    long_direction?: record.RecordDataLongDirection;
  };
  settings: { flatten_cname?: boolean };
  meta: {
    read_only: boolean;
    origin_worker_id: string;
    email_routing: boolean;
    shadowed_by: Array<string>;
    shadowed_records_count: number;
  };
};

/** The input of the method `deleteRecord`. */
export type DeleteRecordInput = { zone_id: string; dns_record_id: string };

/** What the method `deleteRecord` returns. */
export type DeleteRecordOutput = { id: string };

/** The input of the method `batchRecords`. */
export type BatchRecordsInput =
  | {
      zone_id: string;
      deletes: Array<{ id: string }>;
      patches?: Array<unknown>;
      puts?: Array<unknown>;
      posts?: Array<unknown>;
    }
  | {
      zone_id: string;
      deletes?: Array<{ id: string }>;
      patches: Array<unknown>;
      puts?: Array<unknown>;
      posts?: Array<unknown>;
    }
  | {
      zone_id: string;
      deletes?: Array<{ id: string }>;
      patches?: Array<unknown>;
      puts: Array<unknown>;
      posts?: Array<unknown>;
    }
  | {
      zone_id: string;
      deletes?: Array<{ id: string }>;
      patches?: Array<unknown>;
      puts?: Array<unknown>;
      posts: Array<unknown>;
    };

/** What the method `batchRecords` returns. */
export type BatchRecordsOutput = {
  deletes: Array<unknown> | null;
  patches: Array<unknown> | null;
  puts: Array<unknown> | null;
  posts: Array<unknown> | null;
};

/** The input of the method `importRecords`. */
export type ImportRecordsInput = {
  zone_id: string;
  file: Uint8Array | Blob;
  proxied?: string;
};

/** What the method `importRecords` returns. */
export type ImportRecordsOutput = {
  recs_added: number;
  total_records_parsed: number;
  recs_added_by_type: Record<string, number>;
};

/** The input of the method `exportRecords`. */
export type ExportRecordsInput = {
  zone_id: string;
  type?:
    | "A"
    | "AAAA"
    | "CAA"
    | "CERT"
    | "CNAME"
    | "DNSKEY"
    | "DS"
    | "HTTPS"
    | "LOC"
    | "MX"
    | "NAPTR"
    | "NS"
    | "OPENPGPKEY"
    | "PTR"
    | "SMIMEA"
    | "SRV"
    | "SSHFP"
    | "SVCB"
    | "TLSA"
    | "TXT"
    | "URI";
  proxied?: boolean;
  name?: {
    exact?: string;
    contains?: string;
    startswith?: string;
    endswith?: string;
  };
  content?: {
    exact?: string;
    contains?: string;
    startswith?: string;
    endswith?: string;
  };
  comment?: {
    exact?: string;
    contains?: string;
    startswith?: string;
    endswith?: string;
    present?: string;
    absent?: string;
  };
  tag?: string;
  match?: "any" | "all";
  tag_match?: "any" | "all";
  search?: string;
  include_generated_records?: boolean;
};

/** What the method `exportRecords` returns. */
export type ExportRecordsOutput = { body: Uint8Array };

/** The input of the method `getRecordUsage`. */
export type GetRecordUsageInput = { zone_id: string };

/** What the method `getRecordUsage` returns. */
export type GetRecordUsageOutput = {
  record_usage: number;
  record_quota: number | null;
};

/** The input of the method `scanRecords`. */
export type ScanRecordsInput = { zone_id: string };

/** What the method `scanRecords` returns. */
export type ScanRecordsOutput = unknown;

/** The input of the method `listScannedRecords`. */
export type ListScannedRecordsInput = { zone_id: string };

/** What the method `listScannedRecords` returns. */
export type ListScannedRecordsOutput = {
  result: Array<unknown>;
  result_info: { count: number; total_count: number };
};

/** The input of the method `reviewScannedRecords`. */
export type ReviewScannedRecordsInput = {
  zone_id: string;
  accepts?: Array<unknown>;
  rejects?: Array<{ id?: string }>;
};

/** What the method `reviewScannedRecords` returns. */
export type ReviewScannedRecordsOutput = {
  accepts: Array<unknown>;
  rejects: Array<unknown>;
};

/** The input of the method `getDnsSettings`. */
export type GetDnsSettingsInput = { zone_id: string };

/** What the method `getDnsSettings` returns. */
export type GetDnsSettingsOutput = {
  nameservers: {
    type: zoneDnsSettings.ZoneDnsSettingsNameserversType;
    ns_set?: number;
    nameserver_set_id?: string;
  };
  ns_ttl: number;
  soa: {
    mname: string | null;
    rname: string;
    refresh: number;
    retry: number;
    expire: number;
    min_ttl: number;
    ttl: number;
  };
  flatten_all_cnames: boolean;
  multi_provider: boolean;
  secondary_overrides: boolean;
  zone_mode: zoneDnsSettings.ZoneDnsSettingsZoneMode;
  internal_dns: { reference_zone_id: string | null };
};

/** The input of the method `updateDnsSettings`. */
export type UpdateDnsSettingsInput = {
  zone_id: string;
  nameservers?: {
    type?: zoneDnsSettings.ZoneDnsSettingsNameserversType;
    ns_set?: number;
    nameserver_set_id?: string;
  };
  ns_ttl?: number;
  soa?: {
    mname?: string;
    rname?: string;
    refresh?: number;
    retry?: number;
    expire?: number;
    min_ttl?: number;
    ttl?: number;
  };
  flatten_all_cnames?: boolean;
  multi_provider?: boolean;
  secondary_overrides?: boolean;
  zone_mode?: zoneDnsSettings.ZoneDnsSettingsZoneMode;
  internal_dns?: { reference_zone_id?: string };
};

/** What the method `updateDnsSettings` returns. */
export type UpdateDnsSettingsOutput = {
  nameservers: {
    type: zoneDnsSettings.ZoneDnsSettingsNameserversType;
    ns_set?: number;
    nameserver_set_id?: string;
  };
  ns_ttl: number;
  soa: {
    mname: string | null;
    rname: string;
    refresh: number;
    retry: number;
    expire: number;
    min_ttl: number;
    ttl: number;
  };
  flatten_all_cnames: boolean;
  multi_provider: boolean;
  secondary_overrides: boolean;
  zone_mode: zoneDnsSettings.ZoneDnsSettingsZoneMode;
  internal_dns: { reference_zone_id: string | null };
};

/**
 * A client of Cloudflare DNS. Each method makes one call, as `call` from the
 * package's `transport` module does, and returns the `result` of
 * Cloudflare's answer, or `{ result, result_info }` when the answer has
 * the cursor of a list's pages, or `{ body, ...headers }` when the
 * answer is bytes, such as a stored value. A failed call throws its own
 * `CloudflareError`, of the class of the kind of the call's blueprint
 * error that it matched, such as `CloudflareNotFoundError`, or a
 * `CloudflareNetworkError` when no answer arrived. The error has the
 * blueprint error, which `matchError` reads, and the details of the call,
 * which `errorMetadata` reads. A call that its signal stops throws a
 * `CloudflareCancelledError`, and one whose token function throws throws
 * that function's error as it is.
 */
export class DNS extends CloudflareClient {
  /** `GET /zones/{zone_id}/dnssec` */
  readonly getDnssec = method<
    GetDnssecInput,
    GetDnssecOutput,
    Errors<"getDnssec">
  >(this, "GET /zones/{zone_id}/dnssec", errors.getDnssec, (input) => ({
    path: { zone_id: input.zone_id },
  }));

  /** `PATCH /zones/{zone_id}/dnssec` */
  readonly updateDnssec = method<
    UpdateDnssecInput,
    UpdateDnssecOutput,
    Errors<"updateDnssec">
  >(this, "PATCH /zones/{zone_id}/dnssec", errors.updateDnssec, (input) => ({
    path: { zone_id: input.zone_id },
    body: {
      status: input.status,
      dnssec_multi_signer: input.dnssec_multi_signer,
      dnssec_presigned: input.dnssec_presigned,
      dnssec_use_nsec3: input.dnssec_use_nsec3,
    },
  }));

  /** `DELETE /zones/{zone_id}/dnssec` */
  readonly deleteDnssec = method<
    DeleteDnssecInput,
    DeleteDnssecOutput,
    Errors<"deleteDnssec">
  >(this, "DELETE /zones/{zone_id}/dnssec", errors.deleteDnssec, (input) => ({
    path: { zone_id: input.zone_id },
  }));

  /** `GET /zones/{zone_id}/dnssec/zsk` */
  readonly listZoneSigningKeys = method<
    ListZoneSigningKeysInput,
    ListZoneSigningKeysOutput,
    Errors<"listZoneSigningKeys">
  >(
    this,
    "GET /zones/{zone_id}/dnssec/zsk",
    errors.listZoneSigningKeys,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `POST /zones/{zone_id}/dns_records` */
  readonly createRecord = method<
    CreateRecordInput,
    CreateRecordOutput,
    Errors<"createRecord">
  >(
    this,
    "POST /zones/{zone_id}/dns_records",
    errors.createRecord,
    (input) => ({
      path: { zone_id: input.zone_id },
      body: {
        type: input.type,
        name: input.name,
        content: input.content,
        data: input.data,
        priority: input.priority,
        ttl: input.ttl,
        proxied: input.proxied,
        comment: input.comment,
        tags: input.tags,
        settings: input.settings,
        private_routing: input.private_routing,
      },
    }),
  );

  /** `GET /zones/{zone_id}/dns_records/{dns_record_id}` */
  readonly getRecord = method<
    GetRecordInput,
    GetRecordOutput,
    Errors<"getRecord">
  >(
    this,
    "GET /zones/{zone_id}/dns_records/{dns_record_id}",
    errors.getRecord,
    (input) => ({
      path: { zone_id: input.zone_id, dns_record_id: input.dns_record_id },
      query: { include_shadow_metadata: input.include_shadow_metadata },
    }),
  );

  /** `GET /zones/{zone_id}/dns_records` */
  readonly listRecords = pagedMethod<
    ListRecordsInput,
    ListRecordsOutput,
    Errors<"listRecords">
  >(this, "GET /zones/{zone_id}/dns_records", errors.listRecords, (input) => ({
    path: { zone_id: input.zone_id },
    query: {
      type: input.type,
      proxied: input.proxied,
      name: input.name,
      content: input.content,
      comment: input.comment,
      tag: input.tag,
      match: input.match,
      tag_match: input.tag_match,
      search: input.search,
      include_shadow_metadata: input.include_shadow_metadata,
      shadowed_by_name: input.shadowed_by_name,
      shadowing_name: input.shadowing_name,
      order: input.order,
      direction: input.direction,
      page: input.page,
      per_page: input.per_page,
      cursor: input.cursor,
    },
  }));

  /** `PATCH /zones/{zone_id}/dns_records/{dns_record_id}` */
  readonly updateRecord = method<
    UpdateRecordInput,
    UpdateRecordOutput,
    Errors<"updateRecord">
  >(
    this,
    "PATCH /zones/{zone_id}/dns_records/{dns_record_id}",
    errors.updateRecord,
    (input) => ({
      path: { zone_id: input.zone_id, dns_record_id: input.dns_record_id },
      body: {
        type: input.type,
        name: input.name,
        content: input.content,
        data: input.data,
        priority: input.priority,
        ttl: input.ttl,
        proxied: input.proxied,
        comment: input.comment,
        tags: input.tags,
        settings: input.settings,
        private_routing: input.private_routing,
      },
    }),
  );

  /** `PUT /zones/{zone_id}/dns_records/{dns_record_id}` */
  readonly replaceRecord = method<
    ReplaceRecordInput,
    ReplaceRecordOutput,
    Errors<"replaceRecord">
  >(
    this,
    "PUT /zones/{zone_id}/dns_records/{dns_record_id}",
    errors.replaceRecord,
    (input) => ({
      path: { zone_id: input.zone_id, dns_record_id: input.dns_record_id },
      body: {
        type: input.type,
        name: input.name,
        content: input.content,
        data: input.data,
        priority: input.priority,
        ttl: input.ttl,
        proxied: input.proxied,
        comment: input.comment,
        tags: input.tags,
        settings: input.settings,
        private_routing: input.private_routing,
      },
    }),
  );

  /** `DELETE /zones/{zone_id}/dns_records/{dns_record_id}` */
  readonly deleteRecord = method<
    DeleteRecordInput,
    DeleteRecordOutput,
    Errors<"deleteRecord">
  >(
    this,
    "DELETE /zones/{zone_id}/dns_records/{dns_record_id}",
    errors.deleteRecord,
    (input) => ({
      path: { zone_id: input.zone_id, dns_record_id: input.dns_record_id },
    }),
  );

  /** `POST /zones/{zone_id}/dns_records/batch` */
  readonly batchRecords = method<
    BatchRecordsInput,
    BatchRecordsOutput,
    Errors<"batchRecords">
  >(
    this,
    "POST /zones/{zone_id}/dns_records/batch",
    errors.batchRecords,
    (input) => ({
      path: { zone_id: input.zone_id },
      body: {
        deletes: input.deletes,
        patches: input.patches,
        puts: input.puts,
        posts: input.posts,
      },
    }),
  );

  /** `POST /zones/{zone_id}/dns_records/import` */
  readonly importRecords = method<
    ImportRecordsInput,
    ImportRecordsOutput,
    Errors<"importRecords">
  >(
    this,
    "POST /zones/{zone_id}/dns_records/import",
    errors.importRecords,
    (input) => ({
      path: { zone_id: input.zone_id },
      part: { file: input.file, proxied: input.proxied },
    }),
  );

  /** `GET /zones/{zone_id}/dns_records/export` */
  readonly exportRecords = answerMethod<
    ExportRecordsInput,
    ExportRecordsOutput,
    Errors<"exportRecords">
  >(
    this,
    "GET /zones/{zone_id}/dns_records/export",
    errors.exportRecords,
    (input) => ({
      path: { zone_id: input.zone_id },
      query: {
        type: input.type,
        proxied: input.proxied,
        name: input.name,
        content: input.content,
        comment: input.comment,
        tag: input.tag,
        match: input.match,
        tag_match: input.tag_match,
        search: input.search,
        include_generated_records: input.include_generated_records,
      },
    }),
    { headers: {} },
  );

  /** `GET /zones/{zone_id}/dns_records/usage` */
  readonly getRecordUsage = method<
    GetRecordUsageInput,
    GetRecordUsageOutput,
    Errors<"getRecordUsage">
  >(
    this,
    "GET /zones/{zone_id}/dns_records/usage",
    errors.getRecordUsage,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `POST /zones/{zone_id}/dns_records/scan/trigger` */
  readonly scanRecords = method<
    ScanRecordsInput,
    ScanRecordsOutput,
    Errors<"scanRecords">
  >(
    this,
    "POST /zones/{zone_id}/dns_records/scan/trigger",
    errors.scanRecords,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `GET /zones/{zone_id}/dns_records/scan/review` */
  readonly listScannedRecords = pagedMethod<
    ListScannedRecordsInput,
    ListScannedRecordsOutput,
    Errors<"listScannedRecords">
  >(
    this,
    "GET /zones/{zone_id}/dns_records/scan/review",
    errors.listScannedRecords,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `POST /zones/{zone_id}/dns_records/scan/review` */
  readonly reviewScannedRecords = method<
    ReviewScannedRecordsInput,
    ReviewScannedRecordsOutput,
    Errors<"reviewScannedRecords">
  >(
    this,
    "POST /zones/{zone_id}/dns_records/scan/review",
    errors.reviewScannedRecords,
    (input) => ({
      path: { zone_id: input.zone_id },
      body: { accepts: input.accepts, rejects: input.rejects },
    }),
  );

  /** `GET /zones/{zone_id}/dns_settings` */
  readonly getDnsSettings = method<
    GetDnsSettingsInput,
    GetDnsSettingsOutput,
    Errors<"getDnsSettings">
  >(
    this,
    "GET /zones/{zone_id}/dns_settings",
    errors.getDnsSettings,
    (input) => ({ path: { zone_id: input.zone_id } }),
  );

  /** `PATCH /zones/{zone_id}/dns_settings` */
  readonly updateDnsSettings = method<
    UpdateDnsSettingsInput,
    UpdateDnsSettingsOutput,
    Errors<"updateDnsSettings">
  >(
    this,
    "PATCH /zones/{zone_id}/dns_settings",
    errors.updateDnsSettings,
    (input) => ({
      path: { zone_id: input.zone_id },
      body: {
        nameservers: input.nameservers,
        ns_ttl: input.ns_ttl,
        soa: input.soa,
        flatten_all_cnames: input.flatten_all_cnames,
        multi_provider: input.multi_provider,
        secondary_overrides: input.secondary_overrides,
        zone_mode: input.zone_mode,
        internal_dns: input.internal_dns,
      },
    }),
  );
}
