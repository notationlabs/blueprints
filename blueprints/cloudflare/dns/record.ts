// Generated from record.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  type: [
    "A",
    "AAAA",
    "CAA",
    "CERT",
    "CNAME",
    "DNSKEY",
    "DS",
    "HTTPS",
    "LOC",
    "MX",
    "NAPTR",
    "NS",
    "OPENPGPKEY",
    "PTR",
    "SMIMEA",
    "SRV",
    "SSHFP",
    "SVCB",
    "TLSA",
    "TXT",
    "URI",
  ],
  "data.lat_direction": ["N", "S"],
  "data.long_direction": ["E", "W"],
} as const;

/** The values of `type`. */
export type RecordType = (typeof values.type)[number];

/** The values of `data.lat_direction`. */
export type RecordDataLatDirection =
  (typeof values)["data.lat_direction"][number];

/** The values of `data.long_direction`. */
export type RecordDataLongDirection =
  (typeof values)["data.long_direction"][number];

/** The DNS record, with the fields of all of its calls. */
export type Record = {
  zone_id: string;
  id: string;
  type?: RecordType;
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
    lat_direction?: RecordDataLatDirection;
    long_direction?: RecordDataLongDirection;
  };
  priority?: number;
  ttl?: number;
  proxied?: boolean;
  proxiable?: boolean;
  comment?: string;
  comment_modified_on?: string;
  tags?: Array<string>;
  settings?: {
    ipv4_only?: boolean;
    ipv6_only?: boolean;
    flatten_cname?: boolean;
  };
  private_routing?: boolean;
  meta?: {
    read_only?: boolean;
    origin_worker_id?: string;
    email_routing?: boolean;
    shadowed_by?: Array<string>;
    shadowed_records_count?: number;
  };
  created_on?: string;
  modified_on?: string;
};
