# Deployment and rollback

No production deployment has been performed. DNS, TLS, Nginx, firewall rules and unrelated services remain untouched. Do not commit or push without approval.

## Build and verify

Use the Node version specified in `package.json` (20.18.0) and the existing pnpm lockfile. The validation environment used Node 24.22.3; a container build with the existing Node 20 image remains a pre-deployment check.

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm exec tsc --noEmit
pnpm build
```

The Next.js configuration still produces standalone output. For a local production preview, assemble the static assets with the standalone server:

```sh
cp -R public .next/standalone/public
mkdir -p .next/standalone/.next
cp -R .next/static .next/standalone/.next/static
PORT=3001 HOSTNAME=127.0.0.1 node .next/standalone/server.js
```

Open http://localhost:3001. The development command remains `pnpm dev` on port 3000.

## Existing Docker hosting

The existing multi-stage Dockerfile copies public and static assets into the runtime image. Build a versioned image, keep the prior image and service definition, then test the new image on an unused local port before considering a production switch:

```sh
docker build -t myportfolio:victorian-review .
docker run --name myportfolio-review --rm -p 127.0.0.1:3002:3000 myportfolio:victorian-review
```

Verify `/`, `/blog`, `/blog/self-hosted-data-platform`, `/sitemap.xml`, `/robots.txt`, `/icon.svg`, and `/opengraph-image` on the preview. Check mobile navigation, project disclosures and the laboratory controls. Confirm public URLs and canonical metadata still use the production domain.

A correctly named `.dockerignore` now excludes local credentials, build output, Git metadata, large tar archives and QA artifacts from the build context. The pre-existing file named `.dockerignore ` (with a trailing space) is preserved; Docker does not recognize that name.

After explicit deployment authorization, use the existing service's image replacement procedure with the validated versioned image. The repository contains no Compose service definition or live host service configuration, so no service name or production command is assumed here.

## Rollback

Before deployment, retain the previous image tag/digest, deployment configuration and any release directory. If post-deployment checks fail, restore the prior image reference or release directory using the existing deployment mechanism, and run the route checks again. There are no database migrations or data writes in this redesign. Keep both images until the new release is accepted.

For local rollback, retain a patch or copy of the redesign before selectively restoring the files listed in `IMPLEMENTATION.md`. Preserve the pre-existing uncommitted changes in `.gitignore`, generated content and agent instruction files. Avoid resetting the entire working tree.
