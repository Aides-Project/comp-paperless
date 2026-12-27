# Paperless for Aides

[简体中文](README.zh-Hans.md)

## Overview

Find an invoice, inspect its original or archived PDF and file a document on your own Paperless-ngx server. Each Area binding uses one connection and one category tag.

## Features

- **Archive** combines full text, title, inclusive document dates, correspondent name and another tag ID. Each page holds up to six matches. Reset the page to 1 after changing a filter. Copy a record link to open it in an authenticated browser.
- Select a record and **File versions**. Enter a listed version ID or leave it blank for the latest. Use page 1 for JPEG and PNG. Turn off **Original file** to inspect an available archived PDF. Preview is temporary.
- Review old and new titles or tag sets before **Save for all versions**. Leave an input empty to keep the value. For tags, enter every desired numeric ID separated by commas. Keep the binding tag. A change to either field requires another review.
- **File a document** checks an approved host file, submits it under the binding tag and returns a task reference.
- In **Edit widgets**, preview **Category count** in three sizes using sample data without contacting your server. The small preview shows one category ID and document count. Medium and large also show the check time. Open the dashboard widget to return to Archive.

## Getting started

1. In [Paperless-ngx](https://docs.paperless-ngx.com/api/) create a least-privilege user and generate a token in My Profile. In Aides Settings → Accounts, connect the exact HTTPS server root, including any port and tenant path, without an API suffix. Enter the token only in the secure account form. The workspace host must trust the certificate. Explicitly authorize private network access if needed.
2. Add Paperless to an Area. Select the connection and enter one positive numeric category ID from the tag editor or `/api/tags/`. Enable document reading. Open Archive and check that the account, tag and visible documents match.
3. Grant preview, editing or upload separately. For upload, also allow listing and reading one source file or folder on the workspace host. Add the count widget to your dashboard if useful.

## Examples

Ask “Where is the invoice for my computer?” with an approved local model and Paperless selected for this turn. Use the date and ID to distinguish similar titles. Open the record and inspect the original. The amount and warranty remain unverified until supported by evidence.

To file a receipt, check the name, size and SHA-256 in **File a document** and approve the selected destination. **Processing** means the server accepted the task. Select **Check filing status** until the document is verified. To resume after reconnecting, paste the private task reference into this same view. A duplicate, failed or missing task requires inspection in Paperless. After a host restart or permission change the reference may expire. Use the task ID on the server. Never retry an uncertain upload blindly.

## Requirements

Use Aides 0.8.6 or later with ecosystem services v2, host v1 file and service support, and a reachable Paperless-ngx instance supporting API 9. Requests pin API 9 on servers advertising 9 or 10. Explicit versions need a server exposing file versions. Each import or preview is limited to one PDF, JPEG or PNG of at most 16 MiB. When a filename cannot be used in multipart headers, the host uses a short digest-based name. Server storage, network charges, quotas and workflow rules may apply. There is no component fee.

## Permissions

All network actions require **documents.read** and live server access to the selected tag and documents. Aides adds **documents.preview**, **documents.edit** or **documents.upload** as needed. The corresponding server user needs file access, change permission or add and task visibility respectively. The server's own automation may reclassify an upload. Verify its actual destination. Metadata changes apply to every file version. Aides rechecks before and after each patch. Paperless offers no guaranteed atomic edit lock. After conflicts, retain your draft, reload and compare again. On rate limits or disconnection, wait and check the server before proceeding.

Chat receives only limited search fields after explicit local-model approval. No cloud model, local index, background library copy, sharing, deletion or file replacement is provided. To disconnect, remove the Area binding and file permissions, disconnect the account and revoke or rotate the API token in Paperless. Existing documents remain. No data migration is needed for this first version. Recheck grants after upgrades or instance changes.

## Development

Use Node.js 24.12 or later. Set AIDES_COMPONENT_CLI to the absolute path of cli/index.mts in the [pinned tools checkout](https://github.com/Aides-Project/components/tree/62a415fbe88026cf3556d43ffaf778fe7aac7020). Use the CLI and SDK from that same revision. Use a disposable debug host with the corresponding reviewed adapter.

~~~sh
node "$AIDES_COMPONENT_CLI" inspect
node "$AIDES_COMPONENT_CLI" validate
node "$AIDES_COMPONENT_CLI" locales
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
node --test test/*.test.mjs
node "$AIDES_COMPONENT_CLI" publication check
node "$AIDES_COMPONENT_CLI" publication check --version 1.0.0
node "$AIDES_COMPONENT_CLI" package
node "$AIDES_COMPONENT_CLI" verify dist/*.zip dist/*.sha256
~~~

Use test/fixtures/preview.json for both Views and the Widget. Check normal, empty, denied and error states in English and Simplified Chinese. Install the verified archive in an isolated workspace and test revocation and removal.

## Contributing

Follow the [contribution guide](CONTRIBUTING.md). Include synthetic success and refusal cases. Never commit tokens or personal records.

## License

[MIT](LICENSE). This independent integration uses Aides host file contracts. Paperless-ngx is a separate project.
