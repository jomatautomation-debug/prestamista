import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddLenderProfileFields1713552000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: TableColumn[] = [
      new TableColumn({ name: "fullName", type: "varchar", length: "240", isNullable: true }),
      new TableColumn({ name: "phone", type: "varchar", length: "32", isNullable: true }),
      new TableColumn({ name: "zone", type: "varchar", length: "120", isNullable: true }),
      new TableColumn({ name: "lastLoginAt", type: "timestamptz", isNullable: true }),
    ];

    for (const column of columns) {
      const hasColumn = await queryRunner.hasColumn("users", column.name);
      if (!hasColumn) {
        await queryRunner.addColumn("users", column);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const columnNames = ["lastLoginAt", "zone", "phone", "fullName"];
    for (const name of columnNames) {
      const hasColumn = await queryRunner.hasColumn("users", name);
      if (hasColumn) {
        await queryRunner.dropColumn("users", name);
      }
    }
  }
}
