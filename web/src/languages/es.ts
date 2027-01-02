// Spanish. The keys are the English sentences in the code.
const table: Record<string, string> = {
  '3 Liberals, 1 Fascist and Hitler': '3 liberales, 1 fascista y Hitler',
  '4 Liberals, 1 Fascist and Hitler': '4 liberales, 1 fascista y Hitler',
  '4 Liberals, 2 Fascists and Hitler': '4 liberales, 2 fascistas y Hitler',
  '5 Liberals, 2 Fascists and Hitler': '5 liberales, 2 fascistas y Hitler',
  '5 Liberals, 3 Fascists and Hitler': '5 liberales, 3 fascistas y Hitler',
  '6 Liberals, 3 Fascists and Hitler': '6 liberales, 3 fascistas y Hitler',
  'A Fascist policy passed': 'Se aprobó una ley fascista',
  'A Fascist the table voted into office {n} times': 'Un fascista al que la mesa eligió {n} veces',
  'A Fascist who passed Liberal policies to fit in':
    'Un fascista que aprobó leyes liberales para disimular',
  'A Liberal policy passed': 'Se aprobó una ley liberal',
  'A hidden-role game for 5 to 10 friends. Pass laws, pick your allies and find the player hiding as Hitler.':
    'Un juego de roles ocultos para 5 a 10 amigos. Aprueba leyes, elige a tus aliados y descubre quién se esconde como Hitler.',
  'A picture with the winners, the roles and the awards':
    'Una imagen con los ganadores, los roles y los premios',
  'A veto rejects both, if the President agrees.':
    'Un veto rechaza las dos, si el Presidente está de acuerdo.',
  'A veto throws both policies away. It counts as a failed vote, so watch how many have failed already.':
    'Un veto descarta las dos leyes. Cuenta como una votación fallida, así que fíjate en cuántas han fallado ya.',
  'Act like a Liberal. After three Fascist policies, you win if you are elected Chancellor.':
    'Actúa como un liberal. Después de tres leyes fascistas, ganas si te eligen Canciller.',
  'Add a computer player': 'Añadir un jugador del ordenador',
  'After five Fascist policies, a Chancellor can ask to veto both policies. If the President agrees, it counts as a failed vote.':
    'Después de cinco leyes fascistas, un Canciller puede pedir el veto de ambas leyes. Si el Presidente acepta, cuenta como votación fallida.',
  'After that turn, play goes on from your left.':
    'Después de ese turno, el juego sigue desde tu izquierda.',
  'Agree to the veto': 'Aceptar el veto',
  'All ten seats are taken. You can watch, and take a seat when one is free.':
    'Los diez asientos están ocupados. Puedes mirar y sentarte cuando quede uno libre.',
  'An unofficial adaptation of {game}, a game by Mike Boxleiter, Tommy Maranges and Mac Schubert, © 2016-2021 Goat, Wolf, & Cabbage, used under {licence}. Changed for online play, with new art and wording. This version is free and shared under the same licence.':
    'Una adaptación no oficial de {game}, un juego de Mike Boxleiter, Tommy Maranges y Mac Schubert, © 2016-2021 Goat, Wolf, & Cabbage, usado bajo {licence}. Modificado para jugar en línea, con arte y textos nuevos. Esta versión es gratuita y se comparte con la misma licencia.',
  'Anyone else can be chosen.': 'Puedes elegir a cualquier otra persona.',
  'Anyone else who opens the link can watch.':
    'Cualquier otra persona que abra el enlace puede mirar.',
  'As President, you unlock a power: {power}.': 'Como Presidente, desbloqueas un poder: {power}.',
  'Ask a friend in the group if you don’t have it.':
    'Si no la tienes, pídesela a alguien del grupo.',
  'Ask for a veto': 'Pedir un veto',
  'Ask for the seat of {name}': 'Pedir el asiento de {name}',
  'Ask what is coming.': 'Pregunta qué viene después.',
  'Ask what it says.': 'Pregunta qué pone.',
  'Ask yourself if this Chancellor could be Hitler. If so, vote no, because electing Hitler now loses the game.':
    'Piensa si este Canciller podría ser Hitler. Si lo crees, vota no, porque elegir a Hitler ahora pierde la partida.',
  'Awards': 'Premios',
  'Away': 'Ausente',
  'Away right now: {names}. They can reopen the room link to come back.':
    'Ausentes ahora: {names}. Pueden volver abriendo otra vez el enlace de la sala.',
  'Back': 'Atrás',
  'Be careful now. Three Fascist policies are down, so if your Chancellor is Hitler, the Fascists win at once.':
    'Ten cuidado. Ya hay tres leyes fascistas, así que si tu Canciller es Hitler, los fascistas ganan al instante.',
  'Best liar': 'Mejor mentiroso',
  'Careful: if the Chancellor is Hitler, the Fascists win now.':
    'Cuidado: si el Canciller es Hitler, los fascistas ganan ahora.',
  'Chancellor': 'Canciller',
  'Chancellors can now ask for a veto.': 'Los Cancilleres ya pueden pedir un veto.',
  'Change look': 'Cambiar aspecto',
  'Chat': 'Chat',
  'Chat and reactions': 'Chat y reacciones',
  'Check your internet connection. We keep trying.':
    'Revisa tu conexión a internet. Seguimos intentándolo.',
  'Choose {name}': 'Elegir a {name}',
  'Close': 'Cerrar',
  'Coach': 'Guía',
  'Computer': 'Ordenador',
  'Connecting…': 'Conectando…',
  'Continue': 'Continuar',
  'Copy link': 'Copiar enlace',
  'Copy this link: {url}': 'Copia este enlace: {url}',
  'Create a room': 'Crear una sala',
  'Create room': 'Crear sala',
  'Deck {deck}, discard {discard}': 'Mazo {deck}, descarte {discard}',
  'Discard': 'Descartar',
  'Discard and pass two': 'Descartar y pasar dos',
  'Discard one policy': 'Descarta una ley',
  'Double agent': 'Agente doble',
  'Drew three Fascist policies at once': 'Robó tres leyes fascistas de golpe',
  'Early on, voting yes is normal. Three failed votes in a row put the top policy into play without anyone choosing.':
    'Al principio es normal votar sí. Tres votaciones fallidas seguidas ponen en juego la primera ley del mazo sin que nadie la elija.',
  'Elect two leaders': 'Elegid a dos líderes',
  'Elected Chancellor {n} times': 'Elegido Canciller {n} veces',
  'Elected, {yes} to {no}': 'Elegidos, {yes} a {no}',
  'Empty': 'Vacío',
  'Enact': 'Aprobar',
  'Enact one policy': 'Aprueba una ley',
  'Enact one, or ask for a veto': 'Aprueba una o pide un veto',
  'Enact this policy': 'Aprobar esta ley',
  'End the game': 'Terminar la partida',
  'End this game': 'Terminar esta partida',
  'End this game for everyone?': '¿Terminar esta partida para todos?',
  'Enter a name.': 'Escribe un nombre.',
  'Everyone has left, so the room has closed.': 'Se han ido todos, así que la sala se ha cerrado.',
  'Everyone is here. If someone drops out, they can reopen the room link to come back.':
    'Están todos. Si alguien se desconecta, puede volver abriendo otra vez el enlace de la sala.',
  'Execute a player': 'Ejecuta a un jugador',
  'Execute {name}': 'Ejecutar a {name}',
  'Execution': 'Ejecución',
  'Failed': 'Fallida',
  'Failed votes': 'Votaciones fallidas',
  'Fascist': 'Fascista',
  'Fascist party': 'Partido fascista',
  'Fascist policies give the President a power. What they do with it tells you something about them.':
    'Las leyes fascistas dan un poder al Presidente. Lo que haga con él te dice algo sobre esa persona.',
  'Fascist {n} of {max}': 'Fascista {n} de {max}',
  'Fascists win': 'Ganan los fascistas',
  'Five Liberal policies were enacted.': 'Se aprobaron cinco leyes liberales.',
  'Five Liberal policies, or Hitler is executed.': 'Cinco leyes liberales, o Hitler es ejecutado.',
  'Five letters, shown on the host’s screen.': 'Cinco letras, en la pantalla del anfitrión.',
  'Five policies win': 'Con cinco leyes se gana',
  'Found and executed Hitler': 'Descubrió y ejecutó a Hitler',
  'Free, no account': 'Gratis y sin cuenta',
  'Friends open the link and type the group’s passcode.':
    'Tus amigos abren el enlace y escriben la contraseña del grupo.',
  'From now on, electing Hitler as Chancellor wins the game for the Fascists.':
    'A partir de ahora, si Hitler es elegido Canciller, ganan los fascistas.',
  'Game': 'Partida',
  'Game over': 'Fin de la partida',
  'Games': 'Partidas',
  'Games count when people outnumber computer players.':
    'Cuentan las partidas con más personas que jugadores del ordenador.',
  'Go back': 'Volver',
  'Good news for the Liberals, and a small sign that both leaders can be trusted. Fascists sometimes play along.':
    'Buena noticia para los liberales, y una pequeña señal de que se puede confiar en ambos líderes. A veces los fascistas disimulan.',
  'Good to know': 'Conviene saber',
  'Hard to please': 'Difícil de contentar',
  'Hide it': 'Ocultar',
  'Hide it and continue': 'Ocultar y continuar',
  'Hide it, I’m ready': 'Ocultar, estoy listo',
  'Hide tips': 'Ocultar consejos',
  'History': 'Historial',
  'Hitler': 'Hitler',
  'Hitler hunter': 'Cazador de Hitler',
  'Hitler was elected Chancellor after three Fascist policies.':
    'Hitler fue elegido Canciller después de tres leyes fascistas.',
  'Hitler was executed.': 'Hitler fue ejecutado.',
  'Host': 'Anfitrión',
  'How to play': 'Cómo se juega',
  'If it fails, the next player becomes President.':
    'Si falla, el siguiente jugador será Presidente.',
  'If it is Hitler, Liberals win.': 'Si es Hitler, ganan los liberales.',
  'If it is Hitler, Liberals win. Otherwise the role stays secret.':
    'Si es Hitler, ganan los liberales. Si no, su rol sigue en secreto.',
  'If they refuse, you must enact one policy.': 'Si se niega, tienes que aprobar una ley.',
  'If time runs out, the computer makes that move.':
    'Si se acaba el tiempo, el ordenador hace esa jugada.',
  'If you agree, both policies are thrown away and it counts as one failed vote. If you refuse, {name} must enact one.':
    'Si aceptas, las dos leyes se descartan y cuenta como una votación fallida. Si te niegas, {name} tiene que aprobar una.',
  'If you agree, both policies go and the government counts as failed.':
    'Si aceptas, las dos leyes se van y el gobierno cuenta como fallido.',
  'In session': 'En sesión',
  'In this game, passing these Fascist policies gives the President a power.':
    'En esta partida, aprobar estas leyes fascistas da un poder al Presidente.',
  'In this game: {roles}.': 'En esta partida: {roles}.',
  'Investigate': 'Investigar',
  'Investigate a player': 'Investiga a un jugador',
  'Investigate {name}': 'Investigar a {name}',
  'It stays covered until you ask, so nobody can glance at it.':
    'Queda tapado hasta que lo pidas, para que nadie lo vea de reojo.',
  'I’m not on the list': 'No estoy en la lista',
  'Join a room': 'Unirse a una sala',
  'Join as {name}': 'Unirme como {name}',
  'Join my game': 'Únete a mi partida',
  'Join room': 'Unirse a la sala',
  'Join room {code}': 'Unirse a la sala {code}',
  'Join with a code': 'Unirse con un código',
  'Joined': 'Dentro',
  'Judged the most governments right': 'Acertó con más gobiernos que nadie',
  'Just served': 'Acaba de gobernar',
  'Keep playing': 'Seguir jugando',
  'Language': 'Idioma',
  'Leave': 'Salir',
  'Leave room': 'Salir de la sala',
  'Leave your current room first.': 'Sal primero de tu sala actual.',
  'Let them in': 'Dejar entrar',
  'Liberal': 'Liberal',
  'Liberal party': 'Partido liberal',
  'Liberal {n} of {max}': 'Liberal {n} de {max}',
  'Liberals win': 'Ganan los liberales',
  'Licences': 'Licencias',
  'Link copied': 'Enlace copiado',
  'Make sure nobody can see your screen.': 'Asegúrate de que nadie vea tu pantalla.',
  'Message': 'Mensaje',
  'Most players are Liberals. A few are secretly Fascists, and one more is Hitler. Fascists know each other and Hitler. With seven or more players, Hitler doesn’t know who they are.':
    'La mayoría son liberales. Unos pocos son fascistas en secreto, y otro más es Hitler. Los fascistas se conocen entre sí y conocen a Hitler. Con siete o más jugadores, Hitler no sabe quiénes son.',
  'My role': 'Mi rol',
  'Never says no': 'Nunca dice que no',
  'New messages: {n}': 'Mensajes nuevos: {n}',
  'New to the game? Read the easy guide': '¿No conoces el juego? Lee la guía fácil',
  'Next': 'Siguiente',
  'Next in the deck: {policies}.': 'Siguientes en el mazo: {policies}.',
  'Next: {what}': 'Siguiente: {what}',
  'No': 'No',
  'No policy': 'Sin ley',
  'No power': 'Sin poder',
  'No room has that code. Check it and try again.':
    'Ninguna sala tiene ese código. Revísalo e inténtalo de nuevo.',
  'No:': 'No:',
  'Nobody else sees what you drew.': 'Nadie más ve lo que has robado.',
  'Nominate {name}': 'Nominar a {name}',
  'Not Hitler': 'No es Hitler',
  'Nothing yet. Every vote and policy will be listed here.':
    'Todavía nada. Aquí aparecerán todas las votaciones y leyes.',
  'Now you know for sure. Use it when you vote, and when you pick a Chancellor.':
    'Ahora lo sabes con certeza. Úsalo al votar y al elegir Canciller.',
  'Off': 'Sin límite',
  'One of the two may be a Fascist, or they were unlucky. The deck has 11 Fascist policies and only 6 Liberal ones.':
    'Uno de los dos puede ser fascista, o tuvieron mala suerte. El mazo tiene 11 leyes fascistas y solo 6 liberales.',
  'One of two will be enacted.': 'Se aprobará una de las dos.',
  'Only players who have dropped out are listed.':
    'Solo aparecen los jugadores que se han desconectado.',
  'Only the President sees the result.': 'Solo el Presidente ve el resultado.',
  'Only the host can do that.': 'Solo el anfitrión puede hacer eso.',
  'Only the host can end the game early.':
    'Solo el anfitrión puede terminar la partida antes de tiempo.',
  'Only you can see these. They stay on the deck in this order.':
    'Solo tú puedes verlas. Se quedan en el mazo en este orden.',
  'Only you can see this. You may tell the truth, lie or say nothing.':
    'Solo tú puedes ver esto. Puedes decir la verdad, mentir o callarte.',
  'Only you saw': 'Solo lo viste tú',
  'Only you will see their party.': 'Solo tú verás su partido.',
  'Open': 'Libre',
  'Out': 'Fuera',
  'Party membership': 'Afiliación al partido',
  'Pass five Liberal policies, or find Hitler and have them executed. You don’t know who to trust.':
    'Aprueba cinco leyes liberales, o encuentra a Hitler y haz que lo ejecuten. No sabes en quién confiar.',
  'Pass one policy': 'Aprobad una ley',
  'Passcode': 'Contraseña',
  'Passed': 'Aprobada',
  'Past governments': 'Gobiernos anteriores',
  'Peek': 'Espiar el mazo',
  'People’s favourite': 'Favorito del pueblo',
  'Pick another name.': 'Elige otro nombre.',
  'Pick someone you trust. If a Fascist policy passes, the table will wonder about both of you.':
    'Elige a alguien de confianza. Si sale una ley fascista, la mesa sospechará de los dos.',
  'Pick the next President': 'Elige al próximo Presidente',
  'Pick the policy to pass. A Fascist one helps your side. You can claim that you had no choice.':
    'Elige la ley que se aprueba. Una fascista ayuda a tu bando. Puedes decir que no tenías elección.',
  'Pick the policy to pass. As a Liberal, you want the Liberal one. If both are Fascist, you had no choice.':
    'Elige la ley que se aprueba. Como liberal, quieres la liberal. Si las dos son fascistas, no tenías elección.',
  'Pick your Chancellor': 'Elige a tu Canciller',
  'Pick your seat': 'Elige tu asiento',
  'Pick yourself': 'Elige quién eres',
  'Play again, same room': 'Jugar otra vez, misma sala',
  'Play here': 'Jugar aquí',
  'Player': 'Jugador',
  'Players': 'Jugadores',
  'Players appear here as they open your link. Computer players can fill empty seats.':
    'Los jugadores aparecen aquí cuando abren tu enlace. Los jugadores del ordenador pueden ocupar los asientos vacíos.',
  'Point a phone camera at the code to open this room.':
    'Apunta al código con la cámara del móvil para abrir esta sala.',
  'Powers': 'Poderes',
  'Practise alone': 'Practicar a solas',
  'President': 'Presidente',
  'President: {president}. Chancellor: {chancellor}.':
    'Presidente: {president}. Canciller: {chancellor}.',
  'Privacy': 'Privacidad',
  'Private room': 'Sala privada',
  'Protect Hitler, spread doubt and pass six Fascist policies.':
    'Protege a Hitler, siembra dudas y aprueba seis leyes fascistas.',
  'Put them back': 'Devolverlas',
  'QR code for {url}': 'Código QR de {url}',
  'Read the full guide': 'Leer la guía completa',
  'Recap card': 'Resumen de la partida',
  'Reconnecting…': 'Reconectando…',
  'Refuse': 'Rechazar',
  'Rejected, {yes} to {no}': 'Rechazados, {yes} a {no}',
  'Remove {name}': 'Quitar a {name}',
  'Reset a score': 'Borrar una puntuación',
  'Reset the score': 'Borrar la puntuación',
  'Reset the score of {name}?': '¿Borrar la puntuación de {name}?',
  'Room code': 'Código de la sala',
  'Room {code}': 'Sala {code}',
  'Round {n}': 'Ronda {n}',
  'Rules': 'Reglas',
  'Save picture': 'Guardar imagen',
  'Say hello. Messages are not saved, and disappear when you close this page.':
    'Saluda. Los mensajes no se guardan y desaparecen al cerrar esta página.',
  'Scan to join': 'Escanea para unirte',
  'Scoreboard': 'Marcador',
  'Second': 'Segunda',
  'See every round': 'Ver todas las rondas',
  'See who voted yes. If this government passes a Fascist policy, remember those names.':
    'Mira quién votó sí. Si este gobierno aprueba una ley fascista, recuerda esos nombres.',
  'Send': 'Enviar',
  'Send {emoji}': 'Enviar {emoji}',
  'Share': 'Compartir',
  'Share a recap card': 'Compartir un resumen',
  'Share invite': 'Compartir invitación',
  'Sharpest eye': 'Ojo de lince',
  'Show QR code': 'Mostrar código QR',
  'Show my role': 'Mostrar mi rol',
  'Show the party': 'Mostrar el partido',
  'Shown in the order they will be drawn.': 'En el orden en que se robarán.',
  'Sit out and watch': 'Dejar mi asiento y mirar',
  'Six Fascist policies were enacted.': 'Se aprobaron seis leyes fascistas.',
  'Six Fascist policies, or Hitler is elected Chancellor once three have passed.':
    'Seis leyes fascistas, o Hitler es elegido Canciller después de la tercera.',
  'Slow down a little.': 'Un poco más despacio.',
  'Someone': 'Alguien',
  'Someone has to stay at the table.': 'Alguien tiene que quedarse en la mesa.',
  'Someone in the room already has that name.': 'Ya hay alguien en la sala con ese nombre.',
  'Someone is asking for the seat of {name}. Is it really {name}?':
    'Alguien pide el asiento de {name}. ¿Es de verdad {name}?',
  'Someone is lying': 'Alguien miente',
  'Something went wrong. Try again.': 'Algo salió mal. Inténtalo de nuevo.',
  'Sound is off': 'El sonido está apagado',
  'Sound is on': 'El sonido está encendido',
  'Special election': 'Elección especial',
  'Start with {n} players': 'Empezar con {n} jugadores',
  'Stop watching': 'Dejar de mirar',
  'Take a seat': 'Sentarse',
  'Taking you back to your seat': 'Volviendo a tu asiento',
  'Tap a player': 'Toca a un jugador',
  'Tap the card to throw away. The other two go to {name}.':
    'Toca la carta que quieres descartar. Las otras dos van a {name}.',
  'That game has ended. You can join the room now.':
    'Esa partida ha terminado. Ya puedes unirte a la sala.',
  'That makes {n} of {max}.': 'Ya van {n} de {max}.',
  'That message could not be read.': 'No se pudo leer ese mensaje.',
  'That move could not be read.': 'No se pudo leer esa jugada.',
  'That passcode is not right. Check it and try again.':
    'Esa contraseña no es correcta. Revísala e inténtalo de nuevo.',
  'That player cannot be removed.': 'No se puede quitar a ese jugador.',
  'That player has no score to reset.': 'Ese jugador no tiene puntuación que borrar.',
  'That player is back in their seat.': 'Ese jugador ha vuelto a su asiento.',
  'That request has gone.': 'Esa petición ya no existe.',
  'That room has closed or your seat was given up.':
    'Esa sala se ha cerrado o has perdido tu asiento.',
  'That seat is not free.': 'Ese asiento no está libre.',
  'The Chancellor discarded a Fascist policy.': 'El Canciller descartó una ley fascista.',
  'The Chancellor discarded a Liberal policy.': 'El Canciller descartó una ley liberal.',
  'The Chancellor gets the other two.': 'El Canciller recibe las otras dos.',
  'The Chancellor is not Hitler.': 'El Canciller no es Hitler.',
  'The Chancellor was handed: {policies}.': 'El Canciller recibió: {policies}.',
  'The President and Chancellor can’t talk while they choose a policy.':
    'El Presidente y el Canciller no pueden hablar mientras eligen una ley.',
  'The President discarded a Fascist policy.': 'El Presidente descartó una ley fascista.',
  'The President discarded a Liberal policy.': 'El Presidente descartó una ley liberal.',
  'The President draws three and secretly discards one. The Chancellor discards another and enacts the last. The deck holds 6 Liberal and 11 Fascist policies, so an honest government can still be unlucky.':
    'El Presidente roba tres y descarta una en secreto. El Canciller descarta otra y aprueba la última. El mazo tiene 6 leyes liberales y 11 fascistas, así que un gobierno honrado también puede tener mala suerte.',
  'The President drew: {policies}.': 'El Presidente robó: {policies}.',
  'The President picks who runs for President next.':
    'El Presidente elige quién será el próximo candidato a Presidente.',
  'The President removes one player from the game.':
    'El Presidente elimina a un jugador de la partida.',
  'The President role moves around the table. The President picks a Chancellor, then everyone votes. A tie fails. Three failures in a row put the top policy into force.':
    'El cargo de Presidente va rotando. El Presidente elige a un Canciller y todos votan. Un empate cuenta como fallo. Tres fallos seguidos aprueban la primera ley del mazo.',
  'The President role moves around the table. While you wait, open History to see who voted for what.':
    'El cargo de Presidente va rotando. Mientras esperas, abre Historial para ver quién votó a quién.',
  'The President secretly learns which party one player belongs to.':
    'El Presidente descubre en secreto a qué partido pertenece un jugador.',
  'The President secretly looks at the next three policies.':
    'El Presidente mira en secreto las tres próximas leyes.',
  'The discards were shuffled back in. Policies in the deck: {n}.':
    'Se volvieron a barajar los descartes. Leyes en el mazo: {n}.',
  'The game goes on, so that player was not Hitler. Their role stays secret until the end.':
    'La partida sigue, así que ese jugador no era Hitler. Su rol es secreto hasta el final.',
  'The game has already moved on.': 'La partida ya ha avanzado.',
  'The game has already started.': 'La partida ya ha empezado.',
  'The game has not started.': 'La partida no ha empezado.',
  'The host': 'El anfitrión',
  'The host did not give you that seat.': 'El anfitrión no te dio ese asiento.',
  'The host has your request. Keep this page open.':
    'El anfitrión tiene tu petición. No cierres esta página.',
  'The host moved {name}’s seat to a new device.':
    'El anfitrión movió el asiento de {name} a otro dispositivo.',
  'The host removed you from the room.': 'El anfitrión te ha quitado de la sala.',
  'The host reset {name}’s score.': 'El anfitrión borró la puntuación de {name}.',
  'The last elected President and Chancellor can’t be the next Chancellor. With five or fewer players left, only the last Chancellor is barred.':
    'El último Presidente y el último Canciller elegidos no pueden ser el próximo Canciller. Si quedan cinco jugadores o menos, solo se excluye al último Canciller.',
  'The next player becomes President. After three failed votes in a row, the top policy passes by itself.':
    'El siguiente jugador será Presidente. Tras tres votaciones fallidas seguidas, la primera ley del mazo se aprueba sola.',
  'The next three policies': 'Las tres próximas leyes',
  'The other is discarded in secret.': 'La otra se descarta en secreto.',
  'The other two go to your Chancellor. Nobody sees what you discard.':
    'Las otras dos van a tu Canciller. Nadie ve lo que descartas.',
  'The party card of {name} says Fascist.': 'La carta de partido de {name} dice fascista.',
  'The party card of {name} says Liberal.': 'La carta de partido de {name} dice liberal.',
  'The party of {name}': 'El partido de {name}',
  'The picture shows everyone’s names. It is made on your device.':
    'La imagen muestra los nombres de todos. Se crea en tu dispositivo.',
  'The room already has {max} players.': 'La sala ya tiene {max} jugadores.',
  'The scoreboard is not open.': 'El marcador no está abierto.',
  'The site is full right now. Try again in a few minutes.':
    'El sitio está lleno ahora mismo. Inténtalo en unos minutos.',
  'The site takes a nap when nobody is playing. This can take up to a minute, and then you go straight in.':
    'El sitio se echa una siesta cuando nadie juega. Puede tardar hasta un minuto, y luego entras directamente.',
  'The table is full': 'La mesa está llena',
  'The table only sees the policy you enact.': 'La mesa solo ve la ley que apruebas.',
  'The veto was agreed. Both policies were discarded.':
    'Se aceptó el veto. Las dos leyes se descartaron.',
  'These two choose a policy in secret. Afterwards they can say what they were dealt, and they may lie.':
    'Estos dos eligen una ley en secreto. Después pueden contar qué les tocó, y pueden mentir.',
  'They did not get enough votes. A tie also fails.':
    'No consiguieron votos suficientes. Un empate también es un fallo.',
  'They were Hitler.': 'Era Hitler.',
  'They were not Hitler, and their role stays secret.': 'No era Hitler, y su rol sigue en secreto.',
  'Third': 'Tercera',
  'This game has started': 'Esta partida ha empezado',
  'This is a practice game with four computer players. First, look at your secret role.':
    'Esta es una partida de práctica con cuatro jugadores del ordenador. Primero, mira tu rol secreto.',
  'This room is full': 'Esta sala está llena',
  'This room is not open yet.': 'Esta sala aún no está abierta.',
  'This shows the party, not the role. Hitler also appears as Fascist.':
    'Esto muestra el partido, no el rol. Hitler también aparece como fascista.',
  'Three governments failed, so the top policy passed by itself. No power is used.':
    'Tres gobiernos fallaron, así que la primera ley del mazo se aprobó sola. No se usa ningún poder.',
  'Three governments failed, so the top policy was enacted: Fascist.':
    'Tres gobiernos fallaron, así que se aprobó la primera ley del mazo: fascista.',
  'Three governments failed, so the top policy was enacted: Liberal.':
    'Tres gobiernos fallaron, así que se aprobó la primera ley del mazo: liberal.',
  'Time left: {time}': 'Tiempo: {time}',
  'Time limit for each move': 'Límite de tiempo por jugada',
  'Time ran out, so the computer moved for {names}.':
    'Se acabó el tiempo, así que el ordenador jugó por {names}.',
  'Too many people are asking. Try again soon.': 'Hay demasiada gente pidiendo. Inténtalo pronto.',
  'Too many people are watching already.': 'Ya hay demasiada gente mirando.',
  'Too many tries. Wait a minute and try again.':
    'Demasiados intentos. Espera un minuto y prueba otra vez.',
  'Too many wrong passcodes. Try again in 10 minutes.':
    'Demasiadas contraseñas incorrectas. Prueba otra vez en 10 minutos.',
  'Try again now': 'Probar ahora',
  'Two votes have already failed, so agreeing means the top policy passes by itself.':
    'Ya han fallado dos votaciones, así que si aceptas, la primera ley del mazo se aprueba sola.',
  'Two votes have failed. If this one fails too, the top policy passes by itself.':
    'Han fallado dos votaciones. Si esta también falla, la primera ley del mazo se aprueba sola.',
  'Up to {max} can play': 'Pueden jugar hasta {max}',
  'Use at most {max} characters for your name.': 'Usa como máximo {max} caracteres en tu nombre.',
  'Vote on this government': 'Vota a este gobierno',
  'Vote yes if you trust both leaders. More than half must say yes, so a tie fails.':
    'Vota sí si confías en ambos líderes. Más de la mitad debe decir sí, así que un empate falla.',
  'Voted': 'Votó',
  'Voted no {n} times': 'Votó no {n} veces',
  'Voted yes every single time': 'Votó sí todas las veces',
  'Votes are shown all at once, so nobody can copy. You can change yours until the last one is in.':
    'Los votos se muestran todos a la vez, para que nadie copie. Puedes cambiar el tuyo hasta que llegue el último.',
  'Votes still missing: {n}': 'Votos que faltan: {n}',
  'Waiting for the host': 'Esperando al anfitrión',
  'Waking up the site…': 'Despertando el sitio…',
  'Waking up the weasels': 'Despertando a las comadrejas',
  'Watch the game': 'Ver la partida',
  'Watching: {n}': 'Mirando: {n}',
  'Weasels in Ties': 'Weasels in Ties',
  'Were you playing? Pick your seat and the host will let you back in.':
    '¿Estabas jugando? Elige tu asiento y el anfitrión te dejará volver.',
  'What was secret': 'Lo que era secreto',
  'Who are you?': '¿Quién eres?',
  'Who has voted': 'Quién ha votado',
  'Who was who': 'Quién era quién',
  'Wins': 'Victorias',
  'Worst luck': 'Peor suerte',
  'Yes': 'Sí',
  'Yes:': 'Sí:',
  'You': 'Tú',
  'You all go back to the lobby and can start a new one.':
    'Volvéis todos a la sala de espera y podéis empezar otra.',
  'You all vote next.': 'Después votáis todos.',
  'You and your ally know each other.': 'Tú y tu aliado os conocéis.',
  'You are Hitler': 'Eres Hitler',
  'You are President. Tap a player to nominate them.':
    'Eres el Presidente. Toca a un jugador para nominarlo.',
  'You are a Fascist': 'Eres fascista',
  'You are a Liberal': 'Eres liberal',
  'You are confirmed not Hitler.': 'Se confirma que no eres Hitler.',
  'You are not in a room.': 'No estás en ninguna sala.',
  'You are offline': 'No tienes conexión',
  'You are offline. Reconnecting now.': 'No tienes conexión. Reconectando.',
  'You are on the bigger team, but you don’t know who else is on it. Watch what people do.':
    'Estás en el equipo más grande, pero no sabes quién más está. Fíjate en lo que hace la gente.',
  'You are out, but the game goes on. Watch how it ends, then see who was who.':
    'Estás fuera, pero la partida sigue. Mira cómo acaba y descubre quién era quién.',
  'You are out, so please stay silent until the game is over.':
    'Estás fuera, así que guarda silencio hasta que acabe la partida.',
  'You are out. Keep watching, but please don’t talk about the game or your role.':
    'Estás fuera. Sigue mirando, pero no hables de la partida ni de tu rol.',
  'You are watching this room.': 'Estás mirando esta sala.',
  'You asked for a veto.': 'Pediste un veto.',
  'You can chat when this game is over.': 'Podrás chatear cuando acabe esta partida.',
  'You can join when this game is over.': 'Podrás unirte cuando acabe esta partida.',
  'You can keep watching. Please don’t talk about the game or reveal your role.':
    'Puedes seguir mirando. No hables de la partida ni reveles tu rol.',
  'You can leave once the game is over.': 'Podrás salir cuando acabe la partida.',
  'You can only add players in the lobby.': 'Solo puedes añadir jugadores en la sala de espera.',
  'You can only do that in the lobby.': 'Solo puedes hacer eso en la sala de espera.',
  'You can only play from one tab at a time. Moving here closes the other one.':
    'Solo puedes jugar en una pestaña a la vez. Si sigues aquí, se cierra la otra.',
  'You can only remove players in the lobby.': 'Solo puedes quitar jugadores en la sala de espera.',
  'You can tell the others the truth, or not.': 'Puedes contar la verdad a los demás, o no.',
  'You can watch this game. You see what everyone at the table sees, and you can play in the next one.':
    'Puedes mirar esta partida. Ves lo que ve toda la mesa, y puedes jugar en la siguiente.',
  'You choose the next President. Pick someone you trust. After that, the order goes on as before.':
    'Tú eliges al próximo Presidente. Elige a alguien de confianza. Después, el orden sigue como antes.',
  'You chose {b} to run for President next.': 'Elegiste a {b} como próximo candidato a Presidente.',
  'You drew three policies. As a Liberal, throw away a Fascist one if you have it. Your Chancellor picks from the other two.':
    'Has robado tres leyes. Como liberal, descarta una fascista si la tienes. Tu Canciller elige entre las otras dos.',
  'You drew three policies. Passing two Fascist ones helps your side, but it looks suspicious. Sometimes play along.':
    'Has robado tres leyes. Pasar dos fascistas ayuda a tu bando, pero es sospechoso. A veces conviene disimular.',
  'You drew {policies}.': 'Robaste {policies}.',
  'You executed {b}.': 'Ejecutaste a {b}.',
  'You go first as President. Nobody knows anything yet, so pick anyone as your Chancellor. Then everyone votes.':
    'Empiezas tú como Presidente. Nadie sabe nada todavía, así que elige a cualquiera como Canciller. Luego votan todos.',
  'You have been executed': 'Te han ejecutado',
  'You have made many rooms. Try again in a few minutes.':
    'Has creado muchas salas. Inténtalo en unos minutos.',
  'You investigated {b}.': 'Investigaste a {b}.',
  'You know who is on your team. The others must not notice, so behave like a Liberal at first.':
    'Sabes quién está en tu equipo. Los demás no deben notarlo, así que al principio actúa como un liberal.',
  'You looked at the next three policies.': 'Miraste las tres próximas leyes.',
  'You may lie about anything you saw. Executed players must stay silent.':
    'Puedes mentir sobre todo lo que viste. Los jugadores ejecutados deben callar.',
  'You must remove one player. Look for someone who was in several Fascist governments. If you hit Hitler, the Liberals win.':
    'Debes eliminar a un jugador. Busca a alguien que estuvo en varios gobiernos fascistas. Si aciertas con Hitler, ganan los liberales.',
  'You need at least {min} players.': 'Hacen falta al menos {min} jugadores.',
  'You refused the veto.': 'Rechazaste el veto.',
  'You see the next three policies. Remember them: you will know if a later President lies about their cards.':
    'Ves las tres próximas leyes. Recuérdalas: sabrás si un Presidente posterior miente sobre sus cartas.',
  'You voted no. You can change it until everyone has voted.':
    'Votaste no. Puedes cambiarlo hasta que voten todos.',
  'You voted yes. You can change it until everyone has voted.':
    'Votaste sí. Puedes cambiarlo hasta que voten todos.',
  'You were Hitler.': 'Eras Hitler.',
  'You will be the host. Friends join from a link, with nothing to install.':
    'Serás el anfitrión. Tus amigos entran con un enlace, sin instalar nada.',
  'You will see one player’s party card. Pick someone you can’t read. Hitler shows up as Fascist.':
    'Verás la carta de partido de un jugador. Elige a alguien a quien no sepas leer. Hitler aparece como fascista.',
  'You, host': 'Tú, anfitrión',
  'Your allies know you, but you don’t know them.':
    'Tus aliados te conocen, pero tú no los conoces.',
  'Your first finished game will show here.': 'Aquí aparecerá vuestra primera partida terminada.',
  'Your investigation': 'Tu investigación',
  'Your name': 'Tu nombre',
  'Your role': 'Tu rol',
  'Your seat': 'Tu asiento',
  'Your seat and role are safe.': 'Tu asiento y tu rol están a salvo.',
  'Your seat is open somewhere else': 'Tu asiento está abierto en otro sitio',
  'Your secret role': 'Tu rol secreto',
  'Your side lost.': 'Tu bando ha perdido.',
  'Your side won.': 'Tu bando ha ganado.',
  'Your turn': 'Tu turno',
  'You’re in. {name} will start the game when everyone is here.':
    'Estás dentro. {name} empezará la partida cuando estén todos.',
  'nobody': 'nadie',
  '{a} and {b}': '{a} y {b}',
  '{a} chose you to run for President next.': '{a} te eligió como próximo candidato a Presidente.',
  '{a} chose {b} to run for President next.':
    '{a} eligió a {b} como próximo candidato a Presidente.',
  '{a} executed you.': '{a} te ejecutó.',
  '{a} executed {b}.': '{a} ejecutó a {b}.',
  '{a} investigated you.': '{a} te investigó.',
  '{a} investigated {b}.': '{a} investigó a {b}.',
  '{chancellor} is choosing a policy to enact': '{chancellor} está eligiendo qué ley aprobar',
  '{chancellor} wants to reject both policies.': '{chancellor} quiere rechazar las dos leyes.',
  '{chancellor} wants to veto': '{chancellor} quiere vetar',
  '{job}, away': '{job}, ausente',
  '{name} asked for a veto.': '{name} pidió un veto.',
  '{name} can start another game.': '{name} puede empezar otra partida.',
  '{name} is Hitler': '{name} es Hitler',
  '{name} is a Fascist': '{name} es fascista',
  '{name} is confirmed not Hitler.': 'Se confirma que {name} no es Hitler.',
  '{name} is out': '{name} queda fuera',
  '{name} looked at the next three policies.': '{name} miró las tres próximas leyes.',
  '{name} passed you these two. The one you leave is discarded in secret.':
    '{name} te pasó estas dos. La que dejes se descarta en secreto.',
  '{name} refused the veto, so you must enact one of these.':
    '{name} rechazó el veto, así que debes aprobar una de estas.',
  '{name} refused the veto.': '{name} rechazó el veto.',
  '{name} starts again from zero. Nobody else’s score changes. You can’t undo this.':
    '{name} empieza otra vez desde cero. La puntuación de los demás no cambia. No se puede deshacer.',
  '{name} unlocks a power: {power}.': '{name} desbloquea un poder: {power}.',
  '{name} wants to veto both policies': '{name} quiere vetar las dos leyes',
  '{name} was Hitler.': '{name} era Hitler.',
  '{name}, executed': '{name}, fuera de juego',
  '{n} Fascist': '{n} fascistas',
  '{n} Liberal': '{n} liberales',
  '{n} at the table': '{n} en la mesa',
  '{n} min': '{n} min',
  '{n} more to start': 'Faltan {n} para empezar',
  '{n} of {max}': '{n} de {max}',
  '{n} of {max} have voted. Votes are shown together.':
    'Han votado {n} de {max}. Los votos se muestran a la vez.',
  '{power}, veto unlocked': '{power}, veto desbloqueado',
  '{president} is choosing a Chancellor': '{president} está eligiendo Canciller',
  '{president} is choosing someone to execute': '{president} está eligiendo a quién ejecutar',
  '{president} is choosing someone to investigate': '{president} está eligiendo a quién investigar',
  '{president} is deciding on a veto': '{president} está decidiendo sobre un veto',
  '{president} is discarding a policy': '{president} está descartando una ley',
  '{president} is looking at the next three policies':
    '{president} está mirando las tres próximas leyes',
  '{president} is picking the next President': '{president} está eligiendo al próximo Presidente',
  '{president} is reading a party card': '{president} está leyendo una carta de partido',
  '{wins} of {games} won': '{wins} de {games} ganadas',
};
export default table;
