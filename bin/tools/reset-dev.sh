rm -rf ~/.openpieces
rm -rf node_modules/
docker compose -f docker/docker-compose.dev.yml down -v
docker compose -f docker/devcontainer/docker-compose.yml down -v 2>/dev/null || true

echo "Deleted openpieces dev dockers and volumes."
