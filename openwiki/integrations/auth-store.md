---
type: integration
title: Auth Store Integration
description: Secure integration with the auth store for managing Git credentials via the Git credential helper protocol.
tags: [git, security, credentials]
sources:
  - id: openwiki-source-2ba257b966571aca4379a752
    resource: repo://src/ops/auth.mjs
  - id: openwiki-source-a4a626043ba2a9c9f827b238
    resource: repo://src/ops/auth.spec.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-10T06:00:50.842Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-13T03:01:24.127Z
---

# Auth Store Integration

The auth store integration provides a secure way to manage Git credentials, particularly for HTTPS-based Git operations. It leverages the Git credential helper protocol to fetch and inject tokens without exposing them in the environment or command-line arguments.

## Key Features

1. **Credential Helper Protocol**:
   - Supports the `get` action to fetch credentials.
   - Silently ignores unsupported actions like `store` and `erase`.

2. **Token Management**:
   - Tokens are fetched from an external auth store (e.g., `tr auth secret get`).
   - Ensures tokens are valid and free of control characters before use.

3. **Host Mapping**:
   - Hosts (e.g., `github.com`) are mapped to specific token keys (e.g., `github_token`).
   - Default mappings can be extended or overridden via a state store (`auth.json`).

4. **Environment Configuration**:
   - The `authGitEnv` function appends Git configuration to the environment, ensuring credentials are fetched securely.
   - Preserves existing Git configurations and cleans up after itself.

5. **Security and Error Handling**:
   - Invalid or missing tokens result in silent failures or closed errors, preventing credential leakage.
   - Logs probe events for debugging without exposing sensitive data.

## Usage

### Credential Helper
The module implements the Git credential helper protocol. When Git requests credentials (e.g., for `https://github.com`), the helper:
1. Validates the request (protocol must be `https` and host must be known).
2. Fetches the token from the auth store.
3. Outputs the credentials in the format Git expects:
   ```plaintext
   username=x-access-token
   password=<token>
   quit=true
   ```

### Environment Setup
The `authGitEnv` function configures the environment for Git operations:
```javascript
const env = await authGitEnv(ctx);
// Use `env` for Git operations
```

### Host Mapping
To map a host to a token key:
```javascript
await operations.auth.run(['map', 'gitlab.example:8443', 'GITLAB_TOKEN'], ctx);
```

## Testing
The module includes comprehensive tests to verify:
- Correct credential output for valid requests.
- Silent handling of unsupported actions.
- Security measures like closed failures for invalid tokens.
- Environment cleanup after operations.

For more details, refer to the [source code](repo://src/ops/auth.mjs) and [tests](repo://src/ops/auth.spec.mjs).
