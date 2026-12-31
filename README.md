# Atelier de chorégraphie — Che, on danse!

Site séparé de cheondanse.com, relié par un bouton.

- `index.html` : accueil (touches E, L, C)
- `editeur-choregraphie.html` : éditeur cinétique (plan vu du dessus, images-clés, séquences avec musique)
  - **● Guider** : on appuie sur un danseur et on le promène pendant que la musique joue ; en lâchant, le trajet est gardé (le nez suit la marche). **Copier le trajet** sur un autre danseur, placé et tourné où on veut. **🎙 Dire les figures** : chaque phrase dite devient un repère au bon moment (Edge ou Chrome).
- `eleve.html` : TRIXIE CIRCLE DANSE, essai de l’app Élève / Professeur (l’élève met sa musique, qui reste sur son appareil ; diagramme, Laban, ou Laban en voile transparent)
- `creer.html` : TRIXIE CIRCLE DANSE, petite démo tactile du produit Chorégraphe (un danseur glissé, tout le cercle suit) ; `eleve.html?demo` lance la démo de l’élève
- `portee-laban.html` : portée Laban (v27)
- `danse.html?d=ID` : la page à part d'une danse de l'armoire commune (titre, lecteur, lien et code pour la mettre dans un autre site ; `&integre=1` = version compacte pour un autre site)
- `armoire.html` : armoire des danses (lecteur pour tous ; tiroirs et sous-tiroirs rangés avec le code d'équipe)
- `langue.js` : français / anglais / espagnol pour tout le site (touche F2) ; textes dans `atelier-langues.js`, `armoire-langues.js` et en bas de `index.html`
- `nuage.js` : liaison avec l'armoire commune (Supabase)
- `supabase/08_armoire.sql` : à installer une fois, voir `supabase/LISEZMOI.md`

Site statique : aucune installation, aucune compilation. Vercel publie le dossier tel quel.
