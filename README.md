# Atelier de chorégraphie — Che, on danse!

Site séparé de cheondanse.com, relié par un bouton.

- `index.html` : accueil (touches E, L, C)
- `editeur-choregraphie.html` : éditeur cinétique (plan vu du dessus, images-clés, séquences avec musique)
- `portee-laban.html` : portée Laban (v27)
- `armoire.html` : armoire des danses (lecteur pour tous ; tiroirs et sous-tiroirs rangés avec le code d'équipe)
- `langue.js` : français / anglais / espagnol pour tout le site (touche F2) ; textes dans `atelier-langues.js`, `armoire-langues.js` et en bas de `index.html`
- `nuage.js` : liaison avec l'armoire commune (Supabase)
- `supabase/08_armoire.sql` : à installer une fois, voir `supabase/LISEZMOI.md`

Site statique : aucune installation, aucune compilation. Vercel publie le dossier tel quel.
