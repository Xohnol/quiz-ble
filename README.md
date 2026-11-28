# Quiz BLE — guida all'uso

Questa guida spiega come esercitarsi con il quiz e consultare i risultati.

## Scegliere una modalità

All'apertura scegli prima la materia:

- **Reti**
- **Fondamenti di Internet**
- **Esame finale**: 10 domande casuali prese da entrambe le materie, con 20 minuti di tempo.

Dopo aver scelto Reti o Internet puoi usare:

- **Tutte le 100 domande**: ripasso completo, senza timer. Prima di iniziare scegli quando vedere le correzioni.
- **10 domande casuali**: simulazione d'esame con un timer di 20 minuti. Le correzioni vengono mostrate al termine; allo scadere del tempo la prova si conclude automaticamente.

## Scegliere quando vedere le correzioni

Nel ripasso completo puoi scegliere una delle tre modalità:

- **Verifica una domanda alla volta**: seleziona la risposta e premi **Verifica risposta**. Vedrai subito se è corretta e la relativa spiegazione. Dopo la verifica, la risposta non è più modificabile.
- **Correzione immediata**: per le domande a risposta singola, la correzione appare appena selezioni un'opzione. La risposta viene bloccata.
- **Correzione alla fine**: rispondi senza vedere gli esiti; troverai le correzioni nel riepilogo finale.

## Rispondere e spostarsi tra le domande

Seleziona l'opzione che ritieni corretta. Puoi usare **Indietro** e **Avanti** oppure i numeri nel riquadro di avanzamento per raggiungere direttamente una domanda.

I numeri indicano lo stato di ciascun quesito:

- **Grigio**: non hai ancora visualizzato la domanda.
- **Bianco**: l'hai visualizzata, ma non hai selezionato una risposta.
- **Colorato**: hai selezionato una risposta.

Se vuoi tornare alla schermata di scelta, premi **Scelta test**. La prova in corso viene abbandonata e i progressi non vengono conservati.

## Domande da verificare

Alcune domande hanno il pulsante giallo **Risposta da verificare**. Cliccalo per visualizzare le possibili risposte indicate come incerte.

## Terminare la prova e leggere i risultati

Nell'ultima domanda premi **Concludi test** o **Concludi simulazione**. Al termine vedrai il punteggio, il numero di risposte corrette, errate e lasciate in bianco, oltre alle domande da rivedere con la risposta corretta e la spiegazione.

Il punteggio segue questo criterio:

- **+2 punti** per ogni risposta corretta;
- **−1 punto** per ogni risposta errata;
- **0 punti** per ogni risposta lasciata in bianco.

## Cambiare aspetto

In alto trovi il pulsante per passare dalla modalità chiara alla modalità notte e viceversa.

## Icona del browser e installazione

L'icona del quiz viene mostrata nella scheda del browser e, quando il sito viene aggiunto alla schermata Home, come icona dell'app. L'installazione richiede che il sito sia pubblicato su HTTPS (oppure aperto in locale).

## Struttura del progetto

```text
quiz-ble/
├── assets/
│   └── icons/       # Icone del sito e dell'app
├── css/
│   └── style.css    # Stili
├── data/
│   ├── domande.json          # Domande di Reti
│   └── domande-internet.json # Domande di Fondamenti di Internet
├── js/
│   └── app.js       # Logica del quiz
├── index.html
├── manifest.webmanifest
└── README.md
```

`index.html` e il manifest restano nella cartella principale; i percorsi relativi permettono di pubblicare il progetto anche sotto un indirizzo GitHub Pages.

## Pubblicazione su GitHub Pages

Carica i file nel repository e, in **Settings → Pages**, scegli **Deploy from a branch**, il branch `main` e la cartella `/(root)`. Dopo la pubblicazione, apri l'indirizzo indicato da GitHub Pages.
