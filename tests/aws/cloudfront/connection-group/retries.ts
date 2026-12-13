// The SDK's clients read their retries from the environment when they are
// made. CloudFront answers Throttling when the account's tests together call
// it too often, and three attempts aren't enough then. Modules that make
// clients import this module before the modules that make them.
process.env.AWS_MAX_ATTEMPTS ??= "10";
process.env.AWS_RETRY_MODE ??= "adaptive";
