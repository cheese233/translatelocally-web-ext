import compat from '../shared/compat.js';
import { PromiseWithProgress } from '../shared/promise.js';
import { Wllama, LoggerWithoutDebug } from '@wllama/wllama/esm/index.js';
import wllamaWasm from '@wllama/wllama/esm/wasm/wllama.wasm';

const HY_MT2_LANGUAGES = ['ar', 'bn', 'bo', 'cs', 'de', 'en', 'es', 'fa', 'fr', 'gu', 'he', 'hi', 'id', 'it', 'ja', 'kk', 'km', 'ko', 'mn', 'mr', 'ms', 'my', 'nl', 'pl', 'pt', 'ru', 'ta', 'te', 'th', 'tl', 'tr', 'ug', 'uk', 'ur', 'vi', 'yue', 'zh', 'zh-Hant'];

const MOBILE_LLM_LANGUAGES = ['ar', 'de', 'en', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'pt', 'ru', 'th', 'tr', 'vi', 'zh'];

const RECOMMENDED_MODELS = [
    {
        id: 'hy-mt2-1.8b-q4-k-m',
        shortName: 'Hy-MT2 1.8B Q4_K_M',
        repo: 'tencent/Hy-MT2-1.8B-GGUF',
        file: 'Hy-MT2-1.8B-Q4_K_M.gguf',
        url: 'https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF/resolve/main/Hy-MT2-1.8B-Q4_K_M.gguf',
        from: HY_MT2_LANGUAGES,
        to: HY_MT2_LANGUAGES,
        contextLength: 2048,
        generation: {max_tokens: 512, temperature: 0.1, top_p: 0.9}
    },
    {
        id: 'hy-mt2-1.8b-q6-k',
        shortName: 'Hy-MT2 1.8B Q6_K',
        repo: 'tencent/Hy-MT2-1.8B-GGUF',
        file: 'Hy-MT2-1.8B-Q6_K.gguf',
        url: 'https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF/resolve/main/Hy-MT2-1.8B-Q6_K.gguf',
        from: HY_MT2_LANGUAGES,
        to: HY_MT2_LANGUAGES,
        contextLength: 2048,
        generation: {max_tokens: 512, temperature: 0.1, top_p: 0.9}
    },
    {
        id: 'hy-mt2-1.8b-q8-0',
        shortName: 'Hy-MT2 1.8B Q8_0',
        repo: 'tencent/Hy-MT2-1.8B-GGUF',
        file: 'Hy-MT2-1.8B-Q8_0.gguf',
        url: 'https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF/resolve/main/Hy-MT2-1.8B-Q8_0.gguf',
        from: HY_MT2_LANGUAGES,
        to: HY_MT2_LANGUAGES,
        contextLength: 2048,
        generation: {max_tokens: 512, temperature: 0.1, top_p: 0.9}
    },
    {
        id: 'gemma-3-1b-it-q4-k-m',
        shortName: 'Gemma 3 1B IT Q4_K_M',
        repo: 'unsloth/gemma-3-1b-it-GGUF',
        file: 'gemma-3-1b-it-Q4_K_M.gguf',
        url: 'https://huggingface.co/unsloth/gemma-3-1b-it-GGUF/resolve/main/gemma-3-1b-it-Q4_K_M.gguf',
        from: MOBILE_LLM_LANGUAGES,
        to: MOBILE_LLM_LANGUAGES,
        contextLength: 2048,
        generation: {max_tokens: 512, temperature: 0.1, top_p: 0.9}
    },
    {
        id: 'qwen3-0.6b-q8-0',
        shortName: 'Qwen3 0.6B Q8_0',
        repo: 'Qwen/Qwen3-0.6B-GGUF',
        file: 'Qwen3-0.6B-Q8_0.gguf',
        url: 'https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q8_0.gguf',
        from: MOBILE_LLM_LANGUAGES,
        to: MOBILE_LLM_LANGUAGES,
        contextLength: 2048,
        generation: {max_tokens: 512, temperature: 0.1, top_p: 0.9}
    },
    {
        id: 'qwen3-1.7b-q8-0',
        shortName: 'Qwen3 1.7B Q8_0',
        repo: 'Qwen/Qwen3-1.7B-GGUF',
        file: 'Qwen3-1.7B-Q8_0.gguf',
        url: 'https://huggingface.co/Qwen/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q8_0.gguf',
        from: MOBILE_LLM_LANGUAGES,
        to: MOBILE_LLM_LANGUAGES,
        contextLength: 2048,
        generation: {max_tokens: 512, temperature: 0.1, top_p: 0.9}
    },
    {
        id: 'gemma-4-e2b-it-q4-k-m',
        shortName: 'Gemma 4 E2B IT Q4_K_M',
        repo: 'unsloth/gemma-4-E2B-it-GGUF',
        file: 'gemma-4-E2B-it-Q4_K_M.gguf',
        url: 'https://huggingface.co/unsloth/gemma-4-E2B-it-GGUF/resolve/main/gemma-4-E2B-it-Q4_K_M.gguf',
        from: MOBILE_LLM_LANGUAGES,
        to: MOBILE_LLM_LANGUAGES,
        contextLength: 2048,
        generation: {max_tokens: 512, temperature: 0.1, top_p: 0.9}
    },
];

const DEFAULT_GENERATION_OPTIONS = {
    max_tokens: 512,
    temperature: 0.1,
    top_p: 0.9,
    top_k: 40
};

function normalizeModels(models) {
    return (models || []).flatMap((model, index) => {
        const id = model.id || index + 1;
        const sources = Array.isArray(model.from) ? model.from : [model.from || '*'];
        const targets = Array.isArray(model.to) ? model.to : [model.to || '*'];

        return sources.flatMap(from => targets
            .filter(to => from === '*' || to === '*' || from !== to)
            .map(to => ({
                from,
                to,
                model: {
                    ...model,
                    id,
                    local: false,
                    shortName: model.shortName || model.name || `GGUF LLM ${id}`
                }
            })));
    });
}

function uniqueModels(entries) {
    return Array.from(new Map(entries.map(entry => [entry.model.id, entry.model])).values());
}

function modelSource(model) {
    if (model.repo && model.file)
        return {repo: model.repo, file: model.file};
    return model.url;
}

function languageName(language) {
    if (!language || language === '*')
        return 'the requested language';

    try {
        return new Intl.DisplayNames([compat.i18n.getUILanguage()], {type: 'language'}).of(language) || language;
    } catch (err) {
        return language;
    }
}

function stripMarkdownFence(text) {
    const match = text.trim().match(/^```(?:\w+)?\s*([\s\S]*?)\s*```$/);
    return match ? match[1].trim() : text.trim();
}

export function cleanLLMTranslation(text) {
    return stripMarkdownFence(text)
        .replace(/^\s*(translation|translated text)\s*:\s*/i, '')
        .trim();
}

export function buildTranslationMessages(request) {
    const source = languageName(request.from);
    const target = languageName(request.to);
    const htmlRule = request.html
        ? 'Preserve all HTML tags, attributes, placeholders, entities, and tag order exactly. Translate only human readable text nodes.'
        : 'Translate plain text only.';

    return [
        {
            role: 'system',
            content: `You are a translation engine. Translate from ${source} to ${target}. ${htmlRule} Output only the translation. Do not add explanations.`
        },
        {
            role: 'user',
            content: request.text
        }
    ];
}

export default class WebGPUGGUFTranslationHelper {
    constructor(options) {
        this.options = options || {};
        this.models = normalizeModels([...RECOMMENDED_MODELS, ...(this.options.webgpuGGUFModels || [])]);
        this.registry = this.loadModelRegistry();
        this.llama = null;
        this.loadedModelID = null;
        this.loadingModel = null;
        this.onerror = err => console.error('WebGPU GGUF translation error:', err);
    }

    async loadModelRegistry() {
        const cached = await this.getCachedModels();
        this.models.forEach(entry => {
            entry.model.local = cached.has(entry.model.url);
        });
        return this.models;
    }

    async getCachedModels() {
        try {
            const cached = new Set((await this.getRuntime()).modelManager.getModels
                ? (await (await this.getRuntime()).modelManager.getModels()).map(model => model.url)
                : []);
            const keys = await compat.storage.local.get('webgpuGGUFCachedModels');
            (keys.webgpuGGUFCachedModels || []).forEach(url => cached.add(url));
            return cached;
        } catch (err) {
            return new Set();
        }
    }

    async setModelCached(url) {
        const cached = await this.getCachedModels();
        cached.add(url);
        await compat.storage.local.set({webgpuGGUFCachedModels: Array.from(cached)});
    }

    getModelEntry(id) {
        return this.models.find(({model}) => model.id === id);
    }

    downloadModel(model) {
        const modelID = typeof model === 'object' ? model.id : model;

        return new PromiseWithProgress(async (accept, reject, update) => {
            try {
                const entry = this.getModelEntry(modelID);
                if (!entry)
                    throw new Error(`No WebGPU GGUF model with id '${modelID}'`);

                await this.loadModel(entry, update);
                entry.model.local = true;
                await this.setModelCached(entry.model.url);
                accept(entry.model);
            } catch (err) {
                reject(err);
            }
        });
    }

    async loadModel(entry, update) {
        if (this.loadedModelID === entry.model.id)
            return this.llama;

        if (this.loadingModel)
            await this.loadingModel;

        if (this.loadedModelID === entry.model.id)
            return this.llama;

        this.loadingModel = this.instantiateModel(entry, update);

        try {
            await this.loadingModel;
        } finally {
            this.loadingModel = null;
        }

        return this.llama;
    }

    async instantiateModel(entry, update) {
        if (this.llama) {
            await this.llama.exit();
            this.llama = null;
            this.loadedModelID = null;
        }

        const llama = await this.getRuntime();

        const load = entry.model.repo && entry.model.file
            ? llama.loadModelFromHF.bind(llama)
            : llama.loadModelFromUrl.bind(llama);

        await load(modelSource(entry.model), {
            n_ctx: entry.model.contextLength || this.options.webgpuGGUFContextLength || 2048,
            n_gpu_layers: entry.model.gpuLayers ?? this.options.webgpuGGUFGPULayers ?? 99999,
            n_threads: this.options.workers || 1,
            progressCallback: ({loaded, total}) => update?.({read: loaded || 0, size: total || 0})
        });

        this.llama = llama;
        this.loadedModelID = entry.model.id;
    }

    async translate(request) {
        if (request._abortSignal?.aborted)
            throw Object.assign(new Error('removed by filter'), {request});

        const model = this.models.find(({from, to}) => (from === request.from || from === '*') && (to === request.to || to === '*'));
        if (!model)
            throw new Error(`No WebGPU GGUF model for '${request.from}' -> '${request.to}'`);

        await this.loadModel(model);

        const abort = new AbortController();
        const abortTimer = setInterval(() => {
            if (request._abortSignal?.aborted)
                abort.abort();
        }, 250);

        try {
            const response = await this.llama.createChatCompletion({
                messages: buildTranslationMessages(request),
                abortSignal: abort.signal,
                ...DEFAULT_GENERATION_OPTIONS,
                ...(model.model.generation || this.options.webgpuGGUFGeneration || {})
            });

            return {
                translation: cleanLLMTranslation(response.choices?.[0]?.message?.content || ''),
                request
            };
        } finally {
            clearInterval(abortTimer);
        }
    }

    remove(filter) {
        // wllama cancellation is handled per request with AbortController.
    }

    async getRuntime() {
        if (this.llama)
            return this.llama;

        const llama = new Wllama({default: wllamaWasm}, {
            logger: LoggerWithoutDebug,
            allowOffline: true,
            parallelDownloads: this.options.webgpuGGUFParallelDownloads || 3
        });

        if (this.options.webgpuGGUFCompatMode)
            llama.setCompat('default', 'firefox_safari');

        this.llama = llama;
        return llama;
    }

    async refreshCacheState() {
        const cached = await this.getCachedModels();
        uniqueModels(this.models).forEach(model => {
            model.local = cached.has(model.url);
        });
    }

    async delete() {
        await this.llama?.exit();
        this.llama = null;
        this.loadedModelID = null;
    }
}
