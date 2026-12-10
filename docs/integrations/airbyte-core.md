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

### Permitted prototype execution

- Prefer a short-lived development session or a manually initiated, time-limited CI job.
- Do not schedule recurring workflows until the repository's included Actions quota and billing spend limit have been verified. GitHub Free private repositories have a monthly included minutes quota; usage beyond the included amount can be billed.
- Keep any future job manually triggered, with a strict timeout and concurrency limit.
- Start with the public `source-faker` connector and synthetic records only. Do not connect real customer data or production credentials during the smoke test.
- Do not upload connector outputs as build artifacts by default; do not print record payloads or secrets to logs.
- A production batch job requires a named source, destination, data classification, record limits, retry policy, and an approved destination API. Those are not configured by this preparation change.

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
- [ ] PyAirbyte synthetic-source smoke test executed in an approved, quota-safe runtime.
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
