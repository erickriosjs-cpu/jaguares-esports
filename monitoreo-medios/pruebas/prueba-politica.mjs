// Prueba sin red: solo política y sin opinión.
import { esPolitica, esOpinion } from '../lib/informe.js';
const casos = [
  [{ titulo: 'Dictadura de Ortega Murillo despide a 173 trabajadores del Estado', bajada: '' }, true],
  [{ titulo: 'Noches más frescas marcarán esta semana en Nicaragua', bajada: 'Clima en Nicaragua tendrá días calurosos' }, false],
  [{ titulo: 'Muere Frank Miller, la fuerza creativa de los cómics', bajada: 'creador de Sin City' }, false],
  [{ titulo: 'Los trabajos que desaparecerán y los que crecerán con la IA', bajada: 'mercados laborales' }, false],
  [{ titulo: 'Rusia presentó una protesta formal ante Japón por el despliegue de misiles', bajada: 'La cancillería de Moscú' }, true],
];
let mal = 0;
for (const [it, esperado] of casos) if (esPolitica(it) !== esperado) { console.error('FALLA política:', it.titulo); mal++; }
if (!esOpinion({ titulo: 'X', link: 'https://www.infobae.com/opinion/2026/12/08/x/' })) { console.error('FALLA opinión por URL'); mal++; }
if (!esOpinion({ titulo: 'Opinión: algo', link: 'https://x.com/a/' })) { console.error('FALLA opinión por título'); mal++; }
if (esOpinion({ titulo: 'Noticia', link: 'https://www.laprensani.com/2026/12/08/politica/x' })) { console.error('FALLA falso positivo opinión'); mal++; }
if (mal) process.exit(1);
console.log('OK: filtro político y de opinión');
for (const t of ['Un tigre tiene en vilo a la India: desplegaron militares', 'Fuerte temporal en Asunción: ocho muertos']) if (esPolitica({ titulo: t, bajada: '' })) { console.error('FALLA:', t); process.exit(1); }
if (esPolitica({ titulo: 'La advertencia de Byron Bonilla al Managua FC para el partido de vuelta de la final', bajada: 'Los Leones Azules ganaron en el Estadio Independencia' })) { console.error('FALLA: deporte'); process.exit(1); }
