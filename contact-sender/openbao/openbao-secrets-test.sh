#!/bin/bash
# Checks docker-compose.openbao.yml and openbao/openbao-secrets.sh against a real, throwaway OpenBao: starts one in
# dev mode on a Docker network named like the server's (`openbao`), gives it an AppRole and a
# secret shaped like the server's, runs the secrets-init service, and checks the files it writes
# (names, owner, mode, contents). Then checks that a missing required field fails. CI runs it; it
# needs Docker. It never reaches the server's OpenBao.
set -euo pipefail

cd "$(dirname "$0")/.."
PROJECT=contact-sender-openbao-test
ROLE=contact-sender-init
SECRET=secret/contact-sender
POLICY_PATH=secret/data/contact-sender
OWNER=10001:10001
# field=value pairs written to the test secret, and file=value pairs expected afterwards
FIELDS=(brevo-api-key=test-brevo-key)
EXPECT=(BREVO_API_KEY=test-brevo-key)
ABSENT=()
# Settings the compose files need to parse (dummies; nothing else is started)
export CONTACT_SENDER_ENV=/dev/null

work=$(mktemp -d)
export CONTACT_SENDER_OPENBAO_LOGIN_DIR="$work/login"
compose() { docker compose -p "$PROJECT" -f docker-compose.yml -f docker-compose.openbao.yml "$@"; }
created_network=false
cleanup() {
  compose down -v > /dev/null 2>&1 || true
  docker rm -f openbao-test > /dev/null 2>&1 || true
  $created_network && docker network rm openbao > /dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT
fail() { echo "FAIL: $*" >&2; exit 1; }
ok() { echo "ok: $*"; }

if ! docker network inspect openbao > /dev/null 2>&1; then
  docker network create openbao > /dev/null
  created_network=true
fi
docker run -d --name openbao-test --network openbao --network-alias openbao \
  -e BAO_DEV_ROOT_TOKEN_ID=ci-root openbao/openbao:2.7.3 \
  server -dev -dev-listen-address=0.0.0.0:8200 > /dev/null
bao() { docker exec -i -e BAO_ADDR=http://127.0.0.1:8200 -e BAO_TOKEN=ci-root openbao-test bao "$@"; }
for _ in $(seq 30); do bao status > /dev/null 2>&1 && break; sleep 1; done
bao status > /dev/null || fail "the test OpenBao didn't start"

bao auth enable approle > /dev/null
printf 'path "%s" { capabilities = ["read"] }\n' "$POLICY_PATH" | bao policy write "$ROLE" - > /dev/null
bao write "auth/approle/role/$ROLE" token_policies="$ROLE" token_ttl=10m > /dev/null
mkdir -p "$work/login"
bao read -field=role_id "auth/approle/role/$ROLE/role-id" > "$work/login/$ROLE-role-id"
bao write -f -field=secret_id "auth/approle/role/$ROLE/secret-id" > "$work/login/$ROLE-secret-id"
bao kv put "$SECRET" "${FIELDS[@]}" > /dev/null

out=$(compose run --rm --no-deps -T secrets-init 2>&1) || fail "secrets-init failed: $out"
grep -q 'Wrote' <<< "$out" || fail "unexpected output: $out"
for pair in "${FIELDS[@]}"; do
  grep -qF -- "${pair#*=}" <<< "$out" && fail "a secret value was printed"
done
ok "secrets-init logs in and copies the secret"

listing=$(docker run --rm -v "${PROJECT}_openbao-secrets:/s:ro" alpine sh -c \
  'for f in /s/*; do printf "%s %s %s|" "$(basename "$f")" "$(stat -c "%u:%g %a" "$f")" "$(cat "$f")"; done')
for pair in "${EXPECT[@]}"; do
  file=${pair%%=*}
  value=${pair#*=}
  grep -qF -- "$file $OWNER 400 $value|" <<< "$listing" ||
    fail "$file isn't there with owner $OWNER, mode 400 and the right value"
done
for file in "${ABSENT[@]}"; do
  grep -qF -- "$file " <<< "$listing" && fail "$file shouldn't be there"
done
ok "each file has the right value, owner $OWNER and mode 400"

bao kv put "$SECRET" unrelated=x > /dev/null
if compose run --rm --no-deps -T secrets-init > "$work/out" 2>&1; then
  fail "secrets-init should fail when a required field is missing"
fi
grep -q 'has no value for' "$work/out" || fail "unexpected message: $(cat "$work/out")"
ok "a missing required field fails"

echo "All OpenBao secrets checks passed."
