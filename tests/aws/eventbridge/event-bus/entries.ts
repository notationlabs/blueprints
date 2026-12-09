// The error entries of aws/eventbridge/event-bus that the tests expect.

export const busNotFound = {
  kind: "not found",
  code: "ResourceNotFoundException",
  status: 400,
  message: "Event bus {Name} does not exist.",
};

export const busExists = {
  kind: "already exists",
  code: "ResourceAlreadyExistsException",
  status: 400,
  message: "Event bus {Name} already exists.",
};

// A ValidationException that no other entry describes.
export const invalid = {
  kind: "invalid input",
  code: "ValidationException",
  status: 400,
};

export const hasRules = {
  kind: "refused",
  code: "ValidationException",
  status: 400,
  message: "EventBus can't be deleted since it has rules.",
};

export const tooManyTags = {
  kind: "quota",
  code: "ValidationException",
  status: 400,
  message:
    "The request exceeds the maximum number of tags allowed per resource.",
};

// The caller isn't allowed to use the KMS key that it names.
export const keyDeniedToCaller = {
  kind: "permission",
  code: "ValidationException",
  status: 400,
  message:
    "Parameter {parameter} is not valid. Reason: User: {principal} is not authorized to perform: {details}",
};

// The key's policy doesn't let EventBridge use the key.
export const keyDeniedToEventBridge = {
  kind: "invalid input",
  code: "AccessDeniedException",
  status: 400,
  message:
    "Access to call kms:GenerateDataKey is denied. Reason: events.amazonaws.com is not authorized to perform: kms:GenerateDataKey on {key_arn} because {reason}",
};

export const accessDenied = {
  kind: "permission",
  code: "AccessDeniedException",
  status: 400,
  message:
    "User: {principal} is not authorized to perform: {action} on resource: {resource} because no identity-based policy allows the {action_again} action",
};

export const sourceNotFound = {
  kind: "invalid input",
  code: "ResourceNotFoundException",
  status: 400,
  message: "Event source {EventSourceName} does not exist.",
};

// CreateEventBus's answer to a DeadLetterConfig without Arn.
export const internalFailure = {
  kind: "invalid input",
  code: "InternalFailure",
  status: 500,
  message: "UnknownError",
};
