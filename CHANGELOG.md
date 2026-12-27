# Changelog

## Unreleased

### Added

- Preview Category count offline in three sizes. The sample shows the document count for one category and adds the check time at larger sizes.

### Upgrade

- This revision requires Aides 0.8.6 or later. Existing category bindings and permissions stay the same.

## 1.0.0

### Added

- Search one Paperless-ngx category, inspect file versions and compare metadata changes in English or Simplified Chinese.
- File an approved host document and verify its processing task. Add a category count widget.

### Security

- Use a least-privilege token and grant each action separately. Only an explicitly approved local model can use limited search fields.
