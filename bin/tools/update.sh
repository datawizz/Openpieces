# Update OpenPieces Docker Instances
echo "Updating OpenPieces..."
git pull
docker compose -f docker/docker-compose.yml pull
docker compose -f docker/docker-compose.yml up -d --remove-orphans
echo "Successfully updated OpenPieces."
