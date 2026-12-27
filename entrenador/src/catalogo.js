// Catálogo revisado. Cada ejercicio programable tiene ilustración propia (figuras.js) y ficha completa.
// eq: requisitos (un arreglo interno significa «cualquiera de estos»). carga: par | una | barra | maq | discos | bw
// exh: fase en la que se suelta el aire (ida = Inicio→Final, vuelta = Final→Inicio)
const MANC = 'Levanta las mancuernas desde el rack o el suelo con las rodillas flexionadas y la carga pegada al cuerpo. Al terminar, déjalas igual, sin soltarlas.';
const MANC_SUELO = 'Siéntate con una mancuerna sobre cada muslo y recuéstate acompañándolas con las rodillas. Para terminar, llévalas otra vez a los muslos y siéntate; no las dejes caer a los lados de la cabeza.';
const SOPORTE = 'Pon los soportes a una altura que te permita sacar la barra sin ponerte de puntillas. Carga discos iguales en ambos lados, coloca los topes y sube los seguros de la jaula.';
const PLACAS = 'Mete el pasador hasta el fondo en la placa elegida antes de sentarte.';
const X = [];
const e = (id, n, grupo, sub, pat, eq, carga, o, g) => X.push({ id, n, grupo, sub, pat, eq, carga, uni: 0, comp: 0, nivel: 1, pri: 5, art: [], mov: [], sec: [], exh: 'ida', ...o, guia: g });

// ---------- PECHO ----------
e('press_maquina', 'Press de pecho en máquina', 'pecho', 'pecho', 'press_h', ['maq_press_pecho'], 'maq', { comp: 1, pri: 1, art: ['hombro', 'codo'], sec: ['triceps', 'hombros'], acc: 'flexiones_elevadas' }, {
  prep: [PLACAS, 'Ajusta el asiento para que los agarres queden a la altura de la mitad del pecho.', 'Si la máquina tiene pedal o palanca de inicio, úsalo para traer los agarres sin girar el hombro.'],
  pos: 'Espalda y cabeza apoyadas en el respaldo, pies completos en el suelo al ancho de la cadera. Hombros abajo y atrás. Muñecas rectas, en línea con los antebrazos, y codos un poco por debajo de los hombros.',
  eje: ['Agarres junto al pecho, pecho abierto y codos flexionados.', 'Empuja los agarres hacia adelante sin despegar la espalda.', 'Brazos casi extendidos, sin bloquear el codo de golpe.', 'Deja volver los agarres despacio hasta sentir un estiramiento cómodo en el pecho.'],
  cue: ['Mantén la espalda apoyada.', 'Hombros lejos de las orejas.'],
  err: [['Los hombros se van hacia adelante al final.', 'Termina el empuje un poco antes y vuelve a juntar los omóplatos.'], ['Las placas golpean al volver.', 'Frena el regreso; si no puedes, baja una posición.'], ['La espalda baja se despega mucho.', 'Apoya mejor los pies y revisa la carga.']],
  bien: 'El agarre avanza parejo en ambos lados y la espalda no se mueve del respaldo.', sen: 'Trabajo en el pecho y algo en la parte trasera del brazo.' });
e('press_banca_mancuernas', 'Press de banca con mancuernas', 'pecho', 'pecho', 'press_h', ['mancuernas', ['banco_plano', 'banco_ajustable']], 'par', { comp: 1, pri: 2, inc: 0, art: ['hombro', 'codo', 'muneca'], sec: ['triceps', 'hombros'], exh: 'vuelta', acc: 'press_maquina' }, {
  prep: ['Banco plano y estable.', MANC_SUELO], pos: 'Cabeza, espalda alta y glúteos apoyados; pies firmes en el suelo. Omóplatos juntos. Muñecas rectas y codos a una distancia media del cuerpo, ni pegados ni en cruz.',
  eje: ['Mancuernas arriba, sobre los hombros, brazos casi extendidos.', 'Baja las mancuernas hacia los lados del pecho con control.', 'Antebrazos verticales, codos apenas por debajo del banco o hasta donde sea cómodo.', 'Empuja hacia arriba y un poco hacia adentro, sin chocarlas.'],
  cue: ['Antebrazos verticales.', 'Omóplatos juntos contra el banco.'],
  err: [['Las muñecas se doblan hacia atrás.', 'Pon el mango sobre la base de la palma y aprieta.'], ['Los codos quedan en cruz con el cuerpo.', 'Acércalos un poco hacia las costillas.'], ['Una mancuerna sube antes que la otra.', 'Baja la carga y sube las dos al mismo ritmo.']],
  bien: 'Las dos mancuernas suben y bajan por el mismo camino, sin tambalearse.', sen: 'Estiramiento suave en el pecho abajo y esfuerzo al subir.' });
e('press_banca_barra', 'Press de banca con barra', 'pecho', 'pecho', 'press_h', ['barra', 'jaula', ['banco_plano', 'banco_ajustable']], 'barra', { comp: 1, pri: 3, nivel: 2, inc: 0, art: ['hombro', 'codo', 'muneca'], sec: ['triceps', 'hombros'], exh: 'vuelta', acc: 'press_maquina' }, {
  prep: [SOPORTE, 'Entrena dentro de la jaula con los seguros a la altura del pecho o con alguien que te asista.', 'Los ojos deben quedar debajo de la barra al acostarte.'],
  pos: 'Agarre un poco más ancho que los hombros, pulgar rodeando la barra. Omóplatos juntos, glúteos en el banco y pies firmes. Muñecas rectas sobre los codos.',
  eje: ['Barra arriba, sobre los hombros, brazos extendidos.', 'Baja la barra hacia la parte media-baja del pecho.', 'La barra roza el pecho o queda cerca, sin rebotar.', 'Empuja hacia arriba y ligeramente hacia la cabeza.'],
  cue: ['Baja hacia la mitad del pecho, no hacia el cuello.', 'Pies firmes, glúteos en el banco.'],
  err: [['La barra rebota en el pecho.', 'Haz una pausa mínima abajo; si no puedes, quita peso.'], ['Los glúteos se levantan.', 'Baja la carga y empuja el suelo con los pies sin despegarte.'], ['Agarre sin el pulgar.', 'Rodea la barra con el pulgar siempre.']],
  bien: 'La barra baja derecha y sube pareja, sin detenerse a la mitad.', sen: 'Pecho y tríceps; sin pinchazo en el hombro.' });
e('press_inclinado_mancuernas', 'Press inclinado con mancuernas', 'pecho', 'pecho', 'press_inc', ['mancuernas', 'banco_ajustable'], 'par', { comp: 1, pri: 3, inc: 30, art: ['hombro', 'codo', 'muneca'], sec: ['hombros', 'triceps'], exh: 'vuelta', acc: 'flexiones_elevadas' }, {
  prep: ['Respaldo del banco a unos 30°; si tu banco usa posiciones, elige la más cercana y anótala.', MANC_SUELO], pos: 'Espalda y cabeza apoyadas, glúteos al fondo del asiento, pies firmes. Hombros abajo y atrás, muñecas rectas.',
  eje: ['Mancuernas arriba, sobre la parte alta del pecho.', 'Baja a los lados de la parte alta del pecho.', 'Antebrazos verticales y codos algo por debajo de los hombros.', 'Empuja hacia arriba sin arquear la espalda.'],
  cue: ['Respaldo cerca de 30°.', 'Codos a media distancia del cuerpo.'],
  err: [['El respaldo está muy vertical y todo lo siente el hombro.', 'Baja el respaldo una posición.'], ['La espalda baja se arquea mucho.', 'Apoya los pies y reduce la carga.']],
  bien: 'Los antebrazos siguen verticales durante toda la serie.', sen: 'Parte alta del pecho y frente del hombro.' });
e('press_inclinado_barra', 'Press inclinado con barra', 'pecho', 'pecho', 'press_inc', ['barra', 'jaula', 'banco_ajustable'], 'barra', { comp: 1, pri: 5, nivel: 2, inc: 30, art: ['hombro', 'codo', 'muneca'], sec: ['hombros', 'triceps'], exh: 'vuelta', acc: 'press_inclinado_mancuernas' }, {
  prep: [SOPORTE, 'Respaldo cerca de 30°, centrado bajo la barra.'], pos: 'Agarre algo más ancho que los hombros, omóplatos juntos, glúteos al fondo del asiento y pies firmes.',
  eje: ['Barra arriba, sobre la parte alta del pecho.', 'Baja la barra hacia la parte alta del pecho.', 'La barra queda cerca de las clavículas, sin apoyarse en el cuello.', 'Empuja hacia arriba hasta extender los brazos.'],
  cue: ['Baja hacia la parte alta del pecho.', 'Muñecas sobre los codos.'],
  err: [['La barra baja hacia el cuello.', 'Apunta un poco más abajo, a la parte alta del pecho.'], ['Los hombros se despegan del banco.', 'Junta los omóplatos antes de sacar la barra.']],
  bien: 'La barra sube derecha y termina sobre los hombros.', sen: 'Parte alta del pecho.' });
e('press_suelo_mancuernas', 'Press en el suelo con mancuernas', 'pecho', 'pecho', 'press_h', ['mancuernas'], 'par', { comp: 1, pri: 4, art: ['codo', 'muneca'], mov: ['suelo'], sec: ['triceps'], exh: 'vuelta', acc: 'flexiones_rodillas' }, {
  prep: ['Despeja el suelo y usa una superficie firme.', MANC_SUELO], pos: 'Boca arriba, rodillas flexionadas y pies apoyados al ancho de la cadera. Omóplatos juntos, muñecas rectas y codos a media distancia del cuerpo.',
  eje: ['Mancuernas arriba, sobre los hombros.', 'Baja hasta que la parte trasera de los brazos toque suavemente el suelo.', 'Brazos apoyados, antebrazos verticales.', 'Empuja hacia arriba sin impulsarte con el suelo.'],
  cue: ['Toca el suelo suave, sin golpear.', 'Antebrazos verticales.'],
  err: [['Los codos golpean el suelo.', 'Baja más lento; si no controlas, usa menos peso.'], ['Las mancuernas se van hacia la cara.', 'Mantenlas alineadas con el pecho.']],
  bien: 'Los dos codos tocan el suelo al mismo tiempo y sin ruido.', sen: 'Pecho y tríceps, con poco estiramiento en el hombro.' });
e('aperturas_banco', 'Aperturas en banco', 'pecho', 'pecho', 'apertura', ['mancuernas', ['banco_plano', 'banco_ajustable']], 'par', { pri: 4, inc: 0, art: ['hombro', 'codo'], sec: ['hombros'], exh: 'vuelta', acc: 'aperturas_suelo' }, {
  prep: ['Elige una carga mucho menor que la del press.', MANC_SUELO], pos: 'Espalda y cabeza apoyadas, pies firmes. Codos con una flexión pequeña que no cambia. Palmas enfrentadas.',
  eje: ['Mancuernas juntas sobre el pecho, codos apenas flexionados.', 'Abre los brazos en arco hacia los lados.', 'Brazos abiertos a la altura del pecho, hasta un estiramiento cómodo.', 'Cierra los brazos en el mismo arco, como si abrazaras un barril.'],
  cue: ['El codo mantiene el mismo ángulo.', 'Abre solo hasta donde sea cómodo.'],
  err: [['Los codos se doblan y se vuelve un press.', 'Baja la carga y fija el ángulo del codo.'], ['Bajas más de lo que controlas.', 'Detente cuando los brazos estén a la altura del pecho.']],
  bien: 'El ángulo del codo es igual al inicio y al final.', sen: 'Estiramiento amplio en el pecho, sin dolor al frente del hombro.' });
e('aperturas_suelo', 'Aperturas en el suelo', 'pecho', 'pecho', 'apertura', ['mancuernas'], 'par', { pri: 5, art: ['hombro', 'codo'], mov: ['suelo'], sec: ['hombros'], exh: 'vuelta', acc: 'flexiones_rodillas' }, {
  prep: ['Usa mancuernas ligeras: el brazo largo multiplica el esfuerzo.', MANC_SUELO], pos: 'Boca arriba, rodillas flexionadas, espalda apoyada. Palmas enfrentadas y codos con una flexión pequeña y fija.',
  eje: ['Mancuernas juntas sobre el pecho.', 'Abre los brazos en arco hacia los lados.', 'La parte trasera de los brazos toca suavemente el suelo.', 'Cierra en el mismo arco hasta juntar las mancuernas sin chocarlas.'],
  cue: ['Codo con el mismo ángulo.', 'El suelo marca el límite.'],
  err: [['Los brazos caen al suelo.', 'Cuenta dos segundos al bajar.'], ['Los codos se doblan al subir.', 'Usa menos peso y piensa en abrazar.']],
  bien: 'Los brazos tocan el suelo sin golpe y al mismo tiempo.', sen: 'Trabajo en el centro del pecho al cerrar.' });
e('flexiones', 'Flexiones de brazos', 'pecho', 'pecho', 'flexion', ['peso_corporal'], 'bw', { comp: 1, pri: 6, art: ['hombro', 'muneca', 'codo'], mov: ['apoyo_manos'], sec: ['triceps', 'hombros', 'abdomen'], exh: 'vuelta', acc: 'flexiones_rodillas', dif: 'fondos' }, {
  prep: ['Superficie firme que no resbale.'], pos: 'Manos un poco más abiertas que los hombros, dedos hacia adelante. Cuerpo recto de la cabeza a los talones, abdomen y glúteos firmes, mirada al suelo.',
  eje: ['Brazos extendidos, cuerpo en línea recta.', 'Baja el cuerpo completo flexionando los codos, en diagonal hacia atrás.', 'Pecho cerca del suelo sin perder la línea.', 'Empuja el suelo hasta extender los brazos.'],
  cue: ['Cuerpo recto como una tabla.', 'Codos en diagonal, no en cruz.'],
  err: [['La cadera se hunde.', 'Aprieta glúteos y abdomen; si no aguanta, apoya las rodillas.'], ['La cabeza baja antes que el pecho.', 'Mira un punto del suelo delante de las manos.']],
  bien: 'Pecho y cadera suben al mismo tiempo.', sen: 'Pecho, tríceps y abdomen firme.' });
e('flexiones_rodillas', 'Flexiones con rodillas apoyadas', 'pecho', 'pecho', 'flexion', ['peso_corporal'], 'bw', { comp: 1, pri: 8, art: ['muneca', 'hombro'], mov: ['apoyo_manos'], sec: ['triceps'], exh: 'vuelta', acc: 'flexiones_elevadas', dif: 'flexiones' }, {
  prep: ['Pon algo blando bajo las rodillas si te molestan.'], pos: 'Rodillas apoyadas, manos algo más abiertas que los hombros. Línea recta de la cabeza a las rodillas, abdomen firme.',
  eje: ['Brazos extendidos, cadera alineada.', 'Baja el pecho hacia el suelo.', 'Pecho cerca del suelo, codos en diagonal.', 'Empuja hasta extender los brazos.'],
  cue: ['Cadera alineada con los hombros.', 'Baja el pecho, no la cabeza.'],
  err: [['La cadera queda atrás.', 'Llévala hacia adelante hasta formar una línea.'], ['Los hombros suben a las orejas.', 'Empuja el suelo y aleja los hombros.']],
  bien: 'El tronco se mueve como una sola pieza.', sen: 'Pecho y tríceps.' });
e('flexiones_elevadas', 'Flexiones con manos en el banco', 'pecho', 'pecho', 'flexion', [['banco_plano', 'banco_ajustable']], 'bw', { comp: 1, pri: 7, inc: 0, art: ['muneca', 'hombro'], mov: ['apoyo_manos'], sec: ['triceps'], exh: 'vuelta', dif: 'flexiones_rodillas' }, {
  prep: ['Banco estable, pegado a una pared si puede moverse.'], pos: 'Manos en el borde del banco, algo más abiertas que los hombros. Cuerpo recto y pies al ancho de la cadera.',
  eje: ['Brazos extendidos, cuerpo inclinado y recto.', 'Baja el pecho hacia el borde del banco.', 'Pecho cerca del banco, codos en diagonal.', 'Empuja hasta extender los brazos.'],
  cue: ['Cuerpo recto.', 'Pecho hacia el borde del banco.'],
  err: [['El banco se mueve.', 'Apóyalo contra una pared antes de seguir.'], ['La cadera sube.', 'Aprieta glúteos y alarga la línea.']],
  bien: 'El pecho llega al mismo punto en cada repetición.', sen: 'Pecho y tríceps con esfuerzo moderado.' });
e('pec_deck', 'Contractora de pecho', 'pecho', 'pecho', 'apertura', ['pec_deck'], 'maq', { pri: 3, art: ['hombro'], sec: [], acc: 'aperturas_suelo' }, {
  prep: [PLACAS, 'Asiento a una altura que deje los codos a la altura del pecho o apenas por debajo.', 'Regula el tope trasero para empezar sin estirar de más.'], pos: 'Espalda y cabeza apoyadas, pies firmes. Antebrazos o manos en las almohadillas, hombros abajo.',
  eje: ['Brazos abiertos, estiramiento cómodo.', 'Cierra los brazos hacia el centro.', 'Las almohadillas casi se tocan frente al pecho.', 'Abre despacio hasta el inicio.'],
  cue: ['Empuja con los codos, no con las manos.', 'Espalda apoyada.'],
  err: [['Los brazos abren demasiado atrás.', 'Ajusta el tope una posición adelante.'], ['Te despegas del respaldo.', 'Baja una posición de carga.']],
  bien: 'Ambos brazos llegan al centro al mismo tiempo.', sen: 'Contracción en el centro del pecho.' });
e('cruce_polea', 'Cruce de poleas', 'pecho', 'pecho', 'apertura', ['polea_doble'], 'maq', { pri: 5, nivel: 2, art: ['hombro'], sec: ['hombros'], acc: 'pec_deck' }, {
  prep: ['Coloca ambas poleas altas y la misma carga en cada torre.', 'Toma un agarre, luego el otro, y da un paso al frente.'], pos: 'Un pie algo adelante, tronco firme con inclinación leve. Codos con flexión pequeña y fija, hombros abajo.',
  eje: ['Brazos abiertos, manos algo por encima de los hombros.', 'Lleva las manos hacia abajo y al centro en arco.', 'Manos juntas delante de la cadera.', 'Deja que los brazos se abran despacio.'],
  cue: ['Codos con el mismo ángulo.', 'Tronco quieto.'],
  err: [['Te balanceas para cerrar.', 'Separa más los pies y baja la carga.'], ['Los codos se doblan.', 'Piensa en abrazar un barril.']],
  bien: 'Las manos se encuentran siempre en el mismo punto.', sen: 'Parte baja y centro del pecho.' });
e('fondos', 'Fondos en paralelas', 'pecho', 'pecho', 'fondo', ['paralelas'], 'bw', { comp: 1, pri: 7, nivel: 3, art: ['hombro', 'codo', 'muneca'], mov: ['apoyo_manos'], sec: ['triceps', 'hombros'], exh: 'vuelta', acc: 'flexiones' }, {
  prep: ['Sube con un apoyo, no saltando.'], pos: 'Brazos extendidos, hombros lejos de las orejas, tronco con una inclinación leve al frente y piernas recogidas.',
  eje: ['Cuerpo arriba, brazos extendidos.', 'Baja flexionando los codos hacia atrás.', 'Hombros a la altura de los codos o antes, si es lo cómodo.', 'Empuja hacia abajo las barras hasta extender.'],
  cue: ['Hombros lejos de las orejas.', 'No bajes más allá de lo cómodo.'],
  err: [['Bajas demasiado y molesta el hombro.', 'Reduce el recorrido.'], ['Te balanceas.', 'Haz una pausa arriba entre repeticiones.']],
  bien: 'Bajas sin caer y sin encoger los hombros.', sen: 'Pecho bajo y tríceps.' });
// ---------- ESPALDA ----------
e('jalon', 'Jalón al pecho', 'espalda', 'espalda', 'traccion_v', ['maq_jalon'], 'maq', { comp: 1, pri: 1, art: ['hombro', 'codo'], sec: ['biceps'], acc: 'remo_una_mano_libre', dif: 'dominadas' }, {
  prep: [PLACAS, 'Ajusta los rodillos para que sujeten los muslos sin apretar.', 'Toma la barra de pie y siéntate con ella; al terminar, levántate acompañándola.'], pos: 'Agarre algo más ancho que los hombros. Pies firmes, pecho alto e inclinación muy leve hacia atrás. Mirada al frente.',
  eje: ['Brazos arriba, casi extendidos, hombros sin encoger.', 'Lleva los codos hacia abajo y tira la barra hacia la parte alta del pecho.', 'Barra cerca de las clavículas, pecho alto.', 'Deja subir la barra despacio hasta extender los brazos.'],
  cue: ['Lleva los codos hacia las costillas.', 'Pecho alto, tronco quieto.'],
  err: [['Balanceas el tronco para mover la carga.', 'Detente, recupera la postura y baja una posición.'], ['La barra baja detrás de la cabeza.', 'Llévala siempre por delante.'], ['Los hombros suben a las orejas.', 'Baja los hombros antes de tirar.']],
  bien: 'La barra llega al mismo punto y el tronco casi no se mueve.', sen: 'Costados de la espalda, debajo de las axilas.' });
e('jalon_neutro', 'Jalón con agarre cerrado', 'espalda', 'espalda', 'traccion_v', ['maq_jalon', 'accesorio_neutro'], 'maq', { comp: 1, pri: 4, art: ['hombro', 'codo'], sec: ['biceps'], acc: 'jalon' }, {
  prep: [PLACAS, 'Engancha el agarre cerrado y revisa que el mosquetón cierre.', 'Ajusta los rodillos sobre los muslos.'], pos: 'Palmas enfrentadas, pecho alto, pies firmes e inclinación leve hacia atrás.',
  eje: ['Brazos arriba, casi extendidos.', 'Tira del agarre hacia la parte alta del pecho con los codos pegados.', 'Manos cerca del pecho, codos abajo.', 'Deja subir el agarre despacio.'],
  cue: ['Codos cerca del cuerpo.', 'No te eches hacia atrás.'],
  err: [['Te recuestas para terminar.', 'Baja la carga y mantén el tronco fijo.'], ['Solo doblas los brazos.', 'Empieza el tirón bajando los hombros.']],
  bien: 'El agarre toca el mismo punto del pecho cada vez.', sen: 'Espalda ancha y bíceps.' });
e('remo_una_mano', 'Remo a una mano en banco', 'espalda', 'espalda', 'remo', ['mancuernas', ['banco_plano', 'banco_ajustable']], 'una', { uni: 1, comp: 1, pri: 2, inc: 0, art: ['codo'], sec: ['biceps'], acc: 'remo_maquina' }, {
  prep: [MANC, 'Banco plano y estable.'], pos: 'Una rodilla y la mano del mismo lado sobre el banco. El otro pie, firme en el suelo. Espalda larga, casi paralela al suelo, cuello en línea.',
  eje: ['Brazo colgando, mancuerna bajo el hombro.', 'Lleva el codo hacia atrás, en dirección a la cadera.', 'Mancuerna junto a la cadera, tronco sin girar.', 'Baja despacio hasta extender el brazo.'],
  cue: ['Codo hacia la cadera.', 'Tronco quieto, sin girar.'],
  err: [['El tronco gira para subir la mancuerna.', 'Baja la carga y piensa en dejar el pecho mirando al suelo.'], ['El hombro sube a la oreja.', 'Aleja el hombro antes de tirar.']],
  bien: 'Podrías llevar un vaso en la espalda sin derramarlo.', sen: 'Costado y centro de la espalda.' });
e('remo_una_mano_libre', 'Remo a una mano con apoyo en el muslo', 'espalda', 'espalda', 'remo', ['mancuernas'], 'una', { uni: 1, comp: 1, pri: 4, art: ['lumbar', 'codo'], mov: ['bisagra'], sec: ['biceps'], acc: 'jalon' }, {
  prep: [MANC], pos: 'Un pie adelante, el otro atrás. Inclina el tronco desde la cadera y apoya la mano libre sobre el muslo delantero. Espalda larga, cuello en línea.',
  eje: ['Brazo colgando, mancuerna bajo el hombro.', 'Lleva el codo hacia atrás, hacia la cadera.', 'Mancuerna junto a la cadera.', 'Baja con control hasta extender el brazo.'],
  cue: ['Apoya la mano libre en el muslo.', 'Codo hacia la cadera.'],
  err: [['La espalda se redondea.', 'Sube un poco el tronco y saca la cadera hacia atrás.'], ['Te levantas en cada repetición.', 'Fija la inclinación; si no puedes, usa menos peso.']],
  bien: 'La inclinación del tronco es igual en la primera y en la última.', sen: 'Costado de la espalda; la espalda baja solo sostiene.' });
e('remo_inclinado_mancuernas', 'Remo inclinado con dos mancuernas', 'espalda', 'espalda', 'remo2', ['mancuernas'], 'par', { comp: 1, pri: 5, nivel: 2, art: ['lumbar', 'codo'], mov: ['bisagra'], sec: ['biceps', 'isquios'], acc: 'remo_una_mano_libre' }, {
  prep: [MANC], pos: 'Pies al ancho de la cadera, rodillas algo flexionadas. Cadera atrás, tronco inclinado con la espalda larga y el abdomen firme. Mirada al suelo, un metro adelante.',
  eje: ['Brazos colgando bajo los hombros.', 'Lleva los codos hacia atrás, cerca del cuerpo.', 'Mancuernas junto a las costillas bajas.', 'Baja despacio hasta extender los brazos.'],
  cue: ['Cadera atrás, espalda larga.', 'El tronco no sube ni baja.'],
  err: [['Usas impulso con la espalda baja.', 'Descansa y baja la carga.'], ['La espalda se redondea.', 'Flexiona un poco más las rodillas y saca pecho.']],
  bien: 'Solo se mueven los brazos.', sen: 'Centro de la espalda, entre los omóplatos.' });
e('remo_barra', 'Remo con barra', 'espalda', 'espalda', 'remo2', ['barra'], 'barra', { comp: 1, pri: 5, nivel: 2, art: ['lumbar', 'codo', 'muneca'], mov: ['bisagra'], sec: ['biceps', 'isquios'], acc: 'remo_maquina' }, {
  prep: ['Carga discos iguales y pon los topes.', 'Levanta la barra con las piernas, espalda larga y barra pegada al cuerpo. Déjala igual.'], pos: 'Agarre algo más ancho que las rodillas. Cadera atrás, tronco inclinado, rodillas algo flexionadas y abdomen firme.',
  eje: ['Barra colgando, cerca de las espinillas.', 'Tira de la barra hacia el ombligo.', 'Barra cerca del abdomen, codos atrás.', 'Baja despacio hasta extender los brazos.'],
  cue: ['Barra hacia el ombligo.', 'Tronco fijo.'],
  err: [['Te levantas para completar.', 'Quita peso y fija la inclinación.'], ['La espalda se redondea.', 'Termina la serie y vuelve a colocarte.']],
  bien: 'La barra toca el mismo punto sin tirones.', sen: 'Centro de la espalda.' });
e('remo_polea', 'Remo sentado en polea', 'espalda', 'espalda', 'remo', ['remo_polea_baja'], 'maq', { comp: 1, pri: 2, art: ['lumbar', 'codo'], sec: ['biceps'], acc: 'remo_maquina' }, {
  prep: [PLACAS, 'Apoya los pies y toma el agarre con las rodillas flexionadas; luego deslízate hacia atrás.'], pos: 'Tronco vertical, rodillas algo flexionadas, pecho alto, hombros abajo.',
  eje: ['Brazos extendidos al frente, espalda larga.', 'Tira del agarre hacia el abdomen llevando los codos atrás.', 'Agarre junto al abdomen, omóplatos juntos.', 'Deja ir el agarre despacio, sin que te arrastre.'],
  cue: ['Tronco vertical.', 'Codos cerca del cuerpo.'],
  err: [['Te inclinas mucho adelante y atrás.', 'Baja una posición y fija el tronco.'], ['Los hombros se encogen.', 'Bájalos antes de tirar.']],
  bien: 'El tronco permanece vertical toda la serie.', sen: 'Centro de la espalda.' });
e('remo_maquina', 'Remo en máquina con apoyo de pecho', 'espalda', 'espalda', 'remo', ['remo_maq'], 'maq', { comp: 1, pri: 3, art: ['codo'], sec: ['biceps'] }, {
  prep: [PLACAS, 'Ajusta el asiento para que los agarres queden a la altura de las costillas.', 'Regula el apoyo de pecho para alcanzar los agarres con los brazos extendidos.'], pos: 'Pecho apoyado sin empujar, pies firmes, cuello largo.',
  eje: ['Brazos extendidos al frente.', 'Lleva los codos hacia atrás.', 'Agarres junto a las costillas, omóplatos juntos.', 'Extiende los brazos despacio.'],
  cue: ['Pecho en contacto con el apoyo.', 'Codos hacia atrás.'],
  err: [['El pecho se despega.', 'Baja una posición.'], ['El regreso es de golpe.', 'Cuenta dos segundos al volver.']],
  bien: 'El pecho sigue apoyado en cada repetición.', sen: 'Entre los omóplatos y los costados.' });
e('dominadas', 'Dominadas', 'espalda', 'espalda', 'traccion_v', ['barra_dominadas'], 'bw', { comp: 1, pri: 6, nivel: 3, art: ['hombro', 'codo'], mov: ['colgarse'], sec: ['biceps'], acc: 'jalon' }, {
  prep: ['Sube con un apoyo y comprueba que la barra no se mueva.'], pos: 'Agarre algo más ancho que los hombros, abdomen firme, piernas juntas o cruzadas atrás.',
  eje: ['Colgado con los brazos extendidos y hombros activos.', 'Lleva los codos hacia abajo y sube el pecho.', 'Barbilla por encima de la barra.', 'Baja despacio hasta extender los brazos.'],
  cue: ['Codos hacia abajo.', 'Sin balanceo.'],
  err: [['Te impulsas con las piernas.', 'Detente y espera a quedar quieto.'], ['Bajas en caída.', 'Controla dos segundos la bajada.']],
  bien: 'Subes sin balanceo y bajas con control.', sen: 'Costados de la espalda y bíceps.' });
e('pullover_suelo', 'Pullover en el suelo', 'espalda', 'espalda', 'pullover', ['mancuernas'], 'una', { pri: 6, art: ['hombro'], mov: ['suelo'], sec: ['pecho', 'triceps'], exh: 'vuelta', acc: 'jalon' }, {
  prep: ['Revisa que los discos de la mancuerna estén firmes.', 'Tómala con ambas manos por un extremo antes de acostarte y pásala al pecho.'], pos: 'Boca arriba, rodillas flexionadas, espalda baja en contacto suave con el suelo. Codos algo flexionados y fijos.',
  eje: ['Mancuerna sobre el pecho, sujeta con las dos manos.', 'Llévala en arco por encima de la cabeza.', 'Brazos cerca del suelo, sin arquear la espalda.', 'Regresa por el mismo arco hasta el pecho.'],
  cue: ['Codos con el mismo ángulo.', 'Costillas abajo.'],
  err: [['La espalda baja se arquea.', 'Acorta el recorrido.'], ['Los codos se doblan.', 'Usa menos peso.']],
  bien: 'La espalda no se despega al bajar la mancuerna.', sen: 'Costados de la espalda y algo de pecho.' });
e('jalon_brazos_rectos', 'Jalón con brazos rectos', 'espalda', 'espalda', 'pullover', ['polea'], 'maq', { pri: 5, art: ['hombro'], sec: ['triceps'], acc: 'pullover_suelo' }, {
  prep: [PLACAS, 'Polea en la posición alta con barra o cuerda.'], pos: 'De pie, un paso atrás, inclinación leve del tronco. Codos casi rectos, abdomen firme.',
  eje: ['Brazos al frente y arriba.', 'Baja la barra en arco hacia los muslos.', 'Manos junto a los muslos, hombros abajo.', 'Deja subir los brazos despacio.'],
  cue: ['Brazos rectos.', 'El tronco no acompaña.'],
  err: [['Doblas los codos.', 'Baja la carga y mantenlos fijos.'], ['Te balanceas.', 'Da un paso atrás y aprieta el abdomen.']],
  bien: 'La barra dibuja siempre el mismo arco.', sen: 'Costados de la espalda.' });
e('encogimientos', 'Encogimientos de hombros', 'espalda', 'espalda', 'trapecio', ['mancuernas'], 'par', { pri: 8, art: ['cuello'], sec: ['hombros'] }, {
  prep: [MANC], pos: 'De pie, pies al ancho de la cadera, brazos a los lados y cuello largo.',
  eje: ['Hombros relajados, brazos a los lados.', 'Sube los hombros derecho hacia las orejas.', 'Hombros arriba, un segundo.', 'Baja despacio.'],
  cue: ['Sube y baja recto, sin girar.', 'Brazos relajados.'],
  err: [['Haces círculos con los hombros.', 'Solo arriba y abajo.'], ['Doblas los codos.', 'Relaja los brazos.']],
  bien: 'Los hombros suben parejo.', sen: 'Parte alta de la espalda, junto al cuello.' });
// ---------- PIERNAS ----------
e('sentadilla_copa', 'Sentadilla copa', 'piernas', 'cuadriceps', 'sentadilla', ['mancuernas'], 'una', { comp: 1, pri: 3, art: ['rodilla', 'cadera'], mov: ['sentadilla'], sec: ['gluteos'], exh: 'vuelta', acc: 'sentadilla_cuerpo', dif: 'sentadilla_barra' }, {
  prep: [MANC, 'Sujeta la mancuerna en vertical por el extremo superior, pegada al pecho.'], pos: 'Pies cerca del ancho de los hombros, puntas algo hacia afuera, según tu comodidad. Peso repartido en todo el pie, pecho alto y codos hacia abajo.',
  eje: ['De pie, mancuerna pegada al pecho.', 'Baja llevando la cadera atrás y abajo, rodillas en la dirección de los pies.', 'Muslos cerca de la horizontal o hasta donde controles, talones apoyados.', 'Empuja el suelo y sube cadera y pecho a la vez.'],
  cue: ['Talones en el suelo.', 'Rodillas en la dirección de los pies.'],
  err: [['Los talones se levantan.', 'Abre un poco los pies o baja menos.'], ['Las rodillas se van hacia adentro.', 'Empújalas hacia afuera, sobre los pies.'], ['El tronco se dobla.', 'Pega la mancuerna al pecho y sube la mirada.']],
  bien: 'Bajas a la misma profundidad con los talones pegados.', sen: 'Frente de los muslos y glúteos.' });
e('sentadilla_barra', 'Sentadilla con barra', 'piernas', 'cuadriceps', 'sentadilla', ['barra', 'jaula'], 'barra', { comp: 1, pri: 2, nivel: 2, art: ['rodilla', 'cadera', 'lumbar'], mov: ['sentadilla'], sec: ['gluteos', 'isquios'], exh: 'vuelta', acc: 'sentadilla_copa' }, {
  prep: [SOPORTE, 'Coloca los seguros un poco por debajo de tu punto más bajo.'], pos: 'Barra sobre la parte alta de la espalda, no sobre el cuello. Manos firmes, pecho alto. Pies cerca del ancho de los hombros, puntas algo hacia afuera.',
  eje: ['De pie, barra estable, abdomen firme.', 'Baja con cadera y rodillas a la vez.', 'Muslos cerca de la horizontal o hasta donde mantengas la espalda firme.', 'Empuja el suelo y sube sin que la cadera se adelante al pecho.'],
  cue: ['Peso en todo el pie.', 'Pecho y cadera suben juntos.'],
  err: [['La cadera sube antes que el pecho.', 'Baja la carga y empuja con todo el pie.'], ['La espalda baja se redondea abajo.', 'Reduce un poco la profundidad.'], ['Las rodillas se cierran.', 'Llévalas en la dirección de los pies.']],
  bien: 'La barra sube y baja sobre la mitad del pie.', sen: 'Muslos y glúteos; espalda firme sin dolor.' });
e('sentadilla_smith', 'Sentadilla en máquina Smith', 'piernas', 'cuadriceps', 'sentadilla', ['smith'], 'discos', { comp: 1, pri: 4, art: ['rodilla', 'cadera'], mov: ['sentadilla'], sec: ['gluteos'], exh: 'vuelta', acc: 'sentadilla_copa' }, {
  prep: ['Ajusta los topes de seguridad por debajo de tu punto más bajo.', 'Carga discos iguales. Practica primero girar la barra para enganchar y desenganchar.'], pos: 'Barra sobre la parte alta de la espalda. Pies un poco por delante de la barra, cerca del ancho de los hombros.',
  eje: ['De pie, barra desenganchada.', 'Baja flexionando rodillas y cadera.', 'Muslos cerca de la horizontal, espalda larga.', 'Empuja el suelo hasta extender las piernas.'],
  cue: ['Pies un poco adelante.', 'Talones en el suelo.'],
  err: [['Los pies quedan muy atrás y suben los talones.', 'Da un paso corto adelante.'], ['Bloqueas las rodillas de golpe.', 'Termina suave arriba.']],
  bien: 'Los talones no se despegan en ningún momento.', sen: 'Frente del muslo y glúteos.' });
e('sentadilla_cuerpo', 'Sentadilla con peso corporal', 'piernas', 'cuadriceps', 'sentadilla', ['peso_corporal'], 'bw', { comp: 1, pri: 9, art: ['rodilla'], mov: ['sentadilla'], sec: ['gluteos'], exh: 'vuelta', dif: 'sentadilla_copa' }, {
  prep: ['Si lo necesitas, pon una silla o un banco detrás como referencia.'], pos: 'Pies cerca del ancho de los hombros, puntas algo hacia afuera, brazos al frente como contrapeso.',
  eje: ['De pie, abdomen firme.', 'Lleva la cadera atrás y abajo, brazos al frente.', 'Muslos cerca de la horizontal, talones apoyados.', 'Empuja el suelo hasta quedar de pie.'],
  cue: ['Talones en el suelo.', 'Siéntate hacia atrás.'],
  err: [['Las rodillas se cierran.', 'Empújalas hacia afuera.'], ['Los talones se levantan.', 'Baja menos o abre un poco los pies.']],
  bien: 'Podrías detenerte abajo un segundo sin caerte.', sen: 'Muslos y glúteos.' });
e('prensa', 'Prensa de piernas', 'piernas', 'cuadriceps', 'prensa', ['prensa'], 'maq', { comp: 1, pri: 2, art: ['rodilla', 'cadera'], sec: ['gluteos'], exh: 'vuelta', acc: 'sentadilla_cuerpo' }, {
  prep: ['Ajusta el respaldo para que la cadera quede apoyada abajo.', 'Localiza los seguros antes de cargar y suéltalos solo con las piernas firmes.'], pos: 'Espalda y cadera pegadas al respaldo. Pies al ancho de la cadera en el centro de la plataforma, rodillas en la dirección de los pies.',
  eje: ['Piernas casi extendidas, sin bloquear las rodillas.', 'Baja la plataforma flexionando rodillas y cadera.', 'Rodillas cerca del pecho sin despegar la cadera.', 'Empuja con todo el pie hasta casi extender.'],
  cue: ['Cadera pegada al asiento.', 'No bloquees las rodillas.'],
  err: [['La cadera se despega abajo.', 'Baja menos.'], ['Bloqueas las rodillas arriba.', 'Detente un poco antes.'], ['Empujas con las puntas.', 'Reparte el peso en todo el pie.']],
  bien: 'La cadera no se mueve del asiento.', sen: 'Muslos y glúteos.' });
e('extension_rodilla', 'Extensión de rodilla', 'piernas', 'cuadriceps', 'extension', ['maq_extension'], 'maq', { pri: 1, art: ['rodilla'], acc: 'sentadilla_cuerpo' }, {
  prep: [PLACAS, 'Alinea la rodilla con el eje de giro de la máquina moviendo el respaldo.', 'El rodillo va sobre la parte baja de la espinilla, no sobre el pie.'], pos: 'Espalda y cadera apoyadas, manos en los agarres laterales. Pies al ancho de la cadera, puntas hacia arriba.',
  eje: ['Rodillas flexionadas, rodillo en la espinilla.', 'Extiende las rodillas subiendo el rodillo.', 'Piernas casi rectas, un segundo.', 'Baja despacio hasta el inicio.'],
  cue: ['Rodilla alineada con el eje.', 'Baja más lento de lo que subes.'],
  err: [['Subes de golpe.', 'Empieza suave y acelera poco.'], ['La cadera se levanta.', 'Sujétate de los agarres y baja una posición.']],
  bien: 'Puedes sostener un segundo arriba.', sen: 'Frente del muslo; sin dolor dentro de la rodilla.' });
e('curl_sentado', 'Flexión de rodilla sentado', 'piernas', 'isquios', 'curl_f', ['maq_curl'], 'maq', { pri: 1, conf: 'sentado', art: ['rodilla'], sec: ['pantorrillas'], acc: 'puente_gluteo' }, {
  prep: [PLACAS, 'Alinea la rodilla con el eje de giro.', 'Rodillo inferior detrás del tobillo y almohadilla sobre los muslos, cerca de la rodilla.'], pos: 'Espalda apoyada, muslos sujetos, manos en los agarres.',
  eje: ['Piernas casi extendidas.', 'Lleva los talones hacia abajo y atrás.', 'Rodillas flexionadas, talones bajo el asiento.', 'Deja subir las piernas despacio.'],
  cue: ['Talones hacia atrás.', 'Cadera quieta.'],
  err: [['Te despegas del respaldo.', 'Ajusta la almohadilla y baja la carga.'], ['El regreso es brusco.', 'Cuenta dos segundos.']],
  bien: 'La cadera no se mueve.', sen: 'Parte trasera del muslo.' });
e('curl_acostado', 'Flexión de rodilla acostado', 'piernas', 'isquios', 'curl_f', ['maq_curl'], 'maq', { pri: 1, conf: 'acostado', art: ['rodilla', 'lumbar'], sec: ['pantorrillas'], acc: 'puente_gluteo' }, {
  prep: [PLACAS, 'Rodillas justo fuera del borde del banco, alineadas con el eje.', 'Rodillo por encima del talón.'], pos: 'Boca abajo, cadera pegada al banco, manos en los agarres, cuello en línea.',
  eje: ['Piernas casi extendidas.', 'Lleva los talones hacia los glúteos.', 'Rodillas flexionadas, cadera pegada.', 'Baja despacio.'],
  cue: ['Cadera pegada al banco.', 'Talones a los glúteos.'],
  err: [['La cadera se levanta.', 'Baja una posición.'], ['Dejas caer la carga.', 'Frena toda la bajada.']],
  bien: 'La cadera sigue en contacto con el banco.', sen: 'Parte trasera del muslo.' });
e('curl_de_pie', 'Flexión de rodilla de pie', 'piernas', 'isquios', 'curl_f', ['maq_curl'], 'maq', { uni: 1, pri: 1, conf: 'de_pie', art: ['rodilla'], sec: ['pantorrillas'], acc: 'puente_gluteo' }, {
  prep: [PLACAS, 'Alinea la rodilla que trabaja con el eje y apoya el muslo en la almohadilla.', 'Rodillo por encima del talón.'], pos: 'De pie sobre una pierna, manos en los agarres, tronco alto y cadera de frente.',
  eje: ['Pierna que trabaja casi extendida.', 'Lleva el talón hacia el glúteo.', 'Rodilla flexionada, muslo quieto.', 'Baja despacio.'],
  cue: ['Muslo apoyado.', 'Cadera de frente.'],
  err: [['El muslo se va hacia adelante.', 'Presiona suave la almohadilla.'], ['Arqueas la espalda.', 'Aprieta el abdomen y baja la carga.']],
  bien: 'Solo se mueve la pierna, de la rodilla hacia abajo.', sen: 'Parte trasera del muslo.' });
e('rdl_mancuernas', 'Peso muerto rumano con mancuernas', 'piernas', 'isquios', 'bisagra', ['mancuernas'], 'par', { comp: 1, pri: 3, art: ['lumbar', 'cadera'], mov: ['bisagra'], sec: ['gluteos', 'espalda'], exh: 'vuelta', acc: 'puente_gluteo' }, {
  prep: [MANC], pos: 'Pies al ancho de la cadera, rodillas con flexión leve que no cambia. Espalda larga, hombros atrás, mancuernas junto a los muslos.',
  eje: ['De pie, mancuernas frente a los muslos.', 'Lleva la cadera hacia atrás y deja que las mancuernas bajen pegadas a las piernas.', 'Tronco inclinado, estiramiento atrás del muslo, espalda larga.', 'Empuja la cadera hacia adelante hasta quedar de pie.'],
  cue: ['Cadera atrás, no abajo.', 'Mancuernas pegadas a las piernas.'],
  err: [['La espalda se redondea.', 'Detén la bajada antes y saca pecho.'], ['Se vuelve una sentadilla.', 'Mantén las rodillas casi fijas y mueve la cadera.']],
  bien: 'La espalda conserva la misma forma toda la repetición.', sen: 'Estiramiento atrás del muslo; la espalda baja solo sostiene.' });
e('rdl_barra', 'Peso muerto rumano con barra', 'piernas', 'isquios', 'bisagra', ['barra'], 'barra', { comp: 1, pri: 4, nivel: 2, art: ['lumbar', 'cadera'], mov: ['bisagra'], sec: ['gluteos', 'espalda'], exh: 'vuelta', acc: 'rdl_mancuernas' }, {
  prep: ['Si hay jaula, saca la barra desde los soportes a la altura de los muslos.', 'Discos iguales y topes puestos.'], pos: 'Pies al ancho de la cadera, agarre justo fuera de las piernas, espalda larga y rodillas algo flexionadas.',
  eje: ['De pie, barra contra los muslos.', 'Lleva la cadera atrás y desliza la barra por las piernas.', 'Barra bajo las rodillas o hasta donde la espalda siga firme.', 'Empuja la cadera adelante hasta quedar de pie.'],
  cue: ['Barra pegada a las piernas.', 'Cadera atrás.'],
  err: [['La barra se aleja del cuerpo.', 'Llévala rozando los muslos.'], ['La espalda se redondea.', 'Baja menos y quita peso.']],
  bien: 'La barra baja en línea recta, pegada a ti.', sen: 'Parte trasera del muslo y glúteos.' });
e('zancada_atras', 'Zancada hacia atrás', 'piernas', 'cuadriceps', 'zancada', ['mancuernas'], 'par', { uni: 1, comp: 1, pri: 5, sinCarga: 1, art: ['rodilla', 'cadera', 'tobillo'], mov: ['sentadilla'], sec: ['gluteos'], exh: 'vuelta', acc: 'sentadilla_cuerpo' }, {
  prep: [MANC, 'Practica primero sin mancuernas.'], pos: 'De pie, pies al ancho de la cadera, tronco alto y mancuernas a los lados.',
  eje: ['De pie, peso en la pierna que se queda.', 'Da un paso atrás y baja la rodilla trasera.', 'Rodilla trasera cerca del suelo, pie delantero completo apoyado.', 'Empuja con la pierna delantera y vuelve a juntar los pies.'],
  cue: ['Empuja con el pie delantero.', 'Tronco alto.'],
  err: [['El talón delantero se levanta.', 'Da un paso más largo.'], ['Pierdes el equilibrio.', 'Separa los pies a lo ancho, como sobre rieles.']],
  bien: 'La rodilla trasera baja sin golpear el suelo.', sen: 'Muslo y glúteo de la pierna delantera.' });
e('bulgara', 'Sentadilla búlgara', 'piernas', 'cuadriceps', 'zancada', ['mancuernas', ['banco_plano', 'banco_ajustable']], 'par', { uni: 1, comp: 1, pri: 6, inc: 0, nivel: 2, sinCarga: 1, art: ['rodilla', 'cadera'], mov: ['sentadilla'], sec: ['gluteos'], exh: 'vuelta', acc: 'zancada_atras' }, {
  prep: ['Banco estable detrás de ti.', MANC], pos: 'Empeine trasero sobre el banco, pie delantero a un paso largo. Tronco con inclinación leve, cadera de frente.',
  eje: ['Pierna delantera casi extendida.', 'Baja flexionando la rodilla delantera.', 'Muslo delantero cerca de la horizontal, talón apoyado.', 'Empuja el suelo con el pie delantero.'],
  cue: ['Peso en el pie delantero.', 'Baja en vertical.'],
  err: [['Empujas con la pierna de atrás.', 'Úsala solo como apoyo.'], ['La rodilla se va hacia adentro.', 'Llévala en la dirección del pie.']],
  bien: 'El pie delantero no se mueve.', sen: 'Muslo y glúteo delanteros.' });
e('puente_gluteo', 'Puente de glúteo', 'piernas', 'gluteos', 'puente', ['mancuernas'], 'una', { pri: 6, sinCarga: 1, art: [], mov: ['suelo'], sec: ['isquios'], dif: 'hip_thrust' }, {
  prep: ['Si usas mancuerna, apóyala sobre la cadera y sujétala con las manos.'], pos: 'Boca arriba, rodillas flexionadas, pies al ancho de la cadera y cerca de los glúteos. Costillas abajo.',
  eje: ['Cadera en el suelo, pies firmes.', 'Empuja el suelo y sube la cadera.', 'Hombros, cadera y rodillas en línea, glúteos apretados.', 'Baja despacio.'],
  cue: ['Empuja con los talones.', 'Aprieta los glúteos arriba.'],
  err: [['Arqueas la espalda baja.', 'Sube un poco menos y baja las costillas.'], ['Solo lo sientes atrás del muslo.', 'Acerca los pies a los glúteos.']],
  bien: 'Puedes sostener un segundo arriba sin arquearte.', sen: 'Glúteos.' });
e('hip_thrust', 'Empuje de cadera con barra', 'piernas', 'gluteos', 'puente', ['barra', ['banco_plano', 'banco_ajustable']], 'barra', { comp: 1, pri: 4, inc: 0, nivel: 2, art: ['cadera', 'lumbar'], sec: ['isquios'], acc: 'puente_gluteo' }, {
  prep: ['Banco contra una pared para que no se mueva.', 'Pon una almohadilla o toalla gruesa entre la barra y la cadera. Rueda la barra sobre las piernas hasta la cadera.'], pos: 'Parte alta de la espalda en el borde del banco, pies firmes al ancho de la cadera, barbilla algo recogida.',
  eje: ['Cadera abajo, barra sobre el pliegue de la cadera.', 'Empuja el suelo y sube la cadera.', 'Tronco paralelo al suelo, espinillas verticales.', 'Baja con control.'],
  cue: ['Barbilla recogida.', 'Costillas abajo al final.'],
  err: [['Arqueas la espalda arriba.', 'Termina con los glúteos, no con la espalda.'], ['El banco se mueve.', 'Apóyalo en la pared.']],
  bien: 'Terminas con el tronco plano como una mesa.', sen: 'Glúteos.' });
// ---------- HOMBROS ----------
e('press_hombro_maquina', 'Press de hombros en máquina', 'hombros', 'hombros', 'press_v', ['maq_press_hombro'], 'maq', { comp: 1, pri: 1, art: ['hombro', 'codo', 'cuello'], mov: ['sobre_cabeza'], sec: ['triceps'], acc: 'elevacion_lateral' }, {
  prep: [PLACAS, 'Ajusta el asiento para que los agarres empiecen a la altura de los hombros.'], pos: 'Espalda apoyada, pies firmes, cuello largo. Codos un poco por delante del cuerpo, muñecas rectas.',
  eje: ['Agarres a la altura de los hombros.', 'Empuja hacia arriba.', 'Brazos casi extendidos, hombros sin encoger.', 'Baja despacio hasta los hombros.'],
  cue: ['Espalda apoyada.', 'Codos algo adelante.'],
  err: [['Arqueas la espalda.', 'Baja una posición y apoya los pies.'], ['Bajas demasiado y molesta.', 'Sube el asiento o acorta el recorrido.']],
  bien: 'La espalda no se despega del respaldo.', sen: 'Hombros y tríceps.' });
e('press_hombro_mancuernas', 'Press de hombros de pie', 'hombros', 'hombros', 'press_v', ['mancuernas'], 'par', { comp: 1, pri: 3, art: ['hombro', 'codo', 'lumbar', 'cuello'], mov: ['sobre_cabeza'], sec: ['triceps', 'abdomen'], acc: 'elevacion_lateral' }, {
  prep: [MANC, 'Sube las mancuernas a los hombros con ayuda de las piernas.'], pos: 'Pies al ancho de la cadera, glúteos y abdomen firmes. Mancuernas a los lados de los hombros, muñecas sobre los codos.',
  eje: ['Mancuernas a la altura de las orejas.', 'Empuja hacia arriba.', 'Brazos casi extendidos sobre la cabeza.', 'Baja despacio a los hombros.'],
  cue: ['Aprieta los glúteos.', 'Costillas abajo.'],
  err: [['Te arqueas hacia atrás.', 'Baja la carga o hazlo sentado.'], ['Te ayudas con las piernas.', 'Mantén las rodillas quietas.']],
  bien: 'Solo se mueven los brazos.', sen: 'Hombros.' });
e('press_hombro_sentado', 'Press de hombros sentado', 'hombros', 'hombros', 'press_v', ['mancuernas', 'banco_ajustable'], 'par', { comp: 1, pri: 2, inc: 75, art: ['hombro', 'codo', 'cuello'], mov: ['sobre_cabeza'], sec: ['triceps'], acc: 'elevacion_lateral' }, {
  prep: ['Respaldo casi vertical, cerca de 75°.', 'Siéntate con las mancuernas en los muslos y súbelas una a una con las rodillas.'], pos: 'Espalda apoyada, pies firmes, codos algo por delante del cuerpo y muñecas rectas.',
  eje: ['Mancuernas a la altura de las orejas.', 'Empuja hacia arriba.', 'Brazos casi extendidos.', 'Baja despacio.'],
  cue: ['Espalda en el respaldo.', 'Codos bajo las muñecas.'],
  err: [['Las mancuernas chocan arriba.', 'Detente antes de juntarlas.'], ['La espalda se arquea.', 'Baja la carga y aprieta el abdomen.']],
  bien: 'Los antebrazos siguen verticales.', sen: 'Hombros.' });
e('press_militar_barra', 'Press de hombros con barra', 'hombros', 'hombros', 'press_v', ['barra', 'jaula'], 'barra', { comp: 1, pri: 4, nivel: 2, art: ['hombro', 'codo', 'muneca', 'lumbar', 'cuello'], mov: ['sobre_cabeza'], sec: ['triceps', 'abdomen'], acc: 'press_hombro_maquina' }, {
  prep: [SOPORTE], pos: 'Barra sobre la parte alta del pecho, manos justo fuera de los hombros, glúteos y abdomen firmes.',
  eje: ['Barra en la parte alta del pecho.', 'Empuja hacia arriba, retirando apenas la cabeza.', 'Barra sobre la mitad del pie, brazos extendidos.', 'Baja con control al pecho.'],
  cue: ['Barra cerca de la cara.', 'Glúteos firmes.'],
  err: [['Te arqueas mucho.', 'Quita peso y aprieta glúteos.'], ['La barra se va hacia adelante.', 'Llévala cerca de la cara.']],
  bien: 'La barra sube casi en línea recta.', sen: 'Hombros y tríceps.' });
e('elevacion_lateral', 'Elevación lateral', 'hombros', 'hombros', 'lateral', ['mancuernas'], 'par', { pri: 2, art: ['hombro'], sec: [] }, {
  prep: [MANC, 'Empieza con mancuernas muy ligeras.'], pos: 'De pie, pies al ancho de la cadera, tronco alto. Codos con flexión leve y fija.',
  eje: ['Mancuernas a los lados.', 'Sube los brazos hacia los lados, guiando con los codos.', 'Codos a la altura de los hombros o un poco antes.', 'Baja despacio.'],
  cue: ['Guía con los codos.', 'No pases la altura del hombro.'],
  err: [['Te balanceas para subir.', 'Detente, recupera la postura y baja el peso.'], ['Encoges los hombros.', 'Aléjalos de las orejas antes de subir.']],
  bien: 'Puedes frenar la bajada sin que el tronco se mueva.', sen: 'Costado del hombro.' });
e('elevacion_lateral_polea', 'Elevación lateral en polea', 'hombros', 'hombros', 'lateral', ['polea'], 'maq', { uni: 1, pri: 4, art: ['hombro'], acc: 'elevacion_lateral' }, {
  prep: [PLACAS, 'Polea en la posición baja, con agarre individual.', 'Ponte de lado y toma el agarre con la mano más alejada.'], pos: 'Tronco alto, mano libre en la cadera o en la torre, codo con flexión leve.',
  eje: ['Mano frente al muslo.', 'Sube el brazo hacia el lado.', 'Codo a la altura del hombro.', 'Baja despacio, resistiendo el cable.'],
  cue: ['Tronco quieto.', 'Codo casi fijo.'],
  err: [['Te inclinas para ayudar.', 'Baja una posición.'], ['Doblas la muñeca.', 'Mantenla recta.']],
  bien: 'El cable siempre está tenso.', sen: 'Costado del hombro.' });
e('pajaro', 'Pájaros con mancuernas', 'hombros', 'hombros', 'posterior', ['mancuernas'], 'par', { pri: 3, art: ['lumbar'], mov: ['bisagra'], sec: ['espalda'] }, {
  prep: [MANC, 'Empieza con mancuernas muy ligeras.'], pos: 'Cadera atrás, tronco inclinado con la espalda larga. Rodillas algo flexionadas, brazos colgando con codos semiflexionados.',
  eje: ['Mancuernas bajo el pecho.', 'Abre los brazos hacia los lados.', 'Codos a la altura de los hombros.', 'Baja despacio.'],
  cue: ['Espalda larga y quieta.', 'Abre, no tires hacia atrás.'],
  err: [['Te levantas al abrir.', 'Fija el tronco y baja el peso.'], ['Encoges el cuello.', 'Mira al suelo y aleja los hombros.']],
  bien: 'El tronco no sube ni baja.', sen: 'Parte trasera del hombro.' });
e('elevacion_frontal', 'Elevación frontal', 'hombros', 'hombros', 'frontal', ['mancuernas'], 'par', { pri: 6, art: ['hombro'], acc: 'elevacion_lateral' }, {
  prep: [MANC], pos: 'De pie, abdomen y glúteos firmes, codos casi rectos, palmas hacia los muslos.',
  eje: ['Mancuernas frente a los muslos.', 'Sube los brazos al frente.', 'Manos a la altura de los hombros.', 'Baja despacio.'],
  cue: ['Hasta la altura del hombro.', 'Sin impulso.'],
  err: [['Te echas hacia atrás.', 'Baja el peso y aprieta glúteos.'], ['Subes de golpe.', 'Cuenta dos segundos.']],
  bien: 'El tronco no se mueve.', sen: 'Frente del hombro.' });
e('face_pull', 'Tirón a la cara en polea', 'hombros', 'hombros', 'posterior', ['polea'], 'maq', { pri: 3, art: [], sec: ['espalda'], acc: 'pajaro' }, {
  prep: [PLACAS, 'Polea a la altura de la cara, con cuerda si la hay.'], pos: 'Un paso atrás, tronco alto, brazos al frente y abdomen firme.',
  eje: ['Brazos extendidos al frente.', 'Tira hacia la cara abriendo los codos.', 'Manos a los lados de la cara, codos abiertos.', 'Extiende los brazos despacio.'],
  cue: ['Codos altos y abiertos.', 'Tronco quieto.'],
  err: [['Te echas hacia atrás.', 'Baja una posición.'], ['Los codos caen.', 'Mantenlos a la altura del hombro.']],
  bien: 'Los omóplatos se juntan al final.', sen: 'Parte trasera del hombro.' });
// ---------- BÍCEPS ----------
e('curl_mancuernas', 'Curl con mancuernas', 'biceps', 'biceps', 'curl', ['mancuernas'], 'par', { pri: 1, art: ['codo', 'muneca'], sec: [] }, {
  prep: [MANC], pos: 'De pie, pies al ancho de la cadera, codos junto a las costillas, palmas al frente y muñecas rectas.',
  eje: ['Brazos extendidos, palmas al frente.', 'Flexiona los codos y sube las mancuernas.', 'Mancuernas cerca de los hombros, codos quietos.', 'Baja despacio hasta extender.'],
  cue: ['Codos pegados.', 'Sin balancear el tronco.'],
  err: [['Balanceas el tronco.', 'Detente y baja el peso.'], ['Los codos se adelantan.', 'Déjalos junto a las costillas.']],
  bien: 'El codo no se mueve de su sitio.', sen: 'Frente del brazo.' });
e('curl_martillo', 'Curl martillo', 'biceps', 'biceps', 'curl_neutro', ['mancuernas'], 'par', { pri: 2, art: ['codo'], sec: [] }, {
  prep: [MANC], pos: 'De pie, palmas enfrentadas, codos junto a las costillas y muñecas firmes.',
  eje: ['Brazos extendidos, palmas enfrentadas.', 'Sube las mancuernas sin girar la muñeca.', 'Pulgares cerca de los hombros.', 'Baja despacio.'],
  cue: ['Palmas enfrentadas siempre.', 'Codos quietos.'],
  err: [['Giras la muñeca.', 'Piensa en sostener un martillo.'], ['Usas impulso.', 'Haz una pausa abajo.']],
  bien: 'La mancuerna sube vertical y sin balanceo.', sen: 'Brazo y parte alta del antebrazo.' });
e('curl_concentrado', 'Curl concentrado inclinado', 'biceps', 'biceps', 'curl_est', ['mancuernas'], 'una', { uni: 1, pri: 3, art: ['codo', 'lumbar'], mov: ['bisagra'], sec: [], acc: 'curl_mancuernas' }, {
  prep: [MANC], pos: 'Un pie adelante, tronco inclinado desde la cadera y mano libre apoyada en el muslo. El brazo que trabaja cuelga vertical.',
  eje: ['Brazo colgando, palma al frente.', 'Flexiona el codo sin mover el brazo.', 'Mancuerna cerca del hombro.', 'Baja despacio hasta extender.'],
  cue: ['El brazo cuelga y no se mueve.', 'Mano libre en el muslo.'],
  err: [['El brazo se va hacia atrás.', 'Déjalo colgar vertical.'], ['La espalda se redondea.', 'Sube un poco el tronco.']],
  bien: 'Solo se mueve el antebrazo.', sen: 'Centro del bíceps.' });
e('curl_inclinado', 'Curl en banco inclinado', 'biceps', 'biceps', 'curl_est', ['mancuernas', 'banco_ajustable'], 'par', { pri: 2, inc: 60, art: ['codo', 'hombro'], sec: [], acc: 'curl_mancuernas' }, {
  prep: ['Respaldo cerca de 60°.', MANC], pos: 'Espalda y cabeza apoyadas, brazos colgando a los lados, palmas al frente.',
  eje: ['Brazos colgando detrás del tronco.', 'Flexiona los codos.', 'Mancuernas cerca de los hombros, brazos quietos.', 'Baja hasta extender.'],
  cue: ['Hombros en el respaldo.', 'Brazos verticales.'],
  err: [['Los hombros se adelantan.', 'Pégalos al respaldo.'], ['Recortas la bajada.', 'Extiende hasta donde sea cómodo.']],
  bien: 'El brazo cuelga vertical toda la serie.', sen: 'Estiramiento al frente del brazo.' });
e('curl_barra', 'Curl con barra', 'biceps', 'biceps', 'curl', [['barra_ez', 'barra']], 'barra', { pri: 3, art: ['codo', 'muneca'], sec: [], acc: 'curl_mancuernas' }, {
  prep: ['Discos iguales y topes puestos.', 'Levanta la barra con las piernas, pegada al cuerpo.'], pos: 'Manos al ancho de los hombros, codos junto a las costillas, abdomen firme.',
  eje: ['Barra contra los muslos.', 'Flexiona los codos.', 'Barra cerca del pecho, codos quietos.', 'Baja despacio.'],
  cue: ['Codos quietos.', 'Muñecas rectas.'],
  err: [['Te echas atrás.', 'Quita peso.'], ['Molestan las muñecas.', 'Usa barra EZ o mancuernas.']],
  bien: 'El tronco permanece vertical.', sen: 'Frente del brazo.' });
e('curl_polea', 'Curl en polea', 'biceps', 'biceps', 'curl', ['polea'], 'maq', { pri: 4, art: ['codo', 'muneca'], sec: [], acc: 'curl_mancuernas' }, {
  prep: [PLACAS, 'Polea en la posición baja con barra corta.'], pos: 'De pie, un paso atrás, codos junto a las costillas.',
  eje: ['Brazos extendidos, cable tenso.', 'Flexiona los codos.', 'Barra cerca de los hombros.', 'Baja despacio sin que las placas se apoyen.'],
  cue: ['Codos quietos.', 'Cable siempre tenso.'],
  err: [['Los codos se adelantan.', 'Pégalos al costado.'], ['Te balanceas.', 'Baja una posición.']],
  bien: 'El cable no pierde tensión.', sen: 'Bíceps.' });
// ---------- TRÍCEPS ----------
e('triceps_polea', 'Extensión de tríceps en polea', 'triceps', 'triceps', 'empuje_codo', ['polea'], 'maq', { pri: 1, art: ['codo'], sec: [], acc: 'patada_triceps' }, {
  prep: [PLACAS, 'Polea en la posición alta con barra o cuerda.'], pos: 'De pie, inclinación muy leve, codos pegados a las costillas y muñecas rectas.',
  eje: ['Manos a la altura del pecho, codos flexionados.', 'Empuja hacia abajo extendiendo los codos.', 'Brazos extendidos junto a los muslos.', 'Deja subir hasta que el antebrazo pase la horizontal.'],
  cue: ['Codos pegados.', 'Hombros abajo.'],
  err: [['Los codos se abren.', 'Baja una posición y pégalos.'], ['Empujas con el cuerpo.', 'Quédate más vertical.']],
  bien: 'Solo se mueven los antebrazos.', sen: 'Parte trasera del brazo.' });
e('extension_cabeza', 'Extensión sobre la cabeza', 'triceps', 'triceps', 'ext_cabeza', ['mancuernas'], 'una', { pri: 2, art: ['codo', 'hombro', 'cuello'], mov: ['sobre_cabeza'], sec: [], acc: 'patada_triceps' }, {
  prep: ['Revisa que la mancuerna esté firme.', 'Tómala con ambas manos por un extremo y súbela con ayuda de las piernas.'], pos: 'De pie, abdomen y glúteos firmes. Codos apuntando hacia adelante y cerca de la cabeza.',
  eje: ['Mancuerna detrás de la cabeza, codos flexionados.', 'Extiende los codos hacia arriba.', 'Brazos extendidos sobre la cabeza.', 'Baja despacio detrás de la cabeza.'],
  cue: ['Codos cerca de la cabeza.', 'Costillas abajo.'],
  err: [['Los codos se abren mucho.', 'Acércalos lo que sea cómodo.'], ['Arqueas la espalda.', 'Aprieta glúteos o hazlo con menos peso.']],
  bien: 'Los codos apuntan siempre al mismo lugar.', sen: 'Estiramiento y trabajo atrás del brazo.' });
e('extension_suelo', 'Extensión de tríceps en el suelo', 'triceps', 'triceps', 'ext_acostado', ['mancuernas'], 'par', { pri: 3, art: ['codo'], mov: ['suelo'], sec: [], exh: 'vuelta', acc: 'patada_triceps' }, {
  prep: ['Usa mancuernas ligeras: pasan cerca de la cabeza.', MANC_SUELO], pos: 'Boca arriba, rodillas flexionadas, brazos verticales, palmas enfrentadas.',
  eje: ['Mancuernas arriba, brazos extendidos.', 'Flexiona solo los codos y baja las mancuernas junto a la cabeza.', 'Mancuernas a los lados de la cabeza, codos arriba.', 'Extiende los codos hasta el inicio.'],
  cue: ['Los codos apuntan al techo.', 'Baja a los lados de la cabeza.'],
  err: [['Los brazos se mueven.', 'Fija los codos y baja la carga.'], ['Bajas muy rápido.', 'Cuenta dos segundos.']],
  bien: 'El brazo sigue vertical.', sen: 'Parte trasera del brazo.' });
e('patada_triceps', 'Patada de tríceps', 'triceps', 'triceps', 'empuje_codo', ['mancuernas'], 'una', { uni: 1, pri: 4, art: ['codo', 'lumbar'], mov: ['bisagra'], sec: [] }, {
  prep: [MANC], pos: 'Un pie adelante, tronco inclinado, mano libre en el muslo. Brazo pegado al costado, paralelo al tronco.',
  eje: ['Codo flexionado, antebrazo vertical.', 'Extiende el codo hacia atrás.', 'Brazo recto, un segundo.', 'Vuelve despacio.'],
  cue: ['El brazo no baja.', 'Extiende por completo.'],
  err: [['Balanceas la mancuerna.', 'Usa menos peso y haz pausa atrás.'], ['El codo cae.', 'Mantenlo a la altura del costado.']],
  bien: 'Puedes sostener un segundo con el brazo recto.', sen: 'Parte trasera del brazo.' });
e('press_cerrado_barra', 'Press cerrado con barra', 'triceps', 'triceps', 'press_cerrado', ['barra', 'jaula', ['banco_plano', 'banco_ajustable']], 'barra', { comp: 1, pri: 4, inc: 0, nivel: 2, art: ['codo', 'muneca', 'hombro'], sec: ['pecho', 'hombros'], exh: 'vuelta', acc: 'triceps_polea' }, {
  prep: [SOPORTE, 'Seguros a la altura del pecho o alguien que te asista.'], pos: 'Manos al ancho de los hombros, no más juntas. Codos cerca del cuerpo, omóplatos juntos.',
  eje: ['Barra arriba, brazos extendidos.', 'Baja la barra hacia la parte baja del pecho.', 'Barra cerca del pecho, codos junto a las costillas.', 'Empuja hasta extender.'],
  cue: ['Manos al ancho de los hombros.', 'Codos cerca del cuerpo.'],
  err: [['Manos demasiado juntas.', 'Sepáralas al ancho de los hombros.'], ['La barra rebota.', 'Baja más lento.']],
  bien: 'Los codos bajan pegados al cuerpo.', sen: 'Tríceps y algo de pecho.' });
e('flexion_cerrada', 'Flexiones con manos cerradas', 'triceps', 'triceps', 'press_cerrado', ['peso_corporal'], 'bw', { comp: 1, pri: 6, nivel: 2, art: ['muneca', 'codo', 'hombro'], mov: ['apoyo_manos'], sec: ['pecho'], exh: 'vuelta', acc: 'flexiones_rodillas' }, {
  prep: ['Superficie firme.'], pos: 'Manos bajo los hombros, codos pegados al cuerpo, cuerpo recto.',
  eje: ['Brazos extendidos, cuerpo recto.', 'Baja con los codos rozando las costillas.', 'Pecho cerca del suelo.', 'Empuja hasta extender.'],
  cue: ['Codos rozan las costillas.', 'Cuerpo recto.'],
  err: [['Los codos se abren.', 'Acerca un poco más las manos al cuerpo.'], ['La cadera se hunde.', 'Aprieta el abdomen o apoya rodillas.']],
  bien: 'Los codos bajan junto al cuerpo.', sen: 'Tríceps.' });
// ---------- PANTORRILLAS ----------
e('talones_pie', 'Elevación de talones de pie', 'pantorrillas', 'pantorrillas', 'gem_pie', ['mancuernas'], 'par', { pri: 1, sinCarga: 1, art: ['tobillo'], sec: [], dif: 'talones_una_pierna' }, {
  prep: [MANC], pos: 'De pie, pies al ancho de la cadera, rodillas casi rectas y tronco alto.',
  eje: ['Pies completos en el suelo.', 'Sube los talones.', 'En la punta de los pies, un segundo.', 'Baja despacio.'],
  cue: ['Pausa arriba.', 'Sube derecho.'],
  err: [['Rebotas abajo.', 'Haz una pausa de un segundo.'], ['Los tobillos se abren.', 'Reparte el peso entre el dedo gordo y el segundo.']],
  bien: 'Sostienes un segundo arriba.', sen: 'Pantorrillas.' });
e('talones_una_pierna', 'Elevación de talón a una pierna', 'pantorrillas', 'pantorrillas', 'gem_uni', ['mancuernas'], 'una', { uni: 1, pri: 2, sinCarga: 1, art: ['tobillo'], sec: [], acc: 'talones_pie' }, {
  prep: ['Busca una pared o un soporte para equilibrarte.', 'La mancuerna va en la mano libre, opcional.'], pos: 'Una mano en la pared, pierna de apoyo casi recta, la otra recogida.',
  eje: ['Pie de apoyo completo en el suelo.', 'Sube el talón.', 'En la punta del pie, un segundo.', 'Baja despacio.'],
  cue: ['La pared solo equilibra.', 'Pausa arriba.'],
  err: [['Te impulsas con la mano.', 'Apoya solo los dedos.'], ['Recortas la subida.', 'Quita la mancuerna.']],
  bien: 'Subes igual de alto en cada repetición.', sen: 'Pantorrilla de la pierna de apoyo.' });
e('talones_flexionada', 'Talones con rodillas flexionadas', 'pantorrillas', 'pantorrillas', 'gem_flex', ['mancuernas'], 'par', { pri: 3, sinCarga: 1, art: ['tobillo', 'rodilla'], sec: ['cuadriceps'], acc: 'talones_pie' }, {
  prep: [MANC], pos: 'Rodillas algo flexionadas durante toda la serie, tronco alto, pies al ancho de la cadera.',
  eje: ['Rodillas flexionadas, talones abajo.', 'Sube los talones sin estirar las rodillas.', 'Talones arriba, un segundo.', 'Baja despacio.'],
  cue: ['Rodillas fijas.', 'Sube solo con los tobillos.'],
  err: [['Estiras las rodillas al subir.', 'Imagina un techo sobre la cabeza.'], ['Rebotas.', 'Pausa abajo.']],
  bien: 'La flexión de rodilla no cambia.', sen: 'Parte baja de la pantorrilla.' });
e('talones_sentado', 'Elevación de talones sentado', 'pantorrillas', 'pantorrillas', 'gem_flex', ['mancuernas', ['banco_plano', 'banco_ajustable']], 'par', { pri: 2, inc: 0, art: ['tobillo'], sec: [], acc: 'talones_flexionada' }, {
  prep: ['Siéntate en el borde del banco y apoya una mancuerna sobre cada muslo, cerca de la rodilla. Sujétalas.'], pos: 'Rodillas a 90°, pies al ancho de la cadera, tronco alto.',
  eje: ['Talones en el suelo.', 'Sube los talones empujando con la punta.', 'Talones arriba, un segundo.', 'Baja despacio.'],
  cue: ['Sujeta las mancuernas.', 'Pausa arriba.'],
  err: [['La mancuerna se resbala.', 'Sujétala y pon una toalla debajo.'], ['Empujas con los brazos.', 'Las manos solo sostienen.']],
  bien: 'Las rodillas suben y bajan parejo.', sen: 'Parte baja de la pantorrilla.' });
e('talones_prensa', 'Talones en prensa', 'pantorrillas', 'pantorrillas', 'gem_pie', ['prensa'], 'maq', { pri: 3, nivel: 2, art: ['tobillo', 'rodilla'], sec: [], acc: 'talones_pie' }, {
  prep: ['Deja puestos los seguros de la prensa durante toda la serie.', 'Apoya la parte delantera del pie en el borde inferior de la plataforma.'], pos: 'Espalda y cadera apoyadas, piernas casi rectas sin bloquear las rodillas.',
  eje: ['Puntas hacia ti, estiramiento cómodo.', 'Empuja la plataforma con la punta del pie.', 'Pies en punta, un segundo.', 'Vuelve despacio.'],
  cue: ['Seguros puestos.', 'Rodillas sin bloquear.'],
  err: [['El pie resbala.', 'Apoya más planta y revisa la suela.'], ['Doblas las rodillas.', 'Mantenlas casi rectas y quietas.']],
  bien: 'Solo se mueve el tobillo.', sen: 'Pantorrillas.' });
// ---------- ABDOMEN ----------
e('crunch', 'Encogimiento abdominal', 'abdomen', 'abdomen', 'abs_flex', ['peso_corporal'], 'bw', { pri: 1, art: ['cuello', 'lumbar'], mov: ['suelo'], sec: [], acc: 'dead_bug' }, {
  prep: ['Usa una superficie cómoda.'], pos: 'Boca arriba, rodillas flexionadas, brazos cruzados sobre el pecho. Espacio de un puño entre barbilla y pecho.',
  eje: ['Espalda en el suelo.', 'Enrolla el tronco y despega los omóplatos.', 'Hombros arriba, espalda baja apoyada.', 'Baja despacio.'],
  cue: ['Costillas hacia la cadera.', 'Cuello relajado.'],
  err: [['Tiras del cuello.', 'Mira al techo y sube con las costillas.'], ['Te sientas por completo.', 'Basta con despegar los omóplatos.']],
  bien: 'La espalda baja no se despega.', sen: 'Parte alta del abdomen.' });
e('dead_bug', 'Bicho muerto', 'abdomen', 'abdomen', 'abs_anti', ['peso_corporal'], 'bw', { uni: 1, pri: 2, art: [], mov: ['suelo'], sec: [] }, {
  prep: ['Usa una superficie cómoda.'], pos: 'Boca arriba, brazos al techo, cadera y rodillas a 90°. Espalda baja en contacto con el suelo.',
  eje: ['Brazos y rodillas arriba.', 'Extiende una pierna y el brazo contrario.', 'Pierna y brazo cerca del suelo, espalda pegada.', 'Vuelve al centro despacio.'],
  cue: ['Espalda pegada al suelo.', 'Muy lento.'],
  err: [['La espalda se arquea.', 'Extiende menos la pierna.'], ['Vas muy rápido.', 'Suelta todo el aire antes de volver.']],
  bien: 'La espalda baja no pierde contacto.', sen: 'Abdomen profundo.' });
e('elevacion_piernas', 'Descenso de piernas', 'abdomen', 'abdomen', 'abs_pierna', ['peso_corporal'], 'bw', { pri: 3, nivel: 2, art: ['lumbar', 'cadera'], mov: ['suelo'], sec: [], exh: 'vuelta', acc: 'dead_bug' }, {
  prep: ['Usa una superficie cómoda.'], pos: 'Boca arriba, piernas arriba casi rectas, manos a los lados y espalda baja apoyada.',
  eje: ['Piernas arriba.', 'Baja las piernas despacio.', 'Hasta donde la espalda siga pegada.', 'Vuelve a subir las piernas.'],
  cue: ['Espalda pegada al suelo.', 'Dobla las rodillas si lo necesitas.'],
  err: [['La espalda se arquea.', 'Baja menos o flexiona las rodillas.'], ['Dejas caer las piernas.', 'Cuenta tres segundos.']],
  bien: 'La espalda no se despega.', sen: 'Parte baja del abdomen.' });
e('crunch_polea', 'Encogimiento en polea', 'abdomen', 'abdomen', 'abs_flex', ['polea'], 'maq', { pri: 2, art: ['lumbar', 'cuello', 'rodilla'], sec: [], acc: 'crunch' }, {
  prep: [PLACAS, 'Polea alta con cuerda. Pon algo blando bajo las rodillas.'], pos: 'De rodillas, manos junto a la cabeza, cadera quieta sobre las rodillas.',
  eje: ['Tronco alto, cable tenso.', 'Enrolla el tronco llevando las costillas a la cadera.', 'Codos cerca de los muslos.', 'Vuelve despacio.'],
  cue: ['La cadera no se mueve.', 'Enrolla, no te sientes.'],
  err: [['Tiras con los brazos.', 'Deja las manos fijas junto a la cabeza.'], ['Te sientas hacia atrás.', 'Mantén la cadera sobre las rodillas.']],
  bien: 'El movimiento sale del abdomen.', sen: 'Abdomen.' });

// ---------- BANDAS ELÁSTICAS ----------
// Ninguno necesita anclaje: la banda se pisa, se rodea o se sostiene con las dos manos.
const BANDA = 'Revisa que la banda no tenga grietas ni cortes. No la sueltes mientras esté tensa.';
const PISAR = 'Pisa la banda con la mitad del pie, bien centrada, y usa calzado que no resbale.';
const TENSA = ['La banda queda floja al inicio.', 'Acorta el agarre o separa más los pies para que tire desde el principio.'];
const b = (id, n, grupo, sub, pat, o, g) => e(id, n, grupo, sub, pat, ['bandas'], 'banda', { pri: 6, ...o }, g);
b('press_pecho_banda', 'Press de pecho con banda', 'pecho', 'pecho', 'press_h', { comp: 1, art: ['hombro', 'codo'], sec: ['triceps', 'hombros'], acc: 'flexiones_rodillas' }, {
  prep: [BANDA, 'Pasa la banda por la espalda alta, por debajo de los brazos, y toma un extremo en cada mano.'], pos: 'De pie, un pie algo adelantado, abdomen firme y hombros abajo. Manos junto al pecho.',
  eje: ['Manos junto al pecho, banda ya tensa.', 'Empuja al frente sin adelantar los hombros.', 'Brazos casi extendidos, manos a la altura del pecho.', 'Regresa despacio, frenando la banda.'],
  cue: ['Hombros lejos de las orejas.', 'Frena el regreso.'], err: [['La banda sube hacia el cuello.', 'Colócala otra vez a la altura de los omóplatos.'], TENSA],
  bien: 'El tronco no se mueve y la banda vuelve lenta.', sen: 'Trabajo en el pecho y la parte trasera del brazo.' });
b('press_inclinado_banda', 'Press inclinado con banda', 'pecho', 'pecho', 'press_inc', { comp: 1, pri: 7, art: ['hombro', 'codo'], sec: ['hombros', 'triceps'], acc: 'press_pecho_banda' }, {
  prep: [BANDA, PISAR], pos: 'De pie, abdomen firme, un extremo en cada mano y manos a la altura del pecho.',
  eje: ['Manos junto a la parte alta del pecho.', 'Empuja al frente y hacia arriba, en diagonal.', 'Manos frente a la cara, brazos casi extendidos.', 'Baja por el mismo camino.'],
  cue: ['Empuja en diagonal, no recto hacia arriba.', 'Costillas abajo.'], err: [['Arqueas la espalda.', 'Aprieta el abdomen o usa una banda más ligera.'], TENSA],
  bien: 'Las manos suben en diagonal y la espalda no se arquea.', sen: 'Parte alta del pecho y frente del hombro.' });
b('flexiones_banda', 'Flexiones con banda', 'pecho', 'pecho', 'flexion', { comp: 1, pri: 7, nivel: 2, art: ['hombro', 'codo', 'muneca'], mov: ['apoyo_manos'], sec: ['triceps', 'hombros'], exh: 'vuelta', acc: 'flexiones' }, {
  prep: [BANDA, 'Pasa la banda por la espalda alta y sujeta cada extremo bajo la palma.'], pos: 'Manos un poco más abiertas que los hombros y cuerpo en línea de la cabeza a los talones.',
  eje: ['Brazos extendidos, cuerpo recto.', 'Baja el pecho entre las manos.', 'Pecho cerca del suelo, codos en diagonal.', 'Empuja el suelo contra la banda.'],
  cue: ['Cuerpo en una sola línea.', 'Palmas firmes sobre la banda.'], err: [['La cadera se hunde.', 'Aprieta abdomen y glúteos, o hazlas sin banda.'], ['La banda se escapa de la mano.', 'Písala con toda la palma antes de subir.']],
  bien: 'Bajas y subes en bloque.', sen: 'Pecho y tríceps, sobre todo al terminar de subir.' });
b('jalon_banda', 'Jalón con banda sobre la cabeza', 'espalda', 'espalda', 'traccion_v', { comp: 1, art: ['hombro', 'codo'], mov: ['sobre_cabeza'], sec: ['biceps', 'hombros'], acc: 'remo_sentado_banda' }, {
  prep: [BANDA, 'Toma la banda con las manos más abiertas que los hombros.'], pos: 'De pie o en una silla, brazos arriba y banda tensa sobre la cabeza.',
  eje: ['Brazos arriba, banda tensa entre las manos.', 'Baja los codos hacia las costillas y separa las manos.', 'Banda frente a la parte alta del pecho.', 'Sube despacio sin perder tensión.'],
  cue: ['Lleva los codos hacia las costillas.', 'La banda baja por delante de la cara.'], err: [['Bajas la banda por detrás del cuello.', 'Pásala siempre por delante.'], ['Los hombros suben a las orejas.', 'Bájalos antes de tirar.']],
  bien: 'Los codos bajan parejos y el cuello queda libre.', sen: 'Los lados de la espalda.' });
b('remo_sentado_banda', 'Remo sentado con banda', 'espalda', 'espalda', 'remo', { comp: 1, pri: 5, art: ['hombro', 'codo', 'lumbar'], sec: ['biceps'], acc: 'jalon_banda' }, {
  prep: [BANDA, 'Rodea la planta de los pies con la banda y cruza los extremos para que no se zafe hacia la cara.'], pos: 'En el suelo, piernas casi extendidas, espalda larga y pecho abierto.',
  eje: ['Brazos al frente, banda tensa.', 'Lleva los codos hacia atrás, cerca del cuerpo.', 'Manos junto al abdomen, omóplatos juntos.', 'Estira los brazos despacio.'],
  cue: ['Pecho alto.', 'Codos hacia atrás, no hacia arriba.'], err: [['Te echas hacia atrás para tirar.', 'Mantén el tronco quieto o usa una banda más ligera.'], ['La banda resbala del pie.', 'Pásala por la mitad de la planta y flexiona los tobillos.']],
  bien: 'El tronco no se balancea.', sen: 'Mitad de la espalda y algo de bíceps.' });
b('remo_inclinado_banda', 'Remo inclinado con banda', 'espalda', 'espalda', 'remo2', { comp: 1, art: ['lumbar', 'hombro', 'codo'], mov: ['bisagra'], sec: ['biceps', 'isquios'], acc: 'remo_sentado_banda' }, {
  prep: [BANDA, PISAR], pos: 'Cadera atrás, tronco inclinado, espalda larga y rodillas algo flexionadas.',
  eje: ['Brazos colgando, banda tensa.', 'Lleva los codos hacia la cadera.', 'Manos junto a las costillas.', 'Baja con control.'],
  cue: ['Espalda larga.', 'Codos hacia la cadera.'], err: [['La espalda se redondea.', 'Sube un poco el tronco y saca más la cadera.'], TENSA],
  bien: 'Solo se mueven los brazos.', sen: 'Espalda media y alta.' });
b('encogimientos_banda', 'Encogimientos con banda', 'espalda', 'espalda', 'trapecio', { pri: 8, art: ['cuello', 'hombro'] }, {
  prep: [BANDA, PISAR], pos: 'De pie, brazos rectos a los lados y un extremo en cada mano.',
  eje: ['Hombros abajo.', 'Sube los hombros hacia las orejas.', 'Pausa corta arriba.', 'Baja despacio hasta el fondo.'],
  cue: ['Sube recto, sin girar.', 'Brazos relajados.'], err: [['Giras los hombros.', 'Solo sube y baja.'], ['Adelantas la cabeza.', 'Mira al frente con el mentón recogido.']],
  bien: 'Los codos no se doblan.', sen: 'Parte alta de la espalda, junto al cuello.' });
b('sentadilla_banda', 'Sentadilla con banda', 'piernas', 'cuadriceps', 'sentadilla', { comp: 1, art: ['rodilla', 'cadera', 'tobillo'], mov: ['sentadilla'], sec: ['gluteos'], exh: 'vuelta', acc: 'sentadilla_cuerpo', dif: 'sentadilla_copa' }, {
  prep: [BANDA, PISAR, 'Lleva los extremos hasta los hombros.'], pos: 'Pies al ancho de los hombros, puntas algo abiertas, codos al frente.',
  eje: ['De pie, banda tensa en los hombros.', 'Baja la cadera entre los talones.', 'Muslos cerca de la horizontal o hasta donde controles.', 'Empuja el suelo y sube.'],
  cue: ['Rodillas hacia las puntas de los pies.', 'Talones en el suelo.'], err: [['Las rodillas se van hacia adentro.', 'Empújalas hacia afuera o baja menos.'], ['Se levantan los talones.', 'Abre un poco los pies y baja menos.']],
  bien: 'Bajas y subes sin perder el apoyo del talón.', sen: 'Frente del muslo y glúteos.' });
b('zancada_banda', 'Zancada fija con banda', 'piernas', 'cuadriceps', 'zancada', { comp: 1, uni: 1, pri: 7, art: ['rodilla', 'cadera', 'tobillo'], mov: ['sentadilla'], sec: ['gluteos'], exh: 'vuelta', acc: 'sentadilla_banda' }, {
  prep: [BANDA, 'Pisa la banda con el pie de adelante y lleva los extremos a los hombros.', 'Ten una pared cerca si te cuesta el equilibrio.'], pos: 'Un pie adelante y otro atrás, tronco recto, talón trasero levantado.',
  eje: ['Arriba, banda tensa.', 'Baja recto, doblando las dos rodillas.', 'Rodilla trasera cerca del suelo.', 'Empuja con el pie de adelante.'],
  cue: ['Baja recto, como un ascensor.', 'Peso en el pie de adelante.'], err: [['La rodilla se va hacia adentro.', 'Apunta con ella al segundo dedo del pie.'], ['Pierdes el equilibrio.', 'Separa los pies a lo ancho, como sobre dos rieles.']],
  bien: 'El tronco sube y baja sin irse al frente.', sen: 'Muslo y glúteo de la pierna de adelante.' });
b('rdl_banda', 'Peso muerto rumano con banda', 'piernas', 'isquios', 'bisagra', { comp: 1, art: ['lumbar', 'cadera', 'rodilla'], mov: ['bisagra'], sec: ['gluteos', 'espalda'], exh: 'vuelta', acc: 'puente_banda', dif: 'rdl_mancuernas' }, {
  prep: [BANDA, PISAR], pos: 'De pie, rodillas suaves, un extremo en cada mano y espalda larga.',
  eje: ['De pie, banda tensa.', 'Lleva la cadera hacia atrás.', 'Tronco inclinado, estiramiento detrás del muslo.', 'Empuja la cadera al frente para subir.'],
  cue: ['La cadera viaja hacia atrás.', 'Espalda larga.'], err: [['Lo conviertes en sentadilla.', 'Dobla poco las rodillas y mueve la cadera.'], ['La espalda se redondea.', 'Baja menos.']],
  bien: 'La espalda conserva su forma todo el recorrido.', sen: 'Parte trasera del muslo y glúteos.' });
b('puente_banda', 'Puente de glúteo con banda', 'piernas', 'gluteos', 'puente', { pri: 7, art: ['lumbar', 'cadera'], mov: ['suelo'], sec: ['isquios'], dif: 'hip_thrust' }, {
  prep: [BANDA, 'Pasa la banda sobre la cadera y sujeta los extremos contra el suelo con las manos.'], pos: 'Boca arriba, rodillas dobladas y pies al ancho de la cadera.',
  eje: ['Cadera cerca del suelo.', 'Empuja con los talones y sube la cadera.', 'Hombros, cadera y rodillas en línea.', 'Baja despacio.'],
  cue: ['Costillas abajo.', 'Empuja con los talones.'], err: [['Arqueas la espalda arriba.', 'Sube un poco menos y aprieta los glúteos.'], ['La banda se mueve.', 'Céntrala sobre el hueso de la cadera y afirma las manos.']],
  bien: 'La cadera sube pareja.', sen: 'Glúteos, no la espalda baja.' });
b('press_hombro_banda', 'Press de hombros con banda', 'hombros', 'hombros', 'press_v', { comp: 1, art: ['hombro', 'codo'], mov: ['sobre_cabeza'], sec: ['triceps'], acc: 'elevacion_lateral_banda' }, {
  prep: [BANDA, PISAR], pos: 'De pie, manos a la altura de los hombros y abdomen firme.',
  eje: ['Manos junto a los hombros.', 'Empuja hacia arriba.', 'Brazos casi extendidos sobre la cabeza.', 'Baja despacio a los hombros.'],
  cue: ['Costillas abajo.', 'Sube sin encoger el cuello.'], err: [['Arqueas la espalda.', 'Aprieta glúteos y abdomen, o usa una banda más ligera.'], TENSA],
  bien: 'Las manos suben en vertical y el tronco no se mueve.', sen: 'Hombros y parte trasera del brazo.' });
b('elevacion_lateral_banda', 'Elevación lateral con banda', 'hombros', 'hombros', 'lateral', { art: ['hombro'] }, {
  prep: [BANDA, PISAR], pos: 'De pie, brazos a los lados y codos un poco doblados.',
  eje: ['Manos junto a los muslos.', 'Sube los brazos hacia los lados.', 'Manos a la altura de los hombros.', 'Baja frenando la banda.'],
  cue: ['Sube hasta el hombro, no más.', 'Codos suaves.'], err: [['Te impulsas con el cuerpo.', 'Usa una banda más ligera o pisa menos banda.'], ['Encoges los hombros.', 'Piensa en alejar las manos, no en subirlas.']],
  bien: 'Los dos brazos suben al mismo ritmo.', sen: 'Lado del hombro.' });
b('separacion_banda', 'Separación de banda al frente', 'hombros', 'hombros', 'posterior', { art: ['hombro'], sec: ['espalda'] }, {
  prep: [BANDA, 'Toma la banda al ancho de los hombros, con las palmas hacia abajo.'], pos: 'De pie, brazos al frente a la altura del pecho y codos casi rectos.',
  eje: ['Manos al frente, banda apenas tensa.', 'Separa las manos hacia los lados.', 'Banda cerca del pecho, omóplatos juntos.', 'Regresa despacio.'],
  cue: ['Junta los omóplatos.', 'Hombros abajo.'], err: [['Doblas mucho los codos.', 'Abre las manos en la banda o usa una más ligera.'], ['Sacas las costillas.', 'Mantén el abdomen firme.']],
  bien: 'La banda se abre pareja hacia los dos lados.', sen: 'Parte trasera del hombro y espalda alta.' });
b('curl_banda', 'Curl de bíceps con banda', 'biceps', 'biceps', 'curl', { art: ['codo', 'muneca'] }, {
  prep: [BANDA, PISAR], pos: 'De pie, codos junto al cuerpo y palmas al frente.',
  eje: ['Brazos abajo, banda tensa.', 'Dobla los codos y sube las manos.', 'Manos cerca de los hombros.', 'Baja despacio hasta casi estirar.'],
  cue: ['Codos quietos.', 'Muñecas rectas.'], err: [['Los codos se adelantan.', 'Pégalos a las costillas.'], ['Te balanceas.', 'Usa una banda más ligera.']],
  bien: 'Solo se mueve el antebrazo.', sen: 'Frente del brazo.' });
b('curl_martillo_banda', 'Curl martillo con banda', 'biceps', 'biceps', 'curl_neutro', { art: ['codo'] }, {
  prep: [BANDA, PISAR], pos: 'De pie, codos junto al cuerpo y palmas mirándose, pulgares arriba.',
  eje: ['Brazos abajo, banda tensa.', 'Sube sin girar las muñecas.', 'Manos cerca de los hombros.', 'Baja despacio.'],
  cue: ['Pulgares arriba.', 'Codos quietos.'], err: [['Giras la palma.', 'Mantén los pulgares arriba todo el recorrido.'], TENSA],
  bien: 'Las palmas se miran de principio a fin.', sen: 'Brazo y parte alta del antebrazo.' });
b('curl_concentrado_banda', 'Curl concentrado con banda', 'biceps', 'biceps', 'curl_est', { uni: 1, pri: 7, art: ['codo', 'lumbar'], acc: 'curl_banda' }, {
  prep: [BANDA, 'Pisa la banda con el pie de adelante y toma los dos extremos con una mano.'], pos: 'Tronco inclinado, mano libre apoyada en el muslo de adelante y brazo colgando.',
  eje: ['Brazo abajo, casi recto.', 'Dobla el codo sin mover el hombro.', 'Mano cerca del hombro.', 'Baja despacio.'],
  cue: ['El brazo no se balancea.', 'Espalda larga.'], err: [['El codo se va hacia atrás.', 'Déjalo colgar bajo el hombro.'], ['Giras el tronco.', 'Apoya mejor la mano libre.']],
  bien: 'El hombro no se mueve.', sen: 'Bíceps de un solo brazo.' });
b('extension_cabeza_banda', 'Extensión sobre la cabeza con banda', 'triceps', 'triceps', 'ext_cabeza', { art: ['codo', 'hombro'], mov: ['sobre_cabeza'], acc: 'patada_triceps_banda' }, {
  prep: [BANDA, 'Pisa la banda con el talón y pásala por detrás de la espalda.'], pos: 'De pie, un pie adelantado, codos arriba junto a la cabeza.',
  eje: ['Manos detrás de la cabeza, codos doblados.', 'Extiende los codos hacia el techo.', 'Brazos casi rectos.', 'Dobla los codos despacio.'],
  cue: ['Codos hacia el techo.', 'Costillas abajo.'], err: [['Los codos se abren mucho.', 'Acércalos hasta donde sea cómodo.'], ['Arqueas la espalda.', 'Aprieta el abdomen o usa una banda más ligera.']],
  bien: 'Los codos apuntan arriba todo el tiempo.', sen: 'Parte trasera del brazo.' });
b('patada_triceps_banda', 'Patada de tríceps con banda', 'triceps', 'triceps', 'empuje_codo', { uni: 1, art: ['codo', 'lumbar'] }, {
  prep: [BANDA, 'Pisa la banda con el pie de adelante y toma el extremo con una mano.'], pos: 'Tronco inclinado, mano libre en el muslo y codo pegado al costado.',
  eje: ['Codo alto y doblado.', 'Extiende el codo hacia atrás.', 'Brazo recto junto al cuerpo.', 'Dobla despacio.'],
  cue: ['El codo no baja.', 'Pausa con el brazo recto.'], err: [['Mueves todo el brazo.', 'Fija el codo a la altura de las costillas.'], ['Giras el tronco.', 'Apoya mejor la mano libre.']],
  bien: 'Solo se mueve el antebrazo.', sen: 'Parte trasera del brazo.' });
b('talones_banda', 'Elevación de talones con banda', 'pantorrillas', 'pantorrillas', 'gem_pie', { art: ['tobillo'] }, {
  prep: [BANDA, 'Pisa la banda con la parte delantera de los pies.', 'Ten una pared cerca.'], pos: 'De pie, piernas casi rectas y extremos de la banda junto a la cadera.',
  eje: ['Talones en el suelo.', 'Sube sobre la base de los dedos.', 'Talones lo más alto que controles.', 'Baja despacio.'],
  cue: ['Peso en el dedo gordo.', 'Pausa arriba.'], err: [['Rebotas abajo.', 'Haz una pausa en el suelo.'], ['Los tobillos se van hacia afuera.', 'Reparte el peso hacia el dedo gordo.']],
  bien: 'Subes recto, sin inclinarte.', sen: 'Pantorrillas.' });
b('talones_sentado_banda', 'Empuje de pie con banda, sentado', 'pantorrillas', 'pantorrillas', 'gem_flex', { art: ['tobillo'] }, {
  prep: [BANDA, 'Rodea la parte delantera de los pies y sujeta los extremos con firmeza.'], pos: 'En el suelo, piernas casi rectas y espalda larga.',
  eje: ['Puntas hacia ti, banda tensa.', 'Empuja con las puntas hacia adelante.', 'Pies estirados.', 'Deja volver las puntas despacio.'],
  cue: ['Mueve solo el tobillo.', 'Frena el regreso.'], err: [['La banda resbala.', 'Usa calzado y pásala justo bajo los dedos.'], ['Doblas las rodillas.', 'Déjalas casi rectas y quietas.']],
  bien: 'Las rodillas no se mueven.', sen: 'Pantorrillas.' });

// ---------- MAT ----------
const MAT = 'Extiende el mat en un piso firme y plano.';
const m = (id, n, grupo, sub, pat, o, g) => e(id, n, grupo, sub, pat, ['mat'], 'bw', { pri: 4, ...o }, g);
m('crunch_inverso', 'Encogimiento inverso', 'abdomen', 'abdomen', 'abs_pierna', { pri: 3, art: ['lumbar', 'cadera'], mov: ['suelo'], acc: 'dead_bug', dif: 'crunch_inverso_banda' }, {
  prep: [MAT], pos: 'Boca arriba, muslos verticales, rodillas dobladas y brazos a los lados del cuerpo.',
  eje: ['Rodillas sobre la cadera.', 'Enrolla la cadera y acerca las rodillas al pecho.', 'Cadera apenas despegada del mat.', 'Baja la cadera despacio.'],
  cue: ['Mueve la cadera, no las piernas.', 'Sin impulso.'], err: [['Lanzas las piernas.', 'Haz una pausa abajo antes de cada repetición.'], ['El cuello se tensa.', 'Apoya la cabeza y mira al techo.']],
  bien: 'La cadera se despega poco y baja sin golpe.', sen: 'Parte baja del abdomen.' });
m('bicicleta', 'Bicicleta abdominal', 'abdomen', 'abdomen', 'abs_rot', { uni: 1, pri: 3, art: ['cuello', 'lumbar'], mov: ['suelo'], acc: 'dead_bug' }, {
  prep: [MAT], pos: 'Boca arriba, hombros despegados, manos a los lados de la cabeza sin tirar de ella.',
  eje: ['Una rodilla cerca del pecho, la otra pierna larga.', 'Cambia de pierna y gira el tronco.', 'Codo hacia la rodilla contraria.', 'Vuelve por el centro, con control.'],
  cue: ['Gira las costillas, no solo el codo.', 'Lento y parejo.'], err: [['Tiras de la cabeza.', 'Apoya solo las yemas de los dedos.'], ['La espalda baja se arquea.', 'Sube un poco la pierna extendida.']],
  bien: 'Los dos lados giran igual.', sen: 'Abdomen y costados.' });
m('rodillas_pecho', 'Rodillas al pecho sentado', 'abdomen', 'abdomen', 'abs_pierna', { nivel: 2, art: ['lumbar', 'cadera'], mov: ['suelo'], acc: 'crunch_inverso' }, {
  prep: [MAT], pos: 'Sentado, manos apoyadas detrás de la cadera, tronco algo inclinado y pies en el aire.',
  eje: ['Piernas largas, pies cerca del piso.', 'Trae las rodillas y acerca el pecho.', 'Rodillas cerca del pecho.', 'Estira las piernas despacio.'],
  cue: ['Pecho abierto.', 'Los pies no tocan el piso.'], err: [['Te hundes sobre las manos.', 'Empuja el piso y alarga la espalda.'], ['Vas con impulso.', 'Cuenta dos segundos al estirar.']],
  bien: 'El tronco casi no se balancea.', sen: 'Abdomen y frente de la cadera.' });
m('escaladores', 'Escaladores lentos', 'abdomen', 'abdomen', 'abs_plancha', { uni: 1, art: ['muneca', 'hombro'], mov: ['apoyo_manos'], sec: ['hombros'], acc: 'dead_bug' }, {
  prep: [MAT], pos: 'Manos bajo los hombros, brazos rectos y cuerpo en línea de la cabeza a los talones.',
  eje: ['Plancha alta, abdomen firme.', 'Lleva una rodilla hacia el pecho.', 'Rodilla bajo el pecho, cadera quieta.', 'Regresa el pie y cambia de lado.'],
  cue: ['La cadera no sube.', 'Empuja el piso.'], err: [['La cadera rebota.', 'Ve más lento.'], ['Los hombros quedan detrás de las manos.', 'Adelanta el cuerpo hasta quedar encima.']],
  bien: 'La espalda se mantiene plana al cambiar de pierna.', sen: 'Abdomen y hombros.' });
m('plancha_toques', 'Plancha con toque de hombro', 'abdomen', 'abdomen', 'abs_plancha', { uni: 1, nivel: 2, art: ['muneca', 'hombro'], mov: ['apoyo_manos'], sec: ['hombros'], acc: 'escaladores' }, {
  prep: [MAT, 'Separa los pies más que la cadera para tener estabilidad.'], pos: 'Manos bajo los hombros, cuerpo en línea y abdomen firme.',
  eje: ['Plancha alta, peso repartido.', 'Levanta una mano sin girar la cadera.', 'Toca el hombro contrario.', 'Apoya la mano y cambia de lado.'],
  cue: ['Cadera mirando al piso.', 'Aprieta los glúteos.'], err: [['La cadera se balancea.', 'Separa más los pies.'], ['La espalda baja se hunde.', 'Aprieta el abdomen o apoya las rodillas.']],
  bien: 'La cadera casi no se mueve.', sen: 'Abdomen profundo y hombros.' });
m('bird_dog', 'Perro de caza', 'abdomen', 'abdomen', 'abs_anti', { uni: 1, pri: 3, art: ['muneca'], mov: ['apoyo_manos'], sec: ['gluteos', 'espalda'], dif: 'bird_dog_banda' }, {
  prep: [MAT], pos: 'En cuatro apoyos: manos bajo los hombros y rodillas bajo la cadera. Espalda larga.',
  eje: ['Cuatro apoyos, abdomen firme.', 'Alarga una pierna y el brazo contrario.', 'Mano, espalda y pie en línea.', 'Vuelve sin apoyar de golpe.'],
  cue: ['Alarga, no levantes.', 'Cadera pareja.'], err: [['Arqueas la espalda baja.', 'Baja un poco la pierna.'], ['La cadera se abre.', 'Apunta los dedos del pie hacia el piso.']],
  bien: 'Podrías llevar un vaso sobre la espalda.', sen: 'Abdomen, glúteo y espalda.' });
m('puente_una_pierna', 'Puente a una pierna', 'piernas', 'gluteos', 'puente', { uni: 1, nivel: 2, art: ['lumbar', 'cadera', 'rodilla'], mov: ['suelo'], sec: ['isquios'], acc: 'puente_gluteo', dif: 'puente_una_pierna_banda' }, {
  prep: [MAT], pos: 'Boca arriba, un pie apoyado cerca de la cadera y la otra pierna extendida, con los muslos a la par.',
  eje: ['Cadera abajo, un pie apoyado.', 'Empuja con el talón y sube la cadera.', 'Rodilla, cadera y hombro en línea.', 'Baja con control.'],
  cue: ['Empuja con el talón.', 'Cadera pareja.'], err: [['Un lado de la cadera cae.', 'Sube menos o vuelve al puente con los dos pies.'], ['Sientes la espalda baja.', 'Baja las costillas antes de subir.']],
  bien: 'La cadera sube sin girar.', sen: 'Glúteo de la pierna apoyada.' });
m('patada_gluteo', 'Patada de glúteo', 'piernas', 'gluteos', 'patada', { uni: 1, art: ['muneca', 'lumbar'], mov: ['apoyo_manos'], sec: ['isquios'], dif: 'patada_gluteo_banda' }, {
  prep: [MAT], pos: 'En cuatro apoyos, espalda larga y abdomen firme.',
  eje: ['Las dos rodillas apoyadas.', 'Sube un muslo con la rodilla doblada.', 'Muslo a la altura del tronco, planta hacia el techo.', 'Baja sin apoyar del todo.'],
  cue: ['Empuja el techo con el talón.', 'La espalda no se mueve.'], err: [['Arqueas la espalda para subir más.', 'Detente cuando el muslo llegue al nivel del tronco.'], ['La cadera se abre.', 'Mantén la rodilla apuntando al piso.']],
  bien: 'Solo se mueve la pierna.', sen: 'Glúteo.' });
m('extension_lumbar', 'Extensión de espalda en el suelo', 'espalda', 'espalda', 'lumbar', { pri: 8, art: ['lumbar', 'cuello'], mov: ['suelo'], sec: ['gluteos'], acc: 'bird_dog' }, {
  prep: [MAT], pos: 'Boca abajo, brazos junto al cuerpo, piernas largas y mirada al mat.',
  eje: ['Frente cerca del mat.', 'Despega el pecho y los muslos un poco.', 'Pecho y piernas apenas arriba.', 'Baja despacio.'],
  cue: ['Alarga la nuca.', 'Poca altura, mucho control.'], err: [['Levantas la barbilla.', 'Mira siempre al mat.'], ['Subes con impulso.', 'Haz una pausa arriba de un segundo.']],
  bien: 'El movimiento es corto y sin dolor.', sen: 'Espalda baja y glúteos.' });

// ---------- MAT Y BANDA ----------
const mb = (id, n, grupo, sub, pat, o, g) => e(id, n, grupo, sub, pat, ['mat', 'bandas'], 'banda', { pri: 5, ...o }, g);
const LIGERA = ['La banda te gana al volver.', 'Usa una más ligera o toma más largo de banda.'];
mb('crunch_banda', 'Encogimiento con banda', 'abdomen', 'abdomen', 'abs_flex', { art: ['cuello', 'lumbar'], mov: ['suelo'], acc: 'crunch' }, {
  prep: [BANDA, MAT, 'Acuéstate sobre la banda, a la altura de las costillas bajas, y sujeta los extremos frente a los hombros.'], pos: 'Boca arriba, rodillas dobladas, manos fijas junto a los hombros.',
  eje: ['Espalda en el mat, banda tensa.', 'Enrolla el tronco y despega los omóplatos.', 'Hombros arriba, espalda baja apoyada.', 'Baja frenando la banda.'],
  cue: ['Costillas hacia la cadera.', 'Manos quietas junto a los hombros.'], err: [['Jalas la banda con los brazos.', 'Deja los codos fijos y sube con el abdomen.'], LIGERA],
  bien: 'Las manos no se separan de los hombros.', sen: 'Parte alta del abdomen.' });
mb('crunch_inverso_banda', 'Encogimiento inverso con banda', 'abdomen', 'abdomen', 'abs_pierna', { nivel: 2, art: ['lumbar', 'cadera'], mov: ['suelo'], acc: 'crunch_inverso' }, {
  prep: [BANDA, MAT, 'Pasa la banda sobre las espinillas, cerca de las rodillas, y sujeta los extremos contra el piso con las manos.'], pos: 'Boca arriba, muslos verticales y rodillas dobladas.',
  eje: ['Rodillas sobre la cadera, banda tensa.', 'Acerca las rodillas al pecho contra la banda.', 'Cadera apenas despegada.', 'Regresa despacio.'],
  cue: ['Enrolla la cadera.', 'Manos firmes en el piso.'], err: [['La banda resbala.', 'Acércala a las rodillas y usa pantalón largo.'], LIGERA],
  bien: 'Las manos no se despegan del piso.', sen: 'Parte baja del abdomen.' });
mb('dead_bug_banda', 'Bicho muerto con banda', 'abdomen', 'abdomen', 'abs_anti', { uni: 1, art: [], mov: ['suelo'], sec: ['cuadriceps'], acc: 'dead_bug' }, {
  prep: [BANDA, MAT, 'Pasa la banda por la planta de los dos pies y sujeta un extremo en cada mano, junto al pecho.'], pos: 'Boca arriba, cadera y rodillas a 90° y espalda baja pegada al mat.',
  eje: ['Rodillas arriba, banda tensa.', 'Estira una pierna contra la banda.', 'Pierna larga, espalda pegada.', 'Vuelve despacio y cambia de lado.'],
  cue: ['Espalda pegada al mat.', 'Manos quietas.'], err: [['La espalda se arquea.', 'Estira la pierna más arriba.'], ['La banda se sale del pie.', 'Pásala por la mitad de la planta y flexiona el tobillo.']],
  bien: 'Solo se mueve una pierna.', sen: 'Abdomen profundo.' });
mb('bird_dog_banda', 'Perro de caza con banda', 'abdomen', 'abdomen', 'abs_anti', { uni: 1, nivel: 2, pri: 6, art: ['muneca', 'hombro'], mov: ['apoyo_manos'], sec: ['gluteos', 'espalda'], acc: 'bird_dog' }, {
  prep: [BANDA, MAT, 'Pasa la banda por la planta de un pie y sujeta los extremos con la mano contraria.'], pos: 'En cuatro apoyos, espalda larga y abdomen firme.',
  eje: ['Cuatro apoyos, banda apenas tensa.', 'Aleja la mano y el pie contrario.', 'Mano, espalda y pie en línea.', 'Regresa frenando la banda.'],
  cue: ['Alarga en direcciones opuestas.', 'Cadera pareja.'], err: [['La cadera gira.', 'Usa una banda más ligera.'], ['La banda se sale del pie.', 'Usa calzado y pásala por la mitad de la planta.']],
  bien: 'La espalda no cambia de forma.', sen: 'Abdomen, glúteo y espalda alta.' });
mb('puente_una_pierna_banda', 'Puente a una pierna con banda', 'piernas', 'gluteos', 'puente', { uni: 1, nivel: 2, pri: 6, art: ['lumbar', 'cadera', 'rodilla'], mov: ['suelo'], sec: ['isquios'], acc: 'puente_banda' }, {
  prep: [BANDA, MAT, 'Pasa la banda sobre la cadera y sujeta los extremos contra el piso.'], pos: 'Boca arriba, un pie apoyado y la otra pierna extendida.',
  eje: ['Cadera abajo, banda tensa.', 'Empuja con el talón y sube la cadera.', 'Rodilla, cadera y hombro en línea.', 'Baja frenando la banda.'],
  cue: ['Empuja con el talón.', 'Cadera pareja.'], err: [['Un lado de la cadera cae.', 'Vuelve al puente con los dos pies.'], ['La banda se mueve.', 'Céntrala sobre el hueso de la cadera.']],
  bien: 'La cadera sube sin girar.', sen: 'Glúteo de la pierna apoyada.' });
mb('patada_gluteo_banda', 'Patada de glúteo con banda', 'piernas', 'gluteos', 'patada', { uni: 1, art: ['muneca', 'lumbar'], mov: ['apoyo_manos'], sec: ['isquios'], acc: 'patada_gluteo' }, {
  prep: [BANDA, MAT, 'Pasa la banda por la planta de un pie y sujeta los extremos bajo las dos manos.'], pos: 'En cuatro apoyos, espalda larga y abdomen firme.',
  eje: ['Rodilla cerca del pecho, banda tensa.', 'Empuja el talón hacia atrás.', 'Pierna larga, a la altura del tronco.', 'Regresa la rodilla despacio.'],
  cue: ['Empuja con el talón.', 'La espalda no se mueve.'], err: [['Arqueas la espalda al final.', 'Detén la pierna a la altura del tronco.'], ['La banda se sale del pie.', 'Usa calzado y mantén el tobillo flexionado.']],
  bien: 'La pierna va y vuelve en línea recta.', sen: 'Glúteo y parte trasera del muslo.' });
mb('prensa_banda', 'Prensa acostado con banda', 'piernas', 'cuadriceps', 'prensa', { comp: 1, uni: 1, art: ['rodilla', 'cadera'], mov: ['suelo'], sec: ['gluteos'], dif: 'prensa' }, {
  prep: [BANDA, MAT, 'Pasa la banda por la mitad de la planta de un pie y sujeta los extremos junto al pecho, con los codos en el mat.'], pos: 'Boca arriba, una rodilla cerca del pecho y el otro pie apoyado.',
  eje: ['Rodilla cerca del pecho, banda tensa.', 'Empuja el pie hacia adelante y arriba.', 'Pierna casi recta, sin bloquear.', 'Dobla la rodilla despacio.'],
  cue: ['Empuja con toda la planta.', 'Cadera pegada al mat.'], err: [['La banda se sale del pie.', 'Usa calzado, céntrala y mantén el tobillo flexionado.'], ['La cadera se despega.', 'Acerca un poco menos la rodilla.']],
  bien: 'La rodilla sigue la línea del pie.', sen: 'Frente del muslo y glúteo.' });
mb('press_suelo_banda', 'Press en el suelo con banda', 'pecho', 'pecho', 'press_h', { comp: 1, art: ['codo'], mov: ['suelo'], sec: ['triceps', 'hombros'], exh: 'vuelta', acc: 'press_pecho_banda' }, {
  prep: [BANDA, MAT, 'Acuéstate sobre la banda, a la altura de los omóplatos, y toma un extremo en cada mano.'], pos: 'Boca arriba, rodillas dobladas, brazos arriba y muñecas rectas.',
  eje: ['Brazos arriba, banda tensa.', 'Baja los codos hacia el mat.', 'Parte de atrás del brazo apoyada con suavidad.', 'Empuja hacia el techo.'],
  cue: ['Omóplatos juntos.', 'Codos a media distancia del cuerpo.'], err: [['Los codos golpean el mat.', 'Frena los últimos centímetros.'], TENSA],
  bien: 'Las dos manos suben parejas.', sen: 'Pecho y parte trasera del brazo.' });
mb('aperturas_suelo_banda', 'Aperturas en el suelo con banda', 'pecho', 'pecho', 'apertura', { pri: 6, art: ['hombro', 'codo'], mov: ['suelo'], exh: 'vuelta', acc: 'press_suelo_banda' }, {
  prep: [BANDA, MAT, 'Acuéstate sobre la banda, a la altura de los omóplatos, y toma un extremo en cada mano.'], pos: 'Boca arriba, brazos sobre el pecho y codos apenas doblados.',
  eje: ['Manos juntas sobre el pecho.', 'Abre los brazos hacia los lados.', 'Brazos cerca del mat, codos suaves.', 'Cierra como si abrazaras.'],
  cue: ['El codo no cambia de ángulo.', 'Hombros abajo.'], err: [['Doblas y estiras los codos.', 'Usa una banda más ligera.'], ['Los brazos caen al mat.', 'Detente justo antes de tocar.']],
  bien: 'Las manos dibujan un arco amplio.', sen: 'Pecho.' });
mb('jalon_boca_abajo_banda', 'Jalón boca abajo con banda', 'espalda', 'espalda', 'traccion_v', { comp: 1, art: ['hombro', 'cuello', 'lumbar'], mov: ['suelo', 'sobre_cabeza'], sec: ['biceps', 'hombros'], acc: 'jalon_banda' }, {
  prep: [BANDA, MAT, 'Toma la banda con las manos más abiertas que los hombros.'], pos: 'Boca abajo, frente cerca del mat y brazos largos por delante de la cabeza.',
  eje: ['Brazos largos, banda tensa entre las manos.', 'Lleva los codos hacia las costillas y separa las manos.', 'Codos junto al tronco, omóplatos juntos.', 'Estira los brazos despacio.'],
  cue: ['Codos hacia las costillas.', 'Mirada al mat.'], err: [['Levantas mucho el pecho.', 'Despega solo lo justo para mover los brazos.'], ['La banda se afloja.', 'Separa siempre las manos hacia afuera.']],
  bien: 'La banda queda tensa todo el tiempo.', sen: 'Espalda y parte trasera del hombro.' });

// ---------- MÁS BANDA, DE PIE ----------
b('aperturas_banda', 'Aperturas de pie con banda', 'pecho', 'pecho', 'apertura', { pri: 7, art: ['hombro', 'codo'], acc: 'press_pecho_banda' }, {
  prep: [BANDA, 'Pasa la banda por la espalda alta, por debajo de los brazos, y toma un extremo en cada mano.'], pos: 'De pie, un pie algo adelantado, brazos abiertos a la altura del pecho y codos suaves.',
  eje: ['Brazos abiertos, banda tensa.', 'Junta las manos al frente.', 'Manos juntas a la altura del pecho.', 'Abre despacio, sin pasar los hombros.'],
  cue: ['Como si abrazaras un árbol.', 'Hombros abajo.'], err: [['Los brazos se van muy atrás.', 'Detente a la altura de los hombros.'], TENSA],
  bien: 'El tronco no se mueve al cerrar.', sen: 'Pecho.' });
b('remo_una_mano_banda', 'Remo a una mano con banda', 'espalda', 'espalda', 'remo', { comp: 1, uni: 1, pri: 7, art: ['hombro', 'codo'], mov: ['bisagra'], sec: ['biceps'], acc: 'remo_sentado_banda' }, {
  prep: [BANDA, 'Pisa la banda con el pie de adelante y toma los extremos con una mano.'], pos: 'Un pie adelante, tronco inclinado y mano libre apoyada en el muslo.',
  eje: ['Brazo largo, banda tensa.', 'Lleva el codo hacia la cadera.', 'Mano junto a las costillas.', 'Baja despacio.'],
  cue: ['Codo cerca del cuerpo.', 'Hombros parejos.'], err: [['Giras el tronco.', 'Usa una banda más ligera.'], ['Tiras con la muñeca.', 'Piensa en mover el codo.']],
  bien: 'El pecho sigue mirando al piso.', sen: 'Espalda, debajo del brazo.' });
b('buenos_dias_banda', 'Buenos días con banda', 'piernas', 'isquios', 'bisagra', { comp: 1, pri: 7, nivel: 2, art: ['lumbar', 'cadera', 'rodilla'], mov: ['bisagra'], sec: ['gluteos', 'espalda'], exh: 'vuelta', acc: 'rdl_banda' }, {
  prep: [BANDA, PISAR, 'Lleva los extremos por delante hasta los hombros y sujétalos ahí. No la pases por el cuello.'], pos: 'De pie, pies al ancho de la cadera, rodillas suaves y manos junto a los hombros.',
  eje: ['De pie, banda tensa.', 'Lleva la cadera hacia atrás.', 'Tronco inclinado, espalda larga.', 'Empuja la cadera al frente para subir.'],
  cue: ['Cadera atrás, no pecho abajo.', 'Espalda larga.'], err: [['La espalda se redondea.', 'Baja menos y mira un metro adelante.'], ['Lo haces como sentadilla.', 'Deja las rodillas casi quietas.']],
  bien: 'Sientes el estiramiento detrás del muslo, no en la espalda.', sen: 'Parte trasera del muslo y glúteo.' });
b('elevacion_frontal_banda', 'Elevación frontal con banda', 'hombros', 'hombros', 'frontal', { pri: 7, art: ['hombro'], acc: 'elevacion_lateral_banda' }, {
  prep: [BANDA, PISAR], pos: 'De pie, brazos abajo, palmas hacia los muslos y codos casi rectos.',
  eje: ['Manos junto a los muslos.', 'Sube los brazos al frente.', 'Manos a la altura de los hombros.', 'Baja frenando la banda.'],
  cue: ['Hasta el hombro, no más.', 'Sin balanceo.'], err: [['Te echas hacia atrás.', 'Aprieta el abdomen y usa una banda más ligera.'], ['Encoges los hombros.', 'Bájalos antes de subir los brazos.']],
  bien: 'El tronco queda quieto.', sen: 'Frente del hombro.' });
b('rotacion_externa_banda', 'Rotación externa con banda', 'hombros', 'hombros', 'rotacion', { pri: 7, art: [], sec: [] }, {
  prep: [BANDA, 'Empieza con la banda más ligera.', 'Toma la banda con las palmas hacia arriba y los codos doblados a 90°.'], pos: 'De pie, codos pegados a las costillas y antebrazos al frente.',
  eje: ['Manos al frente, codos pegados.', 'Abre las manos hacia los lados.', 'Antebrazos abiertos, codos quietos.', 'Regresa despacio.'],
  cue: ['Codos pegados al cuerpo.', 'Movimiento corto y lento.'], err: [['Los codos se separan.', 'Ábrelos menos o usa una banda más ligera.'], ['Doblas las muñecas.', 'Mantén la mano en línea con el antebrazo.']],
  bien: 'Solo giran los antebrazos.', sen: 'Parte trasera y profunda del hombro.' });
b('extension_triceps_banda', 'Extensión de tríceps hacia abajo con banda', 'triceps', 'triceps', 'empuje_codo2', { uni: 1, art: ['codo'], acc: 'patada_triceps_banda' }, {
  prep: [BANDA, 'Sujeta la banda contra el hombro contrario con una mano y toma el otro extremo con la mano que trabaja.'], pos: 'De pie, codo pegado a las costillas y antebrazo al frente.',
  eje: ['Codo doblado, banda tensa.', 'Estira el brazo hacia abajo.', 'Brazo casi recto junto al muslo.', 'Sube la mano despacio.'],
  cue: ['El codo no se mueve.', 'La otra mano, firme en el hombro.'], err: [['El codo se va hacia atrás.', 'Pégalo a las costillas.'], ['El hombro sube.', 'Bájalo antes de empujar.']],
  bien: 'Solo se mueve el antebrazo.', sen: 'Parte trasera del brazo.' });

export const EJERCICIOS = X;
const PORID = Object.fromEntries(X.map(x => [x.id, x]));
export const ejercicio = (id, perfil) => PORID[id] || (perfil?.personalizados || []).find(x => x.id === id) || null;
// Lo que ya sabe quien entrena: solo se muestra con el modo principiante activado.
export const BASICO = [MANC, MANC_SUELO, PLACAS, PISAR, MAT];
export const PARAR = 'Para si aparece dolor nuevo o punzante, hormigueo, mareo, o si ya no puedes controlar el regreso.';
export const RESPIRA = { ida: ['Suelta el aire', 'Toma aire'], vuelta: ['Toma aire', 'Suelta el aire'] };
/** Texto de respiración de una fase: 0 Inicio, 1 Movimiento, 2 Final, 3 Regreso */
export const respiracion = (ej, fase) => fase === 1 ? RESPIRA[ej.exh][0] : fase === 3 ? RESPIRA[ej.exh][1] : '';
