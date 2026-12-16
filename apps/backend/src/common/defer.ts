import { Logger } from '@nestjs/common';
import { waitUntil } from '@vercel/functions';

const logger = new Logger('Arrière-plan');

/**
 * Lance un travail sans faire attendre la réponse (envoi d'un push, publication en direct…).
 * Sur Vercel, `waitUntil` garde la fonction en vie jusqu'à la fin du travail ; ailleurs, la promesse
 * continue simplement dans le processus. Les erreurs sont journalisées, jamais renvoyées au membre.
 */
export function defer(label: string, task: () => Promise<unknown>) {
  const run = Promise.resolve()
    .then(task)
    .catch((e: unknown) => logger.warn(`${label} : ${(e as Error)?.message ?? String(e)}`));
  try {
    waitUntil(run);
  } catch {
    // Hors de Vercel : rien à faire, la promesse tourne déjà.
  }
  return run;
}
