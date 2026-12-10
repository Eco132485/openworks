# Airbyte for OpenWorks — deployment and no-host decision

## Current status

**Airbyte Core is prepared but not deployed.** Isa has confirmed there is no always-on Linux computer/server available. OpenWorks is hosted on Vercel, which is not a persistent Docker/Kubernetes host. Do not attempt to run the Airbyte Core server inside Vercel Functions or the browser bundle.

No third-party compute host has been created. No payment method, paid plan, credits, auto-reload, or automatic upgrade has been enabled.

## Decision

Keep the Airbyte Core self-hosting plan ready, but do not deploy until a persistent Docker host is available with verified capacity and a confirmed $0 cost.

A free-hosting offer is not automatically safe: payment-method requirements, compute ceilings, persistent-volume charges, and provider overage terms must all be checked. Do not accept a provider that can automatically charge for overages under the current project policy.

## No-host fallback: PyAirbyte for prototypes only

Airbyte's own documentation identifies PyAirbyte as a suitable option for Python-based data movement in notebooks or early prototypes that do not need a server.

PyAirbyte is **not Airbyte Core** and does not replace the full Airbyte service:
- It provides Python access to Airbyte connectors and can run a bounded extraction in a short-lived job.
- It does not provide the full Airbyte server's orchestration, scheduling, logging, or alerting capabilities.
- It is suitable for testing a specific source and transformation flow before a permanent host exists.
- It must not be presented as a production, continuously running integration.

For an initial reproducible smoke test, pin the stable PyAirbyte package version `airbyte==0.71.3` and use Python 3.12 (the published package metadata requires Python >=3.10 and <3.13). Do not float to an unpinned latest version or pre-release.

### Prototype workflow added

A no-secret synthetic-data check is provided in `scripts/airbyte/pyairbyte_smoke.py` and `.github/workflows/pyairbyte-smoke.yml`.

- It runs only on pull requests that touch the integration files, or by manual workflow dispatch. There is no cron schedule and no real-data sync.
- It installs the pinned PyAirbyte release and reads records from Airbyte's public `source-faker` connector.
- It prints stream names and record counts only; it does not print record payloads or use production credentials.
- The connected `Eco132485/openworks` repository is public. GitHub states that standard GitHub-hosted runner usage is free for public repositories. The workflow uses the standard `ubuntu-latest` runner, not a paid larger runner.

This is a bounded prototype check, not a hosted Airbyte Core service or a production data pipeline.

### Production batch-sync restrictions

- Do not add a cron schedule or real-data source/destination until the data source, destination, data classification, record limits, retry policy, and security boundary are specified and approved.
- Do not use production credentials in the smoke test.
- Do not upload connector outputs as build artifacts by default.
- A future production job must have explicit source/destination configuration, strict timeouts, concurrency limits, safe logging, and a verified $0 runtime.
- If the repository becomes private, re-check Actions billing before running hosted jobs; private repositories have included minutes and can be billed for overage.

## Future Airbyte Core host requirements

Airbyte's official quickstart recommends 4+ CPUs and at least 8 GB RAM. Its low-resource mode is intended for constrained environments and still requires a persistent Docker host; Connector Builder is unavailable in that mode. The service also needs persistent disk, outbound network access, reliable uptime, and protected UI/API access.

The host must be checked for:
- Persistent disk, capacity, backup/restore, and data retention.
- CPU and RAM adequate for the planned connectors and sync volume.
- Network egress and data-transfer charges.
- A fixed, reviewed Airbyte chart version.
- A genuinely $0 deployment or a separately approved cost ceiling with no unapproved overages.

### Manual install procedure (only after host approval)

1. Install and start Docker Engine using the host OS's official instructions.
2. Install the official `abctl` CLI using Airbyte's documentation.
3. Select and review a specific Airbyte chart version. Do not use an unpinned "latest" install.
4. Use low-resource mode only if the host meets Airbyte's published minimums:

   ```bash
   abctl local install --low-resource-mode --chart-version <APPROVED_CHART_VERSION>
   ```

5. Keep the UI bound to localhost or a private network until TLS, authentication, firewall rules, and backups are configured.
6. Record the selected chart version and host details in the deployment inventory.

Do not run `abctl local upgrade` automatically. Upgrades require an explicit, planned maintenance action.

## OpenWorks integration boundary

- OpenWorks browser code must never call Airbyte with an admin token.
- Any future full-Core integration must run server-side only and use a dedicated Airbyte service account/application token.
- Store credentials in the server's secret manager, never in Git, Vite client variables, browser storage, or public environment variables.
- Use the Airbyte API through an authenticated server-side adapter.
- Start with read-only health and connection listing. Require explicit approval before creating sources/destinations, starting recurring syncs, or moving personal/customer data.
- Restrict network access so only the OpenWorks backend can reach the Airbyte API.
- Add request timeouts, rate limits, audit logging, and redaction of secrets and sensitive sync payloads.

## Verification checklist

- [x] No paid host provisioned and no automatic upgrades enabled.
- [x] Airbyte Core deployment blocked while no persistent host is available.
- [x] PyAirbyte synthetic-source smoke test and no-secret workflow added.
- [ ] PyAirbyte synthetic-source smoke test passes in GitHub Actions.
- [ ] Persistent Docker host confirmed.
- [ ] Host CPU, RAM, disk, network, backups, and zero-cost status verified.
- [ ] Airbyte Core chart version explicitly pinned and recorded.
- [ ] Airbyte UI/API private and protected.
- [ ] Service account and API token created outside Git.
- [ ] OpenWorks server-side adapter implemented and tested.
- [ ] Read-only health check and connection listing pass.
- [ ] No automatic upgrades, paid services, or auto-reload enabled.

## Official references

- [Airbyte Core quickstart](https://docs.airbyte.com/platform/using-airbyte/getting-started/oss-quickstart)
- [Airbyte deployment guide](https://docs.airbyte.com/platform/deploying-airbyte)
- [abctl documentation](https://docs.airbyte.com/platform/deploying-airbyte/abctl)
- [PyAirbyte guidance](https://docs.airbyte.com/platform/understanding-airbyte/pyairbyte)
- [PyAirbyte package release history](https://pypi.org/project/airbyte/)
- [GitHub Actions billing and included usage](https://docs.github.com/en/actions/concepts/billing-and-usage)
