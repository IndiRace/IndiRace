# IndiRace – sito con pannello articoli

Questa cartella è il sito IndiRace pronto per GitHub e Netlify.
Gli articoli e le foto si gestiscono dal pannello **https://indirli.it/admin**, senza toccare i file.

## Cosa c'è dentro

- `content/blog/` – gli articoli scritti dal pannello (un file per articolo)
- `content/galleria/` – le foto della galleria aggiunte dal pannello
- `static/img/uploads/` – le foto caricate dal pannello
- `static/admin/` – il pannello (Decap CMS)
- `src/template.html` – grafica e pagine del sito
- `build.js`, `package.json`, `netlify.toml` – costruzione automatica del sito su Netlify

## Messa in funzione (una volta sola)

1. Crea un account gratuito su github.com.
2. Il pannello è già impostato per l'account GitHub `IndiRace` e il repository `IndiRace` (file `static/admin/config.yml`).
3. Crea un repository chiamato `IndiRace` e carica tutto il contenuto di questa cartella.
4. Su Netlify, nel sito `mellow-peony-5e5756`, collega il repository: Project configuration › Build & deploy › Link repository.
5. Su GitHub crea una OAuth App (Settings › Developer settings › OAuth Apps):
   - Homepage URL: `https://indirli.it`
   - Authorization callback URL: `https://api.netlify.com/auth/done`
6. Su Netlify installa il provider GitHub con Client ID e Client secret (Project configuration › Access & security › OAuth).
7. Apri `https://indirli.it/admin` e accedi con GitHub.

## Come si usa

- **Nuovo articolo**: compila titolo, data, categoria, riassunto e testo.
- **Salva**: l'articolo resta in bozza. Non costa crediti.
- **Pubblica**: il sito si aggiorna da solo in uno o due minuti. Ogni pubblicazione costa circa 15 crediti Netlify.
- **Foto della galleria**: stessa procedura, nella sezione "Foto della galleria".
- Usa solo foto tue o con il permesso di chi le ha scattate e delle persone riconoscibili.

Dopo aver collegato GitHub, non usare più "Drop new files" su Netlify: il sito viene aggiornato solo dal pannello.
