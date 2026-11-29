// Moteur d'image local (Janus via Transformers.js + WebGPU), hors du fil principal.
import { AutoProcessor, MultiModalityCausalLM, BaseStreamer, env } from './vendor/transformers.js';

env.allowLocalModels = false;

let processor = null;
let model = null;
let loadedRepo = null;

async function hasF16() {
  try {
    const adapter = await navigator.gpu?.requestAdapter();
    return !!adapter?.features.has('shader-f16');
  } catch {
    return false;
  }
}

// Compte les « morceaux » d'image générés un par un (576 pour une image 384×384).
class ProgressStreamer extends BaseStreamer {
  constructor(total, onProgress) {
    super();
    this.total = total;
    this.onProgress = onProgress;
    this.count = null;
  }
  put() {
    if (this.count === null) { this.count = 0; return; } // le premier appel contient la consigne
    this.count++;
    this.onProgress(this.count, this.total);
  }
  end() {}
}

async function load(id, repo) {
  if (model && loadedRepo === repo) return;
  if (model) { await model.dispose?.(); model = null; processor = null; loadedRepo = null; }

  if (!navigator.gpu) throw new Error("WebGPU n'est pas disponible sur cet appareil.");
  const f16 = await hasF16();

  const files = new Map();
  const progress_callback = p => {
    if (p.status === 'progress' && p.total) {
      files.set(p.file, { loaded: p.loaded, total: p.total });
      let loaded = 0, total = 0;
      for (const f of files.values()) { loaded += f.loaded; total += f.total; }
      self.postMessage({ type: 'load-progress', id, loaded, total, file: p.file });
    }
  };

  processor = await AutoProcessor.from_pretrained(repo, { progress_callback });
  model = await MultiModalityCausalLM.from_pretrained(repo, {
    dtype: f16
      ? { prepare_inputs_embeds: 'q4', language_model: 'q4f16', lm_head: 'fp16', gen_head: 'fp16', gen_img_embeds: 'fp16', image_decode: 'fp32' }
      : { prepare_inputs_embeds: 'fp32', language_model: 'q4', lm_head: 'fp32', gen_head: 'fp32', gen_img_embeds: 'fp32', image_decode: 'fp32' },
    device: {
      prepare_inputs_embeds: 'wasm',
      language_model: 'webgpu',
      lm_head: 'webgpu',
      gen_head: 'webgpu',
      gen_img_embeds: 'webgpu',
      image_decode: 'webgpu',
    },
    progress_callback,
  });
  loadedRepo = repo;
}

async function generate(id, prompt) {
  if (!model) throw new Error("Le modèle d'image n'est pas chargé.");
  const conversation = [{ role: '<|User|>', content: prompt }];
  const inputs = await processor(conversation, { chat_template: 'text_to_image' });
  const total = processor.num_image_tokens;
  const t0 = performance.now();
  const streamer = new ProgressStreamer(total, (count, all) => {
    self.postMessage({ type: 'gen-progress', id, count, total: all, elapsed: performance.now() - t0 });
  });
  const outputs = await model.generate_images({
    ...inputs,
    min_new_tokens: total,
    max_new_tokens: total,
    do_sample: true,
    streamer,
  });
  const blob = await outputs[0].toBlob('image/png');
  return { blob, elapsed: performance.now() - t0 };
}

self.onmessage = async ({ data }) => {
  const { id, type } = data;
  try {
    if (type === 'load') {
      await load(id, data.repo);
      self.postMessage({ type: 'done', id });
    } else if (type === 'generate') {
      const result = await generate(id, data.prompt);
      self.postMessage({ type: 'done', id, ...result });
    } else if (type === 'unload') {
      await model?.dispose?.();
      model = null; processor = null; loadedRepo = null;
      self.postMessage({ type: 'done', id });
    }
  } catch (err) {
    self.postMessage({ type: 'error', id, message: String(err?.message || err) });
  }
};
