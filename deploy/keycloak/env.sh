#!/usr/bin/env bash
# Exports the Keycloak settings for a local `yarn start`, read from the cluster.
# Usage (from the repo root): source deploy/keycloak/env.sh
#
# Needs: deploy/keycloak/backstage-identity.yaml applied and Ready
#   kubectl wait serviceidentity/backstage -n backstage --for=condition=Ready --timeout=120s

KEYCLOAK_CA_FILE="${KEYCLOAK_CA_FILE:-$HOME/.lcn-ca.crt}"

# Keycloak's certificate comes from the course CA; Node has to trust it
kubectl get secret root-secret -n cert-manager -o jsonpath='{.data.ca\.crt}' | base64 -d > "$KEYCLOAK_CA_FILE"
export NODE_EXTRA_CA_CERTS="$KEYCLOAK_CA_FILE"

export KEYCLOAK_METADATA_URL="https://keycloak.i.learncloudnative.eu/realms/beanscale/.well-known/openid-configuration"
KEYCLOAK_CLIENT_ID="$(kubectl get secret backstage-credentials -n backstage -o jsonpath='{.data.clientID}' | base64 -d)"
KEYCLOAK_CLIENT_SECRET="$(kubectl get secret backstage-credentials -n backstage -o jsonpath='{.data.clientSecret}' | base64 -d)"
export KEYCLOAK_CLIENT_ID KEYCLOAK_CLIENT_SECRET

echo "Keycloak client: ${KEYCLOAK_CLIENT_ID:-<missing, is the ServiceIdentity Ready?>}"
