---
name: Field audit submission
about: Report verified background daemons, config injections, or local tracking from an AI tool
title: "Audit module: <app-slug>"
labels: field-audit
---

## Application
- **Name & vendor:**
- **Version & OS:** (e.g. macOS 26.x, Linux)
- **Bundle ID (macOS):** (from `Contents/Info.plist`)

## Verified findings (observed on a live machine)
Please list only processes, config changes, and file paths you directly observed (anonymize usernames, repo names, and tokens):

### Active processes / daemons
```text
# Output from ps aux (redacted)
```

### Config injections / default-on tracking
```text
# Exact file paths and keys
```

### Local caches / memories / helpers on disk
```text
# Exact paths
```

## Safe cleanup & manual steps
- What can be cleaned safely without breaking normal CLI/editor usage?
- What requires manual revocation (macOS Privacy panes or vendor web settings)?
