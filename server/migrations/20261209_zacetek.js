/* Tabele iz ER-diagrama (dokumentacija 7.1), razširjene za različico 2.
   Logične vrednosti so 0/1, da delujejo enako v SQLite in PostgreSQL.
   Stanja so shranjena v obliki, ki jo prikazuje stran (»Oddana«, »V obdelavi« …). */
exports.up = async knex => {
  await knex.schema.createTable("uporabniki", t => {
    t.increments("id");
    t.string("email").notNullable().unique();
    t.string("geslo_hash").notNullable();
    t.string("vloga").notNullable();            // student | podjetje | skrbnik
    t.string("ime"); t.string("priimek"); t.string("tel");
    t.string("naziv"); t.string("davcna");      // za podjetja
    t.text("emso_sifriran");                    // AES-256-GCM (NFZ-05)
    t.date("status_velja_do");
    t.text("profil");                           // JSON: šola, članska št., naslov, kontaktna oseba …
    t.string("ponastavitev_hash"); t.bigInteger("ponastavitev_do");
    t.timestamps(true, true);
  });
  await knex.schema.createTable("dela", t => {
    t.increments("id");
    t.integer("podjetje_id").references("uporabniki.id").onDelete("CASCADE"); // null = vzorčni oglas
    t.string("podjetje"); t.string("naziv").notNullable();
    t.string("kat"); t.string("regija"); t.string("kraj");
    t.decimal("urna", 6, 2).notNullable();
    t.string("cas"); t.string("trajanje"); t.string("od"); t.string("objavljeno"); t.string("img");
    t.integer("dijaki").defaultTo(0);
    t.text("opis"); t.text("naloge"); t.text("pogoji");   // naloge, pogoji = JSON seznam
    t.integer("aktiven").defaultTo(1);
    t.timestamps(true, true);
  });
  await knex.schema.createTable("prijave", t => {
    t.increments("id");
    t.integer("delo_id").notNullable().references("dela.id").onDelete("CASCADE");
    t.integer("student_id").references("uporabniki.id").onDelete("CASCADE");   // null = vzorčna prijava
    t.string("ime"); t.string("tel"); t.string("email"); t.text("sporocilo");
    t.string("status").defaultTo("Oddana");     // Oddana | Sprejeta | Zavrnjena
    t.timestamps(true, true);
    t.unique(["delo_id", "student_id"]);
  });
  await knex.schema.createTable("napotnice", t => {
    t.increments("id");
    t.string("st").notNullable().unique();      // EN-2026-12345
    t.integer("student_id").notNullable().references("uporabniki.id").onDelete("CASCADE");
    t.integer("delo_id").references("dela.id").onDelete("SET NULL");          // null = delo, ki ga ni na seznamu
    t.string("podjetje"); t.string("ime"); t.string("zacetek"); t.string("prevzem");
    t.string("status").defaultTo("V obdelavi"); // V obdelavi | Potrjena
    t.timestamps(true, true);
  });
  await knex.schema.createTable("statusi", t => {
    t.increments("id");
    t.integer("student_id").notNullable().references("uporabniki.id").onDelete("CASCADE");
    t.string("solsko_leto").notNullable(); t.string("sola");
    t.string("datoteka"); t.string("mime");
    t.string("stanje").defaultTo("potrjen");    // potrjen | caka | zavrnjen (skrbnik, FZ-16)
    t.timestamps(true, true);
  });
};

exports.down = async knex => {
  for (const t of ["statusi", "napotnice", "prijave", "dela", "uporabniki"]) await knex.schema.dropTableIfExists(t);
};
