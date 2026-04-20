import { MigrationInterface, QueryRunner } from 'typeorm'

export class InitialSchema1700000000000 implements MigrationInterface {
    name = 'InitialSchema1700000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Extensions
        await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "vector"')

        // Collation for natural version sorting (used by piece_metadata)
        await queryRunner.query('CREATE COLLATION IF NOT EXISTS "en_natural" (provider = \'icu\', locale = \'en-u-kn-true\')')

        // 1. user_identity
        await queryRunner.query(`
            CREATE TABLE "user_identity" (
                "id"           varchar(21)  NOT NULL,
                "created"      timestamp with time zone NOT NULL DEFAULT now(),
                "updated"      timestamp with time zone NOT NULL DEFAULT now(),
                "email"        varchar      NOT NULL,
                "password"     varchar,
                "trackEvents"  boolean,
                "newsLetter"   boolean,
                "verified"     boolean      NOT NULL DEFAULT false,
                "firstName"    varchar      NOT NULL,
                "lastName"     varchar      NOT NULL,
                "tokenVersion" varchar,
                "provider"     varchar      NOT NULL,
                "imageUrl"     varchar,
                CONSTRAINT "pk_user_identity" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_user_identity_email" ON "user_identity" ("email")
        `)

        // 2. flag
        await queryRunner.query(`
            CREATE TABLE "flag" (
                "id"      varchar(21) NOT NULL,
                "created" timestamp with time zone NOT NULL DEFAULT now(),
                "updated" timestamp with time zone NOT NULL DEFAULT now(),
                "value"   jsonb,
                CONSTRAINT "pk_flag" PRIMARY KEY ("id")
            )
        `)

        // 3. platform (ownerId FK added after user table)
        await queryRunner.query(`
            CREATE TABLE "platform" (
                "id"               varchar(21)  NOT NULL,
                "created"          timestamp with time zone NOT NULL DEFAULT now(),
                "updated"          timestamp with time zone NOT NULL DEFAULT now(),
                "ownerId"          varchar(21)  NOT NULL,
                "name"             varchar      NOT NULL,
                "primaryColor"     varchar      NOT NULL,
                "logoIconUrl"      varchar      NOT NULL,
                "fullLogoUrl"      varchar      NOT NULL,
                "favIconUrl"       varchar      NOT NULL,
                "emailAuthEnabled" boolean      NOT NULL,
                CONSTRAINT "pk_platform" PRIMARY KEY ("id")
            )
        `)

        // 4. user
        await queryRunner.query(`
            CREATE TABLE "user" (
                "id"             varchar(21) NOT NULL,
                "created"        timestamp with time zone NOT NULL DEFAULT now(),
                "updated"        timestamp with time zone NOT NULL DEFAULT now(),
                "status"         varchar,
                "platformRole"   varchar     NOT NULL,
                "identityId"     varchar     NOT NULL,
                "externalId"     varchar,
                "platformId"     varchar,
                "lastActiveDate" timestamp with time zone,
                CONSTRAINT "pk_user" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_user_platform_id_email"
                ON "user" ("platformId", "identityId")
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_user_platform_id_external_id"
                ON "user" ("platformId", "externalId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_user_identity_id" ON "user" ("identityId")
        `)
        await queryRunner.query(`
            ALTER TABLE "user"
                ADD CONSTRAINT "fk_user_identity_id"
                    FOREIGN KEY ("identityId")
                    REFERENCES "user_identity" ("id")
                    ON DELETE RESTRICT ON UPDATE RESTRICT
        `)

        // 5. platform -> user FK (added after user exists)
        await queryRunner.query(`
            ALTER TABLE "platform"
                ADD CONSTRAINT "fk_platform_user"
                    FOREIGN KEY ("ownerId")
                    REFERENCES "user" ("id")
                    ON DELETE RESTRICT ON UPDATE RESTRICT
        `)

        // 6. project_role
        await queryRunner.query(`
            CREATE TABLE "project_role" (
                "id"          varchar(21) NOT NULL,
                "created"     timestamp with time zone NOT NULL DEFAULT now(),
                "updated"     timestamp with time zone NOT NULL DEFAULT now(),
                "name"        varchar     NOT NULL,
                "permissions" varchar[]   NOT NULL,
                "platformId"  varchar,
                "type"        varchar     NOT NULL,
                CONSTRAINT "pk_project_role" PRIMARY KEY ("id")
            )
        `)

        // 7. concurrency_pool
        await queryRunner.query(`
            CREATE TABLE "concurrency_pool" (
                "id"                 varchar(21) NOT NULL,
                "created"            timestamp with time zone NOT NULL DEFAULT now(),
                "updated"            timestamp with time zone NOT NULL DEFAULT now(),
                "platformId"         varchar(21),
                "key"                varchar,
                "maxConcurrentJobs"  integer,
                CONSTRAINT "pk_concurrency_pool" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_concurrency_pool_platform_key"
                ON "concurrency_pool" ("platformId", "key")
        `)
        await queryRunner.query(`
            ALTER TABLE "concurrency_pool"
                ADD CONSTRAINT "fk_concurrency_pool_platform_id"
                    FOREIGN KEY ("platformId")
                    REFERENCES "platform" ("id")
                    ON DELETE CASCADE ON UPDATE RESTRICT
        `)

        // 8. project
        await queryRunner.query(`
            CREATE TABLE "project" (
                "id"                  varchar(21) NOT NULL,
                "created"             timestamp with time zone NOT NULL DEFAULT now(),
                "updated"             timestamp with time zone NOT NULL DEFAULT now(),
                "deleted"             timestamp with time zone,
                "ownerId"             varchar(21),
                "displayName"         varchar,
                "type"                varchar     NOT NULL,
                "platformId"          varchar(21),
                "externalId"          varchar,
                "maxConcurrentJobs"   integer,
                "icon"                jsonb       NOT NULL,
                "releasesEnabled"     boolean     NOT NULL DEFAULT false,
                "metadata"            jsonb,
                "poolId"              varchar(21),
                CONSTRAINT "pk_project" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_project_owner_id" ON "project" ("ownerId")
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_project_platform_id_external_id"
                ON "project" ("platformId", "externalId")
                WHERE "deleted" IS NULL
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_project_platform_id" ON "project" ("platformId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_project_pool_id" ON "project" ("poolId")
        `)
        await queryRunner.query(`
            ALTER TABLE "project"
                ADD CONSTRAINT "fk_project_owner_id"
                    FOREIGN KEY ("ownerId")
                    REFERENCES "user" ("id")
                    ON DELETE RESTRICT ON UPDATE RESTRICT
        `)
        await queryRunner.query(`
            ALTER TABLE "project"
                ADD CONSTRAINT "fk_project_platform_id"
                    FOREIGN KEY ("platformId")
                    REFERENCES "platform" ("id")
                    ON DELETE RESTRICT ON UPDATE RESTRICT
        `)
        await queryRunner.query(`
            ALTER TABLE "project"
                ADD CONSTRAINT "fk_project_pool_id"
                    FOREIGN KEY ("poolId")
                    REFERENCES "concurrency_pool" ("id")
                    ON DELETE SET NULL
        `)

        // 9. file
        await queryRunner.query(`
            CREATE TABLE "file" (
                "id"          varchar(21) NOT NULL,
                "created"     timestamp with time zone NOT NULL DEFAULT now(),
                "updated"     timestamp with time zone NOT NULL DEFAULT now(),
                "projectId"   varchar(21),
                "platformId"  varchar(21),
                "data"        bytea,
                "location"    varchar     NOT NULL,
                "fileName"    varchar,
                "size"        integer,
                "metadata"    jsonb,
                "s3Key"       varchar,
                "type"        varchar     NOT NULL DEFAULT 'UNKNOWN',
                "compression" varchar     NOT NULL DEFAULT 'NONE',
                CONSTRAINT "pk_file" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_file_project_id" ON "file" ("projectId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_file_type_created_desc" ON "file" ("type", "created")
        `)
        await queryRunner.query(`
            ALTER TABLE "file"
                ADD CONSTRAINT "fk_file_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)

        // 10. folder
        await queryRunner.query(`
            CREATE TABLE "folder" (
                "id"           varchar(21) NOT NULL,
                "created"      timestamp with time zone NOT NULL DEFAULT now(),
                "updated"      timestamp with time zone NOT NULL DEFAULT now(),
                "displayName"  varchar,
                "projectId"    varchar(21),
                "displayOrder" integer DEFAULT 0,
                CONSTRAINT "pk_folder" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_folder_project_id_display_name"
                ON "folder" ("projectId", "displayName")
        `)
        await queryRunner.query(`
            ALTER TABLE "folder"
                ADD CONSTRAINT "fk_folder_project"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)

        // 11. store-entry (hyphenated table name)
        await queryRunner.query(`
            CREATE TABLE "store-entry" (
                "id"        varchar(21)  NOT NULL,
                "created"   timestamp with time zone NOT NULL DEFAULT now(),
                "updated"   timestamp with time zone NOT NULL DEFAULT now(),
                "key"       varchar(128),
                "projectId" varchar(21),
                "value"     jsonb,
                CONSTRAINT "pk_store_entry" PRIMARY KEY ("id"),
                CONSTRAINT "uq_store_entry_project_key" UNIQUE ("projectId", "key")
            )
        `)

        // 12. flow (publishedVersionId FK added after flow_version)
        await queryRunner.query(`
            CREATE TABLE "flow" (
                "id"               varchar(21) NOT NULL,
                "created"          timestamp with time zone NOT NULL DEFAULT now(),
                "updated"          timestamp with time zone NOT NULL DEFAULT now(),
                "projectId"        varchar(21) NOT NULL,
                "folderId"         varchar(21),
                "status"           varchar     NOT NULL DEFAULT 'DISABLED',
                "externalId"       varchar     NOT NULL,
                "publishedVersionId" varchar(21) UNIQUE,
                "metadata"         jsonb,
                "operationStatus"  varchar     NOT NULL DEFAULT 'NONE',
                "timeSavedPerRun"  integer,
                "ownerId"          varchar,
                "templateId"       varchar,
                CONSTRAINT "pk_flow" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_flow_project_id" ON "flow" ("projectId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_flow_owner_id" ON "flow" ("ownerId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_flow_folder_id" ON "flow" ("folderId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_flow_project_id_status" ON "flow" ("projectId", "status")
        `)
        await queryRunner.query(`
            ALTER TABLE "flow"
                ADD CONSTRAINT "fk_flow_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "flow"
                ADD CONSTRAINT "fk_flow_folder_id"
                    FOREIGN KEY ("folderId")
                    REFERENCES "folder" ("id")
                    ON DELETE SET NULL
        `)
        await queryRunner.query(`
            ALTER TABLE "flow"
                ADD CONSTRAINT "fk_flow_owner_id"
                    FOREIGN KEY ("ownerId")
                    REFERENCES "user" ("id")
                    ON DELETE SET NULL
        `)

        // 13. flow_version
        await queryRunner.query(`
            CREATE TABLE "flow_version" (
                "id"              varchar(21) NOT NULL,
                "created"         timestamp with time zone NOT NULL DEFAULT now(),
                "updated"         timestamp with time zone NOT NULL DEFAULT now(),
                "flowId"          varchar(21),
                "displayName"     varchar,
                "schemaVersion"   varchar,
                "trigger"         jsonb,
                "connectionIds"   varchar[]   NOT NULL,
                "agentIds"        varchar[]   NOT NULL,
                "updatedBy"       varchar,
                "valid"           boolean,
                "state"           varchar,
                "backupFiles"     jsonb,
                "notes"           jsonb       NOT NULL,
                CONSTRAINT "pk_flow_version" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_flow_version_flow_id_created_desc"
                ON "flow_version" ("flowId", "created")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_flow_version_schema_version"
                ON "flow_version" ("schemaVersion")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_flow_version_updated_by"
                ON "flow_version" ("updatedBy")
        `)
        await queryRunner.query(`
            ALTER TABLE "flow_version"
                ADD CONSTRAINT "fk_flow_version_flow"
                    FOREIGN KEY ("flowId")
                    REFERENCES "flow" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "flow_version"
                ADD CONSTRAINT "fk_updated_by_user_flow"
                    FOREIGN KEY ("updatedBy")
                    REFERENCES "user" ("id")
                    ON DELETE SET NULL
        `)

        // 14. flow.publishedVersionId FK (now that flow_version exists)
        await queryRunner.query(`
            ALTER TABLE "flow"
                ADD CONSTRAINT "fk_flow_published_version"
                    FOREIGN KEY ("publishedVersionId")
                    REFERENCES "flow_version" ("id")
                    ON DELETE RESTRICT
        `)

        // 15. flow_run
        await queryRunner.query(`
            CREATE TABLE "flow_run" (
                "id"                  varchar(21) NOT NULL,
                "created"             timestamp with time zone NOT NULL DEFAULT now(),
                "updated"             timestamp with time zone NOT NULL DEFAULT now(),
                "projectId"           varchar(21),
                "flowId"              varchar(21),
                "flowVersionId"       varchar(21),
                "environment"         varchar,
                "logsFileId"          varchar(21),
                "parentRunId"         varchar(21),
                "failParentOnFailure" boolean     NOT NULL DEFAULT true,
                "status"              varchar,
                "tags"                varchar[],
                "startTime"           timestamp with time zone,
                "triggeredBy"         varchar,
                "finishTime"          timestamp with time zone,
                "failedStep"          jsonb,
                "archivedAt"          varchar,
                "stepNameToTest"      varchar,
                "stepsCount"          integer     NOT NULL DEFAULT 0,
                "pauseMetadata"       jsonb,
                CONSTRAINT "pk_flow_run" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_project_id_environment_flow_id_status_created_archived_"
                ON "flow_run" ("projectId", "environment", "flowId", "status", "created", "archivedAt")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_project_id_environment_status_created_archived_at"
                ON "flow_run" ("projectId", "environment", "status", "created", "archivedAt")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_project_id_environment_created_archived_at"
                ON "flow_run" ("projectId", "environment", "created", "archivedAt")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_project_id_environment_flow_id_created_archived_at"
                ON "flow_run" ("projectId", "environment", "flowId", "created", "archivedAt")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_flow_id" ON "flow_run" ("flowId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_logs_file_id" ON "flow_run" ("logsFileId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_parent_run_id" ON "flow_run" ("parentRunId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_flow_version_id" ON "flow_run" ("flowVersionId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_run_triggered_by" ON "flow_run" ("triggeredBy")
        `)
        await queryRunner.query(`
            ALTER TABLE "flow_run"
                ADD CONSTRAINT "fk_flow_run_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "flow_run"
                ADD CONSTRAINT "fk_flow_run_flow_id"
                    FOREIGN KEY ("flowId")
                    REFERENCES "flow" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "flow_run"
                ADD CONSTRAINT "fk_flow_run_flow_version_id"
                    FOREIGN KEY ("flowVersionId")
                    REFERENCES "flow_version" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "flow_run"
                ADD CONSTRAINT "fk_flow_run_logs_file_id"
                    FOREIGN KEY ("logsFileId")
                    REFERENCES "file" ("id")
                    ON DELETE SET NULL
        `)
        await queryRunner.query(`
            ALTER TABLE "flow_run"
                ADD CONSTRAINT "fk_flow_run_triggered_by_user_id"
                    FOREIGN KEY ("triggeredBy")
                    REFERENCES "user" ("id")
                    ON DELETE SET NULL
        `)

        // 16. waitpoint
        await queryRunner.query(`
            CREATE TABLE "waitpoint" (
                "id"               varchar(21) NOT NULL,
                "created"          timestamp with time zone NOT NULL DEFAULT now(),
                "updated"          timestamp with time zone NOT NULL DEFAULT now(),
                "flowRunId"        varchar(21) NOT NULL,
                "projectId"        varchar(21) NOT NULL,
                "type"             varchar     NOT NULL,
                "status"           varchar     NOT NULL,
                "resumeDateTime"   timestamp with time zone,
                "responseToSend"   jsonb,
                "workerHandlerId"  varchar,
                "httpRequestId"    varchar,
                "version"          varchar     NOT NULL DEFAULT 'V0',
                "stepName"         varchar     NOT NULL DEFAULT '',
                "resumePayload"    jsonb,
                CONSTRAINT "pk_waitpoint" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_waitpoint_flow_run_id_step_name"
                ON "waitpoint" ("flowRunId", "stepName")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_waitpoint_project_id" ON "waitpoint" ("projectId")
        `)
        await queryRunner.query(`
            ALTER TABLE "waitpoint"
                ADD CONSTRAINT "fk_waitpoint_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)

        // 17. trigger_event
        await queryRunner.query(`
            CREATE TABLE "trigger_event" (
                "id"         varchar(21) NOT NULL,
                "created"    timestamp with time zone NOT NULL DEFAULT now(),
                "updated"    timestamp with time zone NOT NULL DEFAULT now(),
                "flowId"     varchar(21),
                "projectId"  varchar(21),
                "sourceName" varchar,
                "fileId"     varchar,
                CONSTRAINT "pk_trigger_event" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_trigger_event_project_id_flow_id"
                ON "trigger_event" ("projectId", "flowId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_trigger_event_flow_id" ON "trigger_event" ("flowId")
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_trigger_event_file_id"
                ON "trigger_event" ("fileId")
        `)
        await queryRunner.query(`
            ALTER TABLE "trigger_event"
                ADD CONSTRAINT "fk_trigger_event_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "trigger_event"
                ADD CONSTRAINT "fk_trigger_event_flow_id"
                    FOREIGN KEY ("flowId")
                    REFERENCES "flow" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "trigger_event"
                ADD CONSTRAINT "fk_trigger_event_file_id"
                    FOREIGN KEY ("fileId")
                    REFERENCES "file" ("id")
                    ON DELETE CASCADE
        `)

        // 18. trigger_source
        await queryRunner.query(`
            CREATE TABLE "trigger_source" (
                "id"             varchar(21) NOT NULL,
                "created"        timestamp with time zone NOT NULL DEFAULT now(),
                "updated"        timestamp with time zone NOT NULL DEFAULT now(),
                "deleted"        timestamp with time zone,
                "flowId"         varchar     NOT NULL,
                "flowVersionId"  varchar     NOT NULL,
                "triggerName"    varchar     NOT NULL,
                "projectId"      varchar     NOT NULL,
                "type"           varchar     NOT NULL,
                "schedule"       jsonb,
                "pieceName"      varchar     NOT NULL,
                "pieceVersion"   varchar     NOT NULL,
                "simulate"       boolean     NOT NULL,
                CONSTRAINT "pk_trigger_source" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_trigger_project_id_flow_id_simulate"
                ON "trigger_source" ("projectId", "flowId", "simulate")
                WHERE "deleted" IS NULL
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_trigger_flow_id_simulate"
                ON "trigger_source" ("flowId", "simulate")
                WHERE "deleted" IS NULL
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_trigger_flow_id" ON "trigger_source" ("flowId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_trigger_project_id" ON "trigger_source" ("projectId")
        `)
        await queryRunner.query(`
            ALTER TABLE "trigger_source"
                ADD CONSTRAINT "fk_trigger_source_flow_id"
                    FOREIGN KEY ("flowId")
                    REFERENCES "flow" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "trigger_source"
                ADD CONSTRAINT "fk_trigger_source_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)

        // 19. app_event_routing
        await queryRunner.query(`
            CREATE TABLE "app_event_routing" (
                "id"              varchar(21) NOT NULL,
                "created"         timestamp with time zone NOT NULL DEFAULT now(),
                "updated"         timestamp with time zone NOT NULL DEFAULT now(),
                "appName"         varchar,
                "projectId"       varchar(21),
                "flowId"          varchar(21),
                "identifierValue" varchar,
                "event"           varchar,
                CONSTRAINT "pk_app_event_routing" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_app_event_routing_flow_id"
                ON "app_event_routing" ("flowId")
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_app_event_flow_id_project_id_appName_identifier_value_event"
                ON "app_event_routing" ("appName", "projectId", "flowId", "identifierValue", "event")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_app_event_appName_identifier_event"
                ON "app_event_routing" ("appName", "identifierValue", "event")
        `)

        // 20. app_connection
        await queryRunner.query(`
            CREATE TABLE "app_connection" (
                "id"                       varchar(21) NOT NULL,
                "created"                  timestamp with time zone NOT NULL DEFAULT now(),
                "updated"                  timestamp with time zone NOT NULL DEFAULT now(),
                "displayName"              varchar,
                "externalId"               varchar,
                "type"                     varchar,
                "status"                   varchar DEFAULT 'ACTIVE',
                "platformId"               varchar     NOT NULL,
                "pieceName"                varchar,
                "ownerId"                  varchar,
                "projectIds"               varchar[]   NOT NULL,
                "scope"                    varchar,
                "value"                    jsonb,
                "metadata"                 jsonb,
                "pieceVersion"             varchar,
                "preSelectForNewProjects"  boolean     NOT NULL DEFAULT false,
                CONSTRAINT "pk_app_connection" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_app_connection_platform_id_and_external_id"
                ON "app_connection" ("platformId", "externalId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_app_connection_owner_id"
                ON "app_connection" ("ownerId")
        `)
        await queryRunner.query(`
            ALTER TABLE "app_connection"
                ADD CONSTRAINT "fk_app_connection_owner_id"
                    FOREIGN KEY ("ownerId")
                    REFERENCES "user" ("id")
                    ON DELETE SET NULL
        `)

        // 21. piece_metadata
        await queryRunner.query(`
            CREATE TABLE "piece_metadata" (
                "id"                        varchar(21) NOT NULL,
                "created"                   timestamp with time zone NOT NULL DEFAULT now(),
                "updated"                   timestamp with time zone NOT NULL DEFAULT now(),
                "name"                      varchar     NOT NULL,
                "authors"                   varchar[]   NOT NULL,
                "displayName"               varchar     NOT NULL,
                "logoUrl"                   varchar     NOT NULL,
                "projectUsage"              integer     NOT NULL DEFAULT 0,
                "description"               varchar,
                "platformId"                varchar,
                "version"                   varchar     COLLATE "en_natural" NOT NULL,
                "minimumSupportedRelease"   varchar     COLLATE "en_natural" NOT NULL,
                "maximumSupportedRelease"   varchar     COLLATE "en_natural" NOT NULL,
                "auth"                      json,
                "actions"                   json        NOT NULL,
                "triggers"                  json        NOT NULL,
                "pieceType"                 varchar     NOT NULL,
                "categories"                varchar[],
                "packageType"               varchar     NOT NULL,
                "archiveId"                 varchar(21),
                CONSTRAINT "pk_piece_metadata" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_piece_metadata_name_platform_id_version"
                ON "piece_metadata" ("name", "version", "platformId")
        `)
        await queryRunner.query(`
            ALTER TABLE "piece_metadata"
                ADD CONSTRAINT "fk_piece_metadata_file"
                    FOREIGN KEY ("archiveId")
                    REFERENCES "file" ("id")
                    ON DELETE RESTRICT ON UPDATE RESTRICT
        `)

        // 22. tag
        await queryRunner.query(`
            CREATE TABLE "tag" (
                "id"         varchar(21) NOT NULL,
                "created"    timestamp with time zone NOT NULL DEFAULT now(),
                "updated"    timestamp with time zone NOT NULL DEFAULT now(),
                "platformId" varchar,
                "name"       varchar,
                CONSTRAINT "pk_tag" PRIMARY KEY ("id"),
                CONSTRAINT "uq_tag_platform_name" UNIQUE ("platformId", "name")
            )
        `)
        await queryRunner.query(`
            ALTER TABLE "tag"
                ADD CONSTRAINT "fk_tag_platform_id"
                    FOREIGN KEY ("platformId")
                    REFERENCES "platform" ("id")
                    ON DELETE CASCADE
        `)

        // 23. piece_tag
        await queryRunner.query(`
            CREATE TABLE "piece_tag" (
                "id"         varchar(21) NOT NULL,
                "created"    timestamp with time zone NOT NULL DEFAULT now(),
                "updated"    timestamp with time zone NOT NULL DEFAULT now(),
                "platformId" varchar,
                "pieceName"  varchar,
                "tagId"      varchar,
                CONSTRAINT "pk_piece_tag" PRIMARY KEY ("id"),
                CONSTRAINT "uq_piece_tag_tag_piece" UNIQUE ("tagId", "pieceName")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "tag_platformId" ON "piece_tag" ("platformId")
        `)
        await queryRunner.query(`
            ALTER TABLE "piece_tag"
                ADD CONSTRAINT "fk_piece_tag_tag_id"
                    FOREIGN KEY ("tagId")
                    REFERENCES "tag" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "piece_tag"
                ADD CONSTRAINT "fk_piece_tag_platform_id"
                    FOREIGN KEY ("platformId")
                    REFERENCES "platform" ("id")
                    ON DELETE CASCADE
        `)

        // 24. user_invitation
        await queryRunner.query(`
            CREATE TABLE "user_invitation" (
                "id"            varchar(21) NOT NULL,
                "created"       timestamp with time zone NOT NULL DEFAULT now(),
                "updated"       timestamp with time zone NOT NULL DEFAULT now(),
                "platformId"    varchar     NOT NULL,
                "type"          varchar     NOT NULL,
                "platformRole"  varchar,
                "email"         varchar,
                "projectId"     varchar,
                "status"        varchar     NOT NULL,
                "projectRoleId" varchar,
                CONSTRAINT "pk_user_invitation" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_user_invitation_email_platform_project"
                ON "user_invitation" ("email", "platformId", "projectId")
        `)
        await queryRunner.query(`
            ALTER TABLE "user_invitation"
                ADD CONSTRAINT "fk_user_invitation_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "user_invitation"
                ADD CONSTRAINT "fk_user_invitation_project_role_id"
                    FOREIGN KEY ("projectRoleId")
                    REFERENCES "project_role" ("id")
                    ON DELETE CASCADE
        `)

        // 25. ai_provider
        await queryRunner.query(`
            CREATE TABLE "ai_provider" (
                "id"          varchar(21) NOT NULL,
                "created"     timestamp with time zone NOT NULL DEFAULT now(),
                "updated"     timestamp with time zone NOT NULL DEFAULT now(),
                "config"      json        NOT NULL,
                "auth"        json        NOT NULL,
                "provider"    varchar     NOT NULL,
                "platformId"  varchar(21) NOT NULL,
                "displayName" varchar     NOT NULL,
                CONSTRAINT "pk_ai_provider" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_ai_provider_platform_id_provider"
                ON "ai_provider" ("platformId", "provider")
        `)
        await queryRunner.query(`
            ALTER TABLE "ai_provider"
                ADD CONSTRAINT "fk_ai_provider_platform_id"
                    FOREIGN KEY ("platformId")
                    REFERENCES "platform" ("id")
                    ON DELETE CASCADE
        `)

        // 26. table (reserved word — must be quoted)
        await queryRunner.query(`
            CREATE TABLE "table" (
                "id"        varchar(21) NOT NULL,
                "created"   timestamp with time zone NOT NULL DEFAULT now(),
                "updated"   timestamp with time zone NOT NULL DEFAULT now(),
                "name"      varchar,
                "folderId"  varchar(21),
                "externalId" varchar,
                "trigger"   varchar,
                "status"    varchar,
                "projectId" varchar(21) NOT NULL,
                CONSTRAINT "pk_table" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_table_project_id_name" ON "table" ("projectId", "name")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_table_folder_id" ON "table" ("folderId")
        `)
        await queryRunner.query(`
            ALTER TABLE "table"
                ADD CONSTRAINT "fk_table_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "table"
                ADD CONSTRAINT "fk_table_folder_id"
                    FOREIGN KEY ("folderId")
                    REFERENCES "folder" ("id")
                    ON DELETE SET NULL
        `)

        // 27. field
        await queryRunner.query(`
            CREATE TABLE "field" (
                "id"         varchar(21) NOT NULL,
                "created"    timestamp with time zone NOT NULL DEFAULT now(),
                "updated"    timestamp with time zone NOT NULL DEFAULT now(),
                "name"       varchar,
                "type"       varchar,
                "tableId"    varchar(21) NOT NULL,
                "projectId"  varchar(21) NOT NULL,
                "externalId" varchar     NOT NULL,
                "data"       jsonb,
                CONSTRAINT "pk_field" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_field_project_id_table_id_name"
                ON "field" ("projectId", "tableId", "name")
        `)
        await queryRunner.query(`
            ALTER TABLE "field"
                ADD CONSTRAINT "fk_field_table_id"
                    FOREIGN KEY ("tableId")
                    REFERENCES "table" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "field"
                ADD CONSTRAINT "fk_field_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)

        // 28. record
        await queryRunner.query(`
            CREATE TABLE "record" (
                "id"        varchar(21) NOT NULL,
                "created"   timestamp with time zone NOT NULL DEFAULT now(),
                "updated"   timestamp with time zone NOT NULL DEFAULT now(),
                "tableId"   varchar(21) NOT NULL,
                "projectId" varchar(21) NOT NULL,
                CONSTRAINT "pk_record" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_record_project_id_table_id"
                ON "record" ("projectId", "tableId")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_record_table_id_project_id_record_id"
                ON "record" ("tableId", "projectId", "id")
        `)
        await queryRunner.query(`
            ALTER TABLE "record"
                ADD CONSTRAINT "fk_record_table_id"
                    FOREIGN KEY ("tableId")
                    REFERENCES "table" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "record"
                ADD CONSTRAINT "fk_record_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)

        // 29. cell
        await queryRunner.query(`
            CREATE TABLE "cell" (
                "id"        varchar(21) NOT NULL,
                "created"   timestamp with time zone NOT NULL DEFAULT now(),
                "updated"   timestamp with time zone NOT NULL DEFAULT now(),
                "recordId"  varchar(21) NOT NULL,
                "fieldId"   varchar(21) NOT NULL,
                "projectId" varchar(21) NOT NULL,
                "value"     varchar,
                CONSTRAINT "pk_cell" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_cell_project_id_field_id_record_id_unique"
                ON "cell" ("projectId", "fieldId", "recordId")
        `)
        await queryRunner.query(`
            ALTER TABLE "cell"
                ADD CONSTRAINT "fk_cell_record_id"
                    FOREIGN KEY ("recordId")
                    REFERENCES "record" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "cell"
                ADD CONSTRAINT "fk_cell_field_id"
                    FOREIGN KEY ("fieldId")
                    REFERENCES "field" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "cell"
                ADD CONSTRAINT "fk_cell_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)

        // 30. table_webhook
        await queryRunner.query(`
            CREATE TABLE "table_webhook" (
                "id"        varchar(21) NOT NULL,
                "created"   timestamp with time zone NOT NULL DEFAULT now(),
                "updated"   timestamp with time zone NOT NULL DEFAULT now(),
                "projectId" varchar(21) NOT NULL,
                "tableId"   varchar(21) NOT NULL,
                "events"    varchar[],
                "flowId"    varchar(21) NOT NULL,
                CONSTRAINT "pk_table_webhook" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_table_webhook_flow_id" ON "table_webhook" ("flowId")
        `)
        await queryRunner.query(`
            ALTER TABLE "table_webhook"
                ADD CONSTRAINT "fk_table_webhook_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "table_webhook"
                ADD CONSTRAINT "fk_table_webhook_table_id"
                    FOREIGN KEY ("tableId")
                    REFERENCES "table" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "table_webhook"
                ADD CONSTRAINT "fk_table_webhook_flow_id"
                    FOREIGN KEY ("flowId")
                    REFERENCES "flow" ("id")
                    ON DELETE CASCADE
        `)

        // 31. template
        await queryRunner.query(`
            CREATE TABLE "template" (
                "id"          varchar(21) NOT NULL,
                "created"     timestamp with time zone NOT NULL DEFAULT now(),
                "updated"     timestamp with time zone NOT NULL DEFAULT now(),
                "name"        varchar,
                "summary"     varchar     NOT NULL,
                "description" varchar,
                "type"        varchar,
                "platformId"  varchar,
                "status"      varchar     NOT NULL,
                "flows"       jsonb,
                "tables"      jsonb,
                "tags"        jsonb       NOT NULL,
                "blogUrl"     varchar,
                "metadata"    jsonb,
                "author"      varchar     NOT NULL,
                "categories"  varchar[]   NOT NULL,
                "pieces"      varchar[],
                CONSTRAINT "pk_template" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_template_pieces" ON "template" ("pieces")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_template_categories" ON "template" ("categories")
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_template_platform_id" ON "template" ("platformId")
        `)
        await queryRunner.query(`
            ALTER TABLE "template"
                ADD CONSTRAINT "fk_template_platform_id"
                    FOREIGN KEY ("platformId")
                    REFERENCES "platform" ("id")
                    ON DELETE CASCADE
        `)

        // 32. mcp_server
        await queryRunner.query(`
            CREATE TABLE "mcp_server" (
                "id"           varchar(21) NOT NULL,
                "created"      timestamp with time zone NOT NULL DEFAULT now(),
                "updated"      timestamp with time zone NOT NULL DEFAULT now(),
                "projectId"    varchar(21),
                "status"       varchar     NOT NULL,
                "token"        varchar     NOT NULL,
                "enabledTools" jsonb,
                CONSTRAINT "pk_mcp_server" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "mcp_server_project_id" ON "mcp_server" ("projectId")
        `)
        await queryRunner.query(`
            ALTER TABLE "mcp_server"
                ADD CONSTRAINT "fk_mcp_server_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)

        // 33. mcp_oauth_client
        await queryRunner.query(`
            CREATE TABLE "mcp_oauth_client" (
                "id"                      varchar(21) NOT NULL,
                "created"                 timestamp with time zone NOT NULL DEFAULT now(),
                "updated"                 timestamp with time zone NOT NULL DEFAULT now(),
                "clientId"                varchar(64)  NOT NULL,
                "clientSecret"            varchar(128),
                "clientSecretExpiresAt"   bigint       NOT NULL DEFAULT 0,
                "clientIdIssuedAt"        bigint       NOT NULL,
                "redirectUris"            varchar[]    NOT NULL,
                "clientName"              varchar(255),
                "grantTypes"              varchar[]    NOT NULL,
                "tokenEndpointAuthMethod" varchar(64)  NOT NULL DEFAULT 'none',
                CONSTRAINT "pk_mcp_oauth_client" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_mcp_oauth_client_client_id"
                ON "mcp_oauth_client" ("clientId")
        `)

        // 34. mcp_oauth_authorization_code
        await queryRunner.query(`
            CREATE TABLE "mcp_oauth_authorization_code" (
                "id"                  varchar(21)  NOT NULL,
                "created"             timestamp with time zone NOT NULL DEFAULT now(),
                "updated"             timestamp with time zone NOT NULL DEFAULT now(),
                "code"                varchar(128) NOT NULL,
                "clientId"            varchar(64)  NOT NULL,
                "userId"              varchar(21),
                "projectId"           varchar(21),
                "platformId"          varchar(21),
                "redirectUri"         varchar(2048) NOT NULL,
                "codeChallenge"       varchar(256)  NOT NULL,
                "codeChallengeMethod" varchar(8)    NOT NULL DEFAULT 'S256',
                "scopes"              varchar[],
                "state"               varchar(512),
                "expiresAt"           timestamp with time zone NOT NULL,
                "used"                boolean       NOT NULL DEFAULT false,
                CONSTRAINT "pk_mcp_oauth_authorization_code" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_mcp_oauth_code"
                ON "mcp_oauth_authorization_code" ("code")
        `)

        // 35. mcp_oauth_token
        await queryRunner.query(`
            CREATE TABLE "mcp_oauth_token" (
                "id"           varchar(21)  NOT NULL,
                "created"      timestamp with time zone NOT NULL DEFAULT now(),
                "updated"      timestamp with time zone NOT NULL DEFAULT now(),
                "refreshToken" varchar(128) NOT NULL,
                "clientId"     varchar(64)  NOT NULL,
                "userId"       varchar(21),
                "projectId"    varchar(21),
                "platformId"   varchar(21),
                "scopes"       varchar[],
                "expiresAt"    timestamp with time zone NOT NULL,
                "revoked"      boolean      NOT NULL DEFAULT false,
                CONSTRAINT "pk_mcp_oauth_token" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_mcp_oauth_token_refresh"
                ON "mcp_oauth_token" ("refreshToken")
        `)

        // 36. knowledge_base_file
        await queryRunner.query(`
            CREATE TABLE "knowledge_base_file" (
                "id"          varchar(21) NOT NULL,
                "created"     timestamp with time zone NOT NULL DEFAULT now(),
                "updated"     timestamp with time zone NOT NULL DEFAULT now(),
                "projectId"   varchar(21) NOT NULL,
                "fileId"      varchar(21) NOT NULL,
                "displayName" varchar     NOT NULL,
                CONSTRAINT "pk_knowledge_base_file" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_kb_file_project_id" ON "knowledge_base_file" ("projectId")
        `)
        await queryRunner.query(`
            CREATE UNIQUE INDEX "idx_kb_file_file_id" ON "knowledge_base_file" ("fileId")
        `)
        await queryRunner.query(`
            ALTER TABLE "knowledge_base_file"
                ADD CONSTRAINT "fk_kb_file_project_id"
                    FOREIGN KEY ("projectId")
                    REFERENCES "project" ("id")
                    ON DELETE CASCADE
        `)
        await queryRunner.query(`
            ALTER TABLE "knowledge_base_file"
                ADD CONSTRAINT "fk_kb_file_file_id"
                    FOREIGN KEY ("fileId")
                    REFERENCES "file" ("id")
                    ON DELETE CASCADE
        `)

        // 37. knowledge_base_chunk (requires vector extension)
        await queryRunner.query(`
            CREATE TABLE "knowledge_base_chunk" (
                "id"                  varchar(21) NOT NULL,
                "created"             timestamp with time zone NOT NULL DEFAULT now(),
                "updated"             timestamp with time zone NOT NULL DEFAULT now(),
                "projectId"           varchar(21) NOT NULL,
                "knowledgeBaseFileId" varchar(21) NOT NULL,
                "content"             text        NOT NULL,
                "chunkIndex"          integer     NOT NULL,
                "embedding"           vector(768),
                "metadata"            jsonb,
                CONSTRAINT "pk_knowledge_base_chunk" PRIMARY KEY ("id")
            )
        `)
        await queryRunner.query(`
            CREATE INDEX "idx_kb_chunk_project_file"
                ON "knowledge_base_chunk" ("projectId", "knowledgeBaseFileId")
        `)
        await queryRunner.query(`
            ALTER TABLE "knowledge_base_chunk"
                ADD CONSTRAINT "fk_kb_chunk_kb_file_id"
                    FOREIGN KEY ("knowledgeBaseFileId")
                    REFERENCES "knowledge_base_file" ("id")
                    ON DELETE CASCADE
        `)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop in reverse FK dependency order

        // 37. knowledge_base_chunk
        await queryRunner.query('DROP TABLE IF EXISTS "knowledge_base_chunk"')

        // 36. knowledge_base_file
        await queryRunner.query('DROP TABLE IF EXISTS "knowledge_base_file"')

        // 35. mcp_oauth_token
        await queryRunner.query('DROP TABLE IF EXISTS "mcp_oauth_token"')

        // 34. mcp_oauth_authorization_code
        await queryRunner.query('DROP TABLE IF EXISTS "mcp_oauth_authorization_code"')

        // 33. mcp_oauth_client
        await queryRunner.query('DROP TABLE IF EXISTS "mcp_oauth_client"')

        // 32. mcp_server
        await queryRunner.query('DROP TABLE IF EXISTS "mcp_server"')

        // 31. template
        await queryRunner.query('DROP TABLE IF EXISTS "template"')

        // 30. table_webhook
        await queryRunner.query('DROP TABLE IF EXISTS "table_webhook"')

        // 29. cell
        await queryRunner.query('DROP TABLE IF EXISTS "cell"')

        // 28. record
        await queryRunner.query('DROP TABLE IF EXISTS "record"')

        // 27. field
        await queryRunner.query('DROP TABLE IF EXISTS "field"')

        // 26. table
        await queryRunner.query('DROP TABLE IF EXISTS "table"')

        // 25. ai_provider
        await queryRunner.query('DROP TABLE IF EXISTS "ai_provider"')

        // 24. user_invitation
        await queryRunner.query('DROP TABLE IF EXISTS "user_invitation"')

        // 23. piece_tag
        await queryRunner.query('DROP TABLE IF EXISTS "piece_tag"')

        // 22. tag
        await queryRunner.query('DROP TABLE IF EXISTS "tag"')

        // 21. piece_metadata
        await queryRunner.query('DROP TABLE IF EXISTS "piece_metadata"')

        // 20. app_connection
        await queryRunner.query('DROP TABLE IF EXISTS "app_connection"')

        // 19. app_event_routing
        await queryRunner.query('DROP TABLE IF EXISTS "app_event_routing"')

        // 18. trigger_source
        await queryRunner.query('DROP TABLE IF EXISTS "trigger_source"')

        // 17. trigger_event
        await queryRunner.query('DROP TABLE IF EXISTS "trigger_event"')

        // 16. waitpoint
        await queryRunner.query('DROP TABLE IF EXISTS "waitpoint"')

        // 15. flow_run
        await queryRunner.query('DROP TABLE IF EXISTS "flow_run"')

        // Drop publishedVersionId FK before dropping flow_version
        await queryRunner.query(`
            ALTER TABLE "flow" DROP CONSTRAINT IF EXISTS "fk_flow_published_version"
        `)

        // 13. flow_version
        await queryRunner.query('DROP TABLE IF EXISTS "flow_version"')

        // 12. flow
        await queryRunner.query('DROP TABLE IF EXISTS "flow"')

        // 11. store-entry
        await queryRunner.query('DROP TABLE IF EXISTS "store-entry"')

        // 10. folder
        await queryRunner.query('DROP TABLE IF EXISTS "folder"')

        // 9. file
        await queryRunner.query('DROP TABLE IF EXISTS "file"')

        // 8. project
        await queryRunner.query('DROP TABLE IF EXISTS "project"')

        // 7. concurrency_pool
        await queryRunner.query('DROP TABLE IF EXISTS "concurrency_pool"')

        // 6. project_role
        await queryRunner.query('DROP TABLE IF EXISTS "project_role"')

        // Drop platform -> user FK before dropping user
        await queryRunner.query(`
            ALTER TABLE "platform" DROP CONSTRAINT IF EXISTS "fk_platform_user"
        `)

        // 4. user
        await queryRunner.query('DROP TABLE IF EXISTS "user"')

        // 3. platform
        await queryRunner.query('DROP TABLE IF EXISTS "platform"')

        // 2. flag
        await queryRunner.query('DROP TABLE IF EXISTS "flag"')

        // 1. user_identity
        await queryRunner.query('DROP TABLE IF EXISTS "user_identity"')

        // Extensions and collation
        await queryRunner.query('DROP COLLATION IF EXISTS "en_natural"')
        await queryRunner.query('DROP EXTENSION IF EXISTS "vector"')
    }
}
