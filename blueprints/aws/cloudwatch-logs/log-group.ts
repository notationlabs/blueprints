// Generated from log-group.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  logGroupClass: ["STANDARD", "INFREQUENT_ACCESS", "ESSENTIALS", "DELIVERY"],
  retentionInDays: [
    1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827,
    2192, 2557, 2922, 3288, 3653,
  ],
  dataProtectionStatus: ["ACTIVATED", "DELETED", "ARCHIVED", "DISABLED"],
  "indexPolicy.source": ["LOG_GROUP", "ACCOUNT"],
  "transformer.transformerConfig[].listToMap.flattenedElement": [
    "first",
    "last",
  ],
  "transformer.transformerConfig[].parseToOCSF.eventSource": [
    "CloudTrail",
    "Route53Resolver",
    "VPCFlow",
    "EKSAudit",
    "AWSWAF",
  ],
  "transformer.transformerConfig[].parseToOCSF.ocsfVersion": ["V1.1", "V1.5"],
  "transformer.transformerConfig[].typeConverter.entries[].type": [
    "boolean",
    "integer",
    "double",
    "string",
  ],
  inheritedProperties: ["ACCOUNT_DATA_PROTECTION"],
} as const;

/** The values of `logGroupClass`. */
export type LogGroupClass = (typeof values.logGroupClass)[number];

/** The values of `retentionInDays`. */
export type LogGroupRetentionInDays = (typeof values.retentionInDays)[number];

/** The values of `dataProtectionStatus`. */
export type LogGroupDataProtectionStatus =
  (typeof values.dataProtectionStatus)[number];

/** The values of `indexPolicy.source`. */
export type LogGroupIndexPolicySource =
  (typeof values)["indexPolicy.source"][number];

/** The values of `transformer.transformerConfig[].listToMap.flattenedElement`. */
export type LogGroupTransformerTransformerConfigListToMapFlattenedElement =
  (typeof values)["transformer.transformerConfig[].listToMap.flattenedElement"][number];

/** The values of `transformer.transformerConfig[].parseToOCSF.eventSource`. */
export type LogGroupTransformerTransformerConfigParseToOCSFEventSource =
  (typeof values)["transformer.transformerConfig[].parseToOCSF.eventSource"][number];

/** The values of `transformer.transformerConfig[].parseToOCSF.ocsfVersion`. */
export type LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion =
  (typeof values)["transformer.transformerConfig[].parseToOCSF.ocsfVersion"][number];

/** The values of `transformer.transformerConfig[].typeConverter.entries[].type`. */
export type LogGroupTransformerTransformerConfigTypeConverterEntriesType =
  (typeof values)["transformer.transformerConfig[].typeConverter.entries[].type"][number];

/** The values of `inheritedProperties`. */
export type LogGroupInheritedProperties =
  (typeof values.inheritedProperties)[number];

/** The CloudWatch Logs log group, with the fields of all of its calls. */
export type LogGroup = {
  logGroupName: string;
  logGroupClass?: LogGroupClass;
  kmsKeyId?: string;
  tags?: Record<string, string>;
  retentionInDays?: LogGroupRetentionInDays;
  retentionPolicyName?: string;
  deletionProtectionEnabled?: boolean;
  bearerTokenAuthenticationEnabled?: boolean;
  dataProtectionPolicy?: { policyDocument?: string; lastUpdatedTime?: number };
  dataProtectionStatus?: LogGroupDataProtectionStatus;
  indexPolicy?: {
    policyDocument?: string;
    lastUpdateTime?: number;
    source?: LogGroupIndexPolicySource;
  };
  transformer?: {
    transformerConfig?: Array<{
      addKeys?: {
        entries?: Array<{
          key?: string;
          value?: string;
          overwriteIfExists?: boolean;
        }>;
      };
      copyValue?: {
        entries?: Array<{
          source?: string;
          target?: string;
          overwriteIfExists?: boolean;
        }>;
      };
      csv?: {
        quoteCharacter?: string;
        delimiter?: string;
        columns?: Array<string>;
        source?: string;
        destination?: string;
      };
      dateTimeConverter?: {
        source?: string;
        target?: string;
        targetFormat?: string;
        matchPatterns?: Array<string>;
        sourceTimezone?: string;
        targetTimezone?: string;
        locale?: string;
      };
      deleteKeys?: { withKeys?: Array<string> };
      grok?: { source?: string; match?: string };
      listToMap?: {
        source?: string;
        key?: string;
        valueKey?: string;
        target?: string;
        flatten?: boolean;
        flattenedElement?: LogGroupTransformerTransformerConfigListToMapFlattenedElement;
      };
      lowerCaseString?: { withKeys?: Array<string> };
      moveKeys?: {
        entries?: Array<{
          source?: string;
          target?: string;
          overwriteIfExists?: boolean;
        }>;
      };
      parseCloudfront?: { source?: string };
      parseJSON?: { source?: string; destination?: string };
      parseKeyValue?: {
        source?: string;
        destination?: string;
        fieldDelimiter?: string;
        keyValueDelimiter?: string;
        keyPrefix?: string;
        nonMatchValue?: string;
        overwriteIfExists?: boolean;
      };
      parseRoute53?: { source?: string };
      parseToOCSF?: {
        source?: string;
        eventSource?: LogGroupTransformerTransformerConfigParseToOCSFEventSource;
        ocsfVersion?: LogGroupTransformerTransformerConfigParseToOCSFOcsfVersion;
        mappingVersion?: string;
      };
      parsePostgres?: { source?: string };
      parseVPC?: { source?: string };
      parseWAF?: { source?: string };
      renameKeys?: {
        entries?: Array<{
          key?: string;
          renameTo?: string;
          overwriteIfExists?: boolean;
        }>;
      };
      splitString?: {
        entries?: Array<{ source?: string; delimiter?: string }>;
      };
      substituteString?: {
        entries?: Array<{ source?: string; from?: string; to?: string }>;
      };
      trimString?: { withKeys?: Array<string> };
      typeConverter?: {
        entries?: Array<{
          key?: string;
          type?: LogGroupTransformerTransformerConfigTypeConverterEntriesType;
        }>;
      };
      upperCaseString?: { withKeys?: Array<string> };
    }>;
    creationTime?: number;
    lastModifiedTime?: number;
  };
  resourcePolicy?: {
    policyDocument?: string;
    revisionId?: string;
    lastUpdatedTime?: number;
  };
  arn?: string;
  logGroupArn?: string;
  creationTime?: number;
  storedBytes?: number;
  metricFilterCount?: number;
  inheritedProperties?: Array<LogGroupInheritedProperties>;
};
