# 15. Comunicazioni

La pagina **Comunicazioni** (barra laterale, gruppo **Governance**) serve a preparare e inviare email ai soci. Ha due schede: **Messaggi** e **Modelli**; accanto a ciascuna un contatore indica quanti elementi contiene.

## 15.1 Modelli

Nella scheda **Modelli** premi **Nuovo modello** e compila:
- **Nome** (obbligatorio, senza il pulsante **Crea** resta disattivato);
- **Oggetto**;
- **Testo del messaggio**: il messaggio, scritto con i pulsanti di formattazione sopra il campo: titolo, grassetto, corsivo, elenco puntato e numerato, collegamento (solo indirizzi web o e-mail) e togli formattazione. **Inserisci campo** aggiunge `{{name}}` (nome e cognome del destinatario) o `{{associationName}}` (nome dell'associazione) nella posizione del cursore; vengono compilati all'invio. Il testo incollato arriva senza formattazione e dal testo Alt+F10 porta ai pulsanti.

La tabella mostra **Nome modello** e **Oggetto**. Le azioni di ogni riga sono modifica (matita, poi **Salva**) ed eliminazione (cestino, con conferma).

## 15.2 Creare un messaggio

Nella scheda **Messaggi** premi **Nuovo messaggio**.
- **Applica modello**: compare solo se esiste almeno un modello e solo per i nuovi messaggi. Copia oggetto e corpo del modello nel messaggio.
- **Oggetto** (obbligatorio).
- **Nome mittente** ed **Email mittente**. L'email diventa il mittente del messaggio; se la lasci vuota si usa `noreply@associago.local`. Il nome mittente viene salvato ma non compare nell'email.
- **Filtro segmento**: campo di testo libero. Se contiene la parola `active` il messaggio va solo ai soci con iscrizione attiva; qualsiasi altro testo, o il campo vuoto, vuol dire tutti i soci dell'associazione con un indirizzo email.
- **Scopo del messaggio**: **Istituzionale** (convocazioni, quote, scadenze e vita dell'associazione) arriva a tutti i soci; **Informativo o promozionale** (notiziari e promozioni) arriva solo a chi ha un consenso valido alle comunicazioni informative via email (capitolo 2, Consensi). Per un nuovo messaggio è già scelto Istituzionale. Se cambi lo scopo o il filtro di una bozza, i destinatari si risolvono di nuovo.
- **Testo del messaggio**, con lo stesso editor e gli stessi campi dei modelli.

Premi **Crea**. Il messaggio nasce in stato **Bozza**.

La tabella dei messaggi mostra **Oggetto**, **Stato**, numero di **Destinatari** e **Data** di creazione. Solo le bozze si possono modificare (matita); il cestino elimina il messaggio dopo una conferma.

## 15.3 Destinatari e invio

Fai clic su un messaggio per aprirne il dettaglio. Per una bozza:
1. premi **Risolvi destinatari**: l'app calcola l'elenco dai soci dell'associazione, in base al Filtro segmento, e mostra quanti destinatari ha trovato. Ogni indirizzo email compare una sola volta; se premi di nuovo, l'elenco viene ricalcolato da zero. Per un messaggio informativo chi non ha un consenso valido resta nell'elenco con lo stato **Escluso: senza consenso** e non riceve nulla; il consenso viene controllato di nuovo al momento dell'invio. In fondo all'email informativa l'app aggiunge una riga che spiega perché la persona la riceve e come smettere di riceverla;
2. premi **Invia** (attivo solo dopo aver risolto i destinatari) e conferma.

L'email parte come testo semplice: il contenuto scritto nell'editor viene convertito mantenendo paragrafi e a capo, senza formattazione. Prima di una comunicazione importante prova un invio verso un tuo indirizzo.

## 15.4 Dettaglio e statistiche

In alto quattro riquadri: **Destinatari totali**, **Consegnati**, **Non riusciti** e **Inviato il**. Sotto trovi il **Contenuto messaggio** e la tabella **Destinatari** con nome, email, stato (In attesa, Inviato, Fallito o Escluso: senza consenso) e ora d'invio.

"Consegnati" vuol dire che il server di posta ha accettato l'email, non che sia arrivata nella casella del socio.

A invio terminato il messaggio passa a **Inviato**; se nessuna email è stata accettata dal server passa a **Fallito**. In caso di invii parziali controlla il riquadro **Non riusciti** e la colonna stato dei destinatari.

## 15.5 Configurare il server di posta

Nell'app non c'è una schermata per il server email: va configurato dall'amministratore impostando queste variabili d'ambiente prima di avviare AssociaGo.

| Variabile | A cosa serve | Valore se assente |
|---|---|---|
| `SMTP_HOST` | indirizzo del server di posta in uscita | `localhost` |
| `SMTP_PORT` | porta del server (di solito 587 oppure 25) | `25` |
| `SMTP_USER` | nome utente della casella | vuoto |
| `SMTP_PASSWORD` | password della casella | vuota |
| `SMTP_AUTH` | `true` se il server chiede utente e password | `false` |
| `SMTP_TLS` | `true` per usare la connessione cifrata STARTTLS | `false` |

Senza queste impostazioni l'app cerca un server di posta sul computer stesso: quasi sempre non c'è, quindi tutte le email finiscono tra i **Non riusciti**.
