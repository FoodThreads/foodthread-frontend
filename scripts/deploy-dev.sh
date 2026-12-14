#!/usr/bin/env bash
set -Eeuo pipefail
: "${DOCKER_IMAGE:?Missing image repository}"
: "${IMAGE_DIGEST:?Missing image digest}"
[[ "$IMAGE_DIGEST" =~ ^sha256:[a-f0-9]{64}$ ]] || { echo 'Invalid digest'; exit 1; }
export KUBECONFIG="$HOME/.kube/foodthread-dev"
k=(kubectl --context foodthread --namespace foodthread-dev --request-timeout=20s)
port_forward_pid=''
cleanup() {
  if [[ -n "$port_forward_pid" ]]; then kill "$port_forward_pid" 2>/dev/null || true; wait "$port_forward_pid" 2>/dev/null || true; fi
  rm -rf "$check_dir"
}
diagnostics() {
  "${k[@]}" get deployment foodthread-frontend -o wide || true
  "${k[@]}" get pods -l app=foodthread-frontend -o wide || true
  "${k[@]}" describe deployment foodthread-frontend || true
  "${k[@]}" describe pods -l app=foodthread-frontend || true
  "${k[@]}" logs -l app=foodthread-frontend -c frontend --tail=80 --prefix=true || true
}
check_dir=$(mktemp -d)
trap cleanup EXIT
trap diagnostics ERR
"${k[@]}" get deployment foodthread-frontend
container=$("${k[@]}" get deployment foodthread-frontend -o jsonpath='{.spec.template.spec.containers[?(@.name=="frontend")].name}')
[[ "$container" == frontend ]]
# One atomic patch handles the existing local imagePullPolicy: Never too.
patch=$(python3 - <<'JSON'
import json, os
print(json.dumps({'spec': {'template': {'spec': {'containers': [{
    'name': 'frontend', 'image': os.environ['DOCKER_IMAGE'] + '@' + os.environ['IMAGE_DIGEST'],
    'imagePullPolicy': 'IfNotPresent'
}]}}}}))
JSON
)
"${k[@]}" patch deployment foodthread-frontend --type strategic -p "$patch"
"${k[@]}" rollout status deployment/foodthread-frontend --timeout=180s
"${k[@]}" port-forward --address 127.0.0.1 service/foodthread-frontend :8080 >"$check_dir/forward.log" 2>&1 &
port_forward_pid=$!
for ((i=0; i<30; i++)); do
  port=$(sed -n 's/.*127.0.0.1:\([0-9]*\) ->.*/\1/p' "$check_dir/forward.log" | head -n 1)
  [[ -n "$port" ]] && break
  kill -0 "$port_forward_pid"
  sleep 1
done
[[ -n "${port:-}" ]] || { cat "$check_dir/forward.log"; exit 1; }
curl --fail --silent --show-error --retry 5 --retry-all-errors --retry-delay 2 --max-time 15 "http://127.0.0.1:$port/healthz"
curl --fail --silent --show-error --retry 5 --retry-all-errors --retry-delay 2 --max-time 15 "http://127.0.0.1:$port/api/status" >"$check_dir/status.json"
python3 - "$check_dir/status.json" <<'JSON'
import json, sys
with open(sys.argv[1]) as response:
    data = json.load(response)
if not isinstance(data, dict) or data.get('fabric') != 'ready':
    raise SystemExit('Fabric no está listo: respuesta inesperada')
JSON
echo 'FoodThread DEV: frontend y Fabric disponibles.'
