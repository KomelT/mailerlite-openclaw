#!/bin/sh
set -eu
compose() { docker compose -p "mailerlite-$$" -f test/integration/compose.yaml "$@"; }
docker compose version
stage=$(mktemp -d .integration-XXXXXX)
cleanup() {
  rm -rf "$stage"
  compose down -v --remove-orphans
}
trap cleanup EXIT
trap 'exit 1' INT TERM
if [ -z "${ML_IMAGE:-}" ] && ! docker image inspect mailerlite-test:2026.12.20 >/dev/null 2>&1; then
  docker build -t mailerlite-test:2026.12.20 test/integration
fi
npm pack --offline --silent --pack-destination "$stage"
compose create --pull never
id=$(compose ps -aq gateway)
for file in model.cjs provider.cjs probe.sh; do
  docker cp "test/integration/$file" "$id:/tmp/$file"
done
docker cp "$stage"/*.tgz "$id:/tmp/candidate.tgz"
timeout 240 docker start -a "$id"
test "$(docker inspect -f '{{.State.ExitCode}}' "$id")" = 0
