/**
 * NEXUS AI - API Service
 * Handles connections to AI Image Generation APIs
 */

// API Configuration
const API_CONFIG = {
    provider: 'stability', // 'openai' or 'stability'
    
    // OpenAI DALL-E 3 Configuration
    openai: {
        baseUrl: 'https://api.openai.com/v1',
        model: 'dall-e-3',
        maxResolution: 1792
    },
    
    // Stability AI Configuration  
    stability: {
        baseUrl: 'https://api.stability.ai/v1',
        model: 'stable-diffusion-xl-1024-v1-0',
        maxResolution: 1024
    }
};

// Get API key from environment
function getApiKey() {
    // Check for environment variables
    if (window.ENV && window.ENV.OPENAI_API_KEY) {
        return { provider: 'openai', key: window.ENV.OPENAI_API_KEY };
    }
    if (window.ENV && window.ENV.STABILITY_API_KEY) {
        return { provider: 'stability', key: window.ENV.STABILITY_API_KEY };
    }
    
    // Fallback: Check localStorage for manually entered keys
    const savedConfig = localStorage.getItem('nexus_ai_config');
    if (savedConfig) {
        const config = JSON.parse(savedConfig);
        return config;
    }
    
    return null;
}

// Save API configuration
function saveApiConfig(provider, apiKey) {
    localStorage.setItem('nexus_ai_config', JSON.stringify({ provider, key: apiKey }));
    window.ENV = { [provider === 'openai' ? 'OPENAI_API_KEY' : 'STABILITY_API_KEY']: apiKey };
}

// ================================================
// OpenAI DALL-E API
// ================================================
async function generateWithOpenAI(prompt, options = {}) {
    const config = getApiKey();
    if (!config || config.provider !== 'openai') {
        throw new Error('OpenAI API key not configured. Please add your API key in settings.');
    }
    
    const { size = '1024x1024', quality = 'standard', n = 1 } = options;
    
    const response = await fetch(`${API_CONFIG.openai.baseUrl}/images/generations`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.key}`
        },
        body: JSON.stringify({
            model: API_CONFIG.openai.model,
            prompt: prompt,
            size: size,
            quality: quality,
            n: n
        })
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to generate image with OpenAI');
    }
    
    const data = await response.json();
    return data.data.map(item => ({
        url: item.url,
        revisedPrompt: item.revised_prompt
    }));
}

// ================================================
// Stability AI API
// ================================================
async function generateWithStability(prompt, options = {}) {
    const config = getApiKey();
    if (!config || config.provider !== 'stability') {
        throw new Error('Stability AI API key not configured. Please add your API key in settings.');
    }
    
    const { width = 1024, height = 1024, samples = 1, steps = 30 } = options;
    
    const response = await fetch(`${API_CONFIG.stability.baseUrl}/generation/${API_CONFIG.stability.model}/text-to-image`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.key}`,
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            text_prompts: [
                {
                    text: prompt,
                    weight: 1
                }
            ],
            cfg_scale: 7,
            height: height,
            width: width,
            samples: samples,
            steps: steps
        })
    });
    
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Stability AI Error: ${response.status} - ${errorText}`);
    }
    
    const data = await response.json();
    
    // Convert base64 to URL
    return data.artifacts.map(artifact => {
        const base64 = artifact.base64;
        const url = `data:image/png;base64,${base64}`;
        return { url, revisedPrompt: prompt };
    });
}

// ================================================
// Universal Generate Function
// ================================================
async function generateImage(prompt, options = {}) {
    const config = getApiKey();
    
    if (!config) {
        throw new Error('No API key configured. Please add your API key in settings.');
    }
    
    if (config.provider === 'openai') {
        return generateWithOpenAI(prompt, options);
    } else {
        return generateWithStability(prompt, options);
    }
}

// ================================================
// Check if API is configured
// ================================================
function isApiConfigured() {
    const config = getApiKey();
    return config !== null && config.key && config.key.length > 0;
}

// ================================================
// Get provider name
// ================================================
function getProviderName() {
    const config = getApiKey();
    if (!config) return 'None';
    return config.provider === 'openai' ? 'OpenAI DALL-E 3' : 'Stability AI';
}

