/**
 * Joue ou efface le schéma avec la DataSource de l'app, donc avec son réglage DB_LOGGING.
 * Le CLI TypeORM force ses propres niveaux (requêtes comprises) : en CI, les logs publics affichaient
 * les données insérées par les migrations.
 *
 * Usage : tsx src/providers/persistence/migrate.ts <run|drop>
 */
import dataSource from "./typeormConfig.js";

const commands = {
  run: async () => {
    const migrations = await dataSource.runMigrations({ transaction: "all" });
    migrations.forEach((migration) => console.log(`Migration jouée : ${migration.name}`));
    console.log(`${migrations.length} migration(s) jouée(s).`);
  },
  drop: async () => {
    await dataSource.dropDatabase();
    console.log("Schéma effacé.");
  },
};

const name = process.argv[2] as keyof typeof commands;
if (!(name in commands)) {
  console.error(`Usage : migrate.ts <${Object.keys(commands).join("|")}>`);
  process.exit(1);
}

await dataSource.initialize();
try {
  await commands[name]();
} finally {
  await dataSource.destroy();
}
