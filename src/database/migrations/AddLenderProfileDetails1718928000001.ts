import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddLenderProfileDetails1718928000001 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: TableColumn[] = [
      new TableColumn({ name: "documentId", type: "varchar", length: "128", isNullable: true }),
      new TableColumn({ name: "address", type: "varchar", length: "240", isNullable: true }),
      new TableColumn({ name: "startDate", type: "date", isNullable: true }),
      new TableColumn({ name: "profilePhotoUrl", type: "varchar", length: "512", isNullable: true }),
      new TableColumn({ name: "vehicleType", type: "varchar", length: "80", isNullable: true }),
      new TableColumn({ name: "vehiclePlate", type: "varchar", length: "32", isNullable: true }),
      new TableColumn({ name: "vehicleColor", type: "varchar", length: "80", isNullable: true }),
      new TableColumn({ name: "vehicleNotes", type: "varchar", length: "240", isNullable: true }),
    ];

    for (const column of columns) {
      const hasColumn = await queryRunner.hasColumn("users", column.name);
      if (!hasColumn) {
        await queryRunner.addColumn("users", column);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const names = [
      "vehicleNotes",
      "vehicleColor",
      "vehiclePlate",
      "vehicleType",
      "profilePhotoUrl",
      "startDate",
      "address",
      "documentId",
    ];

    for (const name of names) {
      const hasColumn = await queryRunner.hasColumn("users", name);
      if (hasColumn) {
        await queryRunner.dropColumn("users", name);
      }
    }
  }
}
