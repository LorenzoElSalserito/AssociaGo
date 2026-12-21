# 11. Attestati

La pagina **Attestati** ha due schede: **Modelli** ed **Emessi**. In alto trovi i pulsanti **Nuovo modello** ed **Emetti attestato**.

## 11.1 Modelli

La tabella mostra per ogni modello nome, tipo, impaginazione (orientamento / formato) e stato **Attivo** o **Inattivo**. Le azioni sono l'icona **matita** (modifica) e l'icona **cestino** (elimina, dopo la conferma con **Elimina modello**).

> Se il modello è già stato usato per emettere attestati, l'eliminazione non riesce e compare un messaggio di errore del database. Non c'è un avviso dedicato.

## 11.2 Creare un modello

Premi **Nuovo modello**. A sinistra ci sono quattro schede, a destra l'**Anteprima**.

### Generale
- **Nome** (obbligatorio: senza nome **Crea** resta disattivato). Diventa anche il titolo dell'attestato.
- **Tipo**: Partecipazione, Presenze, Formazione, Iscrizione o Personalizzato.
- **Attivo**: interruttore.
- **Frequenza minima (%)**: facoltativa. Negli attestati emessi per un'attività li ricevono solo i partecipanti che hanno frequentato almeno questa percentuale degli incontri registrati in **Presenze** (capitolo 14); contano le presenze e i ritardi. Vuota, nessun minimo.

> Lo stato **Attivo** è solo informativo: anche i modelli inattivi compaiono nell'emissione e si possono usare.

### Corpo
Scrivi il testo in **Corpo del modello**, con gli stessi pulsanti di formattazione dei messaggi. **Inserisci campo** aggiunge un campo dinamico nella posizione del cursore:

| Campo | Viene sostituito con |
|-------|----------------------|
| `{{firstName}}`, `{{lastName}}` | nome e cognome del destinatario |
| `{{fiscalCode}}` | codice fiscale del destinatario |
| `{{associationName}}` | nome dell'associazione |
| `{{date}}` | data di emissione |
| `{{activityName}}`, `{{activityCategory}}` | nome e categoria dell'attività (solo emissione per attività) |
| `{{eventName}}`, `{{eventType}}` | nome e tipo dell'evento, come codice interno (solo emissione per evento) |

I campi di attività ed evento restano come testo letterale se l'attestato non è emesso da un'attività o da un evento. Nel PDF il corpo diventa testo semplice: titoli, grassetto ed elenchi non vengono mantenuti.

### Impaginazione
- **Orientamento**: **Orizzontale** o **Verticale**.
- **Formato carta**: A4, A3 o Letter.

> Il formato carta viene salvato ma non usato: il PDF è sempre A4, nell'orientamento scelto.

### Firmatari
Spunta i **Ruoli firmatari**: Presidente (preselezionato), Segretario, Tesoriere. Nel PDF ogni ruolo ha un blocco firma con l'immagine, il nome e la carica presi da **Impostazioni › Firme** (capitolo 16); se per un ruolo non c'è una firma salvata, compare il nome dell'**Organigramma** (**Impostazioni › Profilo associazione**) sopra una riga vuota.

### Anteprima
Mostra il titolo, il corpo con dati di esempio (es. "Mario Rossi") e una linea di firma per ogni ruolo spuntato. Segue l'orientamento scelto.

Premi **Crea** (o **Salva** in modifica).

## 11.3 Emettere attestati

Premi **Emetti attestato** e scegli il **Modello**.

### A un socio
1. In **Socio** scegli un nominativo dall'elenco dei soci dell'associazione.
2. Premi **Emetti**.

### A tutti i partecipanti
Sotto **O emetti in blocco per tutti i partecipanti:**
- scegli un'**Attività** e premi **Emissione multipla per attività**: ricevono l'attestato i partecipanti attivi iscritti come soci;
- oppure scegli un **Evento** e premi **Emissione multipla per evento**: ricevono l'attestato i partecipanti registrati come soci; gli ospiti vengono saltati.

I pulsanti compaiono solo dopo aver scelto modello e attività o evento. Puoi emettere in blocco anche dalla scheda **Attestati** di un'attività (capitolo 3).

Se il modello ha una frequenza minima, dopo la scelta dell'attività compare un riepilogo: quanti partecipanti la raggiungono e chi resterebbe senza attestato, con la sua percentuale. L'emissione multipla salta chi non la raggiunge.

> Non c'è controllo sui doppioni: ripetendo l'emissione, ogni destinatario riceve un nuovo attestato.

Ogni attestato riceve un numero progressivo nel formato **CERT-ANNO-NNNN**. Il testo e il titolo vengono congelati al momento dell'emissione: modificare il modello dopo non cambia gli attestati già emessi. Le firme invece vengono lette a ogni download, secondo i ruoli del modello.

## 11.4 Attestati emessi e PDF

La scheda **Emessi** (con il contatore) elenca **Attestato** (numero), **Destinatario** (nome del socio) ed **Emesso il**. L'icona di **download** scarica il PDF (A4, con numero e data nella lingua dell'interfaccia), che contiene:
- titolo (nome del modello), numero e data di emissione;
- corpo con i dati compilati;
- un blocco firma per ogni ruolo firmatario (immagine, nome e carica);
- un codice QR in basso a destra con numero, associazione, data e codice di verifica;
- il **Codice di verifica** in basso a sinistra; se l'attestato è stato revocato o sostituito, sotto il numero compare un avviso in rosso con la data e il motivo, oppure con il numero del nuovo attestato.

> A ogni download viene calcolato e salvato un checksum SHA-256 del PDF, ma non viene stampato sul documento né mostrato nell'interfaccia.

La colonna **Stato** dice se l'attestato è **Valido**, **Revocato** o **Sostituito**. Il numero dell'attestato è un collegamento: apre la sua scheda con titolo, destinatario, data, stato e **Codice di verifica**.

## 11.5 Revocare o sostituire un attestato

Un attestato emesso per errore non si elimina: si revoca o si sostituisce, e resta nel registro con il motivo.

1. Nella scheda **Emessi** apri l'attestato dal suo numero.
2. Scrivi il **Motivo della revoca o della sostituzione** (obbligatorio: senza motivo i pulsanti restano disattivati).
3. Premi **Revoca** per ritirarlo, oppure **Sostituisci** per ritirarlo ed emetterne subito uno nuovo, con un nuovo numero, dallo stesso modello e per la stessa persona. Conferma.

Il nuovo attestato usa il testo attuale del modello: correggi prima il modello se l'errore era lì. Un attestato revocato o sostituito non si può più revocare né sostituire.

## 11.6 Verificare un attestato

Nella scheda **Emessi**, il riquadro **Verifica un attestato** controlla un attestato che ti viene mostrato. Inserisci il **Numero** e il **Codice di verifica** stampati sul documento (sono anche nel codice QR) e premi **Verifica**. La risposta dice se l'attestato è valido, a chi è intestato e quale associazione lo ha emesso, oppure se è stato revocato (con data e motivo) o sostituito (con il numero del nuovo).

> La risposta mostra i dati registrati dall'associazione: confrontali con il documento. Se non coincidono, il documento è stato alterato. Gli attestati emessi con versioni precedenti dell'app ricevono il codice al primo download del PDF.
