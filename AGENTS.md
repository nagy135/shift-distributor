- we will use English as the primary language for this project for all variables, functions, and comments but all the labels in frontend will be in German.
- Run project commands in the flake development environment: `nix develop --command npm <command>` (or enter `nix develop` first).

## Production deployment

- Runtime: Hetzner (`ssh root@91.99.204.136`, hostname `hetzner`), checkout `/home/infiniter/services/shift-distributor`, branch `main`, direct GitHub `origin` at `git@github.com:nagy135/shift-distributor.git`. Publish from the Mac to `origin/main`; no Git relay is used. Run remote Git as checkout owner `infiniter` with `runuser -u infiniter -- git ...`.
- Inspect local and remote status, branch, remotes and revisions first. Preserve untracked `fan-out/` locally and the runtime's untracked `docker-compose.yml`; deploy explicitly with `docker-compose.prod.yml`. Preserve `.env` and `data/`.
- Required checks: `nix develop --command npm run check`. If unrelated untracked `fan-out/` scratch scripts fail lint, use `nix develop --command npm run lint -- --ignore-pattern 'fan-out/**'`, then run `typecheck`, `test` and `build` through the same flake environment.
- On Hetzner, from the checkout, pull with `runuser -u infiniter -- git pull --ff-only origin main` and verify `git rev-parse HEAD` as that user equals the published commit. Check `docker exec shift-distributor sh -c 'test -w /app/data && test -w /app/data/sqlite.db'`; the container runs as UID 1000.
- Resolve the installed backup command with `backup_command=$(awk '/^[^#].* infiniter .*shift-distributor-backup\/bin\/shift-distributor-backup/ {print $7}' /etc/crontab)`, require it to be nonempty, and run `runuser -u infiniter -- "$backup_command"`. This performs an online SQLite backup and integrity/foreign-key checks, writing a private timestamped snapshot under `data/backups/`.
- Retain the running image: `docker tag "$(docker inspect shift-distributor --format '{{.Image}}')" "shift-distributor:rollback-<old-sha>-<timestamp>"`. Build on Hetzner with `docker compose -f docker-compose.prod.yml build`. The Dockerfile installs locked dependencies and builds the standalone Next.js app.
- Test migrations against a disposable copy of the fresh backup in `data/backups/`: `docker run --rm --user 1000:100 --volume "$PWD/data:/app/data:rw" --env DATABASE_PATH=/app/data/backups/<test-copy>.db --entrypoint node shift-distributor-shift-distributor scripts/migrate.cjs`. Remove only that disposable test copy and its SQLite sidecars after success.
- Stop writes with `docker compose -f docker-compose.prod.yml stop shift-distributor`, take another backup using the same command, then run `docker compose -f docker-compose.prod.yml up -d`. Startup runs committed migrations before `node server.js`; do not run `db:push` in production. Inspect any failure before retrying. A schema rollback requires restoring the matching database backup together with the retained image.
- Verify `docker compose -f docker-compose.prod.yml ps`, `docker logs --tail 50 shift-distributor`, and that the container image ID equals the newly built image ID. Check HTTP 200 at `http://127.0.0.1:3069/login` and `https://shift.infiniter.tech/login`; verify changed JavaScript from the new image is served publicly. Compose service and container are both `shift-distributor`, port mapping is `3069:3000`.
- Local development uses `npm run dev`, which explicitly invokes the flake's Node 24 to avoid Homebrew-first zsh PATH overrides. This script requires Nix only for development; Docker builds use `npm run build` and production starts through the existing migration/server command without Nix.
- For artifact verification, locate JavaScript containing the changed UI in the container's `.next/static/chunks`, hash it, and compare with the same `/_next/static/chunks/<file>` fetched through `https://shift.infiniter.tech`. For navigation branding, search for `Main-Kinzig-Kliniken`; for the statistics toggle, search for `calendar-statistics` and verify its visible `Statistik` label. Compare `/app/public/branding/main-kinzig-kliniken.svg` with the public `/branding/main-kinzig-kliniken.svg` too. Verify the running container image ID equals `docker image inspect shift-distributor-shift-distributor --format '{{.Id}}'`.
- If deployment documentation is finalized afterward, commit and push it, then fast-forward the runtime checkout too. Documentation-only changes do not require rebuilding the running artifact.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
