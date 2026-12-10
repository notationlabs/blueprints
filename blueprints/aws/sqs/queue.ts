// Generated from queue.json by `pok generate`. Do not edit.

/** The values that each field accepts, by the field's path. */
export const values = {
  FifoQueue: ["true"],
  SqsManagedSseEnabled: ["true", "false"],
  ContentBasedDeduplication: ["true", "false"],
  DeduplicationScope: ["queue", "messageGroup"],
  FifoThroughputLimit: ["perQueue", "perMessageGroupId"],
} as const;

/** The values of `FifoQueue`. */
export type QueueFifoQueue = (typeof values.FifoQueue)[number];

/** The values of `SqsManagedSseEnabled`. */
export type QueueSqsManagedSseEnabled =
  (typeof values.SqsManagedSseEnabled)[number];

/** The values of `ContentBasedDeduplication`. */
export type QueueContentBasedDeduplication =
  (typeof values.ContentBasedDeduplication)[number];

/** The values of `DeduplicationScope`. */
export type QueueDeduplicationScope =
  (typeof values.DeduplicationScope)[number];

/** The values of `FifoThroughputLimit`. */
export type QueueFifoThroughputLimit =
  (typeof values.FifoThroughputLimit)[number];

/** The SQS queue, with the fields of all of its calls. */
export type Queue = {
  QueueName: string;
  FifoQueue?: QueueFifoQueue;
  DelaySeconds?: string;
  MaximumMessageSize?: string;
  MessageRetentionPeriod?: string;
  ReceiveMessageWaitTimeSeconds?: string;
  VisibilityTimeout?: string;
  Policy?: string;
  RedrivePolicy?: string;
  RedriveAllowPolicy?: string;
  KmsMasterKeyId?: string;
  KmsDataKeyReusePeriodSeconds?: string;
  SqsManagedSseEnabled?: QueueSqsManagedSseEnabled;
  ContentBasedDeduplication?: QueueContentBasedDeduplication;
  DeduplicationScope?: QueueDeduplicationScope;
  FifoThroughputLimit?: QueueFifoThroughputLimit;
  tags?: Record<string, string>;
  QueueUrl?: string;
  QueueArn?: string;
  CreatedTimestamp?: string;
  LastModifiedTimestamp?: string;
  ApproximateNumberOfMessages?: string;
  ApproximateNumberOfMessagesDelayed?: string;
  ApproximateNumberOfMessagesNotVisible?: string;
};
