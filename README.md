# [Backstage](https://backstage.io)

This is your newly scaffolded Backstage App, Good Luck!

To start the app, run:

```sh
yarn install
yarn start
```

## Configuration

| Variable                                             | Used for                                                                                                                    |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `GITHUB_TOKEN`                                       | GitHub integration (catalog discovery, ADRs, scaffolder)                                                                    |
| `KEYCLOAK_METADATA_URL`                              | Keycloak realm discovery URL, e.g. `https://keycloak.i.learncloudnative.eu/realms/<realm>/.well-known/openid-configuration` |
| `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET`       | Confidential Keycloak client for Backstage                                                                                  |
| `AUTH_GITHUB_CLIENT_ID`, `AUTH_GITHUB_CLIENT_SECRET` | GitHub OAuth app, used by GitHub Insights to call the GitHub API as the signed-in user                                      |
| `NODE_EXTRA_CA_CERTS`                                | Path to the course CA (`ca.crt`), so the backend trusts the course Keycloak certificate                                     |

### Keycloak client

Crossplane creates the Keycloak client through the platform API `ServiceIdentity` from the golden-path lab 02 (needs its XRD, composition and the Keycloak provider config in the cluster):

```sh
kubectl apply -f deploy/keycloak/backstage-identity.yaml
kubectl wait serviceidentity/backstage -n backstage --for=condition=Ready --timeout=120s
source deploy/keycloak/env.sh   # exports KEYCLOAK_*, NODE_EXTRA_CA_CERTS
yarn start
```

This gives a confidential client `backstage` in the realm `beanscale`, with redirect URIs for `http://localhost:7007` and `https://backstage.i.learncloudnative.eu`, and its credentials in the Secret `backstage/backstage-credentials`.

- Sign-in uses the local part of the user's email as the catalog `User` name (`jdoe@example.com` signs in as `user:default/jdoe`), so the user must exist in the catalog

## Plugins

| Plugin          | Shows up                            | Entity annotation                                |
| --------------- | ----------------------------------- | ------------------------------------------------ |
| TechDocs        | "Docs" tab, `/docs`                 | `backstage.io/techdocs-ref: dir:.`               |
| API docs        | "APIs" page, API tabs on components | `providesApis` / `consumesApis` on the component |
| ADR             | "ADRs" tab, ADR search results      | `backstage.io/adr-location: docs/adrs`           |
| GitHub Insights | "Code Insights" tab and cards       | `github.com/project-slug: <org>/<repo>`          |

## CI

- `.github/workflows/build_container.yaml` builds the image on every pull request and pushes `ghcr.io/<owner>/<repo>:dev-<datetime>` on pushes to `main`
- `.github/workflows/release.yaml` runs release-please; merging its release PR builds and pushes `ghcr.io/<owner>/<repo>:<tag>` (amd64 + arm64) and attaches an SBOM to the GitHub release

Build the image locally with `docker build --target production -t backstage .`.

## Deploy to the golden-path cluster

`deploy/argocd/backstage.yaml` is an Argo CD Application that installs `deploy/backstage` (Kustomize): Backstage, its Postgres, the Keycloak client from `deploy/keycloak`, the course CA and an Ingress for `https://backstage.i.learncloudnative.eu`. It needs lab 02 in the cluster.

1. Set `repoURL` in `deploy/argocd/backstage.yaml`, and the image (`images` in `deploy/backstage/kustomization.yaml`) to a release built by CI
2. Create the GitHub Secret, which stays out of Git:

   ```sh
   kubectl create namespace backstage
   kubectl create secret generic backstage-github -n backstage \
     --from-literal=GITHUB_TOKEN=<personal access token> \
     --from-literal=AUTH_GITHUB_CLIENT_ID=<GitHub OAuth app client ID> \
     --from-literal=AUTH_GITHUB_CLIENT_SECRET=<GitHub OAuth app client secret>
   ```

3. Install the Application:

   ```sh
   kubectl apply -n argocd -f deploy/argocd/backstage.yaml
   ```

Cluster-specific settings (URLs, catalog location, Kubernetes plugin) are in `deploy/backstage/app-config.cluster.yaml`.
