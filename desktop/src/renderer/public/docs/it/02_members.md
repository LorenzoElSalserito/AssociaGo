# 2. Gestione soci

La sezione **Soci** contiene l'anagrafica delle persone iscritte all'associazione e le loro iscrizioni.

## 2.1 Elenco soci

La tabella mostra nome, email, ruolo, scadenza e stato di ciascun socio.
- **Cerca soci...** filtra per nome, cognome o email.
- Le azioni di ogni riga sono **Modifica**, **Rinnova iscrizione** e **Cessa iscrizione**; per i soci usciti **Riammetti**. I soci usciti sono nascosti: l'interruttore **Mostra … soci usciti** li fa ricomparire.
- In alto trovi **Libro soci**, **Informativa privacy** e, se l'aggiornamento ha lasciato dati da sistemare, un avviso con il pulsante **Inizia** (vedi 2.6).
- Nelle associazioni di tipo **ASD** compare anche lo stato del certificato medico sportivo. In cima all'elenco un avviso segnala i certificati scaduti e quelli che scadono entro 30 giorni.

## 2.2 Nuovo socio e modifica

Premi **Aggiungi socio**, oppure usa *Registra nuovo socio* dalla Dashboard o "Nuovo socio" dalla ricerca funzioni (<kbd>Ctrl</kbd>+<kbd>K</kbd>).

### Dati anagrafici
- **Nome**, **Cognome**, **Data di nascita** e **Sesso** sono obbligatori.
- **Codice catastale** è il codice del comune di nascita (es. H501 per Roma).
- **Codice fiscale** è obbligatorio. Il pulsante **Calcola** lo ricava da nome, cognome, data di nascita, sesso e codice catastale.
- Contatti: **Email**, **Telefono**, **Indirizzo**, **Città**, **CAP**.

> **Una sola anagrafica.** Ogni persona compare una volta sola, anche se è socia di più associazioni o volontaria. Se il codice fiscale che inserisci è già registrato, AssociaGo lo segnala e usa la stessa persona invece di crearne un doppione; se è già socia di questa associazione, il salvataggio viene rifiutato.

### Iscrizione
- **Numero tessera**: campo libero, ma unico nell'associazione: se il numero è già di un altro socio l'app lo dice e non salva. Lasciato vuoto, il socio resta senza tessera.
- **Data di registrazione (arrivo del pagamento)**: obbligatoria, non può essere nel futuro. Vale anche come data del pagamento.
- **Tipologia / cariche**: puoi spuntarne più di una (Socio Ordinario, Socio Fondatore, Socio Onorario, Presidente, Vice presidente, Segretario, Tesoriere, Consigliere).

### Quota associativa
Solo per un nuovo socio, **Registra pagamento quota associativa** crea anche l'entrata in Finanze:
- importo proposto 20,00 €, modificabile;
- metodo a scelta tra Contanti, Bonifico, POS / carta e PayPal.

In modifica la casella non è disponibile: i pagamenti successivi si registrano in Finanze. Il formato tessera e la quota base delle Impostazioni non vengono ancora applicati automaticamente in questo modulo.

### Certificato medico sportivo (solo ASD)
La sezione **Certificato medico sportivo** raccoglie:
- tipo (Agonistico o Non agonistico);
- data di rilascio e di scadenza;
- medico certificatore, struttura e note.

### Consensi

Quando modifichi una persona già registrata, il riquadro **Consensi** mostra che cosa ha accettato: il consenso, la **Base giuridica**, il giorno in cui è stato dato, **Valido fino al** e lo stato (**Valido**, **Scaduto** o **Ritirato**). Per aggiungerne uno scegli il **Consenso** (Comunicazioni informative via email, Trattamento dei dati per l'iscrizione, Foto e video, Comunicazione dei dati a terzi), la base giuridica e, se serve, l'ultimo giorno di validità, poi premi **Registra consenso**. **Ritira**, dopo una conferma, chiude il consenso da quel momento: resta nello storico con la data del ritiro. Per una persona nuova il riquadro compare dopo il primo salvataggio. I messaggi informativi (capitolo 15) arrivano solo a chi ha un consenso valido alle comunicazioni informative via email.

## 2.3 Rinnovo e cessazione

- **Rinnova iscrizione** chiede conferma e sposta la scadenza a **un anno da oggi**. Il rinnovo non registra pagamenti: la quota va registrata in Finanze.
- **Cessa iscrizione** apre un modulo con il motivo (**Dimissioni**, **Esclusione**, **Decesso**), la **data di uscita** (non prima dell'ammissione) e le note per il libro soci. Il socio non viene cancellato: resta in anagrafica e nel libro soci con la data di uscita.
- **Riammetti** riapre l'iscrizione di un socio uscito; il libro soci annota la riammissione.

## 2.4 Import ed export (ODS, Excel, CSV, JSON)

Premi **Importa o esporta soci** per aprire il pannello.

### Caricamento massivo con un foglio di calcolo
1. Premi **Scarica il modello (.ods)**: è in formato OpenDocument, aperto e libero, e si apre con LibreOffice e con qualunque foglio di calcolo. Se usi Excel, premi **Modello Excel (.xlsx)**: il contenuto è lo stesso. Il file ha tre fogli:
   - **members**: il foglio da compilare, una riga per socio. La prima riga contiene i nomi delle colonne (non modificarla), la seconda le etichette leggibili. Stato e sesso hanno un menu a tendina.
   - **examples**: tre esempi pronti da copiare, **mai importati**:
     - *Mario Rossi*, socio completo con codice fiscale, attivo;
     - *Giulia Bianchi*, senza codice fiscale e con due cariche (`MEMBER,SECRETARY`, separate da virgola);
     - *Luca Verdi*, socio **dimesso**: stato `RESIGNED`, con data e motivo dell'uscita.
   - **istruzioni**: cosa scrivere in ogni colonna.
2. Compila il foglio **members**, salva e scegli il file con **File ODS, Excel, CSV o JSON**.
3. Premi **Genera anteprima**, controlla il riepilogo, poi **Conferma importazione**.

Regole:
- obbligatori nome, cognome e data di ammissione; per gli stati di uscita (`RESIGNED`, `EXCLUDED`, `DECEASED`) anche la **data di uscita**;
- date nel formato `AAAA-MM-GG` oppure `GG/MM/AAAA`, o come date del foglio di calcolo;
- la persona viene riconosciuta **solo dal codice fiscale**. Se una riga ha la stessa email di una persona già registrata ma nessun codice fiscale in comune, viene importata come persona nuova e finisce in **Completa i dati** come possibile doppione, da verificare tu;
- se una riga non è valida, l'importazione viene bloccata e nessun dato viene scritto;
- i soci già iscritti vengono saltati, senza sovrascrivere dati;
- limite di 5000 righe e 5 MB per file.

### CSV e JSON
**Esempio CSV** / **Esempio JSON** scaricano gli stessi esempi in quei formati; **Esporta** scarica tutti i soci attuali in ODS, Excel, CSV o JSON. Nell'export CSV le celle che iniziano con `=`, `+`, `-` o `@` sono protette, così i fogli di calcolo non le eseguono come formule.

## 2.5 Libro soci

Il **Libro soci** (menu Persone, o pulsante nella pagina Soci) è il registro obbligatorio per legge di ammissioni e uscite. AssociaGo lo scrive da solo a ogni ammissione, modifica dei dati, uscita e riammissione, e non permette di cancellarne le righe.
- Ogni iscrizione ha un **numero progressivo**, i dati della persona, la tessera, la data di ammissione e quella di uscita con il motivo.
- **Anno** mostra chi era socio in quell'anno (ammesso entro l'anno e non uscito prima).
- **Esporta PDF** produce il registro stampabile, **Esporta CSV** il file per il foglio di calcolo.
- **Esporta in Excel** produce un file .xlsx con date e numeri già pronti da ordinare e filtrare; l'ultimo foglio, **Avvertenza**, riporta associazione, data di creazione e l'invito a controllare il documento.
- Le righe *riportate dall'archivio precedente* vengono dalla versione di AssociaGo che usavi prima dell'aggiornamento.

## 2.6 Completa i dati dopo l'aggiornamento

Le versioni precedenti tenevano soci, volontari e utenti in archivi separati. L'aggiornamento li riunisce in un'unica anagrafica **senza perdere nulla**: collega da solo le persone solo quando il codice fiscale coincide. Quello che non può collocare con certezza finisce in **Completa i dati** (menu Persone), un caso alla volta, con a sinistra cosa c'era nel vecchio archivio e a destra il modulo già compilato.

Esempi:
- **Socio da completare**: *Anna Neri* era nel vecchio elenco soci ma senza iscrizione valida. Controlla i dati, scegli stato e data di ammissione e premi **Registra l'iscrizione**; se non era un socio, **Tieni solo in anagrafica**.
- **Possibile doppione**: *Marco Gialli* compare due volte con la stessa email ma senza codice fiscale. Se sono persone diverse premi **Sono persone diverse**.
- **Certificato medico da verificare**: il certificato potrebbe essere sulla persona sbagliata. Conferma o premi **Collega a …**.
- **Volontario senza associazione** e **Partecipante ad assemblea**: conferma o correggi il collegamento.

Dalla versione 0.2.3 l'aggiornamento controlla anche i collegamenti tra i dati e i numeri di tessera:
- **Tessera ripetuta**: due iscrizioni avevano lo stesso numero. Il numero resta alla prima; assegnane uno nuovo all'altra o lasciala senza numero per ora.
- **Collegamento tolto**: un dato puntava a qualcosa che non esiste più (per esempio un movimento legato a un'iscrizione cancellata). Il collegamento è stato tolto e il valore precedente è mostrato; premi **Ho controllato**.
- **Dato messo da parte**: un dato era rimasto senza l'elemento a cui apparteneva (per esempio il voto di una mozione cancellata). Non è stato cancellato: lo trovi per intero in **Dati conservati**.
- **Senza associazione**: un'assemblea o un bene dell'inventario salvato senza associazione. Assegnalo a quella aperta.

**Più tardi** rimanda un caso. I casi risolti restano elencati in fondo con l'esito.

**Unire due schede è l'ultima risorsa.** Sta sotto **Altre opzioni**: usala solo se due schede sono davvero la stessa persona e non riesci a sistemare i dati in altro modo. Scegli la scheda da tenere e conferma; i collegamenti dell'altra passano a quella tenuta e una copia della scheda rimossa resta nello storico. L'unione è rifiutata se le due schede hanno codici fiscali diversi o sono entrambe socie della stessa associazione.

## 2.7 Informativa privacy

Ogni persona registrata in anagrafica deve ricevere l'informativa sul trattamento dei dati (artt. 13-14 GDPR) e firmarla per i consensi. **AssociaGo non lo fa al posto tuo: è responsabilità tua e della tua associazione.**
- Al primo accesso alla pagina Soci di ogni associazione compare un avviso: per proseguire spunta la presa d'atto.
- Ogni volta che salvi un **database remoto** in Impostazioni l'avviso ricompare, perché i dati staranno sul server di un terzo: va indicato nell'informativa e il fornitore va nominato responsabile del trattamento (art. 28 GDPR).
- **Scarica il modello (.odt)** fornisce un'informativa da adattare (si apre con LibreOffice o Word): sostituisci i testi tra [parentesi quadre] e falla verificare da chi segue la privacy dell'associazione. Il pulsante **Informativa privacy** nella pagina Soci la riapre quando vuoi.

> La tessera stampabile non è ancora disponibile dall'interfaccia.
