# 18. Conformità e audit

Gli strumenti di conformità oggi disponibili sono nella scheda **Impostazioni › Anagrafica**: sedi, documenti istituzionali e scadenze dell'associazione, e il registro delle richieste sui dati personali.

**Registro attività.** AssociaGo registra in automatico ogni **creazione**, **modifica** ed **eliminazione** dei dati principali: soci e iscrizioni, movimenti e fatture, attività, eventi e partecipanti, assemblee e mozioni, inventario e prestiti, volontari, turni e rimborsi, coupon, preventivi, rendiconti, attestati, comunicazioni, profilo associazione, firme e impostazioni del database.

Per consultarlo apri **Impostazioni › Registro attività**. La tabella, dalla voce più recente, mostra:
- **Data e ora** dell'operazione;
- **Area** (per esempio Soci, Finanze, Eventi);
- **Azione**: Creazione, Modifica o Eliminazione;
- **Record**: il tipo di dato e il suo numero identificativo;
- **Dettaglio**: per le modifiche, i nomi dei campi cambiati.

Puoi filtrare per **Area**, **Azione** e intervallo di date (**Dal**, **Al**); **Azzera filtri** torna all'elenco completo. Le voci sono divise in pagine da 25.

Cosa **non** viene registrato:
- i valori dei campi, né prima né dopo la modifica: solo i loro nomi;
- password, codici di accesso, credenziali del database, immagini di loghi e firme;
- chi ha eseguito l'operazione: l'accesso è per associazione, non per singolo utente.

> Ogni associazione vede solo il proprio registro. Il registro non si modifica dall'app e viene cancellato insieme all'associazione.

**Documenti esportati.** Ogni PDF ed Excel prodotto dall'app (tessere, ricevute, rendiconti, elenchi, report, verbali, attestati, bilanci, libro soci) riceve un numero nel formato **ANNO-NNNNNN**. Nel piè di pagina di ogni PDF trovi i dati dell'associazione, il numero di pagina, l'avvertenza di controllare il documento e, a destra, il numero e la data e ora di generazione; negli Excel gli stessi dati sono nel foglio **Avvertenza**. Il nome del file indica tipo, dettaglio, data e ora, per esempio *ricevuta_42_20261212_213005.pdf*.

Sotto il registro attività, **Documenti esportati** elenca i documenti dal più recente con **Numero**, **Tipo**, **Nome del file** e **Generato il**. In **Verifica un file** scegli un PDF, un Excel o un CSV: l'app calcola la sua impronta digitale (SHA-256) e la confronta con quelle registrate. Se il file è identico a un documento esportato dall'associazione, ne vedi numero, tipo e data; se è stato modificato anche di poco, non viene riconosciuto. Il file resta sul computer e non viene inviato a nessuno.

## 18.1 Sedi

Compila la riga in alto e premi **Aggiungi**:
- tipo: **Sede legale**, **Sede operativa** o **Sede progetto**;
- **Nome**, **Indirizzo**, **Città** e provincia (**Prov.**).

La tabella mostra **Tipo**, **Nome**, **Indirizzo** e **Contatti**. Il cestino elimina la sede.

> La colonna **Contatti** resta vuota: il modulo non ha campi per telefono ed email della sede.

## 18.2 Documenti

Per archiviare statuto, regolamenti e altri atti:
1. scegli il tipo: **Statuto**, **Regolamento** o **Allegato**;
2. scrivi un **Titolo**;
3. seleziona il file e premi **Carica**.

Il file viene copiato nella cartella dati di AssociaGo. La tabella mostra **Tipo**, **Titolo** e, nella colonna **File**, il percorso in cui è salvato. Il cestino elimina sia la riga sia il file copiato.

> Dall'app non si può aprire o scaricare il documento: per consultarlo apri il file dal percorso indicato.

## 18.3 Scadenze

Per segnare adempimenti come rinnovi assicurativi, dichiarazioni o assemblee obbligatorie:
- **Titolo** e data di scadenza;
- categoria: **Fiscale**, **Legale**, **Governance**, **Assicurazioni** o **Altro**;
- un campo numerico, preimpostato a 30: i giorni di preavviso.

Premi **Aggiungi**. La tabella mostra **Titolo**, **Data scadenza**, **Categoria** e **Stato**. Quando l'adempimento è fatto premi **Segna completata**: la scadenza passa a completata e il pulsante sparisce. Il cestino la elimina.

> Le scadenze sono un promemoria da consultare a mano. I giorni di preavviso vengono salvati, ma l'app non manda avvisi né notifiche, non segnala le scadenze superate e non ricrea quelle ricorrenti.

> Le eliminazioni in questa scheda (sedi, documenti, scadenze) chiedono sempre conferma, con il nome della riga che stai eliminando, e non si possono annullare.

## 18.4 Richieste sui dati personali

Quando una persona chiede di vedere, correggere, cancellare, limitare, ricevere i propri dati o si oppone al loro uso, registra la richiesta in fondo alla scheda **Impostazioni › Anagrafica**, nel riquadro **Richieste sui dati personali**:
- **Persona**: chi ha fatto la richiesta;
- **Tipo**: **Accesso**, **Rettifica**, **Cancellazione**, **Limitazione**, **Portabilità** o **Opposizione**;
- **Ricevuta il**: la data di arrivo (non nel futuro);
- **Dettagli**: cosa chiede, facoltativo.

Premi **Aggiungi**. La scadenza è un mese dopo il ricevimento. La tabella mostra **Ricevuta il**, **Persona**, **Tipo**, **Scadenza** (o la data di chiusura) e **Stato**: **Aperta**, **Prorogata**, **Scaduta** se la scadenza è passata, **Evasa** o **Respinta**. Il numero accanto al titolo conta le richieste ancora aperte.

- **Proroga** (una sola volta): indica il motivo; la scadenza passa a tre mesi dal ricevimento. Il motivo va comunicato alla persona entro il primo mese.
- **Chiudi**: scegli **Evasa** o **Respinta** e scrivi cosa è stato fatto; per una richiesta respinta, il motivo e la norma che lo giustifica (per esempio i dati che la legge obbliga a conservare, come il libro soci).
- **Anonimizza ora** (solo amministratore e presidente, solo per le richieste di cancellazione): se la persona non ha più iscrizioni attive in nessuna associazione, i suoi dati si anonimizzano subito, senza aspettare i 15 anni (vedi 18.5). Scegli la persona, se la richiesta non è già collegata a una scheda, controlla l'esito proposto e premi **Anonimizza e chiudi la richiesta**: la richiesta diventa **Evasa** e il libro soci conserva il nome, come vuole la legge.

> Le richieste non si eliminano: il registro serve a dimostrare come e quando l'associazione ha risposto. Ogni creazione e modifica compare nel registro attività, area **Privacy**. L'app tiene il registro, ma la risposta (copia dei dati, correzioni, cancellazioni) va preparata a parte.

## 18.5 Conservazione dei dati personali

Chi non ha più rapporti con nessuna associazione resta in archivio per **15 anni** dalla fine dell'ultimo rapporto; poi i suoi dati vanno anonimizzati. La fine del rapporto è la più recente fra uscita, scadenza o ultimo rinnovo della tessera e ultima iscrizione ad attività o eventi, in qualsiasi associazione gestita dall'app. Chi ha ancora un'iscrizione attiva o sospesa non viene mai proposto.

Il riquadro **Conservazione dei dati personali**, in fondo alla scheda **Impostazioni › Anagrafica**, elenca le persone arrivate alla scadenza con la data di **Fine dell'ultimo rapporto**, e conta gli ospiti degli eventi conclusi entro la stessa data. Nulla avviene da solo:
1. lascia selezionate le persone da anonimizzare (togli la spunta a chi va conservato ancora);
2. premi **Anonimizza** e, per confermare, scrivi il numero indicato.

Cosa succede:
- nome e cognome diventano un codice come *ANON-000042*; codice fiscale, recapiti, indirizzo, data e luogo di nascita vengono cancellati;
- certificati medici e relativi file vengono eliminati; note di volontariato, iscrizioni e partecipazioni vengono svuotate;
- agli ospiti degli eventi restano solo un codice e la partecipazione, senza nome né email;
- la scheda della persona non si può più modificare.

Cosa resta: il **libro soci**, obbligatorio per legge, con i nomi; i movimenti contabili e le ricevute; il registro attività, dove l'operazione compare come **Anonimizzazione**.

> L'anonimizzazione non si può annullare. I backup già creati contengono ancora i vecchi dati finché non vengono sostituiti dalla rotazione.
