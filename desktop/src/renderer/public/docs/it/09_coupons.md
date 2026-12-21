# 9. Coupon e sconti

I coupon sono codici sconto per attività ed eventi. Li gestisci dalla voce **Coupon** nel gruppo **Amministrazione** del menu laterale.

Nella pagina di un'attività o di un evento, il pulsante **Coupon applicabili** apre l'elenco dei coupon che si applicano proprio a quell'attività o a quell'evento (attivi o no: lo stato è nella colonna **Stato**); **Mostra tutti i coupon** torna all'elenco completo.

## 9.1 Elenco coupon

Per ogni coupon la tabella mostra:
- **Codice**;
- **Sconto**: percentuale o importo in euro, con l'importo minimo se impostato;
- **Validità**: data di inizio e di fine (∞ se senza scadenza);
- **Utilizzi**: iscrizioni salvate con il coupon sul massimo consentito (∞ se illimitati);
- **Stato**: **Attivo** o **Inattivo**.

Le azioni di ogni riga sono **Modifica** ed **Elimina**.

## 9.2 Creare un coupon

Premi **Aggiungi coupon** e compila:
- **Codice coupon** (obbligatorio), es. ESTATE2026.
- **Descrizione**.
- **Tipo sconto**: Percentuale o Importo fisso.
- **Valore sconto** (obbligatorio).
- **Data inizio** (di default oggi) e **Data fine**.
- **Max utilizzi (0 per illimitato)**.
- **Importo minimo**.
- **Attività applicabili** ed **Eventi applicabili**: selezione multipla. Se scegli almeno un'attività o un evento, il coupon vale solo per quelli scelti; lascia vuote entrambe le liste per renderlo valido ovunque.
- **Attivo**.

Premi **Salva coupon**.

## 9.3 Utilizzo

Il codice si inserisce nel campo **Codice coupon** del modulo **Aggiungi partecipante**, sia nelle attività sia negli eventi (soci e ospiti). Le maiuscole non contano. Premi **Applica** per vedere prezzo, sconto e **importo dovuto** prima di salvare.

Il prezzo di partenza è:
- per le attività, il costo dell'attività;
- per gli eventi, il costo soci per i soci e il costo non soci per gli ospiti.

Lo sconto percentuale è arrotondato al centesimo; quello fisso non supera mai il prezzo, quindi l'importo dovuto non scende sotto zero.

Il coupon è rifiutato, con un messaggio, se:
- il codice non esiste nell'associazione;
- non è **Attivo**;
- oggi è prima della **Data inizio** o dopo la **Data fine** (la data di fine è inclusa);
- ha raggiunto **Max utilizzi** (0 = illimitato);
- il prezzo è inferiore all'**Importo minimo**;
- non vale per l'attività o l'evento scelto (vedi 9.2).

Al salvataggio il programma controlla di nuovo il coupon: se nel frattempo non è più valido, l'iscrizione non viene salvata. Se è valido, sul partecipante restano il coupon, lo sconto e l'importo dovuto, e **Utilizzi** aumenta di 1. Il coupon compare come etichetta nella tabella dei partecipanti e le **Entrate** usano l'importo scontato.

> Rimuovere un partecipante **non** restituisce l'utilizzo: il contatore conta i coupon usati, anche per iscrizioni poi cancellate. Se serve, aumenta **Max utilizzi** dal modulo di modifica.
