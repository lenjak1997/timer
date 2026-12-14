# Timer

A stopwatch and interval timer (Angular, `timerclient/`) with a History page for saved interval sessions (React, `historyclient/`). A Spring Boot backend stores the sessions in a JSON file and serves both apps from one jar.

```sh
./mvnw spring-boot:run     # http://localhost:8080
./mvnw verify              # backend, Angular and React tests
```

More detail in [the interval session spec](docs/interval-sessions-spec.md) and the READMEs in `timerclient/` and `historyclient/`.

## How deployment works

The app runs on OpenShift Local (crc) on a Mac. GitHub can't reach that cluster, so the cluster **pulls** changes from GitHub instead of GitHub pushing to it. Git decides what runs: whatever image `deploy/deployment.yaml` on `main` names is the one that runs.

```
 pull request              merge to main                           OpenShift Local (crc)
 ────────────              ─────────────                           ─────────────────────
 GitHub Actions            GitHub Actions                          Argo CD checks main
 "test" job                "image" job: build, push to ghcr.io     every ~3 minutes and
 ./mvnw -B verify   ──►    "release" job: write the new tag   ──►  applies deploy/ to
                           into deploy/, commit as a bot           the "timer" project
```

1. **Pull request:** `.github/workflows/ci.yml` runs `./mvnw -B verify`.
2. **Merge to `main`:** the same tests run, then the `image` job builds the `Dockerfile` on an ARM runner (crc on Apple Silicon needs arm64) and pushes `ghcr.io/lenjak1997/timer:<commit sha>`.
3. The `release` job writes that tag into `deploy/deployment.yaml` and commits it as `github-actions[bot]`. That commit doesn't start CI again, because pushes made with `GITHUB_TOKEN` never do.
4. **Argo CD** (OpenShift GitOps), set up by `argocd/timer.yaml`, notices the change and applies `deploy/`. It does this automatically, deletes what was removed from git (`prune`), and puts back anything changed by hand in the cluster (`selfHeal`).
5. The new pod starts on the same disk (`deploy/pvc.yaml`, mounted at `/app/data`), so saved sessions survive every deploy.

If the laptop or crc was off, Argo CD catches up after `crc start`.

### Files

| Path | What it is |
|---|---|
| `Dockerfile` | Multi-stage build: JDK stage runs Maven, JRE stage runs the jar |
| `.github/workflows/ci.yml` | `test` → `image` → `release` |
| `deploy/` | Deployment, Service, Route and PVC. Argo CD applies this folder |
| `argocd/timer.yaml` | The Argo CD Application. Applied once by hand: `oc apply -f argocd/timer.yaml` |

### When CI doesn't run

Pushes to `main` that only change `deploy/`, `argocd/` or `.md` files don't start CI (`paths-ignore`). They need no new image, and a new image would undo a rollback. Pull requests always run the tests.

### Rolling back

1. **Fast (~3 min, no build):** find the last good tag with `git log --format='%h %an %s' -- deploy/deployment.yaml`, put it in `deploy/deployment.yaml`, then commit and push to `main`. This is temporary: the next merge builds `main` again.
2. **Then fix `main`:** `git revert -m 1 <merge commit>` in a new PR. CI builds and deploys the reverted code.

Don't change the cluster by hand (`oc set image`, `oc edit`). Argo CD changes it back within seconds.

### Checking it

```sh
eval $(crc oc-env)
oc get applications -n openshift-gitops                 # Synced / Healthy?
oc get deploy timer -n timer -o jsonpath='{..image}'    # which image runs
oc logs deploy/timer -n timer
```

- App: https://timer-timer.apps-crc.testing
- Argo CD: https://openshift-gitops-server-openshift-gitops.apps-crc.testing
