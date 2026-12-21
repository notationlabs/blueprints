## What is a blueprint?

Blueprints are JSON documents that capture the ground truth of how infrastructure resources (such as a Cloudflare Worker or an AWS S3 bucket) are managed. 

They are created by ingesting several documentation sources and testing documented assertions against the cloud provider's live APIs.

Blueprints can be used as a reference for infrastructure-as-code components, or as a source for generating schemas, type definitions and SDKs.
