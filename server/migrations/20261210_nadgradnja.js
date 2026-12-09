/* Nadgradnja za FZ-15 (priljubljena dela), FZ-16 (skrbnik: potrdila, odobritev podjetij, novice) in FZ-17 (vpis ur). */
exports.up = async knex => {
  await knex.schema.createTable("priljubljena", t => {
    t.increments("id");
    t.integer("student_id").notNullable().references("uporabniki.id").onDelete("CASCADE");
    t.integer("delo_id").notNullable().references("dela.id").onDelete("CASCADE");
    t.timestamps(true, true);
    t.unique(["student_id", "delo_id"]);
  });
  await knex.schema.createTable("ure", t => {
    t.increments("id");
    t.integer("napotnica_id").notNullable().references("napotnice.id").onDelete("CASCADE");
    t.string("datum", 10).notNullable();          // "2026-12-09"
    t.decimal("ure", 4, 2).notNullable();
    t.timestamps(true, true);
    t.unique(["napotnica_id", "datum"]);
  });
  await knex.schema.createTable("novice", t => {
    t.increments("id");
    t.string("naslov").notNullable(); t.string("kat"); t.text("povzetek");
    t.string("datum");                            // "9. 12. 2026", kot v prototipu
    t.timestamps(true, true);
  });
  // Potrdilo je v bazi (ne na disku), ker brezplačni gostitelj ob vsaki objavi pobriše datoteke.
  // Po odločitvi skrbnika se vsebina izbriše (najmanjša hramba, NFZ-05).
  await knex.schema.alterTable("statusi", t => { t.binary("vsebina"); t.string("razlog"); t.integer("pregledal_id"); });
  // Nova podjetja čakajo na odobritev skrbnika; obstoječa so odobrena.
  await knex.schema.alterTable("uporabniki", t => { t.integer("odobren").notNullable().defaultTo(1); });
};

exports.down = async knex => {
  await knex.schema.alterTable("uporabniki", t => t.dropColumn("odobren"));
  await knex.schema.alterTable("statusi", t => { t.dropColumn("vsebina"); t.dropColumn("razlog"); t.dropColumn("pregledal_id"); });
  for (const t of ["novice", "ure", "priljubljena"]) await knex.schema.dropTableIfExists(t);
};
