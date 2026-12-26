/* VISITE PARLÉE + PAGE ALLÉGÉE de l'éditeur cinétique.
   - « 🔊 Visite parlée » : un cadre entoure chaque bouton et la voix de l'ordinateur l'explique (FR / ES / EN).
     Le travail en cours est mis de côté puis rendu à la fin : rien n'est enregistré pendant la visite.
     editeur-choregraphie.html?visite=1 propose la visite dès l'ouverture.
   - Page allégée : les réglages rarement utiles sont cachés, pas supprimés. « Tout afficher » les remet. */
(function () {
  if (window.__lecteur) return;
  const L = () => (['es', 'en'].includes(lang) ? lang : 'fr');
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };
  const $v = id => document.getElementById(id);

  const UI = {
    fr: { btn: 'Visite parlée', all: 'Tout afficher', less: 'Page allégée', pause: 'Pause', play: 'Reprendre', prev: 'Précédent', next: 'Suivant', quit: 'Quitter', end: 'Terminer',
      voice: 'Voix', speed: 'Vitesse', chap: 'Chapitre', go: 'Commencer la visite', hello: 'Une voix explique chaque bouton. Monte le son, puis appuie ici.',
      none: 'Pas de voix française trouvée sur cet appareil : la visite avance avec le texte.' },
    es: { btn: 'Visita hablada', all: 'Mostrar todo', less: 'Página simple', pause: 'Pausa', play: 'Seguir', prev: 'Anterior', next: 'Siguiente', quit: 'Salir', end: 'Terminar',
      voice: 'Voz', speed: 'Velocidad', chap: 'Capítulo', go: 'Empezar la visita', hello: 'Una voz explica cada botón. Sube el volumen y aprieta aquí.',
      none: 'No se encontró una voz en español en este aparato: la visita avanza con el texto.' },
    en: { btn: 'Spoken tour', all: 'Show everything', less: 'Simple page', pause: 'Pause', play: 'Resume', prev: 'Previous', next: 'Next', quit: 'Quit', end: 'Finish',
      voice: 'Voice', speed: 'Speed', chap: 'Chapter', go: 'Start the tour', hello: 'A voice explains every button. Turn the sound up, then press here.',
      none: 'No English voice found on this device: the tour moves on with the text.' }
  };
  const u = k => UI[L()][k];

  /* ---------- les étapes : [cibles, français, español, english] ; une ligne « # » ouvre un chapitre ---------- */
  const S = [
    ['#', 'Le plan', 'El plano', 'The floor plan'],
    ['', 'Bienvenue. Cette page sert à dessiner une danse vue du dessus, calée sur sa musique. Je te montre chaque bouton, dans l’ordre où tu en as besoin. Ton travail est mis de côté pendant la visite : tu ne peux rien abîmer.',
      'Bienvenido. Esta página sirve para dibujar un baile visto desde arriba, sincronizado con su música. Te muestro cada botón, en el orden en que lo necesitas. Tu trabajo queda a salvo durante la visita.',
      'Welcome. This page lets you draw a dance seen from above, timed to its music. I will show you every button, in the order you need them. Your work is put aside during the tour, so nothing can be damaged.'],
    ['#board', 'Voici le plan. Le public est en haut, le fond est en bas. Un rond plein est un cavalier, un rond vide est une dame. Le petit trait est le nez : il montre où le danseur regarde.',
      'Este es el plano. El público está arriba y el fondo abajo. Un círculo lleno es un caballero, uno vacío es una dama. La rayita es la nariz: muestra hacia dónde mira.',
      'This is the floor plan. The audience is at the top, the back is at the bottom. A filled circle is a gentleman, an empty one is a lady. The small line is the nose: it shows where the dancer is looking.'],
    ['#tTrails #tNames', '« Parcours » montre le chemin des danseurs. « Noms » affiche ou cache leur nom.',
      '« Recorridos » muestra el camino de los bailarines. « Nombres » muestra u oculta sus nombres.',
      '“Trails” shows the dancers’ paths. “Names” shows or hides their names.'],
    ['#scrub #ticks', 'La barre du temps. Glisse le point rouge pour aller à un moment de la danse. Les cases numérotées sont les mesures.',
      'La barra del tiempo. Desliza el punto rojo para ir a un momento del baile. Las casillas numeradas son los compases.',
      'The time bar. Slide the red dot to go to a moment in the dance. The numbered boxes are the bars.'],
    ['#bPlay', '« Lire » lance la danse et la musique. Le même bouton met en pause. Au clavier, c’est la barre d’espace.',
      '« Reproducir » pone en marcha el baile y la música. El mismo botón hace la pausa. En el teclado, es la barra espaciadora.',
      '“Play” starts the dance and the music. The same button pauses. On the keyboard, use the space bar.'],
    ['#bMute #bRestart #sRate', 'Le haut-parleur coupe la musique. « Depuis le début » revient à la première mesure. Et le petit menu règle la vitesse : ralentis pour mieux voir.',
      'El altavoz silencia la música. « Desde el principio » vuelve al primer compás. Y el pequeño menú cambia la velocidad: más lento para ver mejor.',
      'The speaker mutes the music. “From the start” goes back to the first bar. The small menu sets the speed: slow down to see better.'],

    ['#', 'Préparer la danse', 'Preparar el baile', 'Prepare the dance'],
    ['#sqNew', 'Pour commencer, appuie sur « Nouvelle danse ». Elle s’ajoute à tes danses, sans rien remplacer : huit couples en cercle, le nez vers le centre, déjà liés à un axe au milieu.',
      'Para empezar, aprieta « Baile nuevo ». Se agrega a tus bailes, sin reemplazar nada: ocho parejas en círculo, con la nariz hacia el centro, ya unidas a un eje en el medio.',
      'To begin, press “New dance”. It is added to your dances and replaces nothing: eight couples in a circle, noses to the centre, already linked to an axis in the middle.'],
    ['#sExample', '« Exemples » propose d’autres départs, comme un quadrille ou une figure vide. L’exemple choisi s’ajoute aussi à tes danses.',
      '« Ejemplos » ofrece otros comienzos, como una cuadrilla o una figura vacía. El ejemplo elegido también se agrega a tus bailes.',
      '“Examples” offers other starting points, such as a quadrille or an empty figure. The one you choose is also added to your dances.'],
    ['[data-g=name]', 'Écris ici le nom de la danse.', 'Escribe aquí el nombre del baile.', 'Type the name of the dance here.'],
    ['#muDrop', 'Glisse ton MP3 ici, ou clique pour le choisir. La page écoute la musique, remplit le tempo et la mesure, et donne à la danse la longueur de la musique.',
      'Arrastra tu MP3 aquí, o haz clic para elegirlo. La página escucha la música, completa el tempo y el compás, y le da al baile la duración de la música.',
      'Drag your MP3 here, or click to choose it. The page listens to the music, fills in the tempo and the time signature, and makes the dance as long as the music.'],
    ['[data-g=bpm] [data-g=meter]', 'Voici le tempo, en battements par minute, et la mesure. L’ordinateur peut se tromper, surtout entre deux temps et trois temps. Corrige-les ici avant de guider les danseurs.',
      'Aquí están el tempo, en pulsos por minuto, y el compás. La computadora puede equivocarse, sobre todo entre dos y tres tiempos. Corrígelos aquí antes de guiar a los bailarines.',
      'Here are the tempo, in beats per minute, and the time signature. The computer can be wrong, especially between two and three beats. Correct them here before leading the dancers.'],
    ['#mkTap', 'Le tempo n’est pas le bon ? Lance la musique et tape sur « Tempo » à chaque temps, au moins quatre fois. La page le calcule.',
      '¿El tempo no es correcto? Pon la música y toca « Tempo » en cada pulso, al menos cuatro veces. La página lo calcula.',
      'Is the tempo wrong? Play the music and tap “Tempo” on every beat, at least four times. The page works it out.'],
    ['[data-g=loop] #loopStatus', '« Boucle » est la longueur de la danse, en mesures. La ligne en dessous dit si les danseurs reviennent à leur point de départ.',
      '« Bucle » es la duración del baile, en compases. La línea de abajo dice si los bailarines vuelven a su punto de partida.',
      '“Loop” is the length of the dance, in bars. The line below says whether the dancers return to their starting point.'],
    ['#bAddH #bAddD #bDelPion', 'Ajoute un cavalier ou une dame. Pour en enlever un, touche-le sur le plan, puis « Supprimer ».',
      'Agrega un caballero o una dama. Para quitar uno, tócalo en el plano y después « Eliminar ».',
      'Add a gentleman or a lady. To remove one, touch it on the plan, then “Delete”.'],

    ['#', 'Placer le groupe', 'Ubicar al grupo', 'Place the group'],
    ['#mvCount #mvRadius', 'Pour un groupe, choisis d’abord le nombre de couples et le rayon, c’est-à-dire la taille du cercle.',
      'Para un grupo, elige primero la cantidad de parejas y el radio, es decir, el tamaño del círculo.',
      'For a group, first choose the number of couples and the radius, meaning the size of the circle.'],
    ['#fRonde #fLignes', 'Puis appuie sur « Ronde » pour les mettre en cercle, le nez vers le centre. « Deux lignes » met les cavaliers d’un côté et les dames de l’autre.',
      'Luego aprieta « Ronda » para ponerlos en círculo, con la nariz hacia el centro. « Dos líneas » pone a los caballeros de un lado y a las damas del otro.',
      'Then press “Round” to place them in a circle, noses to the centre. “Two lines” puts the gentlemen on one side and the ladies on the other.'],

    ['#', 'Sélection, axe et mur', 'Selección, eje y pared', 'Selection, axis and wall'],
    ['#axSel', '« Sélectionner » : tire un cadre sur le plan, comme pour une capture d’écran. Tous les danseurs dans le cadre sont choisis. Avec la touche Majuscule, tu en ajoutes d’autres.',
      '« Seleccionar »: arrastra un marco sobre el plano, como para una captura de pantalla. Todos los bailarines dentro del marco quedan elegidos. Con la tecla Mayúscula, agregas otros.',
      '“Select”: drag a box on the plan, like a screenshot. All dancers inside the box are chosen. Hold Shift to add more.'],
    ['#axP #axM', '« Placer un axe » pose un point. « Placer un mur » pose une ligne. Clique sur le plan à l’endroit voulu, puis encadre les danseurs qui dansent avec lui. Tu peux ensuite glisser l’axe ou le mur.',
      '« Poner un eje » coloca un punto. « Poner una pared » coloca una línea. Haz clic en el plano donde quieras y después enmarca a los bailarines que bailan con él. Luego puedes arrastrar el eje o la pared.',
      '“Place an axis” sets a point. “Place a wall” sets a line. Click the plan where you want it, then box the dancers who dance with it. You can then drag the axis or the wall.'],
    ['#axListe #axLier #axDel', 'Touche un axe dans la liste pour le régler. « Lier » lui donne les danseurs choisis. « Enlever » le supprime, sans toucher à la danse.',
      'Toca un eje de la lista para ajustarlo. « Unir » le asigna los bailarines elegidos. « Quitar » lo elimina, sin tocar el baile.',
      'Touch an axis in the list to adjust it. “Link” gives it the chosen dancers. “Remove” deletes it without changing the dance.'],
    ['#axLook', '« Regard » dit comment les danseurs se tiennent pendant tout le mouvement : la tête, le dos, ou un flanc toujours vers l’axe.',
      '« Mirada » dice cómo se orientan los bailarines durante todo el movimiento: la cara, la espalda o un lado siempre hacia el eje.',
      '“Facing” sets how the dancers stay turned during the whole move: face, back or one side always to the axis.'],
    ['#axRien #axGeste', 'Sans sélection, seul le danseur que tu tiens bouge. Si tu as sélectionné des danseurs liés au même axe, « Les autres » dit ce qu’ils font : le même geste, chacun depuis sa place, ou en miroir. Les cavaliers suivent un cavalier, les dames suivent une dame. Avec « Bouger le couple », un seul couple sert de modèle. « Désélectionner » lâche tout le monde.',
      'Sin selección, solo se mueve el bailarín que sostienes. Si seleccionaste bailarines unidos al mismo eje, « Los demás » dice qué hacen: el mismo gesto, cada uno desde su lugar, o en espejo. Los caballeros siguen a un caballero y las damas a una dama. Con « Mover la pareja », una sola pareja sirve de modelo. « Deseleccionar » suelta a todos.',
      'With no selection, only the dancer you hold moves. If you have selected dancers linked to the same axis, “The others” sets what they do: the same move, each from their own place, or mirrored. Gentlemen follow a gentleman, ladies follow a lady. With “Move the couple”, one couple is the model. “Deselect” releases everyone.'],

    ['#', 'Guider un danseur', 'Guiar a un bailarín', 'Lead a dancer'],
    ['#bGuide', 'Le bouton le plus important : « Guider ». Quand il est rouge, il est allumé. Mets la barre du temps au bon moment, appuie sur un danseur et promène-le : la musique joue tant que tu le tiens. Lâche, et le trajet est gardé.',
      'El botón más importante: « Guiar ». Cuando está rojo, está encendido. Pon la barra del tiempo en el momento justo, mantén apretado a un bailarín y llévalo: la música suena mientras lo sostienes. Suelta y el recorrido queda guardado.',
      'The most important button: “Lead”. When it is red, it is on. Move the time bar to the right moment, hold a dancer and walk it around: the music plays while you hold. Let go and the path is kept.'],
    ['@h1', 'Chaque danseur a trois prises. Le point rouge, au bout du nez : il avance là où il regarde. Le point doré, derrière : il marche à reculons. Le corps : il se déplace sans changer de regard, pour les pas de côté.',
      'Cada bailarín tiene tres puntos. El rojo, en la punta de la nariz: avanza hacia donde mira. El dorado, detrás: camina hacia atrás. El cuerpo: se mueve sin cambiar la mirada, para los pasos laterales.',
      'Each dancer has three handles. The red dot at the tip of the nose: it goes where it is looking. The gold dot behind: it walks backwards. The body: it moves without changing its gaze, for side steps.'],
    ['#bUndo #bRedo', 'Un geste raté ? « Annuler » enlève ta dernière action. « Rétablir » la remet.',
      '¿Un gesto mal hecho? « Deshacer » quita tu última acción. « Rehacer » la recupera.',
      'Made a mistake? “Undo” removes your last action. “Redo” brings it back.'],
    ['#lissBox', 'Après un trajet, ce curseur le rend plus doux. À zéro, c’est ton geste exact. À six, c’est presque une ligne droite.',
      'Después de un recorrido, este cursor lo suaviza. En cero, es tu gesto exacto. En seis, es casi una línea recta.',
      'After a path, this slider makes it smoother. At zero, it is your exact gesture. At six, it is almost a straight line.'],
    ['#cpChips', 'Maintenant, copie ce trajet sur les autres. Touche ici le danseur qui doit le recevoir.',
      'Ahora copia este recorrido a los demás. Toca aquí al bailarín que debe recibirlo.',
      'Now copy this path to the others. Touch the dancer who should receive it.'],
    ['#cpTurn #cpL #cpR #cpMir', 'Tourne le trajet avec le curseur, ou d’un quart de tour avec les deux boutons. « Miroir » l’inverse. Sur le plan, le rond rouge déplace le départ.',
      'Gira el recorrido con el cursor, o un cuarto de vuelta con los dos botones. « Espejo » lo invierte. En el plano, el círculo rojo mueve el inicio.',
      'Turn the path with the slider, or by a quarter turn with the two buttons. “Mirror” flips it. On the plan, the red circle moves the starting point.'],
    ['#cpGo #cpSym', '« Copier » valide. « Symétrie centrale à partir d’ici » donne le même trajet en face, de l’autre côté du centre, à partir du moment choisi sur la barre du temps.',
      '« Copiar » confirma. « Simetría central desde aquí » da el mismo recorrido enfrente, del otro lado del centro, desde el momento elegido en la barra del tiempo.',
      '“Copy” confirms. “Central symmetry from here” gives the same path opposite, on the other side of the centre, from the moment chosen on the time bar.'],

    ['#', 'Mouvements tout prêts', 'Movimientos listos', 'Ready-made moves'],
    ['#qAll #qH #qD #qCouples>button #qPick', 'Tu peux aussi donner un ordre à tout un groupe. D’abord, qui bouge ? Tous, les cavaliers, les dames, ou un couple par son numéro. « Choisir » permet de toucher les danseurs un par un. Si personne n’est choisi, tout le monde bouge.',
      'También puedes dar una orden a todo un grupo. Primero, ¿quién se mueve? Todos, los caballeros, las damas, o una pareja por su número. « Elegir » permite tocar a los bailarines uno por uno. Si nadie está elegido, se mueven todos.',
      'You can also give an order to a whole group. First, who moves? Everyone, the gentlemen, the ladies, or one couple by its number. “Pick” lets you touch dancers one by one. If nobody is chosen, everyone moves.'],
    ['#mvFrac #mvDur #mvUnit', 'Règle ensuite la fraction de tour, et la durée du mouvement, en mesures ou en temps.',
      'Después ajusta la fracción de vuelta y la duración del movimiento, en compases o en tiempos.',
      'Then set the fraction of a turn, and how long the move lasts, in bars or beats.'],
    ['#mvBack #mvNose', '« Puis revenir » fait l’aller et le retour. « Nez » choisit où ils regardent : le centre, le partenaire, le public, ou là où ils avancent.',
      '« Y volver » hace la ida y la vuelta. « Nariz » elige hacia dónde miran: el centro, la pareja, el público, o hacia donde avanzan.',
      '“Then back” goes and returns. “Nose” chooses where they look: the centre, the partner, the audience, or where they are going.'],
    ['#cRcw #cRccw', 'Appuie enfin sur une commande. « Ronde » fait tourner le cercle, dans un sens ou dans l’autre.',
      'Por último, aprieta una orden. « Ronda » hace girar el círculo, en un sentido o en el otro.',
      'Finally, press a command. “Round” turns the circle one way or the other.'],
    ['#cWide #cTight', '« Élargir » ouvre le cercle. « Resserrer » le ferme.', '« Ensanchar » abre el círculo. « Achicar » lo cierra.', '“Widen” opens the circle. “Tighten” closes it.'],
    ['#cFwd #mvDir #mvDist', '« Avancer » déplace le groupe. « Vers » donne la direction : avec un axe ou un mur, le centre devient cet axe ou ce mur, et « Distance » dit jusqu’où.',
      '« Avanzar » mueve al grupo. « Hacia » da la dirección: con un eje o una pared, el centro pasa a ser ese eje o esa pared, y « Distancia » dice hasta dónde.',
      '“Forward” moves the group. “Towards” gives the direction: with an axis or a wall, the centre becomes that axis or wall, and “Distance” says how far.'],
    ['#cPause #cDad', '« Pause » laisse tout le monde immobile pendant la durée choisie. « Dos-à-dos » croise chaque couple, puis le ramène à sa place.',
      '« Pausa » deja a todos quietos durante el tiempo elegido. « Espalda con espalda » cruza a cada pareja y la devuelve a su lugar.',
      '“Pause” keeps everyone still for the chosen time. “Back to back” crosses each couple and brings it back to its place.'],
    ['#cReplay', 'Après chaque commande, le temps avance tout seul : tu enchaînes les mouvements. « Rejouer » montre le dernier passage.',
      'Después de cada orden, el tiempo avanza solo: así encadenas los movimientos. « Repetir » muestra el último pasaje.',
      'After each command, time moves on by itself, so you can chain the moves. “Replay” shows the last passage.'],

    ['#', 'Placer à la main', 'Ubicar a mano', 'Place by hand'],
    ['#bCouple', 'Autre méthode, sans musique : éteins « Guider » et glisse les danseurs. Avec « Bouger le couple », tu en attrapes un et l’autre suit.',
      'Otro método, sin música: apaga « Guiar » y desliza a los bailarines. Con « Mover la pareja », agarras a uno y el otro lo sigue.',
      'Another way, without music: turn “Lead” off and drag the dancers. With “Move the couple”, you grab one and the other follows.'],
    ['#bMem #bKeyDel button[data-t]', 'Puis appuie sur « Mémoriser » : sans ce bouton, la position n’est pas gardée. Change de mesure, déplace, mémorise encore : le chemin entre les deux se fait tout seul. Les losanges sont les positions gardées : touche-en un pour y aller. « Image-clé » efface celle de ce moment.',
      'Luego aprieta « Memorizar »: sin este botón, la posición no se guarda. Cambia de compás, mueve y memoriza otra vez: el camino entre las dos se hace solo. Los rombos son las posiciones guardadas: toca uno para ir allí. El botón de al lado borra la de ese momento.',
      'Then press “Memorize”: without it, the position is not kept. Change bar, move, memorize again: the path between them is made automatically. The diamonds are the saved positions: touch one to go there. The button next to it deletes the one at that moment.'],

    ['#', 'Nommer les figures', 'Nombrar las figuras', 'Name the figures'],
    ['#mkAdd', '« Repère » écrit le nom d’une figure au moment choisi : avancez, traversez, révérence. Ces noms apparaissent ensuite dans ton Player.',
      '« Marca » escribe el nombre de una figura en el momento elegido. Esos nombres aparecen después en tu Player.',
      '“Marker” writes the name of a figure at the chosen moment. These names then appear in your Player.'],
    ['#mkPrev #mkNext', 'Ces deux boutons sautent au repère précédent ou au suivant.', 'Estos dos botones saltan a la marca anterior o a la siguiente.', 'These two buttons jump to the previous or next marker.'],
    ['#bVoice', '« Dire les figures » : la musique se coupe, les danseurs bougent, et tu dis chaque nom quand la figure commence. Il s’écrit tout seul. Il faut le navigateur Edge ou Chrome, et un micro. Ta voix est gardée avec la danse : un bouton « Voix » apparaît alors à côté de « Lire ».',
      '« Decir las figuras »: la música se corta, los bailarines se mueven y dices cada nombre cuando empieza la figura. Se escribe solo. Hace falta el navegador Edge o Chrome, y un micrófono. Tu voz queda guardada con el baile: aparece entonces un botón « Voz » junto a « Reproducir ».',
      '“Say the figures”: the music stops, the dancers move, and you say each name as the figure begins. It is written automatically. You need Edge or Chrome, and a microphone. Your voice is kept with the dance: a “Voice” button then appears next to “Play”.'],
    ['#bCal', 'Les noms tombent un peu à côté ? « Caler au clavier » relance la musique. Appuie sur G quand la figure suivante commence, sur P pour une nouvelle partie, instrumentale ou chantée. La flèche gauche revient en arrière, et Échap termine.',
      '¿Los nombres caen un poco corridos? « Ajustar con el teclado » pone la música. Aprieta G cuando empieza la figura siguiente, y P para una parte nueva, instrumental o cantada. La flecha izquierda vuelve atrás y Escape termina.',
      'Are the names slightly off? “Keyboard timing” starts the music. Press G when the next figure begins, and P for a new part, instrumental or sung. The left arrow goes back, and Escape ends.'],
    ['#markList', 'Dans cette liste, corrige un nom, change ses secondes, ou efface le repère.',
      'En esta lista, corrige un nombre, cambia sus segundos o borra la marca.', 'In this list, correct a name, change its seconds, or delete the marker.'],

    ['#', 'Garder son travail', 'Guardar el trabajo', 'Keep your work'],
    ['#sqList #sqDup #sqDel', 'La liste de tes danses. Touche une danse pour l’ouvrir. « Dupliquer » en fait une copie, pour essayer sans risque. La croix la supprime.',
      'La lista de tus bailes. Toca un baile para abrirlo. « Duplicar » hace una copia, para probar sin riesgo. La cruz lo elimina.',
      'The list of your dances. Touch a dance to open it. “Duplicate” makes a copy, so you can try things safely. The cross deletes it.'],
    ['#sqSuite #sqRepM #sqRepP', 'Une danse peut aussi être faite de séquences. « Séquence suivante » en crée une qui repart de la dernière position. Moins et plus disent combien de fois la séquence se répète.',
      'Un baile también puede estar hecho de secuencias. « Secuencia siguiente » crea una que parte de la última posición. Menos y más dicen cuántas veces se repite la secuencia.',
      'A dance can also be made of sequences. “Next sequence” creates one that starts from the last position. Minus and plus set how many times the sequence repeats.'],
    ['#sqAll', '« Tout lire » joue toute la liste dans l’ordre, avec les répétitions.', '« Reproducir todo » toca toda la lista en orden, con las repeticiones.', '“Play all” plays the whole list in order, with the repeats.'],
    ['#sqArmoire', '« Garder mon travail » envoie la danse dans l’armoire commune, avec le code d’équipe. Utilise-le souvent.',
      '« Guardar mi trabajo » envía el baile al armario común, con el código de equipo. Úsalo a menudo.',
      '“Keep my work” sends the dance to the shared cabinet, with the team code. Use it often.'],
    ['#sqSave #sqOpen', '« Enregistrer le projet » met tout dans un seul fichier, musique comprise. C’est ce fichier que tu peux envoyer à Claude. « Ouvrir un projet » ajoute ses danses à ta liste.',
      '« Guardar el proyecto » pone todo en un solo archivo, música incluida. Ese es el archivo que puedes enviar a Claude. « Abrir un proyecto » agrega sus bailes a tu lista.',
      '“Save the project” puts everything in one file, music included. This is the file you can send to Claude. “Open a project” adds its dances to your list.'],
    ['#bExport #bImport', '« Exporter » et « Importer » font la même chose pour la danse seule, sans la musique.',
      '« Exportar » e « Importar » hacen lo mismo solo con el baile, sin la música.', '“Export” and “Import” do the same for the dance alone, without the music.'],

    ['#', 'Le haut de la page', 'La parte de arriba', 'The top of the page'],
    ['@nav', 'En haut, « Armoire » ouvre toutes tes danses rangées. « Atelier » est cette page. Et le premier lien ramène au site.',
      'Arriba, « Armario » abre todos tus bailes guardados. « Taller » es esta página. Y el primer enlace vuelve al sitio.',
      'At the top, “Cabinet” opens all your stored dances. “Workshop” is this page. And the first link goes back to the website.'],
    ['.lang [data-lang] #bHelp', 'Ici, tu changes de langue. Le point d’interrogation ouvre le guide écrit, avec les touches du clavier.',
      'Aquí cambias de idioma. El signo de pregunta abre la guía escrita, con las teclas del teclado.',
      'Here you change the language. The question mark opens the written guide, with the keyboard shortcuts.'],
    ['#bTout #bVisite', 'J’ai caché les réglages rarement utiles. « Tout afficher » les remet. Et ce bouton relance cette visite.',
      'Oculté los ajustes poco usados. « Mostrar todo » los trae de vuelta. Y este botón repite la visita.',
      'I have hidden the settings you rarely need. “Show everything” brings them back. And this button replays the tour.'],
    ['', 'En résumé : nouvelle danse, glisse ton MP3, vérifie le tempo, guide un danseur, copie son trajet, nomme les figures, puis garde ton travail. C’est à toi !',
      'En resumen: baile nuevo, arrastra tu MP3, revisa el tempo, guía a un bailarín, copia su recorrido, nombra las figuras y guarda tu trabajo. ¡Te toca!',
      'To sum up: new dance, drag in your MP3, check the tempo, lead one dancer, copy the path, name the figures, then keep your work. Over to you!']
  ];
  const steps = [], chapters = [];
  for (const [sel, ...tx] of S) sel === '#' ? chapters.push({ at: steps.length, tx }) : steps.push({ sel, tx, ch: chapters.length - 1 });
  const say = tx => tx[{ fr: 0, es: 1, en: 2 }[L()]];

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
body.simple :is(label:has(#tOrbits),label:has(#tPoints),label:has(#tRecognize),#groupBar,#bDraw,#drawHint,#applyPanel,#bOrb,#orbPanel,#qKeep,#fCarres,label:has(#mvOrder),#cInout,#cTwo,
  label:has(#mvScale),label:has(#mvCentre),label:has(#mvCut),label:has(#mvSame),#bPartShift,#bPartShift + button,#cpRange,label:has(#cpCanon),
  #sqUp,#sqDown,.sq-cache,#advanced,#bDemo,#helpDemo,body > footer){display:none!important}
#bVisite,#bTout{margin-left:6px}
#bVisite{background:#A8262F!important;color:#fff!important;border-color:#A8262F!important}
#vvBlock{position:fixed;inset:0;z-index:70}
#vvSpot{position:fixed;z-index:71;border:3px solid #D9B26A;border-radius:8px;box-shadow:0 0 0 9999px rgba(24,35,58,.5);pointer-events:none;transition:all .3s ease}
#vvTip{position:fixed;z-index:73;left:50%;transform:translateX(-50%);width:min(640px,calc(100vw - 20px));box-sizing:border-box;background:#fff;color:#18233A;border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.35);padding:14px 16px;font:16px/1.5 var(--sans,system-ui)}
#vvTip.bas{bottom:12px}#vvTip.haut{top:12px}
#vvTip .st{font-size:12px;color:#5b6474;margin-bottom:4px}
#vvTip .bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}
#vvTip select{font:13px var(--sans,system-ui);padding:6px;max-width:170px;min-height:36px;width:auto}
#vvTip .avis{font-size:12px;color:#A8262F;margin-top:6px}
#vvBlock[hidden],#vvSpot[hidden],#vvTip[hidden]{display:none}`;
  document.head.appendChild(css);

  /* ---------- page allégée ---------- */
  const head = document.querySelector('header .lang');
  const bV = document.createElement('button'); bV.type = 'button'; bV.id = 'bVisite';
  const bT = document.createElement('button'); bT.type = 'button'; bT.id = 'bTout';
  for (const b of [bV, bT]) { b.setAttribute('translate', 'no'); head.appendChild(b); }
  let simple = store('cheondanse.simple') !== '0';
  function labels() { bV.textContent = '🔊 ' + u('btn'); bT.textContent = simple ? '＋ ' + u('all') : '－ ' + u('less'); }
  function setSimple(v) { simple = v; store('cheondanse.simple', v ? '1' : '0'); document.body.classList.toggle('simple', v); labels(); Rendu.dirty = true; }
  bT.onclick = () => setSimple(!simple);
  for (const id of ['sqLong', 'sqMinus', 'sqMusic']) { const b = $v(id); if (b && b.parentElement) b.parentElement.classList.add('sq-cache'); }

  /* ---------- la voix ---------- */
  const synth = window.speechSynthesis, CODE = { fr: 'fr', es: 'es', en: 'en' };
  const note = v => (/natural|neural|online|premium|enhanced|améliorée/i.test(v.name) ? 4 : 0) + (/google/i.test(v.name) ? 2 : 0) + (/^(fr-FR|es-AR|es-US|en-GB)/i.test(v.lang.replace('_', '-')) ? 1 : 0);
  const voices = () => (synth ? synth.getVoices() : []).filter(v => v.lang.toLowerCase().startsWith(CODE[L()])).sort((a, b) => note(b) - note(a));
  const voice = () => { const V = voices(), n = store('cheondanse.voix.' + L()); return V.find(v => v.name === n) || V[0] || null; };
  let rate = +store('cheondanse.voix.vitesse') || 1, current = null;

  let running = false, paused = false, idx = 0, token = 0, saved = null;
  /* une phrase à la fois : certains navigateurs coupent les longs textes ; sans voix, le temps de lire */
  function sentence(text, tk) {
    return new Promise(done => {
      const v = voice(); let ok = false, started = false;
      const fin = () => { if (!ok) { ok = true; clearInterval(guard); done(); } };
      let left = Math.max(1600, text.length * 62 / rate), limit = Math.max(7000, text.length * 160 / rate), last = performance.now();
      const guard = setInterval(() => {
        const now = performance.now(), d = now - last; last = now;
        if (tk !== token) return fin();
        if (paused) return;
        if (!v || current === 'panne') { left -= d; if (left <= 0) fin(); return; }
        limit -= d; if (limit <= 0) { if (!started) current = 'panne'; synth.cancel(); fin(); }
      }, 80);
      if (!v) return;
      const m = new SpeechSynthesisUtterance(text.replace(/[«»“”]/g, '')); m.voice = v; m.lang = v.lang; m.rate = rate;
      m.onstart = () => { started = true; }; m.onend = fin; m.onerror = fin; sentence.keep = m;
      synth.speak(m);
    });
  }
  async function speak(text, tk) { for (const s of text.match(/[^.!?]+[.!?]+/g) || [text]) { if (tk !== token) return; await sentence(s.trim(), tk); } }
  const gap = (ms, tk) => new Promise(ok => { let left = ms, last = performance.now(); (function t() { const n = performance.now(); if (!paused) left -= n - last; last = n; if (tk !== token || left <= 0) return ok(); setTimeout(t, 40); })(); });

  /* ---------- cadre et bulle ---------- */
  const block = document.createElement('div'); block.id = 'vvBlock';
  const spot = document.createElement('div'); spot.id = 'vvSpot';
  const tip = document.createElement('div'); tip.id = 'vvTip'; tip.setAttribute('role', 'dialog'); tip.setAttribute('translate', 'no');
  tip.innerHTML = `<div class="st" id="vvSt"></div><div id="vvTx" aria-live="polite"></div><div class="avis" id="vvAvis" hidden></div>
    <div class="bar"><button type="button" class="btn small" id="vvPrev"></button><button type="button" class="btn small" id="vvPause"></button><button type="button" class="btn small dark" id="vvNext"></button><button type="button" class="btn small" id="vvQuit"></button>
    <select id="vvChap"></select><select id="vvVoix"></select><select id="vvVit"><option value="0.8">0,8×</option><option value="1">1×</option><option value="1.2">1,2×</option><option value="1.4">1,4×</option></select></div>`;
  for (const el of [block, spot, tip]) { el.hidden = true; document.body.appendChild(el); }

  const seen = el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  function targets(sel) {
    if (!sel) return [];
    if (sel === '@h1') return [...document.querySelectorAll('#gNodes [data-id="h1"], #gGuidePts [data-id="h1"]')].filter(seen);
    if (sel === '@nav') return [...document.querySelectorAll('header a, header button')].filter(e => !e.closest('.lang')).filter(seen);
    const list = sel.startsWith('.lang') ? ['.lang [data-lang]', '#bHelp'] : sel.split(' ');
    return list.flatMap(s => [...document.querySelectorAll(s)]).map(e => /^(INPUT|SELECT)$/.test(e.tagName) && e.id !== 'scrub' && e.closest('label') || e).filter(seen);
  }
  function box(sel) {
    const R = targets(sel).map(e => e.getBoundingClientRect()); if (!R.length) return null;
    const x = Math.min(...R.map(r => r.left)), y = Math.min(...R.map(r => r.top));
    return { x, y, w: Math.max(...R.map(r => r.right)) - x, h: Math.max(...R.map(r => r.bottom)) - y };
  }
  function place() {
    if (!running) return;
    const b = box(steps[idx].sel);
    Object.assign(spot.style, b ? { left: b.x - 6 + 'px', top: b.y - 6 + 'px', width: b.w + 12 + 'px', height: b.h + 12 + 'px' } : { left: '50%', top: '40%', width: '0px', height: '0px' });
    const low = b && b.y + b.h / 2 > innerHeight / 2; tip.className = low ? 'haut' : 'bas';
    requestAnimationFrame(place);
  }
  function fill() {
    const st = steps[idx], V = voices(), v = voice();
    $v('vvSt').textContent = say(chapters[st.ch].tx) + ' · ' + (idx + 1) + ' / ' + steps.length;
    $v('vvTx').textContent = say(st.tx);
    $v('vvPrev').textContent = '← ' + u('prev'); $v('vvPrev').disabled = !idx;
    $v('vvPause').textContent = paused ? '▶ ' + u('play') : '⏸ ' + u('pause');
    const end = idx === steps.length - 1;
    $v('vvNext').textContent = u('next') + ' →'; $v('vvNext').hidden = end; $v('vvQuit').textContent = '✕ ' + (end ? u('end') : u('quit'));
    const opt = (sel, items, cur) => { sel.replaceChildren(...items.map(([val, txt]) => { const o = document.createElement('option'); o.value = val; o.textContent = txt; o.selected = String(val) === String(cur); return o; })); };
    opt($v('vvChap'), chapters.map((c, i) => [i, (i + 1) + '. ' + say(c.tx)]), st.ch);
    opt($v('vvVoix'), V.map(x => [x.name, x.name]), v && v.name); $v('vvVoix').hidden = !V.length;
    $v('vvChap').setAttribute('aria-label', u('chap')); $v('vvVoix').setAttribute('aria-label', u('voice')); $v('vvVit').setAttribute('aria-label', u('speed'));
    $v('vvVit').value = String(rate); $v('vvAvis').hidden = Boolean(V.length); $v('vvAvis').textContent = u('none');
  }
  async function play(i) {
    if (!running) return;
    const tk = ++token; idx = Math.max(0, Math.min(steps.length - 1, i)); if (synth) synth.cancel(); if (paused) { paused = false; if (synth) synth.resume(); }
    const list = $v('markList'); if (list) list.open = steps[idx].sel === '#markList';
    fill();
    const t = targets(steps[idx].sel)[0];
    if (t) t.scrollIntoView({ block: steps[idx].sel === '#board' ? 'start' : 'center', behavior: 'smooth' });
    await gap(500, tk); if (tk !== token) return;
    await speak(say(steps[idx].tx), tk); if (tk !== token) return;
    await gap(500, tk); if (tk !== token) return;
    if (idx < steps.length - 1) play(idx + 1);
  }

  /* ---------- le travail du professeur : mis de côté, puis rendu ---------- */
  const _persist = Hist.persist;
  Hist.persist = function () { if (running) return; return _persist.apply(this, arguments); };
  function start(at = 0) {
    if (running) return;
    if (window.Choreo.Tourner) window.Choreo.Tourner.openHelp(false);
    if (Horloge.playing) { Horloge.pause(); setPlayLabel(); }
    saved = { fig: JSON.stringify(fig), last: Hist.last, past: Hist.past.slice(), future: Hist.future.slice(), sel: selId, t: Horloge.t(), simple, y: scrollY, list: $v('markList') && $v('markList').open };
    running = true; paused = false; current = null; if (!simple) document.body.classList.add('simple');
    const demo = Exemples.libre(), h1 = demo.nodes.find(n => n.id === 'h1');   // un trajet d'exemple : « Lisser » et « Copier » apparaissent
    if (h1) { const k = (h1.keys && h1.keys[0]) || { t: 0, x: 50, y: 70 }; h1.keys = [k, { ...k, t: 2, x: 42, y: 58 }, { ...k, t: 4, x: 50, y: 46 }, { ...k, t: 6, x: 56, y: 60 }]; }
    demo.axes = [{ id: 'visite', k: 'p', x: 50, y: 50, a: 0, ids: demo.nodes.filter(n => n.kind === 'H').map(n => n.id), look: 'libre', geste: 'place' }];
    setFigure(demo); Horloge.seek(0); select('h1'); Rendu.staticDirty = true; Rendu.dirty = true;
    for (const el of [block, spot, tip]) el.hidden = false;
    requestAnimationFrame(place); play(at); $v('vvPause').focus();
  }
  function stop() {
    if (!running) return;
    token++; if (synth) { synth.cancel(); synth.resume(); }
    for (const el of [block, spot, tip]) el.hidden = true;
    if ($v('markList')) $v('markList').open = saved.list;
    setFigure(JSON.parse(saved.fig));
    Object.assign(Hist, { last: saved.last, past: saved.past, future: saved.future }); updateUndo();
    select(saved.sel && byId(saved.sel) ? saved.sel : null); Horloge.seek(Math.min(saved.t, fig.loop - 1e-6));
    running = false; document.body.classList.toggle('simple', saved.simple);
    Rendu.staticDirty = true; Rendu.dirty = true; scrollTo(0, saved.y); bV.focus({ preventScroll: true });
  }
  function pause() { paused = !paused; if (synth) paused ? synth.pause() : synth.resume(); $v('vvPause').textContent = paused ? '▶ ' + u('play') : '⏸ ' + u('pause'); }
  bV.onclick = () => start();
  $v('vvPrev').onclick = () => play(idx - 1); $v('vvNext').onclick = () => play(idx + 1); $v('vvPause').onclick = pause; $v('vvQuit').onclick = stop;
  $v('vvChap').onchange = e => play(chapters[+e.target.value].at);
  $v('vvVoix').onchange = e => { store('cheondanse.voix.' + L(), e.target.value); play(idx); };
  $v('vvVit').onchange = e => { rate = +e.target.value; store('cheondanse.voix.vitesse', rate); play(idx); };
  if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', () => { if (running) fill(); });
  const touche = e => {
    if (!running) return;
    e.stopImmediatePropagation();
    if (e.key === 'Escape') stop(); else if (e.key === 'ArrowRight') play(idx + 1); else if (e.key === 'ArrowLeft') play(idx - 1);
    else if (e.key === ' ' && !/^(SELECT|BUTTON)$/.test(document.activeElement.tagName)) pause(); else return;
    e.preventDefault();
  };
  window.addEventListener('beforeunload', () => { if (synth) synth.cancel(); });
  new MutationObserver(labels).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-langue'] });
  setSimple(simple);

  /* ?visite=1 : un navigateur ne parle qu'après un clic, d'où ce bouton de départ */
  if (new URLSearchParams(location.search).has('visite')) {
    const w = document.createElement('div'); w.id = 'vvStart'; w.setAttribute('translate', 'no');
    w.style.cssText = 'position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:rgba(24,35,58,.7);padding:20px';
    const c = document.createElement('div'); c.style.cssText = 'background:#fff;color:#18233A;border-radius:8px;padding:24px;max-width:420px;text-align:center;font:17px/1.5 var(--sans,system-ui)';
    const p = document.createElement('p'); p.style.margin = '0 0 16px'; p.textContent = u('hello');
    const g = document.createElement('button'); g.type = 'button'; g.className = 'btn dark'; g.textContent = '🔊 ' + u('go');
    const x = document.createElement('button'); x.type = 'button'; x.className = 'btn small'; x.textContent = '✕ ' + u('quit'); x.style.marginLeft = '8px';
    g.onclick = () => { w.remove(); start(); }; x.onclick = () => w.remove(); c.append(p, g, x); w.appendChild(c);
    if (window.Choreo.Tourner) window.Choreo.Tourner.openHelp(false);
    document.body.appendChild(w); g.focus();
  }
  window.VisiteVocale = { touche, start, stop, play, steps, targets, get running() { return running; } };
})();
