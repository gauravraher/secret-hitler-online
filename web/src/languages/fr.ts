// French. The keys are the English sentences in the code.
const table: Record<string, string> = {
  '3 Liberals, 1 Fascist and Hitler': '3 libéraux, 1 fasciste et Hitler',
  '4 Liberals, 1 Fascist and Hitler': '4 libéraux, 1 fasciste et Hitler',
  '4 Liberals, 2 Fascists and Hitler': '4 libéraux, 2 fascistes et Hitler',
  '5 Liberals, 2 Fascists and Hitler': '5 libéraux, 2 fascistes et Hitler',
  '5 Liberals, 3 Fascists and Hitler': '5 libéraux, 3 fascistes et Hitler',
  '6 Liberals, 3 Fascists and Hitler': '6 libéraux, 3 fascistes et Hitler',
  'A Fascist policy passed': 'Une loi fasciste est votée',
  'A Fascist the table voted into office {n} times': 'Un fasciste élu {n} fois par la table',
  'A Fascist who passed Liberal policies to fit in':
    'Un fasciste qui a voté des lois libérales pour se fondre dans la masse',
  'A Liberal policy passed': 'Une loi libérale est votée',
  'A hidden-role game for 5 to 10 friends. Pass laws, pick your allies and find the player hiding as Hitler.':
    'Un jeu de rôles cachés pour 5 à 10 amis. Votez des lois, choisissez vos alliés et trouvez qui se cache derrière Hitler.',
  'A picture with the winners, the roles and the awards':
    'Une image avec les gagnants, les rôles et les récompenses',
  'A veto rejects both, if the President agrees.':
    'Un veto rejette les deux, si le Président est d’accord.',
  'A veto throws both policies away. It counts as a failed vote, so watch how many have failed already.':
    'Un veto écarte les deux lois. Il compte comme un vote raté, alors regarde combien ont déjà échoué.',
  'Act like a Liberal. After three Fascist policies, you win if you are elected Chancellor.':
    'Fais comme un libéral. Après trois lois fascistes, tu gagnes si tu es élu Chancelier.',
  'Add a computer player': 'Ajouter un joueur ordinateur',
  'After five Fascist policies, a Chancellor can ask to veto both policies. If the President agrees, it counts as a failed vote.':
    'Après cinq lois fascistes, un Chancelier peut demander un veto sur les deux lois. Si le Président accepte, cela compte comme un vote raté.',
  'After that turn, play goes on from your left.': 'Après ce tour, le jeu reprend à ta gauche.',
  'Agree to the veto': 'Accepter le veto',
  'All ten seats are taken. You can watch, and take a seat when one is free.':
    'Les dix places sont prises. Tu peux regarder, et t’asseoir dès qu’une place se libère.',
  'An unofficial adaptation of {game}, a game by Mike Boxleiter, Tommy Maranges and Mac Schubert, © 2016-2021 Goat, Wolf, & Cabbage, used under {licence}. Changed for online play, with new art and wording. This version is free and shared under the same licence.':
    'Une adaptation non officielle de {game}, un jeu de Mike Boxleiter, Tommy Maranges et Mac Schubert, © 2016-2021 Goat, Wolf, & Cabbage, utilisé sous {licence}. Modifié pour le jeu en ligne, avec de nouveaux dessins et textes. Cette version est gratuite et partagée sous la même licence.',
  'Anyone else can be chosen.': 'Tu peux choisir n’importe qui d’autre.',
  'Anyone else who opens the link can watch.':
    'Toute autre personne qui ouvre le lien peut regarder.',
  'As President, you unlock a power: {power}.':
    'En tant que Président, tu débloques un pouvoir : {power}.',
  'Ask a friend in the group if you don’t have it.':
    'Si tu ne l’as pas, demande à un ami du groupe.',
  'Ask for a veto': 'Demander un veto',
  'Ask for the seat of {name}': 'Demander la place de {name}',
  'Ask what is coming.': 'Demandez ce qui arrive.',
  'Ask what it says.': 'Demandez ce qu’elle dit.',
  'Ask yourself if this Chancellor could be Hitler. If so, vote no, because electing Hitler now loses the game.':
    'Demande-toi si ce Chancelier pourrait être Hitler. Si oui, vote non, car élire Hitler maintenant fait perdre la partie.',
  'Awards': 'Récompenses',
  'Away': 'Absent',
  'Away right now: {names}. They can reopen the room link to come back.':
    'Absents pour le moment : {names}. Ils peuvent revenir en rouvrant le lien du salon.',
  'Back': 'Retour',
  'Be careful now. Three Fascist policies are down, so if your Chancellor is Hitler, the Fascists win at once.':
    'Attention maintenant. Trois lois fascistes sont posées : si ton Chancelier est Hitler, les fascistes gagnent aussitôt.',
  'Best liar': 'Meilleur menteur',
  'Careful: if the Chancellor is Hitler, the Fascists win now.':
    'Attention : si le Chancelier est Hitler, les fascistes gagnent maintenant.',
  'Chancellor': 'Chancelier',
  'Chancellors can now ask for a veto.': 'Les Chanceliers peuvent maintenant demander un veto.',
  'Change look': 'Changer de tête',
  'Chat': 'Chat',
  'Chat and reactions': 'Chat et réactions',
  'Check your internet connection. We keep trying.':
    'Vérifie ta connexion internet. On continue d’essayer.',
  'Choose {name}': 'Choisir {name}',
  'Close': 'Fermer',
  'Coach': 'Coach',
  'Computer': 'Ordinateur',
  'Connecting…': 'Connexion…',
  'Continue': 'Continuer',
  'Copy link': 'Copier le lien',
  'Copy this link: {url}': 'Copie ce lien : {url}',
  'Create a room': 'Créer un salon',
  'Create room': 'Créer le salon',
  'Deck {deck}, discard {discard}': 'Pioche {deck}, défausse {discard}',
  'Discard': 'Défausser',
  'Discard and pass two': 'Défausser et passer deux lois',
  'Discard one policy': 'Défausse une loi',
  'Double agent': 'Agent double',
  'Drew three Fascist policies at once': 'A pioché trois lois fascistes d’un coup',
  'Early on, voting yes is normal. Three failed votes in a row put the top policy into play without anyone choosing.':
    'Au début, voter oui est normal. Trois votes ratés de suite font passer la première loi de la pioche sans que personne ne choisisse.',
  'Elect two leaders': 'Élisez deux dirigeants',
  'Elected Chancellor {n} times': 'Élu Chancelier {n} fois',
  'Elected, {yes} to {no}': 'Élus, {yes} contre {no}',
  'Empty': 'Vide',
  'Enact': 'Voter',
  'Enact one policy': 'Fais passer une loi',
  'Enact one, or ask for a veto': 'Fais passer une loi, ou demande un veto',
  'Enact this policy': 'Faire passer cette loi',
  'End the game': 'Terminer la partie',
  'End this game': 'Terminer cette partie',
  'End this game for everyone?': 'Terminer cette partie pour tout le monde ?',
  'Enter a name.': 'Entre un nom.',
  'Everyone has left, so the room has closed.': 'Tout le monde est parti, le salon est donc fermé.',
  'Everyone is here. If someone drops out, they can reopen the room link to come back.':
    'Tout le monde est là. Si quelqu’un décroche, il peut revenir en rouvrant le lien du salon.',
  'Execute a player': 'Exécute un joueur',
  'Execute {name}': 'Exécuter {name}',
  'Execution': 'Exécution',
  'Failed': 'Raté',
  'Failed votes': 'Votes ratés',
  'Fascist': 'Fasciste',
  'Fascist party': 'Parti fasciste',
  'Fascist policies give the President a power. What they do with it tells you something about them.':
    'Les lois fascistes donnent un pouvoir au Président. Ce qu’il en fait t’apprend quelque chose sur lui.',
  'Fascist {n} of {max}': 'Fasciste {n} sur {max}',
  'Fascists win': 'Les fascistes gagnent',
  'Five Liberal policies were enacted.': 'Cinq lois libérales ont été votées.',
  'Five Liberal policies, or Hitler is executed.': 'Cinq lois libérales, ou Hitler est exécuté.',
  'Five letters, shown on the host’s screen.': 'Cinq lettres, affichées sur l’écran de l’hôte.',
  'Five policies win': 'Cinq lois pour gagner',
  'Found and executed Hitler': 'A trouvé et exécuté Hitler',
  'Free, no account': 'Gratuit, sans compte',
  'Friends open the link and type the group’s passcode.':
    'Les amis ouvrent le lien et tapent le mot de passe du groupe.',
  'From now on, electing Hitler as Chancellor wins the game for the Fascists.':
    'Désormais, si Hitler est élu Chancelier, les fascistes gagnent.',
  'Game': 'Partie',
  'Game over': 'Partie terminée',
  'Games': 'Parties',
  'Games count when people outnumber computer players.':
    'Une partie compte s’il y a plus d’humains que d’ordinateurs.',
  'Go back': 'Revenir',
  'Good news for the Liberals, and a small sign that both leaders can be trusted. Fascists sometimes play along.':
    'Bonne nouvelle pour les libéraux, et un petit signe qu’on peut se fier aux deux dirigeants. Les fascistes jouent parfois le jeu.',
  'Good to know': 'Bon à savoir',
  'Hard to please': 'Jamais content',
  'Hide it': 'Cacher',
  'Hide it and continue': 'Cacher et continuer',
  'Hide it, I’m ready': 'Cacher, c’est bon',
  'Hide tips': 'Masquer les conseils',
  'History': 'Historique',
  'Hitler': 'Hitler',
  'Hitler hunter': 'Chasseur d’Hitler',
  'Hitler was elected Chancellor after three Fascist policies.':
    'Hitler a été élu Chancelier après trois lois fascistes.',
  'Hitler was executed.': 'Hitler a été exécuté.',
  'Host': 'Hôte',
  'How to play': 'Comment jouer',
  'If it fails, the next player becomes President.':
    'S’il échoue, le joueur suivant devient Président.',
  'If it is Hitler, Liberals win.': 'Si c’est Hitler, les libéraux gagnent.',
  'If it is Hitler, Liberals win. Otherwise the role stays secret.':
    'Si c’est Hitler, les libéraux gagnent. Sinon, le rôle reste secret.',
  'If they refuse, you must enact one policy.': 'En cas de refus, tu dois faire passer une loi.',
  'If time runs out, the computer makes that move.':
    'Si le temps est écoulé, l’ordinateur joue ce coup.',
  'If you agree, both policies are thrown away and it counts as one failed vote. If you refuse, {name} must enact one.':
    'Si tu acceptes, les deux lois sont écartées et cela compte comme un vote raté. Si tu refuses, {name} doit en faire passer une.',
  'If you agree, both policies go and the government counts as failed.':
    'Si tu acceptes, les deux lois partent et le gouvernement compte comme raté.',
  'In session': 'En séance',
  'In this game, passing these Fascist policies gives the President a power.':
    'Dans cette partie, voter ces lois fascistes donne un pouvoir au Président.',
  'In this game: {roles}.': 'Dans cette partie : {roles}.',
  'Investigate': 'Enquête',
  'Investigate a player': 'Enquête sur un joueur',
  'Investigate {name}': 'Enquêter sur {name}',
  'It stays covered until you ask, so nobody can glance at it.':
    'Il reste caché jusqu’à ce que tu le demandes, pour que personne ne le voie.',
  'I’m not on the list': 'Je ne suis pas dans la liste',
  'Join a room': 'Rejoindre un salon',
  'Join as {name}': 'Rejoindre en tant que {name}',
  'Join my game': 'Rejoins ma partie',
  'Join room': 'Rejoindre le salon',
  'Join room {code}': 'Rejoindre le salon {code}',
  'Join with a code': 'Rejoindre avec un code',
  'Joined': 'Présent',
  'Judged the most governments right': 'A le mieux jugé les gouvernements',
  'Just served': 'Vient de gouverner',
  'Keep playing': 'Continuer à jouer',
  'Language': 'Langue',
  'Leave': 'Quitter',
  'Leave room': 'Quitter le salon',
  'Leave your current room first.': 'Quitte d’abord ton salon actuel.',
  'Let them in': 'Laisser entrer',
  'Liberal': 'Libéral',
  'Liberal party': 'Parti libéral',
  'Liberal {n} of {max}': 'Libéral {n} sur {max}',
  'Liberals win': 'Les libéraux gagnent',
  'Licences': 'Licences',
  'Link copied': 'Lien copié',
  'Make sure nobody can see your screen.': 'Vérifie que personne ne voit ton écran.',
  'Message': 'Message',
  'Most players are Liberals. A few are secretly Fascists, and one more is Hitler. Fascists know each other and Hitler. With seven or more players, Hitler doesn’t know who they are.':
    'La plupart des joueurs sont libéraux. Quelques-uns sont secrètement fascistes, et un autre est Hitler. Les fascistes se connaissent et connaissent Hitler. À partir de sept joueurs, Hitler ne sait pas qui ils sont.',
  'My role': 'Mon rôle',
  'Never says no': 'Ne dit jamais non',
  'New messages: {n}': 'Nouveaux messages : {n}',
  'New to the game? Read the easy guide': 'Tu découvres le jeu ? Lis le guide facile',
  'Next': 'Première',
  'Next in the deck: {policies}.': 'Prochaines lois de la pioche : {policies}.',
  'Next: {what}': 'Ensuite : {what}',
  'No': 'Non',
  'No policy': 'Pas de loi',
  'No power': 'Aucun pouvoir',
  'No room has that code. Check it and try again.':
    'Aucun salon n’a ce code. Vérifie-le et réessaie.',
  'No:': 'Non :',
  'Nobody else sees what you drew.': 'Personne d’autre ne voit ce que tu as pioché.',
  'Nominate {name}': 'Nommer {name}',
  'Not Hitler': 'Pas Hitler',
  'Nothing yet. Every vote and policy will be listed here.':
    'Rien pour l’instant. Tous les votes et toutes les lois apparaîtront ici.',
  'Now you know for sure. Use it when you vote, and when you pick a Chancellor.':
    'Maintenant, tu en es sûr. Sers-t’en pour voter et pour choisir un Chancelier.',
  'Off': 'Aucune',
  'One of the two may be a Fascist, or they were unlucky. The deck has 11 Fascist policies and only 6 Liberal ones.':
    'L’un des deux est peut-être fasciste, ou ils ont manqué de chance. La pioche contient 11 lois fascistes et seulement 6 libérales.',
  'One of two will be enacted.': 'L’une des deux sera votée.',
  'Only players who have dropped out are listed.': 'Seuls les joueurs déconnectés sont listés.',
  'Only the President sees the result.': 'Seul le Président voit le résultat.',
  'Only the host can do that.': 'Seul l’hôte peut faire ça.',
  'Only the host can end the game early.': 'Seul l’hôte peut terminer la partie avant la fin.',
  'Only you can see these. They stay on the deck in this order.':
    'Toi seul peux les voir. Elles restent sur la pioche dans cet ordre.',
  'Only you can see this. You may tell the truth, lie or say nothing.':
    'Toi seul peux voir ceci. Tu peux dire la vérité, mentir ou te taire.',
  'Only you saw': 'Toi seul l’as vu',
  'Only you will see their party.': 'Toi seul verras son parti.',
  'Open': 'Libre',
  'Out': 'Éliminé',
  'Party membership': 'Carte de parti',
  'Pass five Liberal policies, or find Hitler and have them executed. You don’t know who to trust.':
    'Votez cinq lois libérales, ou trouvez Hitler et faites-le exécuter. Tu ne sais pas à qui te fier.',
  'Pass one policy': 'Votez une loi',
  'Passcode': 'Mot de passe',
  'Passed': 'Votée',
  'Past governments': 'Gouvernements passés',
  'Peek': 'Coup d’œil',
  'People’s favourite': 'Chouchou du peuple',
  'Pick another name.': 'Choisis un autre nom.',
  'Pick someone you trust. If a Fascist policy passes, the table will wonder about both of you.':
    'Choisis quelqu’un de confiance. Si une loi fasciste passe, la table se méfiera de vous deux.',
  'Pick the next President': 'Choisis le prochain Président',
  'Pick the policy to pass. A Fascist one helps your side. You can claim that you had no choice.':
    'Choisis la loi qui passe. Une loi fasciste aide ton camp. Tu peux dire que tu n’avais pas le choix.',
  'Pick the policy to pass. As a Liberal, you want the Liberal one. If both are Fascist, you had no choice.':
    'Choisis la loi qui passe. En tant que libéral, tu veux la loi libérale. Si les deux sont fascistes, tu n’avais pas le choix.',
  'Pick your Chancellor': 'Choisis ton Chancelier',
  'Pick your seat': 'Choisis ta place',
  'Pick yourself': 'Choisis qui tu es',
  'Play again, same room': 'Rejouer, même salon',
  'Play here': 'Jouer ici',
  'Player': 'Joueur',
  'Players': 'Joueurs',
  'Players appear here as they open your link. Computer players can fill empty seats.':
    'Les joueurs apparaissent ici quand ils ouvrent ton lien. Des joueurs ordinateur peuvent remplir les places vides.',
  'Point a phone camera at the code to open this room.':
    'Vise le code avec l’appareil photo d’un téléphone pour ouvrir ce salon.',
  'Powers': 'Pouvoirs',
  'Practise alone': 'S’entraîner seul',
  'President': 'Président',
  'President: {president}. Chancellor: {chancellor}.':
    'Président : {president}. Chancelier : {chancellor}.',
  'Privacy': 'Confidentialité',
  'Private room': 'Salon privé',
  'Protect Hitler, spread doubt and pass six Fascist policies.':
    'Protège Hitler, sème le doute et faites passer six lois fascistes.',
  'Put them back': 'Les remettre',
  'QR code for {url}': 'Code QR pour {url}',
  'Read the full guide': 'Lire le guide complet',
  'Recap card': 'Carte souvenir',
  'Reconnecting…': 'Reconnexion…',
  'Refuse': 'Refuser',
  'Rejected, {yes} to {no}': 'Rejetés, {yes} contre {no}',
  'Remove {name}': 'Retirer {name}',
  'Reset a score': 'Remettre un score à zéro',
  'Reset the score': 'Remettre le score à zéro',
  'Reset the score of {name}?': 'Remettre à zéro le score de {name} ?',
  'Room code': 'Code du salon',
  'Room {code}': 'Salon {code}',
  'Round {n}': 'Tour {n}',
  'Rules': 'Règles',
  'Save picture': 'Enregistrer l’image',
  'Say hello. Messages are not saved, and disappear when you close this page.':
    'Dis bonjour. Les messages ne sont pas enregistrés et disparaissent quand tu fermes cette page.',
  'Scan to join': 'Scanner pour rejoindre',
  'Scoreboard': 'Scores',
  'Second': 'Deuxième',
  'See every round': 'Voir tous les tours',
  'See who voted yes. If this government passes a Fascist policy, remember those names.':
    'Regarde qui a voté oui. Si ce gouvernement fait passer une loi fasciste, retiens ces noms.',
  'Send': 'Envoyer',
  'Send {emoji}': 'Envoyer {emoji}',
  'Share': 'Partager',
  'Share a recap card': 'Partager une carte souvenir',
  'Share invite': 'Partager l’invitation',
  'Sharpest eye': 'Œil de lynx',
  'Show QR code': 'Afficher le code QR',
  'Show my role': 'Voir mon rôle',
  'Show the party': 'Voir le parti',
  'Shown in the order they will be drawn.': 'Dans l’ordre où elles seront piochées.',
  'Sit out and watch': 'Laisser ma place et regarder',
  'Six Fascist policies were enacted.': 'Six lois fascistes ont été votées.',
  'Six Fascist policies, or Hitler is elected Chancellor once three have passed.':
    'Six lois fascistes, ou Hitler est élu Chancelier une fois que trois sont passées.',
  'Slow down a little.': 'Un peu moins vite.',
  'Someone': 'Quelqu’un',
  'Someone has to stay at the table.': 'Quelqu’un doit rester à la table.',
  'Someone in the room already has that name.': 'Quelqu’un dans le salon a déjà ce nom.',
  'Someone is asking for the seat of {name}. Is it really {name}?':
    'Quelqu’un demande la place de {name}. Est-ce vraiment {name} ?',
  'Someone is lying': 'Quelqu’un ment',
  'Something went wrong. Try again.': 'Un problème est survenu. Réessaie.',
  'Sound is off': 'Le son est coupé',
  'Sound is on': 'Le son est activé',
  'Special election': 'Élection spéciale',
  'Start with {n} players': 'Commencer à {n} joueurs',
  'Stop watching': 'Arrêter de regarder',
  'Take a seat': 'Prendre une place',
  'Taking you back to your seat': 'On te ramène à ta place',
  'Tap a player': 'Touche un joueur',
  'Tap the card to throw away. The other two go to {name}.':
    'Touche la carte à défausser. Les deux autres vont à {name}.',
  'That game has ended. You can join the room now.':
    'Cette partie est finie. Tu peux rejoindre le salon.',
  'That makes {n} of {max}.': 'Cela fait {n} sur {max}.',
  'That message could not be read.': 'Ce message est illisible.',
  'That move could not be read.': 'Ce coup est illisible.',
  'That passcode is not right. Check it and try again.':
    'Ce mot de passe n’est pas le bon. Vérifie-le et réessaie.',
  'That player cannot be removed.': 'Ce joueur ne peut pas être retiré.',
  'That player has no score to reset.': 'Ce joueur n’a pas de score à remettre à zéro.',
  'That player is back in their seat.': 'Ce joueur a repris sa place.',
  'That request has gone.': 'Cette demande n’existe plus.',
  'That room has closed or your seat was given up.':
    'Ce salon est fermé ou ta place a été libérée.',
  'That seat is not free.': 'Cette place n’est pas libre.',
  'The Chancellor discarded a Fascist policy.': 'Le Chancelier a défaussé une loi fasciste.',
  'The Chancellor discarded a Liberal policy.': 'Le Chancelier a défaussé une loi libérale.',
  'The Chancellor gets the other two.': 'Le Chancelier reçoit les deux autres.',
  'The Chancellor is not Hitler.': 'Le Chancelier n’est pas Hitler.',
  'The Chancellor was handed: {policies}.': 'Le Chancelier a reçu : {policies}.',
  'The President and Chancellor can’t talk while they choose a policy.':
    'Le Président et le Chancelier ne peuvent pas parler pendant qu’ils choisissent une loi.',
  'The President discarded a Fascist policy.': 'Le Président a défaussé une loi fasciste.',
  'The President discarded a Liberal policy.': 'Le Président a défaussé une loi libérale.',
  'The President draws three and secretly discards one. The Chancellor discards another and enacts the last. The deck holds 6 Liberal and 11 Fascist policies, so an honest government can still be unlucky.':
    'Le Président pioche trois lois et en défausse une en secret. Le Chancelier en défausse une autre et fait passer la dernière. La pioche contient 6 lois libérales et 11 fascistes : même un gouvernement honnête peut manquer de chance.',
  'The President drew: {policies}.': 'Le Président a pioché : {policies}.',
  'The President picks who runs for President next.':
    'Le Président choisit le prochain candidat à la présidence.',
  'The President removes one player from the game.': 'Le Président élimine un joueur de la partie.',
  'The President role moves around the table. The President picks a Chancellor, then everyone votes. A tie fails. Three failures in a row put the top policy into force.':
    'Le rôle de Président tourne autour de la table. Le Président choisit un Chancelier, puis tout le monde vote. Une égalité est un échec. Trois échecs de suite font passer la première loi de la pioche.',
  'The President role moves around the table. While you wait, open History to see who voted for what.':
    'Le rôle de Président tourne autour de la table. En attendant, ouvre l’Historique pour voir qui a voté pour quoi.',
  'The President secretly learns which party one player belongs to.':
    'Le Président apprend en secret à quel parti appartient un joueur.',
  'The President secretly looks at the next three policies.':
    'Le Président regarde en secret les trois prochaines lois.',
  'The discards were shuffled back in. Policies in the deck: {n}.':
    'La défausse a été remélangée. Lois dans la pioche : {n}.',
  'The game goes on, so that player was not Hitler. Their role stays secret until the end.':
    'La partie continue, donc ce joueur n’était pas Hitler. Son rôle reste secret jusqu’à la fin.',
  'The game has already moved on.': 'La partie a déjà avancé.',
  'The game has already started.': 'La partie a déjà commencé.',
  'The game has not started.': 'La partie n’a pas commencé.',
  'The host': 'L’hôte',
  'The host did not give you that seat.': 'L’hôte ne t’a pas donné cette place.',
  'The host has your request. Keep this page open.':
    'L’hôte a ta demande. Garde cette page ouverte.',
  'The host moved {name}’s seat to a new device.':
    'L’hôte a déplacé la place de {name} sur un nouvel appareil.',
  'The host removed you from the room.': 'L’hôte t’a retiré du salon.',
  'The host reset {name}’s score.': 'L’hôte a remis à zéro le score de {name}.',
  'The last elected President and Chancellor can’t be the next Chancellor. With five or fewer players left, only the last Chancellor is barred.':
    'Le dernier Président et le dernier Chancelier élus ne peuvent pas être le prochain Chancelier. S’il reste cinq joueurs ou moins, seul le dernier Chancelier est exclu.',
  'The next player becomes President. After three failed votes in a row, the top policy passes by itself.':
    'Le joueur suivant devient Président. Après trois votes ratés de suite, la première loi de la pioche passe toute seule.',
  'The next three policies': 'Les trois prochaines lois',
  'The other is discarded in secret.': 'L’autre est défaussée en secret.',
  'The other two go to your Chancellor. Nobody sees what you discard.':
    'Les deux autres vont à ton Chancelier. Personne ne voit ce que tu défausses.',
  'The party card of {name} says Fascist.': 'La carte de parti de {name} dit fasciste.',
  'The party card of {name} says Liberal.': 'La carte de parti de {name} dit libéral.',
  'The party of {name}': 'Le parti de {name}',
  'The picture shows everyone’s names. It is made on your device.':
    'L’image montre les noms de tout le monde. Elle est créée sur ton appareil.',
  'The room already has {max} players.': 'Le salon a déjà {max} joueurs.',
  'The scoreboard is not open.': 'Le tableau des scores n’est pas ouvert.',
  'The site is full right now. Try again in a few minutes.':
    'Le site est complet pour le moment. Réessaie dans quelques minutes.',
  'The site takes a nap when nobody is playing. This can take up to a minute, and then you go straight in.':
    'Le site fait la sieste quand personne ne joue. Le réveil peut prendre une minute, puis tu entres directement.',
  'The table is full': 'La table est complète',
  'The table only sees the policy you enact.': 'La table ne voit que la loi que tu fais passer.',
  'The veto was agreed. Both policies were discarded.':
    'Le veto est accepté. Les deux lois ont été écartées.',
  'These two choose a policy in secret. Afterwards they can say what they were dealt, and they may lie.':
    'Ces deux-là choisissent une loi en secret. Ensuite, ils peuvent dire ce qu’ils avaient, et ils ont le droit de mentir.',
  'They did not get enough votes. A tie also fails.':
    'Ils n’ont pas eu assez de voix. Une égalité est aussi un échec.',
  'They were Hitler.': 'C’était Hitler.',
  'They were not Hitler, and their role stays secret.':
    'Ce n’était pas Hitler, et son rôle reste secret.',
  'Third': 'Troisième',
  'This game has started': 'Cette partie a commencé',
  'This is a practice game with four computer players. First, look at your secret role.':
    'C’est une partie d’entraînement avec quatre joueurs ordinateur. Regarde d’abord ton rôle secret.',
  'This room is full': 'Ce salon est complet',
  'This room is not open yet.': 'Ce salon n’est pas encore ouvert.',
  'This shows the party, not the role. Hitler also appears as Fascist.':
    'Ceci montre le parti, pas le rôle. Hitler apparaît aussi comme fasciste.',
  'Three governments failed, so the top policy passed by itself. No power is used.':
    'Trois gouvernements ont échoué, donc la première loi de la pioche est passée toute seule. Aucun pouvoir n’est utilisé.',
  'Three governments failed, so the top policy was enacted: Fascist.':
    'Trois gouvernements ont échoué, donc la première loi de la pioche est passée : fasciste.',
  'Three governments failed, so the top policy was enacted: Liberal.':
    'Trois gouvernements ont échoué, donc la première loi de la pioche est passée : libérale.',
  'Time left: {time}': 'Temps restant : {time}',
  'Time limit for each move': 'Temps limite par coup',
  'Time ran out, so the computer moved for {names}.':
    'Temps écoulé : l’ordinateur a joué pour {names}.',
  'Too many people are asking. Try again soon.':
    'Trop de demandes en même temps. Réessaie bientôt.',
  'Too many people are watching already.': 'Trop de personnes regardent déjà.',
  'Too many tries. Wait a minute and try again.': 'Trop d’essais. Attends une minute et réessaie.',
  'Too many wrong passcodes. Try again in 10 minutes.':
    'Trop de mots de passe erronés. Réessaie dans 10 minutes.',
  'Try again now': 'Réessayer maintenant',
  'Two votes have already failed, so agreeing means the top policy passes by itself.':
    'Deux votes ont déjà échoué : si tu acceptes, la première loi de la pioche passe toute seule.',
  'Two votes have failed. If this one fails too, the top policy passes by itself.':
    'Deux votes ont échoué. Si celui-ci échoue aussi, la première loi de la pioche passe toute seule.',
  'Up to {max} can play': 'Jusqu’à {max} joueurs',
  'Use at most {max} characters for your name.': 'Ton nom peut avoir {max} caractères au maximum.',
  'Vote on this government': 'Vote pour ou contre ce gouvernement',
  'Vote yes if you trust both leaders. More than half must say yes, so a tie fails.':
    'Vote oui si tu fais confiance aux deux dirigeants. Il faut plus de la moitié de oui : une égalité est un échec.',
  'Voted': 'A voté',
  'Voted no {n} times': 'A voté non {n} fois',
  'Voted yes every single time': 'A voté oui à chaque fois',
  'Votes are shown all at once, so nobody can copy. You can change yours until the last one is in.':
    'Les votes sont montrés tous ensemble, pour que personne ne copie. Tu peux changer le tien jusqu’au dernier vote.',
  'Votes still missing: {n}': 'Votes manquants : {n}',
  'Waiting for the host': 'En attente de l’hôte',
  'Waking up the site…': 'Le site se réveille…',
  'Waking up the weasels': 'Réveil des belettes',
  'Watch the game': 'Regarder la partie',
  'Watching: {n}': 'Spectateurs : {n}',
  'Weasels in Ties': 'Weasels in Ties',
  'Were you playing? Pick your seat and the host will let you back in.':
    'Tu jouais ? Choisis ta place et l’hôte te laissera revenir.',
  'What was secret': 'Ce qui était secret',
  'Who are you?': 'Qui es-tu ?',
  'Who has voted': 'Qui a voté',
  'Who was who': 'Qui était qui',
  'Wins': 'Victoires',
  'Worst luck': 'Pire malchance',
  'Yes': 'Oui',
  'Yes:': 'Oui :',
  'You': 'Toi',
  'You all go back to the lobby and can start a new one.':
    'Vous revenez tous dans la salle d’attente et pouvez relancer une partie.',
  'You all vote next.': 'Ensuite, vous votez tous.',
  'You and your ally know each other.': 'Toi et ton allié, vous vous connaissez.',
  'You are Hitler': 'Tu es Hitler',
  'You are President. Tap a player to nominate them.':
    'Tu es Président. Touche un joueur pour le nommer.',
  'You are a Fascist': 'Tu es fasciste',
  'You are a Liberal': 'Tu es libéral',
  'You are confirmed not Hitler.': 'Il est confirmé que tu n’es pas Hitler.',
  'You are not in a room.': 'Tu n’es dans aucun salon.',
  'You are offline': 'Tu es hors ligne',
  'You are offline. Reconnecting now.': 'Tu es hors ligne. Reconnexion en cours.',
  'You are on the bigger team, but you don’t know who else is on it. Watch what people do.':
    'Tu es dans la plus grande équipe, mais tu ne sais pas qui d’autre en fait partie. Observe ce que font les gens.',
  'You are out, but the game goes on. Watch how it ends, then see who was who.':
    'Tu es éliminé, mais la partie continue. Regarde la fin, puis découvre qui était qui.',
  'You are out, so please stay silent until the game is over.':
    'Tu es éliminé, alors garde le silence jusqu’à la fin de la partie.',
  'You are out. Keep watching, but please don’t talk about the game or your role.':
    'Tu es éliminé. Continue à regarder, mais ne parle ni de la partie ni de ton rôle.',
  'You are watching this room.': 'Tu regardes ce salon.',
  'You asked for a veto.': 'Tu as demandé un veto.',
  'You can chat when this game is over.': 'Tu pourras discuter quand cette partie sera finie.',
  'You can join when this game is over.': 'Tu pourras jouer quand cette partie sera finie.',
  'You can keep watching. Please don’t talk about the game or reveal your role.':
    'Tu peux continuer à regarder. Ne parle pas de la partie et ne révèle pas ton rôle.',
  'You can leave once the game is over.': 'Tu pourras partir quand la partie sera finie.',
  'You can only add players in the lobby.':
    'Tu ne peux ajouter des joueurs que dans la salle d’attente.',
  'You can only do that in the lobby.': 'Tu ne peux faire ça que dans la salle d’attente.',
  'You can only play from one tab at a time. Moving here closes the other one.':
    'Tu ne peux jouer que dans un onglet à la fois. Continuer ici ferme l’autre.',
  'You can only remove players in the lobby.':
    'Tu ne peux retirer des joueurs que dans la salle d’attente.',
  'You can tell the others the truth, or not.': 'Tu peux dire la vérité aux autres, ou pas.',
  'You can watch this game. You see what everyone at the table sees, and you can play in the next one.':
    'Tu peux regarder cette partie. Tu vois ce que toute la table voit, et tu pourras jouer à la suivante.',
  'You choose the next President. Pick someone you trust. After that, the order goes on as before.':
    'Tu choisis le prochain Président. Prends quelqu’un de confiance. Ensuite, l’ordre reprend comme avant.',
  'You chose {b} to run for President next.':
    'Tu as choisi {b} comme prochain candidat à la présidence.',
  'You drew three policies. As a Liberal, throw away a Fascist one if you have it. Your Chancellor picks from the other two.':
    'Tu as pioché trois lois. En tant que libéral, défausse une loi fasciste si tu en as une. Ton Chancelier choisit parmi les deux autres.',
  'You drew three policies. Passing two Fascist ones helps your side, but it looks suspicious. Sometimes play along.':
    'Tu as pioché trois lois. Passer deux lois fascistes aide ton camp, mais c’est suspect. Joue parfois le jeu.',
  'You drew {policies}.': 'Tu as pioché {policies}.',
  'You executed {b}.': 'Tu as exécuté {b}.',
  'You go first as President. Nobody knows anything yet, so pick anyone as your Chancellor. Then everyone votes.':
    'Tu commences comme Président. Personne ne sait encore rien, alors choisis n’importe qui comme Chancelier. Puis tout le monde vote.',
  'You have been executed': 'Tu as été exécuté',
  'You have made many rooms. Try again in a few minutes.':
    'Tu as créé beaucoup de salons. Réessaie dans quelques minutes.',
  'You investigated {b}.': 'Tu as enquêté sur {b}.',
  'You know who is on your team. The others must not notice, so behave like a Liberal at first.':
    'Tu sais qui est dans ton équipe. Les autres ne doivent rien remarquer, alors joue d’abord comme un libéral.',
  'You looked at the next three policies.': 'Tu as regardé les trois prochaines lois.',
  'You may lie about anything you saw. Executed players must stay silent.':
    'Tu peux mentir sur tout ce que tu as vu. Les joueurs exécutés doivent se taire.',
  'You must remove one player. Look for someone who was in several Fascist governments. If you hit Hitler, the Liberals win.':
    'Tu dois éliminer un joueur. Cherche quelqu’un qui était dans plusieurs gouvernements fascistes. Si tu touches Hitler, les libéraux gagnent.',
  'You need at least {min} players.': 'Il faut au moins {min} joueurs.',
  'You refused the veto.': 'Tu as refusé le veto.',
  'You see the next three policies. Remember them: you will know if a later President lies about their cards.':
    'Tu vois les trois prochaines lois. Retiens-les : tu sauras si un futur Président ment sur ses cartes.',
  'You voted no. You can change it until everyone has voted.':
    'Tu as voté non. Tu peux changer jusqu’à ce que tout le monde ait voté.',
  'You voted yes. You can change it until everyone has voted.':
    'Tu as voté oui. Tu peux changer jusqu’à ce que tout le monde ait voté.',
  'You were Hitler.': 'Tu étais Hitler.',
  'You will be the host. Friends join from a link, with nothing to install.':
    'Tu seras l’hôte. Tes amis rejoignent avec un lien, sans rien installer.',
  'You will see one player’s party card. Pick someone you can’t read. Hitler shows up as Fascist.':
    'Tu verras la carte de parti d’un joueur. Choisis quelqu’un que tu n’arrives pas à cerner. Hitler apparaît comme fasciste.',
  'You, host': 'Toi, hôte',
  'Your allies know you, but you don’t know them.':
    'Tes alliés te connaissent, mais tu ne les connais pas.',
  'Your first finished game will show here.': 'Votre première partie terminée apparaîtra ici.',
  'Your investigation': 'Ton enquête',
  'Your name': 'Ton nom',
  'Your role': 'Ton rôle',
  'Your seat': 'Ta place',
  'Your seat and role are safe.': 'Ta place et ton rôle sont en sécurité.',
  'Your seat is open somewhere else': 'Ta place est ouverte ailleurs',
  'Your secret role': 'Ton rôle secret',
  'Your side lost.': 'Ton camp a perdu.',
  'Your side won.': 'Ton camp a gagné.',
  'Your turn': 'À toi de jouer',
  'You’re in. {name} will start the game when everyone is here.':
    'Tu y es. {name} lancera la partie quand tout le monde sera là.',
  'nobody': 'personne',
  '{a} and {b}': '{a} et {b}',
  '{a} chose you to run for President next.':
    '{a} t’a choisi comme prochain candidat à la présidence.',
  '{a} chose {b} to run for President next.':
    '{a} a choisi {b} comme prochain candidat à la présidence.',
  '{a} executed you.': '{a} t’a exécuté.',
  '{a} executed {b}.': '{a} a exécuté {b}.',
  '{a} investigated you.': '{a} a enquêté sur toi.',
  '{a} investigated {b}.': '{a} a enquêté sur {b}.',
  '{chancellor} is choosing a policy to enact': '{chancellor} choisit une loi à faire passer',
  '{chancellor} wants to reject both policies.': '{chancellor} veut rejeter les deux lois.',
  '{chancellor} wants to veto': '{chancellor} demande un veto',
  '{job}, away': '{job}, absent',
  '{name} asked for a veto.': '{name} a demandé un veto.',
  '{name} can start another game.': '{name} peut lancer une autre partie.',
  '{name} is Hitler': '{name} est Hitler',
  '{name} is a Fascist': '{name} est fasciste',
  '{name} is confirmed not Hitler.': 'Il est confirmé que {name} n’est pas Hitler.',
  '{name} is out': '{name} est éliminé',
  '{name} looked at the next three policies.': '{name} a regardé les trois prochaines lois.',
  '{name} passed you these two. The one you leave is discarded in secret.':
    '{name} t’a passé ces deux lois. Celle que tu laisses est défaussée en secret.',
  '{name} refused the veto, so you must enact one of these.':
    '{name} a refusé le veto : tu dois faire passer l’une des deux.',
  '{name} refused the veto.': '{name} a refusé le veto.',
  '{name} starts again from zero. Nobody else’s score changes. You can’t undo this.':
    '{name} repart de zéro. Le score des autres ne change pas. C’est définitif.',
  '{name} unlocks a power: {power}.': '{name} débloque un pouvoir : {power}.',
  '{name} wants to veto both policies': '{name} veut mettre un veto aux deux lois',
  '{name} was Hitler.': '{name} était Hitler.',
  '{name}, executed': '{name}, hors jeu',
  '{n} Fascist': '{n} fasciste(s)',
  '{n} Liberal': '{n} libérale(s)',
  '{n} at the table': '{n} à table',
  '{n} min': '{n} min',
  '{n} more to start': 'Encore {n} pour commencer',
  '{n} of {max}': '{n} sur {max}',
  '{n} of {max} have voted. Votes are shown together.':
    '{n} sur {max} ont voté. Les votes sont montrés ensemble.',
  '{power}, veto unlocked': '{power}, veto débloqué',
  '{president} is choosing a Chancellor': '{president} choisit un Chancelier',
  '{president} is choosing someone to execute': '{president} choisit qui exécuter',
  '{president} is choosing someone to investigate': '{president} choisit sur qui enquêter',
  '{president} is deciding on a veto': '{president} réfléchit à un veto',
  '{president} is discarding a policy': '{president} défausse une loi',
  '{president} is looking at the next three policies':
    '{president} regarde les trois prochaines lois',
  '{president} is picking the next President': '{president} choisit le prochain Président',
  '{president} is reading a party card': '{president} lit une carte de parti',
  '{wins} of {games} won': '{wins} gagnée(s) sur {games}',
};
export default table;
