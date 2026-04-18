# Update Activepieces Docker Instances
echo "Updating Activepieces..."
git pull
docker compose -f docker/docker-compose.yml pull
docker compose -f docker/docker-compose.yml up -d --remove-orphans
echo "Successfully updated Activepieces."
