rm -rf ~/.activepieces
rm -rf node_modules/
docker compose -f docker/docker-compose.dev.yml down -v
docker compose -f docker/devcontainer/docker-compose.yml down -v 2>/dev/null || true

echo "Deleted activepieces dev dockers and volumes."
