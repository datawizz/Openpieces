rm -rf ~/.openpieces
docker compose -f docker/docker-compose.yml down
docker volume rm openpieces_redis_data
docker volume rm openpieces_postgres_data
echo "Deleted openpieces dockers and volumes."
