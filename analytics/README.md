# VisualFD page visits

With Node 22.13+ and a Cloudflare account authorized for the project, run these commands from the repository root.

```sh
npx --yes wrangler@4.177.0 login --use-keyring --scopes account:read user:read workers:write workers_scripts:write d1:write
node analytics/manage.mjs report
```

The first row counts distinct IPs across all recorded days and total page loads. Daily, weekly and monthly totals use Beijing time. Each period deduplicates independently. Sources and regions use the first visit per IP each day, so a visitor can appear in multiple groups.

The page sends one request on first visibility per load. It skips automated browsers and users with Do Not Track or Global Privacy Control enabled. The request sends a source category without cookies or the referring URL. The Worker stores a stable keyed IP digest, day, first source category, country code and view count in D1. It has no public reporting route. Only grant D1 access to people who should see the data. Shared IPs merge visitors, changing IPs can count a visitor again, and a client can imitate a browser request.

## Deployment

Run `node --test analytics/visits.test.mjs` and then `node analytics/manage.mjs deploy`. The latter creates or reuses the project's `visualfd-page-visits` D1 database, deploys the same-named Worker and sets the endpoint in `docs/index.html`. Publish the updated page through GitHub Pages after verifying the Worker. An empty endpoint disables collection. Preserve the Worker secret `IP_KEY` across deployments to keep historical counts comparable.
