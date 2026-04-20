#!/bin/sh

export OP_CONTAINER_TYPE="${OP_CONTAINER_TYPE:-WORKER_AND_APP}"
export OP_PORT="${OP_PORT:-80}"
export OP_PM2_INSTANCES="${OP_PM2_INSTANCES:-1}"

echo "OP_CONTAINER_TYPE: $OP_CONTAINER_TYPE"
echo "OP_PORT: $OP_PORT"
echo "OP_PM2_INSTANCES: $OP_PM2_INSTANCES"

# Auto-generate worker token if not set and JWT secret is available
if [ -z "$OP_WORKER_TOKEN" ] && [ -n "$OP_JWT_SECRET" ]; then
    echo "Auto-generating OP_WORKER_TOKEN..."
    export OP_WORKER_TOKEN=$(node -e "
        const jwt = require('jsonwebtoken');
        const crypto = require('crypto');
        const token = jwt.sign(
            { id: crypto.randomUUID(), type: 'WORKER' },
            process.env.OP_JWT_SECRET,
            { expiresIn: '100y', keyid: '1', algorithm: 'HS256', issuer: 'openpieces' }
        );
        process.stdout.write(token);
    ")
fi

# Build PM2 ecosystem config
APPS=""

if [ "$OP_CONTAINER_TYPE" = "APP" ] || [ "$OP_CONTAINER_TYPE" = "WORKER_AND_APP" ]; then
    if [ "$OP_PM2_INSTANCES" -gt 1 ] 2>/dev/null; then
        APP_INSTANCES=$OP_PM2_INSTANCES
        APP_EXEC_MODE="cluster"
    else
        APP_INSTANCES=1
        APP_EXEC_MODE="fork"
    fi
    APPS="${APPS}
    {
        name: 'openpieces-app',
        script: 'packages/server/api/dist/src/bootstrap.js',
        node_args: '--enable-source-maps',
        instances: ${APP_INSTANCES},
        exec_mode: '${APP_EXEC_MODE}',
        env: { OP_CONTAINER_TYPE: 'APP' }
    },"
fi

if [ "$OP_CONTAINER_TYPE" = "WORKER" ] || [ "$OP_CONTAINER_TYPE" = "WORKER_AND_APP" ]; then
    APPS="${APPS}
    {
        name: 'openpieces-worker',
        script: 'packages/server/worker/dist/src/bootstrap.js',
        node_args: '--enable-source-maps',
        instances: 1,
        exec_mode: 'fork'
    },"
fi

cat > /tmp/ecosystem.config.js << ENDOFFILE
module.exports = {
    apps: [${APPS}
    ]
};
ENDOFFILE

echo "Starting OpenPieces with PM2 (${OP_CONTAINER_TYPE} mode)"
pm2-runtime start /tmp/ecosystem.config.js
