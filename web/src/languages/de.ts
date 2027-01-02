// German. The keys are the English sentences in the code.
const table: Record<string, string> = {
  '3 Liberals, 1 Fascist and Hitler': '3 Liberale, 1 Faschist und Hitler',
  '4 Liberals, 1 Fascist and Hitler': '4 Liberale, 1 Faschist und Hitler',
  '4 Liberals, 2 Fascists and Hitler': '4 Liberale, 2 Faschisten und Hitler',
  '5 Liberals, 2 Fascists and Hitler': '5 Liberale, 2 Faschisten und Hitler',
  '5 Liberals, 3 Fascists and Hitler': '5 Liberale, 3 Faschisten und Hitler',
  '6 Liberals, 3 Fascists and Hitler': '6 Liberale, 3 Faschisten und Hitler',
  'A Fascist policy passed': 'Ein faschistisches Gesetz ist durch',
  'A Fascist the table voted into office {n} times': 'Als Faschist {n}-mal ins Amt gewählt',
  'A Fascist who passed Liberal policies to fit in':
    'Hat als Faschist zur Tarnung liberale Gesetze erlassen',
  'A Liberal policy passed': 'Ein liberales Gesetz ist durch',
  'A hidden-role game for 5 to 10 friends. Pass laws, pick your allies and find the player hiding as Hitler.':
    'Ein Spiel mit geheimen Rollen für 5 bis 10 Freunde. Erlasst Gesetze, wählt eure Verbündeten und findet heraus, wer heimlich Hitler ist.',
  'A picture with the winners, the roles and the awards':
    'Ein Bild mit den Siegern, den Rollen und den Auszeichnungen',
  'A veto rejects both, if the President agrees.':
    'Ein Veto verwirft beide, wenn der Präsident zustimmt.',
  'A veto throws both policies away. It counts as a failed vote, so watch how many have failed already.':
    'Ein Veto verwirft beide Gesetze. Es zählt als gescheiterte Wahl, also achte darauf, wie viele schon gescheitert sind.',
  'Act like a Liberal. After three Fascist policies, you win if you are elected Chancellor.':
    'Verhalte dich wie ein Liberaler. Nach drei faschistischen Gesetzen gewinnst du, wenn du zum Kanzler gewählt wirst.',
  'Add a computer player': 'Computerspieler hinzufügen',
  'After five Fascist policies, a Chancellor can ask to veto both policies. If the President agrees, it counts as a failed vote.':
    'Nach fünf faschistischen Gesetzen kann ein Kanzler ein Veto gegen beide Gesetze vorschlagen. Stimmt der Präsident zu, zählt das als gescheiterte Wahl.',
  'After that turn, play goes on from your left.': 'Danach geht es links von dir weiter.',
  'Agree to the veto': 'Dem Veto zustimmen',
  'All ten seats are taken. You can watch, and take a seat when one is free.':
    'Alle zehn Plätze sind besetzt. Du kannst zuschauen und dich setzen, sobald einer frei ist.',
  'An unofficial adaptation of {game}, a game by Mike Boxleiter, Tommy Maranges and Mac Schubert, © 2016-2021 Goat, Wolf, & Cabbage, used under {licence}. Changed for online play, with new art and wording. This version is free and shared under the same licence.':
    'Eine inoffizielle Bearbeitung von {game}, einem Spiel von Mike Boxleiter, Tommy Maranges und Mac Schubert, © 2016-2021 Goat, Wolf, & Cabbage, verwendet unter {licence}. Für das Online-Spiel verändert, mit neuen Bildern und Texten. Diese Version ist kostenlos und steht unter derselben Lizenz.',
  'Anyone else can be chosen.': 'Du kannst jede andere Person wählen.',
  'Anyone else who opens the link can watch.':
    'Alle anderen, die den Link öffnen, können zuschauen.',
  'As President, you unlock a power: {power}.': 'Als Präsident erhältst du eine Befugnis: {power}.',
  'Ask a friend in the group if you don’t have it.':
    'Frag jemanden aus der Gruppe, wenn du es nicht hast.',
  'Ask for a veto': 'Veto vorschlagen',
  'Ask for the seat of {name}': 'Um den Platz von {name} bitten',
  'Ask what is coming.': 'Frag, was als Nächstes kommt.',
  'Ask what it says.': 'Frag, was darauf steht.',
  'Ask yourself if this Chancellor could be Hitler. If so, vote no, because electing Hitler now loses the game.':
    'Überlege, ob dieser Kanzler Hitler sein könnte. Wenn ja, stimm mit Nein, denn Hitler jetzt zu wählen verliert das Spiel.',
  'Awards': 'Auszeichnungen',
  'Away': 'Abwesend',
  'Away right now: {names}. They can reopen the room link to come back.':
    'Gerade abwesend: {names}. Über den Link zum Raum kommen sie zurück.',
  'Back': 'Zurück',
  'Be careful now. Three Fascist policies are down, so if your Chancellor is Hitler, the Fascists win at once.':
    'Sei jetzt vorsichtig. Drei faschistische Gesetze liegen. Wenn dein Kanzler Hitler ist, gewinnen die Faschisten sofort.',
  'Best liar': 'Bester Lügner',
  'Careful: if the Chancellor is Hitler, the Fascists win now.':
    'Vorsicht: Ist der Kanzler Hitler, gewinnen die Faschisten jetzt.',
  'Chancellor': 'Kanzler',
  'Chancellors can now ask for a veto.': 'Kanzler können jetzt ein Veto vorschlagen.',
  'Change look': 'Aussehen ändern',
  'Chat': 'Chat',
  'Chat and reactions': 'Chat und Reaktionen',
  'Check your internet connection. We keep trying.':
    'Prüfe deine Internetverbindung. Wir versuchen es weiter.',
  'Choose {name}': '{name} wählen',
  'Close': 'Schließen',
  'Coach': 'Tipp',
  'Computer': 'Computer',
  'Connecting…': 'Verbinden…',
  'Continue': 'Weiter',
  'Copy link': 'Link kopieren',
  'Copy this link: {url}': 'Kopiere diesen Link: {url}',
  'Create a room': 'Raum erstellen',
  'Create room': 'Raum erstellen',
  'Deck {deck}, discard {discard}': 'Stapel {deck}, Ablage {discard}',
  'Discard': 'Abwerfen',
  'Discard and pass two': 'Abwerfen und zwei weitergeben',
  'Discard one policy': 'Wirf ein Gesetz ab',
  'Double agent': 'Doppelagent',
  'Drew three Fascist policies at once': 'Hat drei faschistische Gesetze auf einmal gezogen',
  'Early on, voting yes is normal. Three failed votes in a row put the top policy into play without anyone choosing.':
    'Am Anfang ist ein Ja normal. Scheitern drei Wahlen in Folge, tritt das oberste Gesetz in Kraft, ohne dass es jemand auswählt.',
  'Elect two leaders': 'Wählt zwei Amtsträger',
  'Elected Chancellor {n} times': '{n}-mal zum Kanzler gewählt',
  'Elected, {yes} to {no}': 'Gewählt, {yes} zu {no}',
  'Empty': 'Leer',
  'Enact': 'Erlassen',
  'Enact one policy': 'Erlasse ein Gesetz',
  'Enact one, or ask for a veto': 'Erlasse eins oder schlag ein Veto vor',
  'Enact this policy': 'Dieses Gesetz erlassen',
  'End the game': 'Spiel beenden',
  'End this game': 'Dieses Spiel beenden',
  'End this game for everyone?': 'Dieses Spiel für alle beenden?',
  'Enter a name.': 'Gib einen Namen ein.',
  'Everyone has left, so the room has closed.':
    'Alle sind gegangen, deshalb wurde der Raum geschlossen.',
  'Everyone is here. If someone drops out, they can reopen the room link to come back.':
    'Alle sind da. Wer die Verbindung verliert, kommt über den Link zum Raum zurück.',
  'Execute a player': 'Lass jemanden hinrichten',
  'Execute {name}': '{name} hinrichten',
  'Execution': 'Hinrichtung',
  'Failed': 'Gescheitert',
  'Failed votes': 'Gescheiterte Wahlen',
  'Fascist': 'Faschist',
  'Fascist party': 'Faschistische Partei',
  'Fascist policies give the President a power. What they do with it tells you something about them.':
    'Faschistische Gesetze geben dem Präsidenten eine Befugnis. Wie er sie nutzt, verrät dir etwas über ihn.',
  'Fascist {n} of {max}': 'Faschistisch {n} von {max}',
  'Fascists win': 'Die Faschisten gewinnen',
  'Five Liberal policies were enacted.': 'Fünf liberale Gesetze wurden erlassen.',
  'Five Liberal policies, or Hitler is executed.':
    'Fünf liberale Gesetze, oder Hitler wird hingerichtet.',
  'Five letters, shown on the host’s screen.':
    'Fünf Buchstaben, auf dem Bildschirm des Gastgebers.',
  'Five policies win': 'Fünf Gesetze gewinnen',
  'Found and executed Hitler': 'Hat Hitler gefunden und hingerichtet',
  'Free, no account': 'Kostenlos, ohne Konto',
  'Friends open the link and type the group’s passcode.':
    'Freunde öffnen den Link und geben das Passwort der Gruppe ein.',
  'From now on, electing Hitler as Chancellor wins the game for the Fascists.':
    'Wird ab jetzt Hitler zum Kanzler gewählt, gewinnen die Faschisten.',
  'Game': 'Spiel',
  'Game over': 'Spiel vorbei',
  'Games': 'Spiele',
  'Games count when people outnumber computer players.':
    'Es zählen Spiele mit mehr Menschen als Computerspielern.',
  'Go back': 'Zurück',
  'Good news for the Liberals, and a small sign that both leaders can be trusted. Fascists sometimes play along.':
    'Gut für die Liberalen, und ein kleines Zeichen, dass man beiden trauen kann. Manchmal tarnen sich Faschisten so.',
  'Good to know': 'Gut zu wissen',
  'Hard to please': 'Schwer zufrieden',
  'Hide it': 'Verdecken',
  'Hide it and continue': 'Verdecken und weiter',
  'Hide it, I’m ready': 'Verdecken, ich bin bereit',
  'Hide tips': 'Tipps ausblenden',
  'History': 'Verlauf',
  'Hitler': 'Hitler',
  'Hitler hunter': 'Hitlerjäger',
  'Hitler was elected Chancellor after three Fascist policies.':
    'Hitler wurde nach drei faschistischen Gesetzen zum Kanzler gewählt.',
  'Hitler was executed.': 'Hitler wurde hingerichtet.',
  'Host': 'Gastgeber',
  'How to play': 'So geht’s',
  'If it fails, the next player becomes President.':
    'Scheitert sie, wird der nächste Spieler Präsident.',
  'If it is Hitler, Liberals win.': 'Ist es Hitler, gewinnen die Liberalen.',
  'If it is Hitler, Liberals win. Otherwise the role stays secret.':
    'Ist es Hitler, gewinnen die Liberalen. Sonst bleibt die Rolle geheim.',
  'If they refuse, you must enact one policy.': 'Bei einer Ablehnung musst du ein Gesetz erlassen.',
  'If time runs out, the computer makes that move.':
    'Läuft die Zeit ab, macht der Computer diesen Zug.',
  'If you agree, both policies are thrown away and it counts as one failed vote. If you refuse, {name} must enact one.':
    'Stimmst du zu, werden beide Gesetze verworfen und es zählt als gescheiterte Wahl. Lehnst du ab, muss {name} eins erlassen.',
  'If you agree, both policies go and the government counts as failed.':
    'Stimmst du zu, sind beide Gesetze weg und die Regierung gilt als gescheitert.',
  'In session': 'Im Amt',
  'In this game, passing these Fascist policies gives the President a power.':
    'In diesem Spiel geben diese faschistischen Gesetze dem Präsidenten eine Befugnis.',
  'In this game: {roles}.': 'In diesem Spiel: {roles}.',
  'Investigate': 'Ermittlung',
  'Investigate a player': 'Ermittle gegen jemanden',
  'Investigate {name}': 'Gegen {name} ermitteln',
  'It stays covered until you ask, so nobody can glance at it.':
    'Sie bleibt verdeckt, bis du sie sehen willst. So kann niemand mitlesen.',
  'I’m not on the list': 'Ich stehe nicht auf der Liste',
  'Join a room': 'Raum beitreten',
  'Join as {name}': 'Als {name} beitreten',
  'Join my game': 'Spiel mit mir',
  'Join room': 'Raum beitreten',
  'Join room {code}': 'Raum {code} beitreten',
  'Join with a code': 'Mit Code beitreten',
  'Joined': 'Dabei',
  'Judged the most governments right': 'Lag bei den meisten Regierungen richtig',
  'Just served': 'War gerade im Amt',
  'Keep playing': 'Weiterspielen',
  'Language': 'Sprache',
  'Leave': 'Verlassen',
  'Leave room': 'Raum verlassen',
  'Leave your current room first.': 'Verlasse zuerst deinen jetzigen Raum.',
  'Let them in': 'Hereinlassen',
  'Liberal': 'Liberal',
  'Liberal party': 'Liberale Partei',
  'Liberal {n} of {max}': 'Liberal {n} von {max}',
  'Liberals win': 'Die Liberalen gewinnen',
  'Licences': 'Lizenzen',
  'Link copied': 'Link kopiert',
  'Make sure nobody can see your screen.': 'Achte darauf, dass niemand deinen Bildschirm sieht.',
  'Message': 'Nachricht',
  'Most players are Liberals. A few are secretly Fascists, and one more is Hitler. Fascists know each other and Hitler. With seven or more players, Hitler doesn’t know who they are.':
    'Die meisten sind Liberale. Ein paar sind heimlich Faschisten, und eine Person ist Hitler. Die Faschisten kennen sich und Hitler. Ab sieben Spielern weiß Hitler nicht, wer sie sind.',
  'My role': 'Meine Rolle',
  'Never says no': 'Sagt nie Nein',
  'New messages: {n}': 'Neue Nachrichten: {n}',
  'New to the game? Read the easy guide': 'Neu hier? Lies die einfache Anleitung',
  'Next': 'Nächstes',
  'Next in the deck: {policies}.': 'Als Nächstes im Stapel: {policies}.',
  'Next: {what}': 'Als Nächstes: {what}',
  'No': 'Nein',
  'No policy': 'Kein Gesetz',
  'No power': 'Keine Befugnis',
  'No room has that code. Check it and try again.':
    'Kein Raum hat diesen Code. Prüfe ihn und versuch es noch mal.',
  'No:': 'Nein:',
  'Nobody else sees what you drew.': 'Sonst sieht niemand, was du gezogen hast.',
  'Nominate {name}': '{name} nominieren',
  'Not Hitler': 'Nicht Hitler',
  'Nothing yet. Every vote and policy will be listed here.':
    'Noch nichts. Hier stehen später alle Wahlen und Gesetze.',
  'Now you know for sure. Use it when you vote, and when you pick a Chancellor.':
    'Jetzt weißt du es sicher. Nutze das beim Wählen und bei der Wahl deines Kanzlers.',
  'Off': 'Aus',
  'One of the two may be a Fascist, or they were unlucky. The deck has 11 Fascist policies and only 6 Liberal ones.':
    'Vielleicht ist einer von beiden Faschist, vielleicht war es Pech. Im Stapel sind 11 faschistische und nur 6 liberale Gesetze.',
  'One of two will be enacted.': 'Eins von zweien wird erlassen.',
  'Only players who have dropped out are listed.':
    'Hier stehen nur Spieler, die die Verbindung verloren haben.',
  'Only the President sees the result.': 'Nur der Präsident sieht das Ergebnis.',
  'Only the host can do that.': 'Das kann nur der Gastgeber.',
  'Only the host can end the game early.': 'Nur der Gastgeber kann das Spiel vorzeitig beenden.',
  'Only you can see these. They stay on the deck in this order.':
    'Nur du siehst sie. Sie bleiben in dieser Reihenfolge auf dem Stapel.',
  'Only you can see this. You may tell the truth, lie or say nothing.':
    'Nur du siehst das. Du darfst die Wahrheit sagen, lügen oder schweigen.',
  'Only you saw': 'Das hast nur du gesehen',
  'Only you will see their party.': 'Nur du siehst die Partei.',
  'Open': 'Frei',
  'Out': 'Raus',
  'Party membership': 'Parteizugehörigkeit',
  'Pass five Liberal policies, or find Hitler and have them executed. You don’t know who to trust.':
    'Erlasst fünf liberale Gesetze, oder findet Hitler und lasst ihn hinrichten. Du weißt nicht, wem du trauen kannst.',
  'Pass one policy': 'Erlasst ein Gesetz',
  'Passcode': 'Passwort',
  'Passed': 'Erlassen',
  'Past governments': 'Bisherige Regierungen',
  'Peek': 'Blick in den Stapel',
  'People’s favourite': 'Liebling des Volkes',
  'Pick another name.': 'Nimm einen anderen Namen.',
  'Pick someone you trust. If a Fascist policy passes, the table will wonder about both of you.':
    'Nimm jemanden, dem du traust. Kommt ein faschistisches Gesetz durch, fallt ihr beide auf.',
  'Pick the next President': 'Bestimme den nächsten Präsidenten',
  'Pick the policy to pass. A Fascist one helps your side. You can claim that you had no choice.':
    'Wähle das Gesetz, das durchkommt. Ein faschistisches hilft deiner Seite. Du kannst behaupten, du hattest keine Wahl.',
  'Pick the policy to pass. As a Liberal, you want the Liberal one. If both are Fascist, you had no choice.':
    'Wähle das Gesetz, das durchkommt. Als Liberaler willst du das liberale. Sind beide faschistisch, hattest du keine Wahl.',
  'Pick your Chancellor': 'Wähle deinen Kanzler',
  'Pick your seat': 'Wähle deinen Platz',
  'Pick yourself': 'Wähle dich aus',
  'Play again, same room': 'Noch mal spielen, gleicher Raum',
  'Play here': 'Hier spielen',
  'Player': 'Spieler',
  'Players': 'Spieler',
  'Players appear here as they open your link. Computer players can fill empty seats.':
    'Wer deinen Link öffnet, erscheint hier. Computerspieler können freie Plätze füllen.',
  'Point a phone camera at the code to open this room.':
    'Richte die Handykamera auf den Code, um diesen Raum zu öffnen.',
  'Powers': 'Befugnisse',
  'Practise alone': 'Allein üben',
  'President': 'Präsident',
  'President: {president}. Chancellor: {chancellor}.':
    'Präsident: {president}. Kanzler: {chancellor}.',
  'Privacy': 'Datenschutz',
  'Private room': 'Privater Raum',
  'Protect Hitler, spread doubt and pass six Fascist policies.':
    'Schütze Hitler, säe Zweifel und bringt sechs faschistische Gesetze durch.',
  'Put them back': 'Zurücklegen',
  'QR code for {url}': 'QR-Code für {url}',
  'Read the full guide': 'Zur ganzen Anleitung',
  'Recap card': 'Spielkarte',
  'Reconnecting…': 'Neu verbinden…',
  'Refuse': 'Ablehnen',
  'Rejected, {yes} to {no}': 'Abgelehnt, {yes} zu {no}',
  'Remove {name}': '{name} entfernen',
  'Reset a score': 'Punkte zurücksetzen',
  'Reset the score': 'Punkte zurücksetzen',
  'Reset the score of {name}?': 'Die Punkte von {name} zurücksetzen?',
  'Room code': 'Raumcode',
  'Room {code}': 'Raum {code}',
  'Round {n}': 'Runde {n}',
  'Rules': 'Regeln',
  'Save picture': 'Bild speichern',
  'Say hello. Messages are not saved, and disappear when you close this page.':
    'Sag Hallo. Nachrichten werden nicht gespeichert und verschwinden, wenn du diese Seite schließt.',
  'Scan to join': 'Zum Beitreten scannen',
  'Scoreboard': 'Punktestand',
  'Second': 'Zweites',
  'See every round': 'Alle Runden ansehen',
  'See who voted yes. If this government passes a Fascist policy, remember those names.':
    'Sieh nach, wer Ja gesagt hat. Erlässt diese Regierung ein faschistisches Gesetz, merk dir die Namen.',
  'Send': 'Senden',
  'Send {emoji}': '{emoji} senden',
  'Share': 'Teilen',
  'Share a recap card': 'Spielkarte teilen',
  'Share invite': 'Einladung teilen',
  'Sharpest eye': 'Scharfer Blick',
  'Show QR code': 'QR-Code zeigen',
  'Show my role': 'Meine Rolle zeigen',
  'Show the party': 'Partei zeigen',
  'Shown in the order they will be drawn.': 'In der Reihenfolge, in der sie gezogen werden.',
  'Sit out and watch': 'Aussetzen und zuschauen',
  'Six Fascist policies were enacted.': 'Sechs faschistische Gesetze wurden erlassen.',
  'Six Fascist policies, or Hitler is elected Chancellor once three have passed.':
    'Sechs faschistische Gesetze, oder Hitler wird nach dem dritten zum Kanzler gewählt.',
  'Slow down a little.': 'Etwas langsamer, bitte.',
  'Someone': 'Jemand',
  'Someone has to stay at the table.': 'Jemand muss am Tisch bleiben.',
  'Someone in the room already has that name.': 'Im Raum hat schon jemand diesen Namen.',
  'Someone is asking for the seat of {name}. Is it really {name}?':
    'Jemand bittet um den Platz von {name}. Ist es wirklich {name}?',
  'Someone is lying': 'Jemand lügt',
  'Something went wrong. Try again.': 'Etwas ist schiefgegangen. Versuch es noch mal.',
  'Sound is off': 'Ton ist aus',
  'Sound is on': 'Ton ist an',
  'Special election': 'Sonderwahl',
  'Start with {n} players': 'Mit {n} Spielern starten',
  'Stop watching': 'Nicht mehr zuschauen',
  'Take a seat': 'Platz nehmen',
  'Taking you back to your seat': 'Du kommst zurück an deinen Platz',
  'Tap a player': 'Tippe auf jemanden',
  'Tap the card to throw away. The other two go to {name}.':
    'Tippe auf die Karte, die du abwerfen willst. Die anderen beiden gehen an {name}.',
  'That game has ended. You can join the room now.':
    'Das Spiel ist vorbei. Du kannst dem Raum jetzt beitreten.',
  'That makes {n} of {max}.': 'Das sind {n} von {max}.',
  'That message could not be read.': 'Diese Nachricht war nicht lesbar.',
  'That move could not be read.': 'Dieser Zug war nicht lesbar.',
  'That passcode is not right. Check it and try again.':
    'Das Passwort stimmt nicht. Prüfe es und versuch es noch mal.',
  'That player cannot be removed.': 'Dieser Spieler kann nicht entfernt werden.',
  'That player has no score to reset.': 'Dieser Spieler hat keine Punkte zum Zurücksetzen.',
  'That player is back in their seat.': 'Dieser Spieler ist wieder am Platz.',
  'That request has gone.': 'Diese Anfrage gibt es nicht mehr.',
  'That room has closed or your seat was given up.':
    'Der Raum wurde geschlossen oder dein Platz ist vergeben.',
  'That seat is not free.': 'Dieser Platz ist nicht frei.',
  'The Chancellor discarded a Fascist policy.':
    'Der Kanzler hat ein faschistisches Gesetz abgeworfen.',
  'The Chancellor discarded a Liberal policy.': 'Der Kanzler hat ein liberales Gesetz abgeworfen.',
  'The Chancellor gets the other two.': 'Der Kanzler bekommt die anderen beiden.',
  'The Chancellor is not Hitler.': 'Der Kanzler ist nicht Hitler.',
  'The Chancellor was handed: {policies}.': 'Der Kanzler bekam: {policies}.',
  'The President and Chancellor can’t talk while they choose a policy.':
    'Präsident und Kanzler dürfen nicht reden, während sie ein Gesetz wählen.',
  'The President discarded a Fascist policy.':
    'Der Präsident hat ein faschistisches Gesetz abgeworfen.',
  'The President discarded a Liberal policy.': 'Der Präsident hat ein liberales Gesetz abgeworfen.',
  'The President draws three and secretly discards one. The Chancellor discards another and enacts the last. The deck holds 6 Liberal and 11 Fascist policies, so an honest government can still be unlucky.':
    'Der Präsident zieht drei und wirft eins geheim ab. Der Kanzler wirft ein weiteres ab und erlässt das letzte. Im Stapel sind 6 liberale und 11 faschistische Gesetze, also kann auch eine ehrliche Regierung Pech haben.',
  'The President drew: {policies}.': 'Der Präsident zog: {policies}.',
  'The President picks who runs for President next.':
    'Der Präsident bestimmt, wer als Nächstes für das Präsidentenamt antritt.',
  'The President removes one player from the game.':
    'Der Präsident entfernt jemanden aus dem Spiel.',
  'The President role moves around the table. The President picks a Chancellor, then everyone votes. A tie fails. Three failures in a row put the top policy into force.':
    'Das Präsidentenamt wandert um den Tisch. Der Präsident wählt einen Kanzler, dann stimmen alle ab. Bei Gleichstand ist die Wahl gescheitert. Nach drei Fehlschlägen in Folge tritt das oberste Gesetz in Kraft.',
  'The President role moves around the table. While you wait, open History to see who voted for what.':
    'Das Präsidentenamt wandert um den Tisch. Sieh solange im Verlauf nach, wer wie gestimmt hat.',
  'The President secretly learns which party one player belongs to.':
    'Der Präsident erfährt heimlich, zu welcher Partei jemand gehört.',
  'The President secretly looks at the next three policies.':
    'Der Präsident sieht sich heimlich die nächsten drei Gesetze an.',
  'The discards were shuffled back in. Policies in the deck: {n}.':
    'Die Ablage wurde wieder eingemischt. Gesetze im Stapel: {n}.',
  'The game goes on, so that player was not Hitler. Their role stays secret until the end.':
    'Das Spiel geht weiter, also war das nicht Hitler. Die Rolle bleibt bis zum Ende geheim.',
  'The game has already moved on.': 'Das Spiel ist schon weiter.',
  'The game has already started.': 'Das Spiel hat schon begonnen.',
  'The game has not started.': 'Das Spiel hat noch nicht begonnen.',
  'The host': 'Der Gastgeber',
  'The host did not give you that seat.': 'Der Gastgeber hat dir den Platz nicht gegeben.',
  'The host has your request. Keep this page open.':
    'Der Gastgeber hat deine Anfrage. Lass diese Seite offen.',
  'The host moved {name}’s seat to a new device.':
    'Der Gastgeber hat den Platz von {name} auf ein neues Gerät verschoben.',
  'The host removed you from the room.': 'Der Gastgeber hat dich aus dem Raum entfernt.',
  'The host reset {name}’s score.': 'Der Gastgeber hat die Punkte von {name} zurückgesetzt.',
  'The last elected President and Chancellor can’t be the next Chancellor. With five or fewer players left, only the last Chancellor is barred.':
    'Der zuletzt gewählte Präsident und Kanzler können nicht der nächste Kanzler sein. Sind noch höchstens fünf Spieler übrig, gilt das nur für den letzten Kanzler.',
  'The next player becomes President. After three failed votes in a row, the top policy passes by itself.':
    'Der nächste Spieler wird Präsident. Nach drei gescheiterten Wahlen in Folge tritt das oberste Gesetz von selbst in Kraft.',
  'The next three policies': 'Die nächsten drei Gesetze',
  'The other is discarded in secret.': 'Das andere wird geheim abgeworfen.',
  'The other two go to your Chancellor. Nobody sees what you discard.':
    'Die anderen beiden gehen an deinen Kanzler. Niemand sieht, was du abwirfst.',
  'The party card of {name} says Fascist.': 'Auf der Parteikarte von {name} steht: Faschist.',
  'The party card of {name} says Liberal.': 'Auf der Parteikarte von {name} steht: Liberal.',
  'The party of {name}': 'Die Partei von {name}',
  'The picture shows everyone’s names. It is made on your device.':
    'Das Bild zeigt die Namen von allen. Es entsteht auf deinem Gerät.',
  'The room already has {max} players.': 'Der Raum hat schon {max} Spieler.',
  'The scoreboard is not open.': 'Der Punktestand ist nicht offen.',
  'The site is full right now. Try again in a few minutes.':
    'Die Seite ist gerade voll. Versuch es in ein paar Minuten noch mal.',
  'The site takes a nap when nobody is playing. This can take up to a minute, and then you go straight in.':
    'Die Seite macht ein Nickerchen, wenn niemand spielt. Das Aufwachen dauert bis zu einer Minute, dann bist du direkt drin.',
  'The table is full': 'Der Tisch ist voll',
  'The table only sees the policy you enact.': 'Der Tisch sieht nur das Gesetz, das du erlässt.',
  'The veto was agreed. Both policies were discarded.':
    'Das Veto gilt. Beide Gesetze wurden verworfen.',
  'These two choose a policy in secret. Afterwards they can say what they were dealt, and they may lie.':
    'Diese beiden wählen heimlich ein Gesetz. Danach können sie erzählen, was sie hatten, und sie dürfen lügen.',
  'They did not get enough votes. A tie also fails.':
    'Sie bekamen nicht genug Stimmen. Auch Gleichstand reicht nicht.',
  'They were Hitler.': 'Das war Hitler.',
  'They were not Hitler, and their role stays secret.':
    'Das war nicht Hitler. Die Rolle bleibt geheim.',
  'Third': 'Drittes',
  'This game has started': 'Dieses Spiel hat begonnen',
  'This is a practice game with four computer players. First, look at your secret role.':
    'Das ist ein Übungsspiel mit vier Computerspielern. Sieh dir zuerst deine geheime Rolle an.',
  'This room is full': 'Dieser Raum ist voll',
  'This room is not open yet.': 'Dieser Raum ist noch nicht offen.',
  'This shows the party, not the role. Hitler also appears as Fascist.':
    'Das zeigt die Partei, nicht die Rolle. Auch Hitler erscheint als Faschist.',
  'Three governments failed, so the top policy passed by itself. No power is used.':
    'Drei Regierungen sind gescheitert, also trat das oberste Gesetz von selbst in Kraft. Es gibt keine Befugnis.',
  'Three governments failed, so the top policy was enacted: Fascist.':
    'Drei Regierungen sind gescheitert, also trat das oberste Gesetz in Kraft: faschistisch.',
  'Three governments failed, so the top policy was enacted: Liberal.':
    'Drei Regierungen sind gescheitert, also trat das oberste Gesetz in Kraft: liberal.',
  'Time left: {time}': 'Restzeit: {time}',
  'Time limit for each move': 'Zeitlimit pro Zug',
  'Time ran out, so the computer moved for {names}.':
    'Die Zeit ist um, also hat der Computer für {names} gespielt.',
  'Too many people are asking. Try again soon.':
    'Zu viele Leute fragen gerade. Versuch es gleich noch mal.',
  'Too many people are watching already.': 'Es schauen schon zu viele Leute zu.',
  'Too many tries. Wait a minute and try again.':
    'Zu viele Versuche. Warte eine Minute und versuch es noch mal.',
  'Too many wrong passcodes. Try again in 10 minutes.':
    'Zu viele falsche Passwörter. Versuch es in 10 Minuten noch mal.',
  'Try again now': 'Jetzt versuchen',
  'Two votes have already failed, so agreeing means the top policy passes by itself.':
    'Zwei Wahlen sind schon gescheitert. Stimmst du zu, tritt das oberste Gesetz von selbst in Kraft.',
  'Two votes have failed. If this one fails too, the top policy passes by itself.':
    'Zwei Wahlen sind gescheitert. Scheitert auch diese, tritt das oberste Gesetz von selbst in Kraft.',
  'Up to {max} can play': 'Bis zu {max} können spielen',
  'Use at most {max} characters for your name.': 'Dein Name darf höchstens {max} Zeichen haben.',
  'Vote on this government': 'Stimm über diese Regierung ab',
  'Vote yes if you trust both leaders. More than half must say yes, so a tie fails.':
    'Stimm mit Ja, wenn du beiden traust. Mehr als die Hälfte muss Ja sagen, Gleichstand reicht nicht.',
  'Voted': 'Fertig',
  'Voted no {n} times': 'Hat {n}-mal Nein gesagt',
  'Voted yes every single time': 'Hat jedes einzelne Mal Ja gesagt',
  'Votes are shown all at once, so nobody can copy. You can change yours until the last one is in.':
    'Alle Stimmen werden gleichzeitig gezeigt, damit niemand abguckt. Du kannst deine ändern, bis die letzte da ist.',
  'Votes still missing: {n}': 'Fehlende Stimmen: {n}',
  'Waiting for the host': 'Warten auf den Gastgeber',
  'Waking up the site…': 'Die Seite wacht auf…',
  'Waking up the weasels': 'Die Wiesel wachen auf',
  'Watch the game': 'Zuschauen',
  'Watching: {n}': 'Zuschauer: {n}',
  'Weasels in Ties': 'Weasels in Ties',
  'Were you playing? Pick your seat and the host will let you back in.':
    'Hast du mitgespielt? Wähle deinen Platz, und der Gastgeber lässt dich wieder rein.',
  'What was secret': 'Was geheim war',
  'Who are you?': 'Wer bist du?',
  'Who has voted': 'Wer abgestimmt hat',
  'Who was who': 'Wer war wer',
  'Wins': 'Siege',
  'Worst luck': 'Größter Pechvogel',
  'Yes': 'Ja',
  'Yes:': 'Ja:',
  'You': 'Du',
  'You all go back to the lobby and can start a new one.':
    'Ihr geht alle zurück in den Warteraum und könnt ein neues Spiel starten.',
  'You all vote next.': 'Danach stimmt ihr alle ab.',
  'You and your ally know each other.': 'Du und dein Verbündeter kennt euch.',
  'You are Hitler': 'Du bist Hitler',
  'You are President. Tap a player to nominate them.':
    'Du bist Präsident. Tippe auf jemanden, um ihn zu nominieren.',
  'You are a Fascist': 'Du bist Faschist',
  'You are a Liberal': 'Du bist Liberaler',
  'You are confirmed not Hitler.': 'Du bist nachweislich nicht Hitler.',
  'You are not in a room.': 'Du bist in keinem Raum.',
  'You are offline': 'Du bist offline',
  'You are offline. Reconnecting now.': 'Du bist offline. Wir verbinden dich neu.',
  'You are on the bigger team, but you don’t know who else is on it. Watch what people do.':
    'Du bist im größeren Team, weißt aber nicht, wer noch dazugehört. Achte darauf, was die Leute tun.',
  'You are out, but the game goes on. Watch how it ends, then see who was who.':
    'Du bist raus, aber das Spiel geht weiter. Sieh dir das Ende an, dann erfährst du, wer wer war.',
  'You are out, so please stay silent until the game is over.':
    'Du bist raus. Bitte schweig, bis das Spiel vorbei ist.',
  'You are out. Keep watching, but please don’t talk about the game or your role.':
    'Du bist raus. Schau weiter zu, aber sprich nicht über das Spiel oder deine Rolle.',
  'You are watching this room.': 'Du schaust in diesem Raum zu.',
  'You asked for a veto.': 'Du hast ein Veto vorgeschlagen.',
  'You can chat when this game is over.': 'Du kannst chatten, wenn dieses Spiel vorbei ist.',
  'You can join when this game is over.': 'Du kannst mitspielen, wenn dieses Spiel vorbei ist.',
  'You can keep watching. Please don’t talk about the game or reveal your role.':
    'Du kannst weiter zuschauen. Bitte sprich nicht über das Spiel und verrate deine Rolle nicht.',
  'You can leave once the game is over.': 'Du kannst gehen, wenn das Spiel vorbei ist.',
  'You can only add players in the lobby.': 'Spieler kannst du nur im Warteraum hinzufügen.',
  'You can only do that in the lobby.': 'Das geht nur im Warteraum.',
  'You can only play from one tab at a time. Moving here closes the other one.':
    'Du kannst nur in einem Tab spielen. Wenn du hier weiterspielst, schließt sich der andere.',
  'You can only remove players in the lobby.': 'Spieler kannst du nur im Warteraum entfernen.',
  'You can tell the others the truth, or not.':
    'Du kannst den anderen die Wahrheit sagen, oder auch nicht.',
  'You can watch this game. You see what everyone at the table sees, and you can play in the next one.':
    'Du kannst bei diesem Spiel zuschauen. Du siehst, was alle am Tisch sehen, und kannst beim nächsten mitspielen.',
  'You choose the next President. Pick someone you trust. After that, the order goes on as before.':
    'Du bestimmst den nächsten Präsidenten. Nimm jemanden, dem du traust. Danach geht es in der alten Reihenfolge weiter.',
  'You chose {b} to run for President next.':
    'Du hast {b} als nächsten Präsidentschaftskandidaten bestimmt.',
  'You drew three policies. As a Liberal, throw away a Fascist one if you have it. Your Chancellor picks from the other two.':
    'Du hast drei Gesetze gezogen. Wirf als Liberaler ein faschistisches ab, wenn du eins hast. Dein Kanzler wählt aus den anderen beiden.',
  'You drew three policies. Passing two Fascist ones helps your side, but it looks suspicious. Sometimes play along.':
    'Du hast drei Gesetze gezogen. Zwei faschistische weiterzugeben hilft deiner Seite, wirkt aber verdächtig. Tarne dich manchmal.',
  'You drew {policies}.': 'Du hast gezogen: {policies}.',
  'You executed {b}.': 'Du hast {b} hinrichten lassen.',
  'You go first as President. Nobody knows anything yet, so pick anyone as your Chancellor. Then everyone votes.':
    'Du beginnst als Präsident. Noch weiß niemand etwas, also nimm irgendjemanden als Kanzler. Dann stimmen alle ab.',
  'You have been executed': 'Du wurdest hingerichtet',
  'You have made many rooms. Try again in a few minutes.':
    'Du hast viele Räume erstellt. Versuch es in ein paar Minuten noch mal.',
  'You investigated {b}.': 'Du hast gegen {b} ermittelt.',
  'You know who is on your team. The others must not notice, so behave like a Liberal at first.':
    'Du weißt, wer in deinem Team ist. Die anderen dürfen es nicht merken, also verhalte dich anfangs wie ein Liberaler.',
  'You looked at the next three policies.': 'Du hast dir die nächsten drei Gesetze angesehen.',
  'You may lie about anything you saw. Executed players must stay silent.':
    'Du darfst über alles lügen, was du gesehen hast. Hingerichtete müssen schweigen.',
  'You must remove one player. Look for someone who was in several Fascist governments. If you hit Hitler, the Liberals win.':
    'Du musst jemanden entfernen. Suche jemanden, der in mehreren faschistischen Regierungen war. Triffst du Hitler, gewinnen die Liberalen.',
  'You need at least {min} players.': 'Ihr braucht mindestens {min} Spieler.',
  'You refused the veto.': 'Du hast das Veto abgelehnt.',
  'You see the next three policies. Remember them: you will know if a later President lies about their cards.':
    'Du siehst die nächsten drei Gesetze. Merk sie dir: So erkennst du, ob ein späterer Präsident über seine Karten lügt.',
  'You voted no. You can change it until everyone has voted.':
    'Du hast mit Nein gestimmt. Du kannst es ändern, bis alle abgestimmt haben.',
  'You voted yes. You can change it until everyone has voted.':
    'Du hast mit Ja gestimmt. Du kannst es ändern, bis alle abgestimmt haben.',
  'You were Hitler.': 'Du warst Hitler.',
  'You will be the host. Friends join from a link, with nothing to install.':
    'Du bist der Gastgeber. Freunde kommen über einen Link dazu, ganz ohne Installation.',
  'You will see one player’s party card. Pick someone you can’t read. Hitler shows up as Fascist.':
    'Du siehst die Parteikarte einer Person. Nimm jemanden, den du nicht einschätzen kannst. Hitler erscheint als Faschist.',
  'You, host': 'Du, Gastgeber',
  'Your allies know you, but you don’t know them.':
    'Deine Verbündeten kennen dich, aber du kennst sie nicht.',
  'Your first finished game will show here.': 'Hier erscheint euer erstes beendetes Spiel.',
  'Your investigation': 'Deine Ermittlung',
  'Your name': 'Dein Name',
  'Your role': 'Deine Rolle',
  'Your seat': 'Dein Platz',
  'Your seat and role are safe.': 'Dein Platz und deine Rolle sind sicher.',
  'Your seat is open somewhere else': 'Dein Platz ist woanders geöffnet',
  'Your secret role': 'Deine geheime Rolle',
  'Your side lost.': 'Deine Seite hat verloren.',
  'Your side won.': 'Deine Seite hat gewonnen.',
  'Your turn': 'Du bist dran',
  'You’re in. {name} will start the game when everyone is here.':
    'Du bist dabei. {name} startet das Spiel, wenn alle da sind.',
  'nobody': 'niemand',
  '{a} and {b}': '{a} und {b}',
  '{a} chose you to run for President next.':
    '{a} hat dich als nächsten Präsidentschaftskandidaten bestimmt.',
  '{a} chose {b} to run for President next.':
    '{a} hat {b} als nächsten Präsidentschaftskandidaten bestimmt.',
  '{a} executed you.': '{a} hat dich hinrichten lassen.',
  '{a} executed {b}.': '{a} hat {b} hinrichten lassen.',
  '{a} investigated you.': '{a} hat gegen dich ermittelt.',
  '{a} investigated {b}.': '{a} hat gegen {b} ermittelt.',
  '{chancellor} is choosing a policy to enact': '{chancellor} wählt ein Gesetz aus',
  '{chancellor} wants to reject both policies.': '{chancellor} möchte beide Gesetze verwerfen.',
  '{chancellor} wants to veto': '{chancellor} schlägt ein Veto vor',
  '{job}, away': '{job}, abwesend',
  '{name} asked for a veto.': '{name} hat ein Veto vorgeschlagen.',
  '{name} can start another game.': '{name} kann ein neues Spiel starten.',
  '{name} is Hitler': '{name} ist Hitler',
  '{name} is a Fascist': '{name} ist Faschist',
  '{name} is confirmed not Hitler.': '{name} ist nachweislich nicht Hitler.',
  '{name} is out': '{name} ist raus',
  '{name} looked at the next three policies.':
    '{name} hat sich die nächsten drei Gesetze angesehen.',
  '{name} passed you these two. The one you leave is discarded in secret.':
    '{name} hat dir diese beiden gegeben. Das übrige wird geheim abgeworfen.',
  '{name} refused the veto, so you must enact one of these.':
    '{name} hat das Veto abgelehnt, also musst du eins davon erlassen.',
  '{name} refused the veto.': '{name} hat das Veto abgelehnt.',
  '{name} starts again from zero. Nobody else’s score changes. You can’t undo this.':
    '{name} fängt wieder bei null an. Die Punkte der anderen ändern sich nicht. Das lässt sich nicht rückgängig machen.',
  '{name} unlocks a power: {power}.': '{name} erhält eine Befugnis: {power}.',
  '{name} wants to veto both policies': '{name} möchte ein Veto gegen beide Gesetze',
  '{name} was Hitler.': '{name} war Hitler.',
  '{name}, executed': '{name}, hingerichtet',
  '{n} Fascist': '{n} faschistisch',
  '{n} Liberal': '{n} liberal',
  '{n} at the table': '{n} am Tisch',
  '{n} min': '{n} Min.',
  '{n} more to start': 'Noch {n} bis zum Start',
  '{n} of {max}': '{n} von {max}',
  '{n} of {max} have voted. Votes are shown together.':
    '{n} von {max} haben abgestimmt. Alle Stimmen werden zusammen gezeigt.',
  '{power}, veto unlocked': '{power}, Veto möglich',
  '{president} is choosing a Chancellor': '{president} wählt einen Kanzler',
  '{president} is choosing someone to execute': '{president} bestimmt, wer hingerichtet wird',
  '{president} is choosing someone to investigate':
    '{president} bestimmt, gegen wen ermittelt wird',
  '{president} is deciding on a veto': '{president} entscheidet über ein Veto',
  '{president} is discarding a policy': '{president} wirft ein Gesetz ab',
  '{president} is looking at the next three policies':
    '{president} sieht sich die nächsten drei Gesetze an',
  '{president} is picking the next President': '{president} bestimmt den nächsten Präsidenten',
  '{president} is reading a party card': '{president} liest eine Parteikarte',
  '{wins} of {games} won': '{wins} von {games} gewonnen',
};
export default table;
