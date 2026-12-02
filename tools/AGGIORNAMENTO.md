# Aggiornamento automatico della carta

Procedura eseguita dall'attività pianificata (e utilizzabile a mano).

1. Leggere `index.html` dell'app "Carta vini – Camerino" (artifact `bd7a57f9-91d7-4fc0-82af-7553056e9b82`) con lo strumento artifact `read_file` (path `index.html`). Il risultato è grande: viene salvato in un file JSON in /tmp; passare quel file così com'è allo script, che estrae la pagina da solo.
2. Dalla cartella del repo: `python3 tools/build_site.py <file_salvato> .`
3. `git status --short`: se nulla è cambiato, fine. Se è cambiato, commit ("Aggiorna carta dalla pubblicazione del GG/MM") e push su `main`.

Regole: non modificare a mano index.html, img/ o fonts/. Se lo script fallisce o i vini risultano 0, non fare commit e segnalarlo.
