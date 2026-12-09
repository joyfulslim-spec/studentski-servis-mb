/* Javna predstavitev (DEMO_ZASCITA=1, na Renderju): testnih računov z gumbov na strani Prijava ne sme nihče
   izbrisati ali jim spremeniti gesla, sicer bi predstavitev za vse naslednje obiskovalce nehala delovati.
   Lokalno in v testih je izklopljeno. */
const TESTNI = ["luka.novak@student.um.si", "kavarna@lent-primer.si"];

exports.zasciten = u => process.env.DEMO_ZASCITA === "1" && !!u && TESTNI.includes(String(u.email).toLowerCase());
exports.SPOROCILO = "Testnega računa v javni predstavitvi ni mogoče izbrisati in mu ne spremeniti gesla. Ustvari svoj račun z gumbom Včlani se.";
