# SpeakEasy documentation index

Use [docs/SAFEPAY_SETUP.md](docs/SAFEPAY_SETUP.md) as the canonical Safepay
configuration and validation guide.

## Operational guides

- [QUICK_START.md](QUICK_START.md) — short setup order and current credential blocker
- [COMPLETION_CHECKLIST.md](COMPLETION_CHECKLIST.md) — external validation and production gate
- [SAFEPAY_CHECKLIST.md](SAFEPAY_CHECKLIST.md) — sandbox setup and end-to-end test checklist
- [SAFEPAY_WEBHOOK_SETUP.md](SAFEPAY_WEBHOOK_SETUP.md) — webhook configuration details
- [WEBHOOK_VERIFICATION_EXPLAINED.md](WEBHOOK_VERIFICATION_EXPLAINED.md) — HMAC and deduplication model

## Status and implementation notes

- [PROJECT_STATUS.md](PROJECT_STATUS.md) — concise current status
- [STATUS_OVERVIEW.md](STATUS_OVERVIEW.md) — verification matrix
- [FUNCTIONALITY_ANALYSIS.md](FUNCTIONALITY_ANALYSIS.md) — implemented components and unproven external steps
- [HANDOFF_REPORT.md](HANDOFF_REPORT.md) — security notice and canonical-guide pointer
- [README.md](README.md) — project overview

Status files never contain credential values, key fragments, database URLs, or
infrastructure hostnames. The implementation is not production-ready until the
production gate in [COMPLETION_CHECKLIST.md](COMPLETION_CHECKLIST.md) passes.

