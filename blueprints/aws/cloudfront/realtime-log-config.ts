// Generated from realtime-log-config.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  Fields: [
    "timestamp",
    "c-ip",
    "s-ip",
    "time-to-first-byte",
    "sc-status",
    "sc-bytes",
    "cs-method",
    "cs-protocol",
    "cs-host",
    "cs-uri-stem",
    "cs-bytes",
    "x-edge-location",
    "x-edge-request-id",
    "x-host-header",
    "time-taken",
    "cs-protocol-version",
    "c-ip-version",
    "cs-user-agent",
    "cs-referer",
    "cs-cookie",
    "cs-uri-query",
    "x-edge-response-result-type",
    "x-forwarded-for",
    "ssl-protocol",
    "ssl-cipher",
    "x-edge-result-type",
    "fle-encrypted-fields",
    "fle-status",
    "sc-content-type",
    "sc-content-len",
    "sc-range-start",
    "sc-range-end",
    "c-port",
    "x-edge-detailed-result-type",
    "c-country",
    "cs-accept-encoding",
    "cs-accept",
    "cache-behavior-path-pattern",
    "cs-headers",
    "cs-header-names",
    "cs-headers-count",
    "viewer-request-log-data",
    "viewer-response-log-data",
    "primary-distribution-id",
    "primary-distribution-dns-name",
    "origin-fbl",
    "origin-lbl",
    "asn",
    "cmcd-encoded-bitrate",
    "cmcd-buffer-length",
    "cmcd-buffer-starvation",
    "cmcd-content-id",
    "cmcd-object-duration",
    "cmcd-deadline",
    "cmcd-measured-throughput",
    "cmcd-next-object-request",
    "cmcd-next-range-request",
    "cmcd-object-type",
    "cmcd-playback-rate",
    "cmcd-requested-maximum-throughput",
    "cmcd-streaming-format",
    "cmcd-session-id",
    "cmcd-stream-type",
    "cmcd-startup",
    "cmcd-top-bitrate",
    "cmcd-version",
    "r-host",
    "sr-reason",
    "x-edge-mqcs",
    "distribution-tenant-id",
    "connection-id",
  ],
  "EndPoints[].StreamType": ["Kinesis"],
} as const;

/** The values of `Fields`. */
export type RealtimeLogConfigFields = (typeof values.Fields)[number];

/** The values of `EndPoints[].StreamType`. */
export type RealtimeLogConfigEndPointsStreamType =
  (typeof values)["EndPoints[].StreamType"][number];

/** The CloudFront real-time log configuration, with the fields of all of its calls. */
export type RealtimeLogConfig = {
  Name: string;
  ARN?: string;
  SamplingRate?: number;
  Fields?: Array<RealtimeLogConfigFields>;
  EndPoints?: Array<{
    StreamType?: RealtimeLogConfigEndPointsStreamType;
    KinesisStreamConfig?: { RoleARN?: string; StreamARN?: string };
  }>;
};
