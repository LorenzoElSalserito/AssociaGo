# 7. Gestione inventario

Apri **Inventario** dal gruppo **Amministrazione** del menu laterale. Qui registri i beni e le attrezzature dell'associazione e i prestiti ai soci.

## 7.1 Elenco oggetti

Per ogni oggetto la tabella mostra:
- nome e codice inventario;
- categoria;
- quantità;
- stato.

**Cerca oggetti...** filtra per nome. Fai clic su una riga oppure su **Visualizza dettagli** per aprire la scheda; le altre azioni sono **Modifica** ed **Elimina**.

## 7.2 Aggiungere un oggetto

Premi **Aggiungi oggetto** e compila:
- **Nome oggetto** (obbligatorio) e **Codice inventario** (es. INV-001).
- **Descrizione**.
- **Categoria**: testo libero, scegli tu le categorie.
- **Quantità** e **Luogo**.
- **Metodo acquisizione**: Acquisto, Donazione, Prestito o Sconosciuto.
- **Assegnato a**: facoltativo, scegli una persona dell'associazione dall'elenco.
- **Valore attuale** e **Anni di ammortamento**, facoltativi.
- **Condizione**: Nuovo, Buono, Discreto, Scarso o Rotto.
- **Stato**: Disponibile, In uso, In prestito, Perso o Dismesso.
- **Note**.

Condizione e stato sono indipendenti: la prima descrive lo stato fisico, il secondo dove si trova o come è usato l'oggetto.

### Acquisto
Con **Acquisto** compaiono **Prezzo d'acquisto** e **Data acquisto**. Alla creazione, se il prezzo è maggiore di zero, AssociaGo registra automaticamente un'uscita in Finanze con quell'importo e la data d'acquisto (oppure la data di oggi).

> L'uscita si crea solo quando aggiungi l'oggetto: se poi modifichi il prezzo, il movimento non viene aggiornato.

### Valore e ammortamento
Il valore attuale viene ricalcolato dal prezzo d'acquisto: se sono presenti prezzo, data d'acquisto e anni di ammortamento, si sottrae una quota fissa per ogni anno trascorso fino ad arrivare a zero; altrimenti coincide con il prezzo d'acquisto.

> Il valore inserito a mano in **Valore attuale** non viene mantenuto: al momento della lettura è sostituito dal valore calcolato.

Premi **Crea** (o **Aggiorna** in modifica).

## 7.3 Scheda dettaglio

In alto trovi il pulsante **Modifica** e tre indicatori: **Quantità**, **Condizione** e **Stato**. Sotto il nome compaiono categoria e luogo.

### Storico prestiti
Premi **Registra prestito** e indica:
- **Seleziona socio** (obbligatorio);
- **Data prestito** e **Data restituzione prevista**;
- **Condizione al prestito**: Nuovo, Buono, Discreto, Scarso o Rotto;
- **Note**.

La tabella mostra **ID socio**, **Data prestito**, **Data restituzione** (o la data prevista seguita da "(Exp)" finché l'oggetto non torna) e stato. Sui prestiti in corso premi **Restituisci** e conferma: viene registrata la data di oggi.

> Registrare o chiudere un prestito non cambia lo stato né la quantità dell'oggetto: aggiornali a mano con **Modifica**. La condizione al rientro non si registra.
