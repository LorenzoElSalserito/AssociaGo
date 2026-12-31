# 10. Impostazioni e database

Le **Impostazioni** si aprono dalla barra laterale oppure dal menu profilo, in alto a destra. Le schede sono: **Profilo associazione**, **Finanze**, **Generale**, **Anagrafica**, **Firme**, **Database**, **Suite**, **Assistenti IA**, **Registro attività**, **Utenti** e **Il mio account**. Le schede che il tuo ruolo non può usare non compaiono (vedi 10.7).

## 10.1 Profilo associazione

Per cambiare i dati premi **Modifica profilo** e, quando hai finito, **Salva modifiche**.
- **Identità**: Nome associazione, Tipo, Codice fiscale, Partita IVA, Data di fondazione.
- **Contatti**: Email, Telefono, Indirizzo, Città, Provincia, CAP.
- **Organigramma**: Presidente, Vice presidente, Segretario, Tesoriere. Questi nomi finiscono nei documenti ufficiali: bilancio consuntivo e firmatari degli attestati.
- **Documenti**: Percorso/link statuto e Percorso/link regolamento.
- **Logo associazione**: premi **Carica nuovo** e scegli un PNG o JPG. È consigliato 500×500 px.
- **Configurazione**: Formato numero tessera (`YYYY` per l'anno, `####` per il numero progressivo) e Quota associativa base.

> Il formato tessera e la quota base vengono salvati, ma il modulo socio non li applica ancora in automatico (vedi capitolo 2).

## 10.2 Finanze

Qui gestisci i **Metodi di pagamento** con **Aggiungi metodo**:
- **Nome metodo**;
- **Tipo**: Contanti, Bonifico bancario, Pagamento online, Altro;
- **Attivo**, cioè se il metodo è disponibile nei movimenti;
- **Applica commissione**, con **Commissione fissa (€)** e/o **Commissione percentuale (%)**.

Ogni metodo si può modificare o eliminare.

## 10.3 Generale

- **Lingua**: Italiano, English, Deutsch, Español, Français, Nederlands, Polski e Português, ognuna scritta nella propria lingua.
- **Tema**: Chiaro o Scuro. La scelta vale dopo **Salva preferenze**. Il pulsante sole/luna nella barra superiore cambia il tema all'istante.
- **Zoom interfaccia**: 25%, 50%, 75%, 100%, 125%, 150% o 200%. Si applica subito e viene ricordato. Su schermi molto piccoli, o con lo zoom grande, quando la finestra non basta compaiono le barre di scorrimento: l'applicazione non viene tagliata.
- **Densità**: *Compatta* (predefinita) mostra più righe nelle tabelle; *Comoda* lascia più spazio tra le righe. Si applica subito e viene ricordata.
- **Gestione dati**: **Esegui backup ora** (vedi 10.6).
- **Informazioni app**: versione, licenza, avvertenze, **Segnala bug** (apre una email già compilata con la versione) e il riquadro **Supporta AssociaGo** con **Sostieni donando**.
- Il pulsante **Sostieni AssociaGo** (il cuore in fondo alla barra laterale) apre in qualsiasi momento l'invito a una donazione volontaria, con gli importi suggeriti; puoi chiuderlo con **Esc** e continuare a lavorare.

## 10.4 Anagrafica, Firme e Registro attività

- **Anagrafica**: Sedi, Documenti e Scadenze dell'associazione (vedi capitolo 18).
- **Firme**: le firme istituzionali (vedi capitolo 16).
- **Registro attività**: l'elenco di creazioni, modifiche ed eliminazioni dei dati, con filtri per area, azione e date (vedi capitolo 18).

## 10.5 Database

AssociaGo può lavorare con due tipi di database:

| | **SQLite locale** (predefinito) | **MariaDB remoto** |
|---|---|---|
| Dove sono i dati | In un file sul computer | Su un server MariaDB della tua organizzazione |
| Uso tipico | Una sola postazione | Più postazioni sugli stessi dati |
| Configurazione | Nessuna | Host, porta, database, utente, password |

Il riquadro in alto indica il database in uso: **Attivo: SQLite locale** oppure **Attivo: MariaDB**.

### Collegare un database MariaDB
1. Chiedi all'amministratore un **database vuoto e dedicato** e un utente con permessi di lettura, scrittura e creazione tabelle.
2. Esegui un backup (vedi 10.6).
3. Attiva **Usa database remoto** e compila **Host**, **Porta** (in genere 3306), **Nome database**, **Utente** e **Password**.
4. Se il server lo prevede, attiva **Usa connessione SSL**. AssociaGo verifica il certificato del server.
5. Premi **Verifica connessione**. AssociaGo apre la connessione e prova a scrivere e rileggere un dato temporaneo. Se va a buon fine compare "Connessione verificata: lettura e scrittura riuscite."
6. Premi **Salva impostazioni database**. Il salvataggio ripete la verifica: se le credenziali sono errate, la configurazione non viene salvata.
7. **Chiudi e riapri AssociaGo.** La nuova connessione si attiva solo alla riapertura.

Alla prima apertura su un database vuoto, AssociaGo crea le tabelle e mostra il modulo di primo avvio (capitolo 1) per creare l'associazione sul server.

### Cose da sapere
- **I dati non vengono trasferiti.** SQLite locale e MariaDB restano due archivi separati. Per portare i soci da uno all'altro usa l'export e import CSV/JSON (capitolo 2).
- Per tornare a SQLite disattiva **Usa database remoto**, salva e riapri l'app. I dati locali sono ancora lì.
- La password del database non viene mai mostrata di nuovo. Se lasci il campo vuoto e non cambi host, utente e database, resta valida quella salvata.
- Gli errori di connessione non mostrano indirizzi interni né credenziali.

## 10.6 Backup

**Esegui backup ora** (Impostazioni › Generale) salva una copia del database nella cartella `backups` dei dati di AssociaGo (`~/.associago/backups` per impostazione predefinita). Al termine compare il percorso del file.

- **SQLite**: una copia coerente del database (`.db`), creata anche mentre l'app è in uso.
- **MariaDB**: un'istantanea in formato JSON (`.json`) di tutte le tabelle.

Il backup comprende solo il database: loghi e file esterni non sono inclusi.


### Backup automatico

In **Impostazioni › Generale**, sotto **Esegui backup ora**, il riquadro **Backup automatico** fa una copia del database da solo:
- **Frequenza**: **Ogni giorno**, **Ogni settimana** o **Disattivato**;
- **Copie da conservare**: da 1 a 60; oltre questo numero si cancellano le copie automatiche più vecchie.

Premi **Salva**. Sotto compaiono la data dell'ultima copia, quella della prossima e quante copie sono conservate. Le copie automatiche stanno in `backups` con nome `associago_auto_…`; i backup manuali e quelli fatti prima di un aggiornamento non vengono mai cancellati.

La prima copia arriva una decina di minuti dopo l'avvio, poi alla frequenza scelta, finché l'app è aperta. Con un database locale il backup automatico è attivo ogni giorno, con 7 copie, finché non lo cambi; con un server MariaDB è disattivato, perché i backup spettano al server. Se una copia non riesce compare un avviso: controlla lo spazio libero e i permessi della cartella dei dati.

### Copia remota

Sempre in **Impostazioni › Generale**, il riquadro **Copia remota** manda una copia dei backup e dei documenti esportati fuori dal computer. In **Dove copiare** scegli:
- **Server WebDAV (Nextcloud, ownCloud, NAS, pCloud, Koofr…)**: il tuo server o un servizio che parla WebDAV. In **Servizio** scegli il tuo e completa l'**Indirizzo WebDAV**; poi **Nome utente** e **Password dell'app** (meglio una password creata apposta nelle impostazioni del server). L'indirizzo deve iniziare con `https://`; `http://` è ammesso solo su questo computer o sulla rete locale. Se il server usa un certificato fatto in casa, **Verifica connessione** ne mostra l'impronta: confrontala con quella del server e spunta **Mi fido di questo certificato**.
- **Cartella sincronizzata di un cloud (Google Drive, OneDrive, Dropbox, iCloud Drive…)**: scegli la cartella che il programma del cloud tiene sincronizzata, tra quelle trovate sul computer o con **Sfoglia…**. AssociaGo scrive solo file sul disco: il programma del cloud li invia, senza password né accessi da dare ad AssociaGo.

In **Cartella di destinazione** (di solito `Suite`) AssociaGo usa solo `Suite/AssociaGo`: i backup vanno in `backups`, i documenti in una cartella per associazione e per anno. Scegli se **Copia i backup** e **Copia i documenti esportati**, premi **Verifica connessione** e poi **Salva e attiva**.

La copia parte dopo il backup o l'esportazione e non li rallenta. Accanto a ogni file c'è un file `.sha256` con la sua impronta; un file con lo stesso nome non viene mai sovrascritto. Sul server restano tante copie automatiche quante ne conservi sul computer; nient'altro viene cancellato. Se una copia non riesce, il riquadro lo dice e il backup viene ritentato al controllo successivo. **Sospendi le copie** le ferma; **Dimentica il server** cancella le impostazioni e la password, senza toccare i file già copiati. La password è salvata cifrata e non viene mai mostrata.

### Esportare il database

**Esporta database** (stessa scheda) scarica una copia coerente del database dove preferisci: un file `.db` per SQLite, un'istantanea `.json` per MariaDB. È il modo sicuro di portare i dati su un altro computer: non copiare a mano il file in uso.

### Ripristinare da un backup

**Ripristina da un backup…** (solo database locale SQLite) sostituisce i dati attuali con quelli di un file `.db` di AssociaGo, in modo guidato:

1. Scegli il file. AssociaGo lo controlla prima di toccare qualcosa: deve essere un database AssociaGo integro e non più recente della versione installata. Un file danneggiato, estraneo o di una versione più nuova viene rifiutato con il motivo.
2. Una finestra mostra cosa contiene il file (associazioni, persone, versione dei dati). Annulla, oppure conferma.
3. Alla conferma AssociaGo salva una copia dei dati attuali in `backups` (file `pre-restore_…`), ferma il servizio interno, sostituisce il database e lo riavvia. Il ripristino viene annotato nel registro attività.
4. Se il servizio non riparte con i dati ripristinati, AssociaGo rimette i dati precedenti da solo e te lo dice.

Al termine premi **Ricarica AssociaGo** ed entra di nuovo. L'istantanea JSON di MariaDB serve come archivio e non si ripristina dall'interfaccia.

### Aggiornamenti e copia automatica

Quando una nuova versione di AssociaGo deve aggiornare il database, prima salva da sola una copia dei dati in `backups` (file `pre-migration_…`; restano le ultime cinque). Se la copia non riesce, l'aggiornamento non parte e i dati restano com'erano.

Se l'aggiornamento non riesce, la modifica viene annullata e i dati non cambiano. AssociaGo apre una finestra con quattro scelte:

- **Ripristina la copia di prima dell'aggiornamento**: rimette i dati com'erano prima dell'aggiornamento, per tornare alla versione precedente di AssociaGo. Il database attuale resta in `backups` (file `failed-upgrade_…`).
- **Apri la cartella dei log**: mostra i file di log.
- **Esporta la diagnostica**: salva un file di testo da inviare al supporto, con versioni, errore e righe di avviso del log; e-mail, codici fiscali, IBAN, numeri e valori tra virgolette vengono tolti.
- **Esci**.

## 10.7 Utenti e ruoli

Ogni persona che lavora per l'associazione ha il proprio account: accede con nome utente e password, e il **Registro attività** indica chi ha fatto ogni modifica (colonna **Chi**), compresi accessi, uscite e tentativi non riusciti.

### Il mio account
**Il mio account** (nel menu profilo, oppure tra le schede di **Impostazioni**) mostra nome, nome utente e ruolo. Per cambiare la password inserisci quella attuale e due volte la nuova, di almeno 10 caratteri. Gli accessi ricordati con *Resta connesso* andranno ripetuti.

### Gestire gli utenti
La scheda **Utenti** è riservata agli amministratori.
- **Nuovo utente**: nome e cognome, nome utente, ruolo e una password provvisoria di almeno 10 caratteri. Comunicala alla persona: al primo accesso ne sceglierà una sua.
- Il pulsante con la matita cambia nome e ruolo; il nome utente resta quello. Il nuovo ruolo vale subito, anche per chi sta già lavorando.
- Il pulsante con la chiave assegna una nuova password provvisoria e chiude le sessioni aperte della persona.
- **Disattiva** chiude subito le sessioni della persona e le impedisce di accedere; **Riattiva** le ridà l'accesso. Gli account non si cancellano, così il registro conserva i nomi.
- Non puoi cambiare il tuo ruolo né disattivare il tuo account: serve un altro amministratore. Resta sempre almeno un amministratore attivo.

### Ruoli
| Ruolo | Cosa può fare |
|---|---|
| Amministratore | Tutto, compresi utenti, backup e database. |
| Presidente | Tutti i dati e le impostazioni dell'associazione e il registro delle modifiche; non utenti né database. |
| Segreteria | Soci, certificati medici, privacy, attività, eventi, assemblee e comunicazioni. |
| Tesoreria | Entrate e uscite, budget, bilanci, metodi di pagamento e rimborsi ai volontari. |
| Operatore | Attività, eventi, presenze, inventario e volontari; consulta il resto. |
| Revisore | Consulta tutto, compresi privacy e registro delle modifiche; non modifica nulla. |
| Sola lettura | Consulta i dati dell'associazione; non modifica nulla. |

Ogni ruolo consulta i dati dell'associazione, con alcune eccezioni: i certificati medici li vedono solo amministratore, presidente e segreteria; le richieste privacy e la conservazione dei dati anche il revisore; il registro attività amministratore, presidente e revisore. Utenti e database restano agli amministratori. Con i ruoli revisore e sola lettura una fascia in alto ricorda che i dati si possono consultare ma non modificare. AssociaGo controlla il ruolo a ogni operazione, quindi un'azione che il ruolo non permette viene rifiutata anche se avviata in altro modo.

## 10.8 Suite: collegamento con LibrePM

La scheda **Suite** (solo amministratori) collega l'associazione a LibrePM, aperto sullo stesso computer o, con la rete locale accesa, su un altro computer della stessa rete. Le due app si scambiano solo riferimenti (codice, nome e stato di progetti, eventi, attività); codice fiscale, recapiti e dati sanitari non escono mai da AssociaGo. Ognuna continua a funzionare anche da sola.

Premi **Collega e importa** e segui i passi:
1. **Collega le due app**: mostra un codice da scrivere in LibrePM, oppure scrivi qui il codice mostrato da LibrePM. Il codice vale una sola volta per cinque minuti; dopo cinque codici sbagliati bisogna aspettare cinque minuti.
2. **Porta i dati di LibrePM**: AssociaGo legge i dati che LibrePM tiene già e ti chiede quali tipi rivedere.
3. Ogni dato scelto diventa un passo in **Completa i dati**: **Collega** a una persona dell'anagrafica (quella con lo stesso nome è suggerita) o **Tieni come riferimento**. Niente viene unito da solo.

Il riquadro mostra con chi è collegata l'associazione, l'ultimo contatto e gli avvisi in attesa. Se LibrePM resta chiuso a lungo, un avviso non consegnato compare in **Completa i dati** con **Riprova**. **Scollega** chiude il collegamento: i dati di ciascuna app restano dove sono. Collegamenti e scollegamenti compaiono nel **Registro attività**, area **Suite**.

### Sulla rete locale

Se LibrePM è su un altro computer della stessa rete, un amministratore accende **Rete locale** in fondo alla scheda **Suite**: sceglie l'indirizzo di questo computer, tiene la porta consigliata (47811) o ne sceglie un'altra, legge l'avviso e preme **Accendi la rete locale**. L'interruttore vale per tutta l'installazione e resta spento finché qualcuno non lo accende. AssociaGo risponde allora agli altri computer solo per la suite, con un collegamento cifrato, e solo a un'app collegata con un codice.

Per collegare le app mostra il codice come sempre: il riquadro mostra anche l'indirizzo e l'**impronta** del certificato di questo computer, da scrivere e confrontare in LibrePM. Per scrivere qui il codice di LibrePM, invece, inserisci l'indirizzo https che mostra LibrePM, premi **Leggi l'impronta** e confrontala gruppo per gruppo con quella che mostra LibrePM: se anche un solo carattere è diverso, non collegare. Da quel momento ogni app si fida solo del certificato confrontato. Se il certificato dell'altra app cambia, il riquadro lo segnala e non si scambia nulla finché non scolleghi e colleghi di nuovo.

Il certificato dura cinque anni e un mese prima della scadenza il riquadro ti avvisa. **Nuovo certificato** lo sostituisce e chiude i collegamenti fatti sulla rete locale con quello vecchio, che poi rifai. Accensione, spegnimento e ogni nuovo certificato compaiono nel **Registro attività**.

## 10.9 Assistenti IA

Un assistente IA installato su questo computer (Claude Code, Claude Desktop, Codex, Gemini CLI o un altro che usa MCP) può leggere i dati dell'associazione e preparare bozze. La funzione è **spenta** finché un amministratore non la accende, e AssociaGo non avvia mai un assistente da solo.

> Ciò che un assistente legge arriva all'azienda che lo gestisce. Prima di accendere la funzione verifica che l'associazione sia d'accordo.

### Accendere la funzione
Un amministratore apre **Impostazioni › Assistenti IA** e attiva **Consenti gli assistenti IA in questa associazione**. L'interruttore **Consenti anche nomi, recapiti e testi liberi** è separato: senza, un assistente vede date, luoghi, stati, totali e numero di soci, ma non le persone. Spegnere la funzione vale subito per tutti e toglie anche il consenso sui dati di persone.

Codici fiscali, certificati medici, richieste sui dati personali, singoli movimenti, voti e presenze non escono mai, qualunque cosa tu scelga.

### Collegare un assistente
Ogni utente crea i propri collegamenti:
1. Premi **Nuovo collegamento** e scegli l'assistente.
2. Scegli che cosa **Può leggere** e che cosa **Può creare**. Compaiono solo le voci permesse dal tuo ruolo.
3. Scegli la **Durata** (7, 30, 90 o 365 giorni) e premi **Crea collegamento**.
4. Premi **Copia** e incolla il testo dove indicato. Contiene la chiave, che non si potrà rivedere: se la perdi, revoca il collegamento e creane un altro.

L'assistente funziona mentre AssociaGo è aperto. Gli eventi e le comunicazioni che crea sono sempre **bozze**: controllale tu e poi confermale o inviale. Una scadenza creata da un assistente è una normale scadenza aperta.

**Revoca** chiude subito un collegamento. Anche un cambio di password li chiude tutti; se il tuo ruolo cambia, i permessi in più smettono di valere. Ogni lettura, creazione o richiesta rifiutata compare nel **Registro attività**, area **Assistenti IA**, con il nome del collegamento.
