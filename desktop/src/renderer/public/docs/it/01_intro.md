# 1. AssociaGo: introduzione, accesso e interfaccia

**AssociaGo** è il gestionale desktop per associazioni (APS, ASD, ODV, ETS). I dati restano in un database locale SQLite, oppure in un database MariaDB della tua organizzazione (vedi capitolo 10).

Questo manuale descrive le funzioni così come sono presenti nell'applicazione. Quando una funzione è solo parziale, lo trovi indicato.

## 1.1 Primo avvio e accesso

### Primo avvio: configurare l'associazione
Se sul computer non c'è ancora nessuna associazione, AssociaGo apre il modulo **Configura nuova associazione**, diviso in due sezioni:

1. **Dati dell'associazione**: *Nome associazione*, *Tipo* (APS, ASD, ODV, ETS, Altro) e *Codice fiscale*. Sotto il campo compare il formato atteso per la lingua scelta: per l'italiano sono 11 cifre.
2. **Accesso amministratore**: il tuo *Nome e cognome*, il *Nome utente* con cui accederai (da 3 a 64 caratteri: lettere minuscole, numeri, punto, trattino o trattino basso), l'*Email amministratore* e la *Password dell'amministratore*, di almeno 10 caratteri. L'icona a forma di occhio mostra o nasconde la password.

Seleziona **Resta connesso** se vuoi entrare automaticamente ai prossimi avvii, poi premi **Inizializza database**. Se un campo manca o non è valido, compare un riepilogo degli errori e non viene creato nulla. Al termine entri direttamente nell'applicazione, come amministratore.

### Accesso
Agli avvii successivi vedi **Seleziona associazione** con le associazioni già usate su questo computer. Puoi selezionarle con il mouse oppure con la tastiera (Tab, poi Invio).

- Scegli l'associazione, inserisci il tuo **Nome utente** e la password e premi **Accedi**. Il nome utente dell'ultimo accesso su questo computer è già compilato.
- Ogni persona ha il proprio account, con un ruolo che decide cosa può modificare (vedi 10.7).
- Se un amministratore ti ha dato una password provvisoria, al primo accesso scegli la tua (**Scegli la tua password**) prima di entrare.
- **Resta connesso** ricorda l'accesso su questo computer per 30 giorni: all'avvio successivo entri senza password. **Esci** o un cambio di password lo annullano.
- Dopo 30 minuti senza attività la sessione scade e torni alla schermata di accesso.
- Dopo cinque tentativi sbagliati di fila, prima del tentativo successivo bisogna attendere 30 secondi; l'attesa raddoppia a ogni nuovo errore, fino a 15 minuti.
- **Aggiungi un'altra associazione** apre di nuovo il modulo di configurazione.
- L'icona del cestino toglie l'associazione dall'elenco di questo computer, dopo una conferma. I dati nel database non vengono cancellati.
- In alto a destra c'è il pulsante della lingua, con un mappamondo e il codice della lingua in uso (per esempio IT). Apre un menu con le otto lingue, ognuna scritta nella propria lingua: Italiano, English, Deutsch, Español, Français, Nederlands, Polski, Português. La lingua in uso ha il segno di spunta. Puoi usarlo anche da tastiera: le frecce scorrono l'elenco, Invio sceglie, Esc chiude il menu e digitando una lettera salti alla lingua che inizia con quella lettera.

All'avvio AssociaGo controlla le associazioni in elenco e toglie quelle che non esistono più nel database in uso, per esempio dopo il passaggio a un altro database.

### Da una versione precedente: il tuo account personale
Le associazioni create con le versioni precedenti usavano una sola password per tutti. Al primo accesso dopo l'aggiornamento la schermata lo segnala: inserisci quella password come sempre, poi si apre **Crea il tuo account personale**. Indica *Nome e cognome*, *Nome utente* e una password di almeno 10 caratteri, ripetuta, e premi **Crea l'account e accedi**. Questo primo account è amministratore; da quel momento la vecchia password non apre più nulla. I dati dell'associazione restano dove sono. Le altre persone le aggiungi in **Impostazioni › Utenti** (vedi 10.7).

### Recupero password
Premi **Password dimenticata?** nella schermata della password. La procedura si apre da sola anche dopo due tentativi sbagliati.

1. **Queste associazioni sono tue?** Scegli l'associazione e conferma con **Sì**.
2. Inserisci il **codice fiscale dell'associazione** e premi **Continua**.
3. Scegli l'amministratore di cui recuperare l'accesso e inserisci due volte la nuova password (almeno 10 caratteri).
4. **Reimposta password** salva la nuova password ed entra subito. Gli accessi ricordati di quell'account vengono annullati.

Il recupero riguarda solo gli amministratori: con un altro ruolo chiedi a un amministratore una password provvisoria. Per un'associazione che usa ancora la password unica, il passo 3 chiede solo la nuova password; dopo l'accesso crei il tuo account personale.

> Il recupero si basa sul codice fiscale registrato. Chi ha accesso al computer e conosce il codice fiscale può reimpostare la password di un amministratore: proteggi l'account del sistema operativo.

## 1.2 Interfaccia

### Navigazione
La barra laterale raggruppa le sezioni in *Panoramica*, *Persone*, *Attività*, *Amministrazione*, *Governance* e *Supporto*. Il pulsante in basso la comprime, lasciando solo le icone, e la riespande. Sempre in basso trovi la versione dell'applicazione. Con la finestra stretta o lo zoom grande la barra mostra solo le icone (il nome compare passandoci sopra); nelle finestre più strette la barra resta a icone e il pulsante in basso la apre per intero sopra la pagina; si chiude con Esc o toccando fuori. Con la tastiera ti sposti tra le voci con le frecce, Inizio e Fine. La barra superiore indica dove ti trovi (associazione e sezione) sopra il titolo della pagina. In cima alla barra laterale c'è l'associazione su cui stai lavorando; se su questo computer ne usi più di una, **Cambia associazione** ti riporta alla schermata di accesso per sceglierne un'altra (in ognuna accedi con il tuo account). In ogni pagina i pulsanti delle azioni stanno su una sola riga, con l'azione principale per prima; quando lo spazio non basta, le altre passano nel menu **Altre azioni** (il pulsante con i tre puntini). Negli elenchi, durante una ricerca accanto al campo compare quante righe restano (ad esempio «3 di 12»); se la ricerca non trova nulla, **Cancella filtri** riporta l'elenco completo. Chi usa la tastiera può premere Tab all'apertura per attivare **Vai al contenuto**.

### LibrePM
Se sullo stesso computer è installato anche LibrePM, sotto il nome dell'associazione compare **Apri LibrePM**, che lo avvia o lo porta in primo piano. Se LibrePM non è installato il pulsante non compare. I collegamenti `associago://` aperti da LibrePM o da altri programmi portano alla scheda indicata, dopo l'accesso.

### Ricerca funzioni (palette comandi)
Premi **Cerca funzione** nella barra superiore oppure <kbd>Ctrl</kbd>+<kbd>K</kbd> (<kbd>⌘</kbd>+<kbd>K</kbd> su macOS). Scrivi il nome di una sezione, oppure "Nuovo socio" per aprire subito il modulo di iscrizione. Usa le frecce per muoverti, Invio per aprire ed Esc per chiudere.

### Elenchi
Gli elenchi di soci, libro soci, volontari, presenze, attività, eventi, assemblee, inventario e coupon, e anche i movimenti delle finanze, gli attestati emessi, i messaggi delle comunicazioni e i partecipanti di un evento, funzionano allo stesso modo:
- clicca l'intestazione di una colonna per ordinare; un secondo clic inverte l'ordine. I soci sono ordinati per cognome, il libro soci per numero, eventi, assemblee, presenze, movimenti, attestati e messaggi dal più recente;
- con più di 25 righe, in fondo all'elenco scegli quante righe vedere per pagina (25, 50 o 100) e passi da una pagina all'altra con le frecce;
- il nome apre la scheda, anche da tastiera con <kbd>Tab</kbd> e <kbd>Invio</kbd>. Ordine e pagina restano quando torni all'elenco.

### Tema chiaro e scuro
Il pulsante sole/luna nella barra superiore cambia il tema e lo ricorda. Puoi sceglierlo anche in **Impostazioni › Generale**: lì la scelta va confermata con **Salva preferenze**.

### Menu profilo
Il cerchio con le iniziali, in alto a destra, mostra il tuo nome, il tuo ruolo e l'associazione. Contiene:
- **Il mio account**: nome, nome utente, ruolo e il cambio della tua password (vedi 10.7);
- **Impostazioni**;
- **Informazioni app**: versione, licenza AGPLv3, avvertenze e il pulsante **Sostieni donando**;
- **Esci**, che chiude la sessione. Se avevi scelto *Resta connesso*, quell'accesso automatico viene rimosso.

### Connessione con il motore dati
AssociaGo usa un motore locale che si avvia insieme all'applicazione.
- Se all'avvio il motore non risponde, compare una schermata con **Riprova**.
- Se la connessione si interrompe durante il lavoro, compare l'avviso "Backend non raggiungibile" con **Riprova**. Le letture vengono ripetute, i salvataggi no: prima di ripetere un salvataggio controlla se era già andato a buon fine.

## 1.3 Dashboard

La **Dashboard** è la prima pagina dopo l'accesso.

### Indicatori principali
Tre schede, ciascuna con un collegamento alla propria sezione:
1. **Soci attivi**: numero di soci con stato *attivo* e numero di nuovi soci nel mese corrente. Lo stato è quello registrato sull'iscrizione: la data di scadenza non viene ricontrollata in automatico.
2. **Saldo tesoreria**: entrate meno uscite registrate in Finanze, con il totale delle entrate (verde) e delle uscite (rosso) del mese corrente.
3. **Prossimi eventi**: eventi futuri non annullati, con il nome e la data del prossimo.

### Attività recenti
Mostra le ultime 5 operazioni: nuovi soci, pagamenti, eventi. **Vedi tutto** ne mostra fino a 20. La freccia accanto a ciascuna riga apre la sezione relativa.

### Azioni rapide
- **Registra nuovo socio** apre il modulo di iscrizione.
- **Crea evento** apre il modulo del nuovo evento.
- **Registra pagamento** porta in Finanze.

Se i dati non si caricano, compare un messaggio con **Riprova**.

### Manuale
Questo manuale si apre dalla voce **Manuale utente** della barra laterale e segue la lingua dell'interfaccia.

## 1.4 Installazione e aggiornamenti

Scarica AssociaGo solo dalla pagina ufficiale dei rilasci del progetto. Per ora i pacchetti per Windows e macOS non hanno una firma digitale: il sistema operativo non riconosce l'autore e alla prima apertura mostra un avviso. È un comportamento previsto; ecco come procedere.

### Windows
1. Avvia il programma di installazione (`.exe`).
2. Se compare **Windows ha protetto il PC**, premi **Ulteriori informazioni**.
3. Premi **Esegui comunque**.

### macOS
1. Scarica il file `.dmg` (`arm64`, per i Mac con chip Apple, da M1 in poi; i Mac Intel non sono supportati), aprilo e trascina AssociaGo nella cartella **Applicazioni**.
2. Apri AssociaGo. Se macOS avvisa che non può verificare lo sviluppatore, premi **Fine** (o **OK**).
3. Apri **Impostazioni di Sistema › Privacy e sicurezza**, scorri fino al messaggio su AssociaGo e premi **Apri comunque**, poi conferma con la password del Mac.

Se invece macOS dice che AssociaGo «è danneggiato e non può essere aperto», apri **Terminale** ed esegui `xattr -cr /Applications/AssociaGo.app`, poi riapri l'app.

Basta farlo una volta: dagli avvii successivi AssociaGo si apre normalmente. Dopo un aggiornamento l'avviso può ricomparire una volta.

### Linux
- **AppImage**: rendi il file eseguibile (dal menu del file *Proprietà › Permessi*, oppure `chmod +x associago_v*.AppImage`) e avvialo.
- **Debian, Ubuntu e derivate**: `sudo apt install ./associago_v*.deb`
- **Fedora, openSUSE e derivate**: `sudo dnf install ./associago-desktop-*.x86_64.rpm` (su openSUSE `sudo zypper install --allow-unsigned-rpm ./associago-desktop-*.x86_64.rpm`).

### Aggiornare
Installa la nuova versione sopra quella esistente: dati e impostazioni restano al loro posto. Prima di cambiare la struttura del database, AssociaGo ne salva da solo una copia.
