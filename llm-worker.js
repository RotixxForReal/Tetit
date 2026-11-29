// Moteur de chat local (WebLLM) exécuté hors du fil principal,
// pour que l'interface reste fluide pendant que le modèle réfléchit.
import { WebWorkerMLCEngineHandler } from './vendor/web-llm.js';

const handler = new WebWorkerMLCEngineHandler();
self.onmessage = msg => handler.onmessage(msg);
