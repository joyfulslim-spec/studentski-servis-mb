/* FZ-19: preklop SL/EN. Izbira je shranjena v localStorage (ssmb-jezik).
   Stran je napisana v slovenščini; v angleščini ta modul prevede besedila v DOM po slovarju:
   menije, obrazce, gumbe, obvestila in sporočila strežnika (tudi tista, ki jih app.js izriše pozneje – MutationObserver).
   Vsebina, ki jo vnesejo uporabniki (oglasi, novice), ostane v izvirnem jeziku.
   Ključ z {} je vzorec: {} zajame poljubno besedilo, ki se v prevodu vstavi na mesto {} (ali {1}, {2} … za drug vrstni red). */
window.I18N = (() => {
  const KEY = "ssmb-jezik";
  let lang = "sl";
  try { lang = localStorage.getItem(KEY) === "en" ? "en" : "sl"; } catch (e) {}
  document.documentElement.lang = lang;

  const EN = {
    // ---------- glava, noga, meniji ----------
    "Skoči na vsebino": "Skip to content",
    "Študentski servis Maribor – domov": "Študentski servis Maribor – home",
    "Glavni meni": "Main menu", "Hitri meni": "Quick menu", "Meni": "Menu", "Odpri meni": "Open menu", "Zapri meni": "Close menu",
    "Na vrh strani": "Back to top", "Piškotki": "Cookies", "{} novih obvestil": "{} new notifications",
    "Vklopi svetli način": "Switch to light mode", "Vklopi temni način": "Switch to dark mode",
    "Za študente": "For students", "Za podjetja": "For companies", "Novice": "News", "Poslovalnice": "Offices", "Kontakt": "Contact",
    "Informacije": "Information", "O podjetju": "About us", "Servis": "The agency", "Domov": "Home", "Dela": "Jobs",
    "Prosta dela": "Available jobs", "Išči po kraju, vrsti dela in plačilu": "Search by place, job type and pay",
    "Včlani se": "Join", "Spletna včlanitev v 3 korakih": "Join online in 3 steps",
    "Podaljšaj status": "Renew status", "Naloži potrdilo o vpisu": "Upload your enrolment certificate",
    "Naroči napotnico": "Order a referral", "E-napotnica brez obiska poslovalnice": "E-referral without visiting an office",
    "Kalkulator zaslužka": "Earnings calculator", "Koliko dobiš neto": "What you take home",
    "Dohodnina in obrazci": "Income tax and forms", "Pogosta vprašanja in dokumenti": "FAQ and documents",
    "Pregled za podjetja": "Overview for companies", "Kako poteka sodelovanje": "How we work together",
    "Oddaja oglasa za delo": "Post a job ad", "Objava v nekaj minutah": "Published in minutes",
    "Vpis poslovnega partnerja": "Business partner sign-up", "Pogodba in dostop": "Contract and access",
    "Izračun stroška dela": "Labour cost calculator", "Informativni bruto strošek": "Estimated gross cost",
    "Predpisi in informacije": "Regulations and information", "Zakonodaja o študentskem delu": "Student work legislation",
    "Poišči delo": "Find a job", "Moj račun": "My account", "Prijava": "Log in", "Odjava": "Log out",
    "Nov oglas": "New ad", "Napotnica": "Referral",
    "Z vami že od leta 1961. Posredujemo dijaška in študentska dela v Mariboru in vzhodni Sloveniji.": "With you since 1961. We arrange jobs for secondary-school and university students in Maribor and eastern Slovenia.",
    "Študentski projekt – prenova spletne strani, različica 2 (avtor: Timi Svenšek). To ni uradna stran Študentskega servisa Maribor; podatki o delih, osebah in urnikih so izmišljeni.": "Student project – website redesign, version 2 (author: Timi Svenšek). This is not the official Študentski servis Maribor website; jobs, people and opening hours are made up.",
    "Logotip: Študentski servis Maribor. Fotografije:": "Logo: Študentski servis Maribor. Photos:", "(brezplačna licenca).": "(free licence).",
    "Uporabljamo nujne piškotke za delovanje strani. Analitične piškotke uporabimo le z vašim soglasjem.": "We use essential cookies to run the site. Analytics cookies are used only with your consent.",
    "Sprejmi vse": "Accept all", "Samo nujni": "Essential only",

    // ---------- skupno ----------
    "Nazaj": "Back", "Naprej": "Next", "Pregled": "Overview", "Nadaljuj": "Continue", "Izbriši": "Delete", "Uredi": "Edit",
    "Potrdi": "Confirm", "Zavrni": "Reject", "Odobri": "Approve", "Shrani podatke": "Save details", "Pošiljaj mi obvestila po e-pošti (prijave, napotnice, status)": "Send me email notifications (applications, referrals, status)", "Shrani spremembe": "Save changes",
    "Izberi …": "Choose …", "npr.": "e.g.", "Vse": "All", "Novo": "New", "Datum": "Date", "Stanje": "State", "Status": "Status",
    "Številka": "Number", "Delodajalec": "Employer", "Študent": "Student", "Podjetje": "Company", "Oglas": "Ad", "Oglasi": "Ads",
    "Ime": "First name", "Priimek": "Last name", "Ime in priimek": "Full name", "E-pošta": "Email", "Telefon": "Phone", "Geslo": "Password",
    "Sporočilo": "Message", "Naslov": "Title", "Kategorija": "Category", "Besedilo": "Text", "Kraj": "Place", "Plačilo": "Pay",
    "Začetek": "Start", "Prevzem": "Delivery", "Šola": "School", "Delo": "Job", "Neto": "Net", "Ure": "Hours", "Ure:": "Hours:",
    "Uporabniki": "Users", "Prijave": "Applications", "Napotnice": "Referrals", "Potrdilo": "Certificate", "Zaslužek": "Earnings",
    "Veljaven": "Valid", "Potekel": "Expired", "V preverjanju": "Under review", "Aktiven": "Active", "Zaključen": "Closed",
    "Oddana": "Submitted", "Oddano": "Submitted", "Sprejeta": "Accepted", "Zavrnjena": "Rejected", "Potrjena": "Confirmed", "V obdelavi": "Processing",
    "Objavljeno": "Published", "po dogovoru": "by arrangement", "Po dogovoru": "By arrangement",
    "To polje je obvezno.": "This field is required.", "Izpolni to polje.": "Please fill in this field.", "Preveri vnos.": "Please check your input.",
    "Vpiši veljaven e-poštni naslov (npr. ime@primer.si).": "Enter a valid email address (e.g. name@example.com).",
    "Geslo mora imeti vsaj {} znakov.": "Password must be at least {} characters.", "Gesli se ne ujemata.": "Passwords do not match.",
    "Strežnik ni dosegljiv. Preveri povezavo in poskusi znova.": "The server cannot be reached. Check your connection and try again.",
    "Strežnik se zaganja ali ni dosegljiv. Poskusite znova čez nekaj sekund.": "The server is starting or unreachable. Try again in a few seconds.",
    "Napaka {}": "Error {}",
    "Jan": "Jan", "Feb": "Feb", "Mar": "Mar", "Apr": "Apr", "Maj": "May", "Jun": "Jun", "Jul": "Jul", "Avg": "Aug", "Sep": "Sep", "Okt": "Oct", "Nov": "Nov", "Dec": "Dec",
    "do {}": "until {}", "do": "until", "v evrih": "in euros",

    // ---------- vrste dela, filtri ----------
    "Strežba": "Catering", "strežba": "catering", "Delo v trgovini": "Retail work", "Računalniška dela": "IT work",
    "Računalniška dela, informatika": "IT work, computing", "Skladiščna dela": "Warehouse work", "Poučevanje": "Tutoring", "inštrukcije": "tutoring",
    "dostava s kolesom": "bike delivery", "Za dijake": "For secondary-school students", "Tudi za dijake": "Also for secondary-school students",
    "Vse vrste dela": "All job types", "Vse vrste": "All types", "Vse regije": "All regions", "Regija": "Region", "Vrsta dela": "Job type",
    "Iskanje": "Search", "Filtri": "Filters", "Trajanje": "Duration", "Razvrsti": "Sort", "Najnovejša": "Newest",
    "Najnižje plačilo": "Lowest pay", "Najvišje plačilo": "Highest pay", "Plačilo na uro (bruto)": "Hourly pay (gross)",
    "Najmanj na uro": "Minimum per hour", "Največ na uro": "Maximum per hour", "Priljubljene vrste dela": "Popular job types",
    "Delo od doma": "Remote work", "Do 6 mesecev": "Up to 6 months", "Dolgoročno": "Long-term", "Enkratno ali nekaj dni": "One-off or a few days",
    "Fleksibilno / po dogovoru": "Flexible / by arrangement", "Popoldne": "Afternoons", "Vikendi": "Weekends",
    "Samo dela, primerna za dijake": "Only jobs suitable for secondary-school students",
    "Počisti filtre": "Clear filters", "Počisti vse filtre": "Clear all filters", "Najdenih del:": "Jobs found:",
    "Išči po nazivu dela, podjetju, kraju ali šifri": "Search by job title, company, place or code",
    "Plačilo, kraj in delovni čas vidiš že na seznamu. Rezultati se posodobijo takoj, ko spremeniš filter.": "Pay, place and working hours are shown in the list. Results update as soon as you change a filter.",
    "Ni del, ki ustrezajo izbiri.": "No jobs match your selection.", "Odstrani kakšen filter ali poišči z drugo besedo.": "Remove a filter or try a different word.",
    "na uro, bruto": "per hour, gross", "{} /h bruto": "{} /h gross", "≈ {} /h neto": "≈ {} /h net",
    "Šifra {}": "Code {}", "Šifra {} · {}": "Code {} · {}", "Šifra {} · {}/h": "Code {} · {}/h", "Šifra nova": "Code: new",
    "{} – Prosta dela – Študentski servis Maribor": "{} – Available jobs – Študentski servis Maribor",

    // ---------- priljubljena (FZ-15) ----------
    "Priljubljena dela": "Saved jobs", "Shrani med priljubljene": "Save job", "Shranjeno med priljubljenimi": "Saved",
    "Odstrani iz priljubljenih": "Remove from saved", "Shrani med priljubljene: {}": "Save job: {}", "Odstrani iz priljubljenih: {}": "Remove from saved: {}",
    "Shranjeno med priljubljena dela.": "Added to saved jobs.", "Odstranjeno iz priljubljenih.": "Removed from saved jobs.",
    "{} shranjenih": "{} saved", "Dela shraniš s srčkom na kartici dela.": "Save jobs with the heart on a job card.",

    // ---------- stran dela ----------
    "Prijavi se na delo": "Apply for this job", "Pošlji prijavo": "Send application", "Sporočilo delodajalcu": "Message to the employer",
    "Kdaj lahko začneš in koliko ur na teden imaš čas?": "When can you start and how many hours a week are you available?",
    "Strinjam se, da servis moje podatke posreduje delodajalcu.": "I agree that the agency may pass my details to the employer.",
    "Vpiši telefonsko številko, npr. 041123456.": "Enter a phone number, e.g. 041123456.",
    "Izračunaj zaslužek za to delo": "Calculate earnings for this job", "Podobna dela": "Similar jobs",
    "Kaj boš delal": "What you will do", "Kaj pričakujemo": "What we expect", "Pokaži na zemljevidu": "Show on map",
    "Prijava je oddana.": "Application sent.", "Prijava je umaknjena.": "Application withdrawn.", "Prijava je zavrnjena.": "Application rejected.",
    "Prijava: {}": "Application: {}", "Umakni": "Withdraw",
    "Delodajalec te je izbral!": "The employer has chosen you!", "Delodajalec te je izbral.": "The employer has chosen you.",
    "Delodajalec je izbral drugega kandidata. Poglej podobna dela spodaj.": "The employer chose another candidate. See similar jobs below.",
    "Delodajalec je prejel tvojo prijavo. Ko te izbere, boš to videl tukaj in v Mojem računu.": "The employer has received your application. When they choose you, you will see it here and in My account.",
    "Oglas je zaključen": "This ad is closed", "Oglas je zaključen in ne sprejema novih prijav.": "This ad is closed and no longer accepts applications.",
    "Samo za študente": "Students only", "Oglase oddajajo podjetja": "Ads are posted by companies",
    "Prijavljeni ste kot podjetje. Na dela se lahko prijavijo samo študenti in dijaki.": "You are logged in as a company. Only students can apply for jobs.",
    "Za prijavo potrebuješ račun. Tako boš v Mojem računu videl, ali te je delodajalec izbral.": "You need an account to apply. Then you will see in My account whether the employer chose you.",
    "Zdaj naroči e-napotnico – brez nje dela ne smeš začeti.": "Now order an e-referral – you may not start work without one.",
    "Nadaljuj z napotnico": "Continue to referral", "Poišči še eno delo": "Find another job", "Poglej v Mojem računu": "View in My account",
    "Delo – Študentski servis Maribor": "Job – Študentski servis Maribor",

    // ---------- prijava, računi ----------
    "Prijava v Moj račun": "Log in to My account", "Pozabljeno geslo?": "Forgot your password?", "Še nimaš računa?": "No account yet?",
    "Testni študent": "Test student", "Testno podjetje": "Test company", "Včlani se kot študent": "Join as a student", "vpiši podjetje": "register a company",
    "ali": "or", "in": "and",
    "Za preizkus prototipa izpolni testni račun in klikni Prijava:": "To try the prototype, fill in a test account and click Log in:",
    "Za študente in podjetja. Študenti vidijo status, prijave in napotnice, podjetja pa svoje oglase in kandidate.": "For students and companies. Students see their status, applications and referrals; companies see their ads and candidates.",
    "Napačen e-poštni naslov ali geslo. Poskusi znova.": "Wrong email or password. Try again.",
    "Že si prijavljen": "You are already logged in", "Že ste prijavljeni": "You are already logged in",
    "Prijavljen si kot {}. Za nov račun se najprej odjavi.": "You are logged in as {}. Log out first to create a new account.",
    "Prijavljeni ste kot {}. Za nov račun podjetja se najprej odjavite.": "You are logged in as {}. Log out first to register a new company.",
    "Pozdravljeni, {}!": "Hello, {}!", "Živjo, {}!": "Hi, {}!", "Dobrodošel med člani, {}!": "Welcome aboard, {}!",
    "Tvoja članska številka je": "Your membership number is",
    ". Status velja do {}. Prijavljen si in se lahko prijaviš na dela.": ". Your status is valid until {}. You are logged in and can apply for jobs.",
    "Dobrodošli, {}! Prijavljeni ste in lahko takoj objavite oglas. Pogodbo o sodelovanju boste prejeli na {}.": "Welcome, {}! You are logged in and can post an ad right away. The cooperation agreement will be sent to {}.",
    "Račun podjetja je ustvarjen": "Company account created", "Na začetno stran": "To the home page",
    "Račun s tem e-naslovom že obstaja. Prijavi se ali uporabi drug naslov.": "An account with this email already exists. Log in or use another address.",
    "Pozabljeno geslo": "Forgotten password", "Pošlji povezavo": "Send link", "Povezava je poslana": "Link sent", "Nazaj na prijavo": "Back to login",
    "Vpiši e-naslov, s katerim se prijavljaš. Poslali ti bomo povezavo za novo geslo.": "Enter the email you log in with. We will send you a link to set a new password.",
    "Če račun s tem naslovom obstaja, smo nanj poslali povezavo za novo geslo. Velja 30 minut.": "If an account with this address exists, we have sent it a link to set a new password. It is valid for 30 minutes.",
    "Prototip ne pošilja e-pošte. Povezavo iz e-pošte lahko preizkusiš tukaj:": "The prototype sends no email. You can try the link from the email here:",
    "Odpri povezavo iz e-pošte": "Open the link from the email", "Nastavi novo geslo za": "Set a new password for", "svoj račun": "your account",
    "Novo geslo": "New password", "Ponovi geslo": "Repeat password", "Vsaj 8 znakov.": "At least 8 characters.", "Shrani geslo in se prijavi": "Save password and log in",
    "Povezavo za ponastavitev smo poslali na vaš e-naslov (če račun obstaja).": "We have sent a reset link to your email (if the account exists).",

    // ---------- včlanitev, vpis podjetja ----------
    "1. Osebni podatki": "1. Personal details", "2. Šola in bančni račun": "2. School and bank account", "Šola in račun": "School and account",
    "Osebni podatki": "Personal details",
    "Članstvo je brezplačno. Pripravi potrdilo o vpisu in številko svojega bančnega računa (TRR).": "Membership is free. Have your enrolment certificate and bank account number (IBAN) ready.",
    "Mlajši/a sem od 18 let (dijak/dijakinja)": "I am under 18 (secondary-school student)",
    "Za mladoletne potrebujemo": "For minors we need", "soglasje staršev ali skrbnika": "consent from a parent or guardian",
    ". Obrazec natisni na strani": ". Print the form on the page", ", ga podpiši s staršem in naloži sliko ali PDF.": ", sign it with a parent and upload a photo or PDF.",
    "Naloži soglasje staršev": "Upload parental consent", "Slika ali PDF podpisanega obrazca": "Photo or PDF of the signed form", "Uporabi testno soglasje": "Use test consent",
    "Naslov stalnega prebivališča": "Permanent address", "S tem naslovom se boš prijavljal.": "You will log in with this address.",
    "Številka TRR (IBAN)": "Bank account (IBAN)", "Na ta račun boš prejemal plačila za delo.": "Your pay will be sent to this account.",
    "Sprejemam splošne pogoje poslovanja.": "I accept the general terms and conditions.",
    "Strinjam se z obdelavo osebnih podatkov za namen posredovanja dela (GDPR).": "I agree to the processing of my personal data for job placement (GDPR).",
    "Želim prejemati obvestila o novih delih po e-pošti.": "I want to receive new job alerts by email.",
    "Davčna številka ima 8 števk.": "The tax number has 8 digits.", "IBAN se začne s SI56 in ima skupaj 19 znakov.": "The IBAN starts with SI56 and has 19 characters in total.",
    "Včlani me": "Sign me up", "Soglasje staršev": "Parental consent", "Šola ali fakulteta": "School or faculty",
    "Polni naziv podjetja": "Full company name", "Matična številka": "Registration number", "Davčna številka": "Tax number",
    "Naslov sedeža": "Registered address", "Kontaktna oseba": "Contact person", "Predvideno število študentov na mesec": "Expected number of students per month",
    "S tem naslovom se boste prijavljali v račun podjetja.": "You will log in to the company account with this address.",
    "Po vpisu prejmete pogodbo o sodelovanju in dostop do e-poslovalnice.": "After signing up you receive a cooperation agreement and access to the e-office.",
    "Ustvari račun podjetja": "Create company account", "Že imate račun?": "Already have an account?", "Vpis podjetja": "Company sign-up",
    "Matična številka ima 7 do 10 števk.": "The registration number has 7 to 10 digits.", "Vpiši telefonsko številko, npr. 022345678.": "Enter a phone number, e.g. 022345678.",
    "Davčna številka ima 8 števk (npr. SI12345678).": "The tax number has 8 digits (e.g. SI12345678).", "npr. gostinstvo": "e.g. hospitality",
    "Za oddajo oglasa potrebujete račun poslovnega partnerja. Vpis traja 2 minuti.": "To post an ad you need a business partner account. Signing up takes 2 minutes.",

    // ---------- status (FZ-16) ----------
    "Za novo šolsko leto potrebuješ potrdilo o vpisu. Postopek traja približno 2 minuti.": "For a new school year you need an enrolment certificate. It takes about 2 minutes.",
    "1. Tvoji podatki": "1. Your details", "2. Potrdilo o vpisu": "2. Enrolment certificate", "3. Preveri in potrdi": "3. Check and confirm",
    "Podatki": "Details", "Potrdilo o vpisu": "Enrolment certificate", "Članska številka": "Membership number", "Članska št.": "Membership no.",
    "Najdeš jo na članski izkaznici. Če je ne poznaš, polje pusti prazno.": "You will find it on your membership card. If you don't know it, leave the field empty.",
    "Šolsko leto": "School year", "status do 30. 9. 2027": "status until 30. 9. 2027", "status do 30. 9. 2028": "status until 30. 9. 2028",
    "Potrdilo dobiš v študentskem informacijskem sistemu ali v referatu. Na telefonu ga lahko tudi fotografiraš.": "Get the certificate from your student information system or student office. You can also photograph it with your phone.",
    "Povleci datoteko sem ali jo izberi": "Drag a file here or choose one", "Izberi datoteko": "Choose file", "PDF, JPG ali PNG, največ 5 MB": "PDF, JPG or PNG, up to 5 MB",
    "Uporabi testno potrdilo": "Use test certificate", "Datoteka je naložena. Lahko jo zamenjaš.": "File uploaded. You can replace it.", "Najprej naloži datoteko.": "Upload a file first.",
    "Potrjujem, da so podatki resnični, in se strinjam z obdelavo osebnih podatkov za vodenje članstva.": "I confirm the details are true and agree to the processing of my personal data for membership.",
    "Oddaj potrdilo v pregled": "Submit certificate for review", "Potrdilo je oddano": "Certificate submitted", "Potrdilo je oddano v pregled.": "Certificate submitted for review.",
    "Skrbnik ga bo pregledal, običajno isti delovni dan. Ko ga potrdi, dobiš e-pošto na {} in status bo veljaven do": "An administrator will review it, usually the same working day. Once confirmed, you get an email at {} and your status will be valid until",
    "Potrdilo čaka na pregled": "Certificate awaiting review", "Potrdilo ni bilo potrjeno:": "Certificate was not approved:", "Prejšnje potrdilo ni bilo potrjeno:": "Your previous certificate was not approved:",
    "Potrdilo za šolsko leto {} si oddal {}. Skrbnik ga pregleda običajno isti delovni dan. Ko ga potrdi, dobiš e-pošto in lahko naročiš napotnico.": "You submitted the certificate for school year {} on {}. An administrator usually reviews it the same working day. Once confirmed, you get an email and can order a referral.",
    "Potrdilo o vpisu za {} čaka na pregled": "Enrolment certificate for {} is awaiting review",
    "(oddano {}). Status bo veljaven, ko ga potrdi skrbnik.": "(submitted {}). Your status becomes valid once an administrator confirms it.",
    "{} Naloži novo potrdilo.": "{} Upload a new certificate.", "Naloži novo potrdilo": "Upload a new certificate",
    "potrdilo za {}": "certificate for {}", "potrdilo za": "certificate for", "Status v preverjanju": "Status under review",
    "Tvoje potrdilo o vpisu za {} pregleduje skrbnik. Ko ga potrdi, dobiš e-pošto in lahko naročiš napotnico.": "An administrator is reviewing your enrolment certificate for {}. Once confirmed, you get an email and can order a referral.",
    "Počakaj na potrditev statusa": "Wait for your status to be confirmed",
    "Tvoj status je veljaven": "Your status is valid", "Status veljaven do {}": "Status valid until {}", "Status je potekel {}": "Status expired {}", "Veljaven do {}": "Valid until {}",
    "Ni ti treba storiti ničesar. Status boš podaljšal ob začetku naslednjega šolskega leta – opomnili te bomo po e-pošti.": "Nothing to do. You will renew your status at the start of next school year – we will remind you by email.",
    "Status je vezan na tvoj račun. Prijavi se, pa ga podaljšaš v treh korakih.": "Your status is tied to your account. Log in and renew it in three steps.",
    "Prijavi se za podaljšanje statusa": "Log in to renew your status",
    "Prijavljeni ste kot podjetje. Status podaljšujejo študenti in dijaki.": "You are logged in as a company. Status is renewed by students.",
    "Podaljšaj status – Študentski servis Maribor": "Renew status – Študentski servis Maribor",

    // ---------- napotnica ----------
    "Naroči e-napotnico": "Order an e-referral", "Napotnico potrebuješ pred začetkom vsakega dela. Delodajalec jo prejme elektronsko.": "You need a referral before starting any job. The employer receives it electronically.",
    "1. Za katero delo?": "1. Which job?", "2. Osebni podatki": "2. Personal details", "3. Preveri in oddaj": "3. Check and submit",
    "Izberi delo …": "Choose a job …", "Delo, ki ga ni na seznamu": "A job not on the list", "Naziv podjetja": "Company name",
    "Če si se na delo prijavil prek strani, je že izbrano.": "If you applied through the site, the job is already selected.",
    "Predviden začetek": "Expected start", "Predvideno število ur": "Expected hours", "Št. študentske izkaznice": "Student card no.", "EMŠO": "Personal ID number (EMŠO)",
    "Testni EMŠO: 0101004500122": "Test EMŠO: 0101004500122", "EMŠO ima natanko 13 števk.": "EMŠO has exactly 13 digits.",
    "Kako želiš prejeti napotnico?": "How do you want to receive the referral?", "Elektronsko": "Electronically", "Delodajalec jo prejme takoj po potrditvi": "The employer receives it right after confirmation",
    "V poslovalnici": "At an office", "Prevzem naslednji delovni dan": "Pick up the next working day", "E-pošta za obvestila": "Email for notifications",
    "Strinjam se z obdelavo osebnih podatkov za izdajo napotnice (GDPR).": "I agree to the processing of my personal data to issue the referral (GDPR).",
    "Oddaj naročilo": "Submit order", "Napotnica je naročena": "Referral ordered", "Napotnica je naročena.": "Referral ordered.", "Napotnica je potrjena.": "Referral confirmed.",
    "Številka napotnice:": "Referral number:",
    ". Delodajalec jo prejme elektronsko, ti pa obvestilo po e-pošti, ko bo potrjena (običajno isti delovni dan).": ". The employer receives it electronically and you get an email when it is confirmed (usually the same working day).",
    "Napotnica je vezana na tvoj račun in veljaven status. Prijavi se ali se včlani.": "A referral is tied to your account and a valid status. Log in or join.",
    "Prijavi se za naročilo napotnice": "Log in to order a referral", "Najprej podaljšaj status": "Renew your status first",
    "Napotnico lahko izdamo le z veljavnim statusom dijaka ali študenta. Podaljšanje traja približno 2 minuti, potem te vrnemo sem in podatki o delu ostanejo izbrani.": "We can only issue a referral with a valid student status. Renewing takes about 2 minutes; then we bring you back here with the job still selected.",
    "Brez veljavnega statusa ne moreš naročiti napotnice.": "You cannot order a referral without a valid status.", "– brez veljavnega statusa ne moreš naročiti napotnice.": "– you cannot order a referral without a valid status.",
    "Prijavljeni ste kot podjetje. Napotnice naročajo študenti; naročene napotnice za vaše oglase vidite v": "You are logged in as a company. Referrals are ordered by students; you see referrals for your ads in",
    "{} – {} (šifra {})": "{} – {} (code {})",
    "npr. 40": "e.g. 40", "npr. E1234567": "e.g. E1234567", "Naroči napotnico – Študentski servis Maribor": "Order a referral – Študentski servis Maribor",

    // ---------- moj račun – študent ----------
    "Moje prijave": "My applications", "Moje prijave na dela": "My job applications", "Moje napotnice": "My referrals", "Moji podatki": "My details",
    "Moji podatki in zasebnost": "My data and privacy", "Prijave na dela": "Job applications", "Nova napotnica": "New referral", "Poglej prosta dela": "See available jobs",
    "Še nisi oddal nobene prijave.": "You haven't applied for any jobs yet.", "Še nimaš naročenih napotnic.": "You haven't ordered any referrals yet.",
    "{} sprejetih": "{} accepted", "naročene": "ordered", "Neto zaslužek {}": "Net earnings {}", "Neto zaslužek": "Net earnings", "Neto zaslužek po mesecih": "Net earnings by month",
    "še ni izplačil": "no payments yet", "Ko boš opravil prvo delo, boš tukaj videl zaslužek po mesecih.": "Once you complete your first job, your monthly earnings will appear here.",
    "Naroči napotnico, preden začneš z delom.": "Order a referral before you start work.",
    "Vpisane ure – {} ({})": "Logged hours – {} ({})", "bruto, prispevki {}, neto": "gross, contributions {}, net", "Članska številka {} · {}": "Membership number {} · {}",
    "šola ni vpisana": "no school entered", "Trenutno geslo": "Current password", "Spremeni geslo": "Change password", "TRR": "Bank account",
    "Podatki in geslo so shranjeni.": "Details and password saved.", "Podatki so shranjeni.": "Details saved.",
    "Po GDPR lahko kadar koli prenesete vse podatke, ki jih hranimo o vas, ali izbrišete račun skupaj s prijavami in napotnicami.": "Under GDPR you can download all data we hold about you at any time, or delete your account with its applications and referrals.",
    "Prenesi moje podatke (JSON)": "Download my data (JSON)", "Izbriši račun": "Delete account", "Res izbriši? Tega ni mogoče razveljaviti.": "Really delete? This cannot be undone.",
    "Trenutno geslo ni pravilno.": "The current password is incorrect.",

    // ---------- moj račun – podjetje (FZ-17) ----------
    "Aktivni oglasi": "Active ads", "objavljeni": "published", "Nove prijave": "New applications", "čakajo na odgovor": "awaiting reply", "Sprejeti kandidati": "Accepted candidates",
    "skupaj": "total", "za vaše oglase": "for your ads", "Prijave kandidatov": "Candidate applications", "Moji oglasi": "My ads", "Podatki podjetja": "Company details",
    "Napotnice za vaše oglase": "Referrals for your ads", "Ni novih prijav.": "No new applications.", "Na vaše oglase še ni prijav.": "No applications for your ads yet.",
    "Ko izbrani študent naroči napotnico, jo boste videli tukaj.": "When a chosen student orders a referral, you will see it here.",
    "Še nimate oglasov.": "You have no ads yet.", "Oddajte prvi oglas": "Post your first ad", "Oddaj prvi oglas": "Post your first ad",
    "Imate {} {} na vaše oglase.": "You have {} {} for your ads.", "novo prijavo": "new application", "novi prijavi": "new applications", "nove prijave": "new applications",
    "Poglej prijave": "View applications", "Poglej kandidate": "View candidates", "Poglej oglas": "View ad", "Sprejmi": "Accept", "Zaključi": "Close", "Ponovno objavi": "Republish",
    "Oglas je zaključen in ni več med prostimi deli.": "The ad is closed and no longer listed.", "Oglas je ponovno objavljen.": "The ad is published again.",
    "{} je sprejet(a). Študent to vidi v svojem računu.": "{} is accepted. The student sees this in their account.", "Res zavrni?": "Really reject?",
    "za »{}« · {}": "for “{}” · {}", "Poslovni partner · {} · {}": "Business partner · {} · {}", "(za spremembo nas kontaktirajte)": "(contact us to change this)",
    "Vpiši ure": "Log hours", "Opravljene ure": "Hours worked", "Ure so vpisane. Študent jih vidi v svojem računu.": "Hours saved. The student sees them in their account.",
    "Vpis je izbrisan.": "Entry deleted.", "Ure vpišete po dnevih. Če isti dan vpišete znova, se vpis popravi.": "Log hours per day. Logging the same day again corrects the entry.",
    "Skupaj {} × {} =": "Total {} × {} =", "bruto. Študent prejme": "gross. The student receives", "neto, vaš strošek z dajatvami je": "net; your cost including levies is",
    "Ure: {}": "Hours: {}",
    "Račun čaka na odobritev skrbnika.": "Your account is awaiting administrator approval.", "Vaš račun čaka na odobritev skrbnika.": "Your account is awaiting administrator approval.",
    "Oglase boste lahko oddali, ko vas odobrimo (običajno isti delovni dan). O odobritvi vas obvestimo po e-pošti.": "You can post ads once we approve you (usually the same working day). We will let you know by email.",
    "Oglas lahko pripravite, objavite pa ga boste lahko po odobritvi.": "You can prepare an ad now and publish it after approval.",

    // ---------- skrbnik (FZ-16) ----------
    "Skrbnik": "Administrator", "Pregled za skrbnika": "Administrator overview", "Potrdila o vpisu, nova podjetja in novice na enem mestu.": "Enrolment certificates, new companies and news in one place.",
    "Dostop imajo samo skrbniki": "Administrators only", "Prijavite se z računom skrbnika.": "Log in with an administrator account.",
    "Potrdila o vpisu": "Enrolment certificates", "{} čaka": "{} waiting", "Nova podjetja": "New companies", "Potrdi status": "Confirm status", "Zavrni in izbriši": "Reject and delete",
    "Razlog zavrnitve": "Reason for rejection", "Razlog zavrnitve, npr. potrdilo je za lansko leto": "Reason for rejection, e.g. the certificate is for last year",
    "Ni potrdil, ki bi čakala na pregled.": "No certificates awaiting review.", "Ni podjetij, ki bi čakala na odobritev.": "No companies awaiting approval.",
    "{} · {} · oddano {}": "{} · {} · submitted {}", "Šolsko leto {} · {}": "School year {} · {}", "Odpri potrdilo ({})": "Open certificate ({})", "Potrdilo ni priloženo.": "No certificate attached.",
    "Davčna {} · {} · vpis {}": "Tax no. {} · {} · registered {}", "dejavnost ni vpisana": "no activity entered",
    "Objavi novico": "Publish news", "Novica je objavljena na strani Novice in na začetni strani.": "The news item is published on the News page and the home page.",
    "Novica je izbrisana.": "News item deleted.", "Shranjeno. Uporabnik je obveščen po e-pošti.": "Saved. The user has been notified by email.",
    "Vpiši razlog zavrnitve, da ga študent razume.": "Enter a reason so the student understands the rejection.",
    "Pomembno": "Important", "Nagradna igra": "Giveaway", "Obvestilo": "Notice", "Oglasna deska": "Notice board",
    "Skrbnik – Študentski servis Maribor": "Administrator – Študentski servis Maribor",

    // ---------- oddaja oglasa ----------
    "Oddaja oglasa": "Post an ad", "Oddaj oglas": "Post ad", "Uredi oglas": "Edit ad", "O delu": "About the job", "Naziv dela": "Job title", "Opis dela": "Job description",
    "Kraj dela": "Job location", "Delovni čas": "Working hours", "Bruto urna postavka (€)": "Gross hourly rate (€)", "Neto urna postavka (€)": "Net hourly rate (€)",
    "Najmanj zakonska minimalna urna postavka.": "At least the statutory minimum hourly rate.",
    "Delo je primerno tudi za dijake (mladoletne)": "Also suitable for secondary-school students (minors)",
    "Kaj bo študent delal in kaj pričakujete?": "What will the student do and what do you expect?", "npr. Maribor – Lent": "e.g. Maribor – Lent",
    "npr. Pomoč v strežbi": "e.g. Catering assistant", "npr. Vikendi, 8.00–16.00": "e.g. Weekends, 8.00–16.00",
    "Strinjam se s splošnimi pogoji poslovanja in obdelavo podatkov (GDPR – podjetja).": "I agree to the general terms and data processing (GDPR – companies).",
    "Med izpolnjevanjem sproti vidite, kako bo oglas videti študentom.": "As you type, you see how students will see the ad.",
    "Predogled oglasa": "Ad preview", "Predogled": "Preview", "Vaš oglas": "Your ad", "Vaše podjetje": "Your company", "Bruto za študente": "Gross for students",
    "Oglas je med prostimi deli takoj, ko ga oddate. Strošek dela izračunate v": "The ad is listed as soon as you post it. Calculate the labour cost in the", "izračunu stroška": "cost calculator",
    "Oglas je objavljen": "Ad published", "Oglas je posodobljen": "Ad updated",
    "Oglas »{}« (šifra {}) je zdaj med prostimi deli. Prijave kandidatov boste videli v Mojem računu.": "The ad “{}” (code {}) is now listed. You will see candidate applications in My account.",
    "Spremembe oglasa »{}« (šifra {}) so takoj vidne med prostimi deli.": "Changes to the ad “{}” (code {}) are visible immediately.",
    "Prijavite se kot podjetje": "Log in as a company",
    "Prijavljeni ste kot študent. Za oddajo oglasa se odjavite in prijavite z računom podjetja.": "You are logged in as a student. To post an ad, log out and log in with a company account.",
    "Na vaš oglas": "On your ad", "na uro z dajatvami. Študent prejme": "per hour including levies. The student receives", "Vas stane": "Costs you",
    "Oddaja oglasa za delo – Študentski servis Maribor": "Post a job ad – Študentski servis Maribor",

    // ---------- kalkulatorja ----------
    "Iz bruto zneska": "From gross", "Iz neto zneska": "From net", "Način izračuna": "Calculation mode", "Število ur": "Number of hours", "Tvoj zaslužek": "Your earnings",
    "Vpiši urno postavko in število ur. Rezultat se izračuna sproti.": "Enter the hourly rate and number of hours. The result updates as you type.",
    "Bruto zaslužek": "Gross earnings", "Prispevki ({} %)": "Contributions ({} %)", "Neto izplačilo": "Net payout", "Kako računamo?": "How do we calculate?",
    "Od bruto zneska se odvedejo prispevki za pokojninsko in invalidsko zavarovanje (15,5 %). Akontacija dohodnine se ne odvaja, če ne presežeš letne olajšave – več na strani": "Pension and disability insurance contributions (15.5 %) are deducted from the gross amount. No income tax advance is withheld unless you exceed the annual allowance – more on the page",
    ". Izračun je informativen.": ". The calculation is indicative.", "Za podjetja:": "For companies:", "izračun skupnega stroška dela": "total labour cost calculator",
    "Informativni izračun stroška dela": "Indicative labour cost calculation", "Koliko podjetje stane študentsko delo, vključno z dajatvami.": "What student work costs a company, including levies.",
    "Število študentov": "Number of students", "Ure na študenta": "Hours per student", "Strošek za podjetje": "Cost to the company",
    "Dajatve in prispevki ({} %)": "Levies and contributions ({} %)", "Skupni strošek podjetja": "Total cost to the company", "Študent prejme neto": "Student receives net",
    "Izračun je informativen. Stopnja dajatev je v prototipu nastavljena na enem mestu (": "The calculation is indicative. The levy rate is set in one place in the prototype (",
    "), da jo je ob spremembi zakonodaje lahko posodobiti. Pred objavo jo preverite na portalu FURS.": ") so it is easy to update when the law changes. Check it on the FURS portal before going live.",
    "Kalkulator zaslužka – Študentski servis Maribor": "Earnings calculator – Študentski servis Maribor",
    "Izračun stroška dela – Študentski servis Maribor": "Labour cost calculator – Študentski servis Maribor",
    "Podroben izračun": "Detailed calculation", "Koliko dobiš neto?": "How much do you take home?", "Izračunaj zaslužek": "Calculate earnings", "Kalkulator": "Calculator",
    "Izračun stroška": "Cost calculator",

    // ---------- začetna stran ----------
    "Študentsko delo, napotnica in status – vse na enem mestu.": "Student work, referrals and status – all in one place.",
    "Poišči delo v svoji regiji, se prijavi in naroči e-napotnico kar s telefona. Brez čakanja v vrsti.": "Find a job in your region, apply and order an e-referral right from your phone. No queues.",
    "Kaj iščeš?": "What are you looking for?", "npr. strežba, programer, inventura": "e.g. catering, programmer, stocktaking",
    "aktivnih oglasov": "active ads", "Z vami že od leta 1961": "With you since 1961", "Najnovejša prosta dela": "Latest jobs", "Vsa prosta dela": "All jobs",
    "Novo ta teden": "New this week", "Prvič pri nas?": "First time here?", "Do prvega dela v treh korakih": "Your first job in three steps", "V 3 korakih, tudi s telefona": "In 3 steps, even from your phone",
    "Včlani se na spletu.": "Join online.", "Potrebuješ potrdilo o vpisu in številko TRR.": "You need an enrolment certificate and your bank account number.",
    "Poišči delo in se prijavi.": "Find a job and apply.", "Plačilo in delovni čas vidiš že na seznamu.": "Pay and working hours are shown in the list.",
    "Naroči e-napotnico.": "Order an e-referral.", "Delodajalec jo prejme elektronsko, plačilo pa dobiš na račun.": "The employer receives it electronically and you get paid to your account.",
    "Potrebujete študente? Oglas objavite v petih minutah.": "Need students? Post an ad in five minutes.",
    "Oddajte oglas, sproti vidite strošek dela, napotnice pa prejmete elektronsko.": "Post an ad, see the labour cost as you go and receive referrals electronically.",
    "Oddaj oglas za delo": "Post a job ad", "Novice in obvestila": "News and notices", "Vse novice": "All news",
    "Sestanek ekipe v pisarni": "Team meeting in an office", "Trije študenti se smejijo za mizo s prenosnikoma": "Three students laughing at a table with laptops",
    "Študentski servis Maribor – študentsko delo in napotnice": "Študentski servis Maribor – student work and referrals",

    // ---------- ostale strani ----------
    "Pomembni roki, nagradne igre in nasveti za študente in podjetja.": "Key deadlines, giveaways and tips for students and companies.", "Kategorije novic": "News categories",
    "Novice – Študentski servis Maribor": "News – Študentski servis Maribor",
    "Vse poslovalnice z naslovi in urniki na enem zaslonu. Večino stvari pa lahko urediš tudi na spletu.": "All offices with addresses and opening hours on one screen. Most things can also be done online.",
    "Ni ti treba v poslovalnico za": "You don't need to visit an office for", "napotnico": "a referral", "– vse to urediš na spletu.": "– you can do all of it online.",
    "Urniki in telefonske številke v prototipu so vzorčni podatki.": "Opening hours and phone numbers in the prototype are sample data.",
    "Poslovalnice – Študentski servis Maribor": "Offices – Študentski servis Maribor",
    "Pišite nam ali pokličite. Odgovorimo v 1 delovnem dnevu.": "Write or call us. We reply within 1 working day.", "Pošljite sporočilo": "Send us a message",
    "Pošlji sporočilo": "Send message", "Sem": "I am", "Status in članstvo": "Status and membership", "Oglas za delo": "Job ad", "Drugo": "Other",
    "Srednja šola (dijak)": "Secondary school", "Druga šola": "Other school", "Univerza v Ljubljani": "University of Ljubljana", "več kot 50": "more than 50", "Študent ali dijak": "A student", "Tema": "Topic", "Sedež podjetja": "Head office",
    "Vse poslovalnice in urniki": "All offices and opening hours", "E-pošta:": "Email:", "Telefon:": "Phone:", "Kontakt:": "Contact:", "(vzorčna številka)": "(sample number)",
    "Sporočilo je poslano": "Message sent", "Odgovorili vam bomo v 1 delovnem dnevu.": "We will reply within 1 working day.",
    "Kontakt – Študentski servis Maribor": "Contact – Študentski servis Maribor",
    "Študentski servis Maribor že od leta 1961 povezuje dijake in študente s podjetji.": "Since 1961 Študentski servis Maribor has connected students with companies.",
    "Več kot šest desetletij posredujemo dijaška in študentska dela. Članom in poslovnim partnerjem urejamo napotnice, obračun in izplačila, svetujemo pri dohodnini in pomagamo pri iskanju prvega dela.": "For more than six decades we have arranged student jobs. We handle referrals, payroll and payments for members and business partners, advise on income tax and help find a first job.",
    "Iz Maribora, za vso vzhodno Slovenijo": "From Maribor, for all of eastern Slovenia", "Podatki o podjetju": "Company details", "Naziv": "Name", "Sedež": "Head office",
    "Dejavnost": "Activity", "78.200 – posredovanje začasne delovne sile": "78.200 – temporary employment agency activities", "ustanovitev": "founded", "poslovalnic": "offices",
    "Naše storitve: objava prostih delovnih mest, izbor kandidatov, izdaja in obračun napotnic, nakazila na TRR, informiranje in svetovanje študentom in podjetjem.": "Our services: job listings, candidate selection, issuing and settling referrals, bank payments, information and advice for students and companies.",
    "Podatki so povzeti s trenutne javne spletne strani servisa.": "Details are taken from the agency's current public website.", "Stari most čez Dravo v Mariboru": "The Old Bridge over the Drava in Maribor",
    "O podjetju – Študentski servis Maribor": "About us – Študentski servis Maribor",
    "Študentska pomoč za vaše podjetje": "Student help for your company",
    "Objavite oglas, izberite kandidate in prejmite napotnice elektronsko. Obračun in plačila uredimo mi.": "Post an ad, choose candidates and receive referrals electronically. We handle payroll and payments.",
    "Vpis partnerja": "Partner sign-up", "Predpisi": "Regulations", "Zakaj Študentski servis Maribor": "Why Študentski servis Maribor",
    "1 dan": "1 day", "do objave oglasa": "to publish an ad", "leto ustanovitve": "year founded", "poslovalnic v vzhodni Sloveniji": "offices in eastern Slovenia",
    "Od oglasa do prvega delovnega dne": "From ad to first working day", "Vpis poslovnega partnerja.": "Business partner sign-up.",
    "Enkrat podpišete pogodbo in dobite dostop do e-poslovalnice.": "Sign the agreement once and get access to the e-office.", "Oddaja oglasa.": "Posting an ad.",
    "Oglas pregledamo in objavimo v 1 delovnem dnevu.": "We review and publish the ad within 1 working day.", "Izbira kandidatov.": "Choosing candidates.",
    "Prijave prejmete po e-pošti s kontaktnimi podatki.": "You receive applications by email with contact details.", "Napotnica in obračun.": "Referral and payroll.",
    "Študent naroči napotnico, vi potrdite ure, mi izstavimo račun.": "The student orders a referral, you confirm the hours, we issue the invoice.",
    "Vse za podjetja na enem mestu": "Everything for companies in one place", "Obrazec s predogledom oglasa": "Form with ad preview",
    "Koliko vas stane ura študentskega dela": "What an hour of student work costs you", "Pogodba in dostop do e-poslovalnice": "Agreement and e-office access",
    "Zakonodaja in koristne informacije": "Legislation and useful information", "e-poslovalnica za partnerje": "e-office for partners", "Delavci v skladišču med policami": "Workers between warehouse shelves",
    "Za podjetja – Študentski servis Maribor": "For companies – Študentski servis Maribor",
    "Predpisi in koristne informacije": "Regulations and useful information", "Kratek pregled pravil, ki veljajo za študentsko delo.": "A short overview of the rules for student work.",
    "Kdo lahko opravlja študentsko delo?": "Who can do student work?",
    "Dijaki in študenti s statusom, ki so dopolnili 15 let, ter brezposelne osebe do 26 let, vpisane v izobraževanje odraslih. Za mladoletne je potrebno soglasje staršev.": "Secondary-school and university students with status aged 15 or over, and unemployed people up to 26 enrolled in adult education. Minors need parental consent.",
    "Ali je urna postavka omejena?": "Is the hourly rate regulated?",
    "Da, zakon določa minimalno bruto urno postavko, ki se usklajuje vsako leto. Oglasa z nižjo postavko ne moremo objaviti.": "Yes, the law sets a minimum gross hourly rate, adjusted every year. We cannot publish an ad with a lower rate.",
    "Katere dajatve plača podjetje?": "Which levies does the company pay?",
    "Koncesijsko dajatev, dodatno koncesijsko dajatev ter prispevke za pokojninsko in zdravstveno zavarovanje. Informativni znesek vidite v": "The concession levy, the additional concession levy and pension and health insurance contributions. You can see an estimate in the",
    "Ali potrebujemo napotnico pred začetkom dela?": "Do we need a referral before work starts?",
    "Da. Študent ne sme začeti dela brez veljavne napotnice. V e-poslovalnici vidite vse napotnice za svoje podjetje.": "Yes. A student may not start work without a valid referral. In the e-office you see all referrals for your company.",
    "Kako hitro moramo plačati račun?": "How quickly must we pay the invoice?", "Rok plačila je določen v pogodbi o sodelovanju, običajno 8 dni od izdaje računa.": "The payment term is set in the cooperation agreement, usually 8 days from the invoice date.",
    "Uradni viri: Zakon o urejanju trga dela, portal FURS – študentsko delo. V prototipu so povzetki poenostavljeni.": "Official sources: Labour Market Regulation Act, FURS portal – student work. Summaries are simplified in the prototype.",
    "Predpisi in koristne informacije – Študentski servis Maribor": "Regulations and useful information – Študentski servis Maribor",
    "Odgovori na najpogostejša vprašanja in vsi dokumenti na enem mestu.": "Answers to common questions and all documents in one place.", "Pogosta vprašanja": "Frequently asked questions",
    "Ali moram oddati napoved za dohodnino?": "Do I have to file an income tax return?",
    "Ne. Finančna uprava (FURS) ti pošlje informativni izračun dohodnine. Preveri ga in se pritoži le, če podatki niso pravilni.": "No. The Financial Administration (FURS) sends you a provisional tax calculation. Check it and object only if the data are wrong.",
    "Ali bodo starši izgubili olajšavo za vzdrževanega člana?": "Will my parents lose the dependant allowance?",
    "Starši olajšavo izgubijo, če tvoj letni dohodek preseže zakonsko mejo. Mejo za tekoče leto preveri na spletni strani FURS ali nas pokliči.": "Your parents lose the allowance if your annual income exceeds the legal limit. Check this year's limit on the FURS website or call us.",
    "Kdaj dobim plačilo za opravljeno delo?": "When do I get paid?", "Plačilo nakažemo na tvoj TRR v 2 delovnih dneh po tem, ko delodajalec poravna račun.": "We pay into your bank account within 2 working days after the employer pays the invoice.",
    "Kaj, če izgubim študentski status med letom?": "What if I lose my student status during the year?",
    "Delo lahko opravljaš do konca meseca, v katerem je status prenehal. Za nova dela potrebuješ veljaven status.": "You can keep working until the end of the month in which your status ended. New jobs require a valid status.",
    "Kje vidim, koliko sem zaslužil letos?": "Where can I see how much I earned this year?", "Mojem računu": "My account", "je pregled zaslužka po mesecih in seznam napotnic.": "has your monthly earnings and a list of referrals.",
    "Obrazci in dokumenti": "Forms and documents", "Prenesi": "Download", "Pristopna izjava za člane": "Membership application form", "Izjava za mladoletne (soglasje staršev)": "Statement for minors (parental consent)",
    "Vloga za spremembo TRR": "Bank account change request", "Potrdilo o izplačanih dohodkih (vloga)": "Certificate of income paid (request)", "GDPR – privolitev članov": "GDPR – member consent",
    "Večino vlog lahko oddaš tudi brez obrazca:": "Most requests can be made without a form:", "včlanitev": "joining", "napotnica": "referral", "podaljšanje statusa": "status renewal", "so na voljo na spletu.": "are available online.",
    "V prototipu prenos dokumentov ni na voljo.": "Document download is not available in the prototype.",
    "Dohodnina in obrazci – Študentski servis Maribor": "Income tax and forms – Študentski servis Maribor",
    "Te strani ne najdemo": "We can't find this page", "Napaka 404": "Error 404", "Iskanje del": "Job search", "Išči dela": "Search jobs", "Poišči delo, npr. strežba": "Find a job, e.g. catering",
    "Povezava je morda zastarela ali pa je oglas že zaključen. Poskusi z iskanjem ali pojdi na eno od glavnih strani.": "The link may be out of date or the ad may be closed. Try searching or go to one of the main pages.",
    "Stran ne obstaja – Študentski servis Maribor": "Page not found – Študentski servis Maribor",
    "Prijava – Študentski servis Maribor": "Log in – Študentski servis Maribor", "Moj račun – Študentski servis Maribor": "My account – Študentski servis Maribor",
    "Prosta dela – Študentski servis Maribor": "Available jobs – Študentski servis Maribor", "Včlani se – Študentski servis Maribor": "Join – Študentski servis Maribor",
    "Vpis poslovnega partnerja – Študentski servis Maribor": "Business partner sign-up – Študentski servis Maribor",
    "Pozabljeno geslo – Študentski servis Maribor": "Forgotten password – Študentski servis Maribor",

    // ---------- sporočila strežnika ----------
    "Če račun obstaja, smo vam poslali povezavo za ponastavitev.": "If the account exists, we have sent you a reset link.",
    "Datoteka je prevelika (največ 5 MB) ali neveljavna.": "The file is too large (max 5 MB) or invalid.",
    "Delo ne obstaja ali je oglas zaključen.": "The job does not exist or the ad is closed.", "Delo ne obstaja.": "The job does not exist.",
    "EMŠO ni veljaven (13 števk s pravilno kontrolno števko).": "EMŠO is not valid (13 digits with a correct check digit).",
    "Geslo mora imeti vsaj 8 znakov.": "Password must be at least 8 characters.", "Ime je obvezno.": "Name is required.",
    "Izberi delo ali vpiši delodajalca.": "Choose a job or enter an employer.", "Izberi šolsko leto.": "Choose a school year.",
    "Na to delo si se že prijavil.": "You have already applied for this job.", "Napačen e-naslov ali geslo.": "Wrong email or password.",
    "Napotnica ne obstaja.": "The referral does not exist.", "Naslov in besedilo novice sta obvezna.": "News title and text are required.",
    "Naziv podjetja je obvezen.": "Company name is required.", "Naziv, vrsta dela in urna postavka so obvezni.": "Title, job type and hourly rate are required.",
    "Neveljaven e-naslov ali prekratko geslo (vsaj 8 znakov).": "Invalid email or password too short (at least 8 characters).",
    "Neveljaven JSON.": "Invalid JSON.", "Neveljavna vloga.": "Invalid role.", "Neveljavno stanje.": "Invalid state.", "Ni najdeno.": "Not found.",
    "Nimate dostopa.": "Access denied.", "Oglas ne obstaja.": "The ad does not exist.", "Podjetje ne obstaja.": "The company does not exist.",
    "Potrdilo ni na voljo.": "Certificate not available.", "Povezava je neveljavna ali je potekla. Zahtevaj novo.": "The link is invalid or has expired. Request a new one.",
    "Pričakovan JSON.": "JSON expected.", "Prijava je potrebna.": "Login required.", "Prijava ne obstaja.": "The application does not exist.",
    "Prijave ni mogoče umakniti.": "The application cannot be withdrawn.", "Soglasje za posredovanje podatkov je obvezno.": "Consent to share your details is required.",
    "Status ni veljaven. Najprej podaljšaj status.": "Your status is not valid. Renew your status first.",
    "Tvoja zahteva za podaljšanje že čaka na pregled.": "Your renewal request is already awaiting review.",
    "Tvoje potrdilo o vpisu še čaka na pregled skrbnika. Ko ga potrdi, lahko naročiš napotnico.": "Your enrolment certificate is still awaiting administrator review. Once confirmed, you can order a referral.",
    "Ure lahko vpišete šele, ko potrdite napotnico.": "You can log hours only after confirming the referral.", "Ure morajo biti med 0,5 in 16 na dan.": "Hours must be between 0.5 and 16 per day.",
    "Vaš račun čaka na odobritev skrbnika. Oglase boste lahko oddali po odobritvi (običajno isti delovni dan).": "Your account is awaiting administrator approval. You can post ads after approval (usually the same working day).",
    "Vpiši veljaven datum, ki ni v prihodnosti.": "Enter a valid date that is not in the future.", "Zahteva ne obstaja ali je že rešena.": "The request does not exist or has already been handled.",
  };

  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exact = new Map(), pats = [];
  for (const [k, v] of Object.entries(EN)) {
    if (k.includes("{}")) pats.push({ re: new RegExp("^" + k.split("{}").map(escRe).join("([\\s\\S]+?)") + "$"), v, w: k.replace(/\{\}/g, "").length });
    else exact.set(k, v);
  }
  pats.sort((a, b) => b.w - a.w);   // daljši (bolj določen) vzorec ima prednost

  function t(s) {
    if (lang !== "en" || !s) return s;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = m[2].replace(/\s+/g, " ");
    if (!core || !/[A-Za-zČŠŽčšž]/.test(core)) return s;
    let r = exact.get(core);
    if (r === undefined) for (const p of pats) {
      const g = p.re.exec(core); if (!g) continue;
      let i = 1; r = p.v.replace(/\{(\d?)\}/g, (_, n) => t(n ? g[Number(n)] : g[i++]));
      break;
    }
    return r === undefined ? s : m[1] + r + m[3];
  }

  const ATTRS = ["placeholder", "aria-label", "title", "alt", "data-msg", "data-next-label"];
  function prevedi(n) {
    if (n.nodeType === 3) {
      const p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
      if (p.nodeName === "OPTION" && !p.hasAttribute("value")) p.setAttribute("value", p.textContent);   // vrednost za strežnik ostane slovenska
      const v = t(n.data); if (v !== n.data) n.data = v;
      return;
    }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.nodeName) || n.hasAttribute("data-no-i18n")) return;
    for (const a of ATTRS) if (n.hasAttribute(a)) { const v = n.getAttribute(a), w = t(v); if (w !== v) n.setAttribute(a, w); }
    n.childNodes.forEach(prevedi);
  }

  if (lang === "en") {
    document.title = t(document.title);
    new MutationObserver(ms => ms.forEach(m => {
      if (m.type === "childList") m.addedNodes.forEach(prevedi);
      else if (m.type === "characterData") prevedi(m.target);
      else if (m.type === "attributes") { const v = m.target.getAttribute(m.attributeName), w = t(v); if (v && w !== v) m.target.setAttribute(m.attributeName, w); }
    })).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    if (document.body) prevedi(document.body);
    document.addEventListener("DOMContentLoaded", () => { prevedi(document.body); document.title = t(document.title); });
  }

  function nastavi(l) { try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); }
  return { lang, t, nastavi, EN };
})();
