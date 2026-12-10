# Airbyte Core — OpenWorks self-hosted integration

## Status

Prepared, not deployed. OpenWorks currently runs on Vercel; Airbyte Core is a persistent Docker/Kubernetes service and must run on a separate host. Do not deploy Airbyte into Vercel Functions or the OpenWorks browser bundle.

## Cost and change controls

- Use **Airbyte Core** only (self-managed open-source edition).
- Do not create an Airbyte Cloud workspace or subscription.
- Do not provision paid infrastructure, add a payment method, purchase credits, or enable automatic reloads.
- Do not enable automatic upgrades. Pin the Airbyte chart version for every install and upgrade.
- Do not run `abctl local upgrade` automatically. Upgrades require an explicit, planned maintenance action.
- Keep the Airbyte service private. Do not expose its UI or API directly to the public internet without HTTPS, authentication, and network restrictions.
- Treat syncs as potentially costly to the host (CPU, memory, disk, bandwidth), even when the software license is free.

## Host requirements

Airbyte's official quickstart recommends 4+ CPUs and at least 8 GB RAM. It supports a low-resource mode at 2 CPUs and 8 GB RAM, with the Connector Builder unavailable in that mode. The host must have persistent disk, Docker Engine, outbound internet access, and reliable uptime.

The current OpenWorks Vercel project is not a Docker host. A short-lived notebook/cloud development session is also not a suitable persistent production host. Do not deploy until a persistent Docker host is available and its costs are confirmed to be zero or explicitly approved.

## Install procedure (manual, on the chosen host)

1. Install and start Docker Engine using the host OS's official instructions.
2. Install the official `abctl` CLI using Airbyte's documentation.
3. Select and review a specific Airbyte chart version. Do not use an unpinned "latest" install.
4. Install in low-resource mode only if the host has at least 2 CPUs and 8 GB RAM:

   ```bash
   abctl local install --low-resource-mode --chart-version <APPROVED_CHART_VERSION>
   ```

5. Keep the UI bound to localhost or a private network until TLS, authentication, firewall rules, and backups are configured.
6. Record the selected chart version and host details in the deployment inventory.

Airbyte install may download container images and consume substantial disk and bandwidth. Review available storage and data-transfer limits before proceeding.

## OpenWorks integration boundary

- OpenWorks browser code must never call Airbyte with an admin token.
- Any future integration must run server-side only and use a dedicated Airbyte service account/application token.
- Store credentials in the server's secret manager, never in Git, Vite client variables, browser storage, or public environment variables.
- Use the Airbyte API to list workspaces/connections and trigger or inspect sync jobs only through an authenticated server-side adapter.
- Start with read-only health and connection listing. Require explicit approval before creating sources/destinations, starting recurring syncs, or moving personal/customer data.
- Use a network allowlist so only the OpenWorks backend can reach the Airbyte API.
- Add request timeouts, rate limits, audit logging, and redaction of secrets and sensitive sync payloads.

## Verification checklist

- [ ] Persistent Docker host confirmed.
- [ ] Host CPU, RAM, disk, network, and zero-cost status verified.
- [ ] Airbyte Core chart version explicitly pinned and recorded.
- [ ] Airbyte UI/API private and protected.
- [ ] Backups and restore procedure tested.
- [ ] Service account and API token created outside Git.
- [ ] OpenWorks server-side adapter implemented and tested.
- [ ] Read-only health check and connection listing pass.
- [ ] No automatic upgrades, paid services, or auto-reload enabled.

## Official references

- [Airbyte Core quickstart](https://docs.airbyte.com/platform/using-airbyte/getting-started/oss-quickstart)
- [Airbyte deployment guide](https://docs.airbyte.com/platform/deploying-airbyte)
- [abctl documentation](https://docs.airbyte.com/platform/deploying-airbyte/abctl)
- [Airbyte API access tokens](https://docs.airbyte.com/platform/using-airbyte/configuring-api-access)
