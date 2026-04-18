import { MigrationInterface, QueryRunner } from 'typeorm'

export class RemoveCustomPieceSupport1700000000001 implements MigrationInterface {
    name = 'RemoveCustomPieceSupport1700000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DELETE FROM "piece_metadata" WHERE "platformId" IS NOT NULL')

        await queryRunner.query('ALTER TABLE "piece_metadata" DROP CONSTRAINT IF EXISTS "fk_piece_metadata_file"')

        await queryRunner.query('ALTER TABLE "piece_metadata" DROP COLUMN IF EXISTS "archiveId"')

        await queryRunner.query('DROP INDEX IF EXISTS "idx_piece_metadata_name_platform_id_version"')

        await queryRunner.query('ALTER TABLE "piece_metadata" DROP COLUMN IF EXISTS "platformId"')

        await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "idx_piece_metadata_name_version" ON "piece_metadata" ("name", "version")')

        await queryRunner.query('UPDATE "piece_metadata" SET "pieceType" = \'OFFICIAL\', "packageType" = \'REGISTRY\' WHERE "pieceType" != \'OFFICIAL\' OR "packageType" != \'REGISTRY\'')
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query('DROP INDEX IF EXISTS "idx_piece_metadata_name_version"')

        await queryRunner.query('ALTER TABLE "piece_metadata" ADD COLUMN IF NOT EXISTS "platformId" varchar(21)')

        await queryRunner.query('ALTER TABLE "piece_metadata" ADD COLUMN IF NOT EXISTS "archiveId" varchar(21)')

        await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "idx_piece_metadata_name_platform_id_version" ON "piece_metadata" ("name", "version", "platformId")')
    }
}
