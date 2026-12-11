# Final package review and patch release

Review the entire current working tree and office-revised.svg before packaging. Use independent read-only runtime/security and diagram reviewers, while the coordinator owns package integrity/installation/CI. Reproduce confirmed defects before changes, add focused regression coverage, and resolve important findings. Preserve uncommitted work and reference ISO/skill files.

Issue a new local patch source package v0.1.1 (keep v0.1.0 ZIP intact) with consistent runtime/package/lock/docs versions, internal manifest and SHA256. Freshly verify build/tests/audit, actual stdio workflow, gallery/browser/print, public artifacts, CI syntax, and install the exact new ZIP contents. Record independent findings and dispositions plus boundaries (hosted CI/Figma/client UI). This task authorizes a new local package, not remote tag/push/publication.
