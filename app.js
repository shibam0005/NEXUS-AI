/**
 * NEXUS AI - Futuristic Graphics Generator
 * Enhanced with Real AI Image Generation API
 */

// ================================================
// Configuration & State
// ================================================
const state = {
    type: 'logo',
    style: 'cyberpunk',
    batchCount: 4,
    resolution: 1024,
    prompt: '',
    gallery: [],
    isGenerating: false,
    apiConfigured: false,
    provider: 'none'
};

// ================================================
// DOM Elements
// ================================================
const elements = {
    particlesCanvas: document.getElementById('particles'),
    promptInput: document.getElementById('promptInput'),
    charCount: document.getElementById('charCount'),
    generateBtn: document.getElementById('generateBtn'),
    typeBtns: document.querySelectorAll('.type-btn'),
    styleBtns: document.querySelectorAll('.style-btn'),
    batchSlider: document.getElementById('batchCount'),
    batchValue: document.getElementById('batchValue'),
    resolutionSelect: document.getElementById('resolution'),
    galleryGrid: document.getElementById('galleryGrid'),
    clearGalleryBtn: document.getElementById('clearGallery'),
    modal: document.getElementById('imageModal'),
    modalImage: document.getElementById('modalImage'),
    modalClose: document.getElementById('modalClose'),
    carouselTrack: document.getElementById('carouselTrack'),
    themeToggle: document.getElementById('themeToggle'),
    navLinks: document.querySelectorAll('.nav-link'),
    apiStatus: document.getElementById('apiStatus'),
    settingsPanel: document.getElementById('settingsPanel')
};

// ================================================
// API Service Functions
// ================================================

// Get API key from localStorage
function getApiConfig() {
    const savedConfig = localStorage.getItem('nexus_ai_config');
    if (savedConfig) {
        try {
            return JSON.parse(savedConfig);
        } catch (e) {
            return null;
        }
    }
    return null;
}

// Save API configuration
function saveApiConfig(provider, apiKey) {
    localStorage.setItem('nexus_ai_config', JSON.stringify({ provider, key: apiKey }));
    checkApiStatus();
}

// Check API status
function checkApiStatus() {
    const config = getApiConfig();
    state.apiConfigured = config && config.key && config.key.length > 0;
    state.provider = config ? config.provider : 'none';
    
    // Update UI
    const statusEl = document.getElementById('apiStatus');
    if (statusEl) {
        if (state.apiConfigured) {
            statusEl.innerHTML = `✅ ${state.provider === 'openai' ? 'OpenAI' : 'Stability'}`;
            statusEl.className = 'api-status connected';
        } else {
            statusEl.innerHTML = '⚠️ API';
            statusEl.className = 'api-status disconnected';
        }
    }
    
    return state.apiConfigured;
}

// Generate with OpenAI DALL-E
async function generateWithOpenAI(prompt, options = {}) {
    const config = getApiConfig();
    if (!config || config.provider !== 'openai') {
        throw new Error('OpenAI API key not configured');
    }
    
    // Use HD quality for better logos
    const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.key}`
        },
        body: JSON.stringify({
            model: 'dall-e-3',
            prompt: prompt,
            size: '1024x1024',
            quality: 'hd',
            n: 1
        })
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to generate image');
    }
    
    const data = await response.json();
    return data.data.map(item => ({
        url: item.url,
        revisedPrompt: item.revised_prompt
    }));
}

// Generate with Stability AI
async function generateWithStability(prompt, options = {}) {
    const config = getApiConfig();
    if (!config || config.provider !== 'stability') {
        throw new Error('Stability AI API key not configured');
    }
    
    const width = options.width || 1024;
    const height = options.height || 1024;
    
    const response = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${config.key}`,
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            text_prompts: [{ text: prompt, weight: 1 }],
            cfg_scale: 7,
            height: height,
            width: width,
            samples: options.samples || 1,
            steps: 30
        })
    });
    
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Stability AI Error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.artifacts.map(artifact => ({
        url: `data:image/png;base64,${artifact.base64}`,
        revisedPrompt: prompt
    }));
}

// Main generate function
async function generateImage(prompt, options = {}) {
    const config = getApiConfig();
    if (!config) {
        throw new Error('No API key configured');
    }
    
    if (config.provider === 'openai') {
        return generateWithOpenAI(prompt, options);
    } else {
        return generateWithStability(prompt, options);
    }
}

// ================================================
// Particle Background
// ================================================
class ParticleSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.init();
    }

    init() {
        this.resize();
        this.createParticles();
        this.animate();
        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    createParticles() {
        const count = Math.floor((this.canvas.width * this.canvas.height) / 15000);
        this.particles = [];
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                size: Math.random() * 2 + 0.5,
                speedX: (Math.random() - 0.5) * 0.5,
                speedY: (Math.random() - 0.5) * 0.5,
                color: Math.random() > 0.5 ? '#00f0ff' : '#ff00aa',
                opacity: Math.random() * 0.5 + 0.2
            });
        }
    }

    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.particles.forEach(particle => {
            particle.x += particle.speedX;
            particle.y += particle.speedY;
            if (particle.x < 0) particle.x = this.canvas.width;
            if (particle.x > this.canvas.width) particle.x = 0;
            if (particle.y < 0) particle.y = this.canvas.height;
            if (particle.y > this.canvas.height) particle.y = 0;
            
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
            this.ctx.fillStyle = particle.color;
            this.ctx.globalAlpha = particle.opacity;
            this.ctx.fill();
        });
        this.ctx.globalAlpha = 1;
        requestAnimationFrame(() => this.animate());
    }
}

// ================================================
// Gallery Manager
// ================================================
class GalleryManager {
    constructor() {
        this.items = [];
    }

    addItem(url, metadata) {
        const item = {
            id: Date.now(),
            url: url,
            metadata: metadata
        };
        this.items.unshift(item);
        this.render();
    }

    addBatch(items) {
        items.forEach(item => {
            this.items.unshift({
                id: Date.now() + Math.random(),
                url: item.url,
                metadata: item.metadata
            });
        });
        this.render();
    }

    removeItem(id) {
        this.items = this.items.filter(item => item.id !== id);
        this.render();
    }

    clear() {
        this.items = [];
        this.render();
    }

    render() {
        if (this.items.length === 0) {
            elements.galleryGrid.innerHTML = `
                <div class="gallery-placeholder">
                    <div class="placeholder-icon">◈</div>
                    <p>Your AI-generated images will appear here</p>
                </div>
            `;
            return;
        }

        elements.galleryGrid.innerHTML = this.items.map(item => `
            <div class="gallery-item" data-id="${item.id}">
                <img src="${item.url}" alt="Generated ${item.metadata.type}" />
                <div class="gallery-item-overlay">
                    <span class="item-info">${item.metadata.type} • ${item.metadata.style}</span>
                    <div class="item-actions">
                        <button class="item-btn view-btn" title="View">👁</button>
                        <button class="item-btn download" title="Download">⬇</button>
                        <button class="item-btn delete" title="Delete">✕</button>
                    </div>
                </div>
            </div>
        `).join('');

        this.attachListeners();
    }

    attachListeners() {
        document.querySelectorAll('.gallery-item .view-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const item = e.target.closest('.gallery-item');
                const id = parseInt(item.dataset.id);
                const galleryItem = this.items.find(i => i.id === id);
                if (galleryItem) {
                    elements.modalImage.src = galleryItem.url;
                    elements.modal.classList.add('active');
                }
            });
        });

        document.querySelectorAll('.gallery-item .download').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const item = e.target.closest('.gallery-item');
                const id = parseInt(item.dataset.id);
                const galleryItem = this.items.find(i => i.id === id);
                if (galleryItem) {
                    this.downloadImage(galleryItem.url, `nexus-ai-${Date.now()}.png`);
                }
            });
        });

        document.querySelectorAll('.gallery-item .delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const item = e.target.closest('.gallery-item');
                const id = parseInt(item.dataset.id);
                this.removeItem(id);
            });
        });
    }

    downloadImage(url, filename) {
        // Handle both regular URLs and base64 data
        if (url.startsWith('data:')) {
            // Base64 image - create download from blob
            const link = document.createElement('a');
            link.download = filename || 'nexus-ai-image.png';
            link.href = url;
            link.click();
        } else {
            // Regular URL
            const link = document.createElement('a');
            link.download = filename || 'nexus-ai-image.png';
            link.href = url;
            link.target = '_blank';
            link.click();
        }
    }
}

let galleryManager;

// ================================================
// Featured Carousel
// ================================================
function initFeaturedCarousel() {
    const carousel = elements.carouselTrack;
    
    const featuredImages = [
        { url: 'https://images.unsplash.com/photo-1635322966219-b75ed372eb01?w=600', title: 'Cyberpunk City', style: 'cyberpunk' },
        { url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600', title: 'Abstract Flow', style: 'holographic' },
        { url: 'https://images.unsplash.com/photo-1620641788421-7a1c342ea42e?w=600', title: 'Digital Dreams', style: 'synthwave' },
        { url: 'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=600', title: 'Neon Nights', style: 'neon-noir' },
        { url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=600', title: 'Quantum Grid', style: 'quantum' },
        { url: 'https://images.unsplash.com/photo-1604076913837-52ab5629fba9?w=600', title: 'Future Tech', style: 'glitch' }
    ];
    
    featuredImages.forEach((img, index) => {
        const card = document.createElement('div');
        card.className = 'featured-card';
        card.innerHTML = `
            <img src="${img.url}" alt="${img.title}" />
            <div class="featured-card-info">
                <div class="featured-card-title">${img.title}</div>
                <div class="featured-card-style">${img.style}</div>
                <button class="featured-download-btn" data-url="${img.url}" data-filename="nexus-featured-${index}.png">
                    ⬇ Download
                </button>
            </div>
        `;
        carousel.appendChild(card);
    });
    
    document.querySelectorAll('.featured-download-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const url = e.target.dataset.url;
            const filename = e.target.dataset.filename;
            const link = document.createElement('a');
            link.download = filename;
            link.href = url;
            link.target = '_blank';
            link.click();
        });
    });
}

// ================================================
// Generate Function
// ================================================
async function generate() {
    if (state.isGenerating) return;
    
    // Check if API is configured
    if (!checkApiStatus()) {
        alert('Please configure your AI API key first!\n\nClick the Settings icon (⚙️) in the header.');
        showSettingsPanel();
        return;
    }
    
    const prompt = elements.promptInput.value.trim();
    if (!prompt) {
        alert('Please enter a prompt describing your image');
        return;
    }

    state.isGenerating = true;
    elements.generateBtn.classList.add('loading');
    elements.generateBtn.disabled = true;
    
    const btnText = elements.generateBtn.querySelector('.btn-text');
    if (btnText) {
        btnText.textContent = `◈ Generating...`;
    }

    try {
        const fullPrompt = `${prompt}, ${state.style} style, high quality, detailed`;
        
        const options = {
            n: state.batchCount,
            size: `${state.resolution}x${state.resolution}`,
            width: state.resolution,
            height: state.resolution
        };
        
        const results = await generateImage(fullPrompt, options);
        
        const batchItems = results.map((result, index) => ({
            url: result.url,
            metadata: {
                type: state.type,
                style: state.style,
                prompt: result.revisedPrompt || fullPrompt,
                variation: index + 1
            }
        }));
        
        galleryManager.addBatch(batchItems);
        
        setTimeout(() => {
            document.getElementById('gallery').scrollIntoView({ behavior: 'smooth' });
        }, 300);
        
    } catch (error) {
        console.error('Generation error:', error);
        alert(`Error: ${error.message}`);
    } finally {
        state.isGenerating = false;
        elements.generateBtn.classList.remove('loading');
        elements.generateBtn.disabled = false;
        
        if (btnText) {
            btnText.textContent = `◈ Generate ${state.batchCount} Images`;
        }
    }
}

// ================================================
// Settings Panel
// ================================================
function showSettingsPanel() {
    const panel = document.getElementById('settingsPanel');
    if (panel) {
        panel.classList.add('active');
    }
}

function hideSettingsPanel() {
    const panel = document.getElementById('settingsPanel');
    if (panel) {
        panel.classList.remove('active');
    }
}

function saveSettings() {
    const provider = document.querySelector('input[name="apiProvider"]:checked')?.value;
    const apiKey = document.getElementById('apiKeyInput')?.value;
    
    if (!provider || !apiKey) {
        alert('Please select a provider and enter your API key');
        return;
    }
    
    if (!apiKey.startsWith('sk-')) {
        alert('Invalid API key format. Keys start with "sk-"');
        return;
    }
    
    saveApiConfig(provider, apiKey);
    hideSettingsPanel();
    alert('API key saved! You can now generate images.');
}

// ================================================
// Event Handlers
// ================================================
function initEventListeners() {
    // Character counter
    elements.promptInput.addEventListener('input', (e) => {
        elements.charCount.textContent = e.target.value.length;
        state.prompt = e.target.value;
    });

    // Type selector
    elements.typeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.typeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.type = btn.dataset.type;
        });
    });

    // Style selector
    elements.styleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.styleBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.style = btn.dataset.style;
        });
    });

    // Batch slider
    if (elements.batchSlider) {
        elements.batchSlider.addEventListener('input', (e) => {
            if (elements.batchValue) {
                elements.batchValue.textContent = e.target.value;
            }
            state.batchCount = parseInt(e.target.value);
        });
    }

    // Resolution select
    if (elements.resolutionSelect) {
        elements.resolutionSelect.addEventListener('change', (e) => {
            state.resolution = parseInt(e.target.value);
        });
    }

    // Generate button
    elements.generateBtn.addEventListener('click', generate);

    // Keyboard shortcut
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !state.isGenerating) {
            generate();
        }
    });

    // Clear gallery
    elements.clearGalleryBtn.addEventListener('click', () => {
        galleryManager.clear();
    });

    // Modal close
    elements.modalClose.addEventListener('click', () => {
        elements.modal.classList.remove('active');
    });

    elements.modal.addEventListener('click', (e) => {
        if (e.target === elements.modal) {
            elements.modal.classList.remove('active');
        }
    });

    // Settings button
    const settingsBtn = document.getElementById('settingsBtn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', showSettingsPanel);
    }
    
    const closeSettings = document.getElementById('closeSettings');
    if (closeSettings) {
        closeSettings.addEventListener('click', hideSettingsPanel);
    }
    
    const saveSettingsBtn = document.getElementById('saveSettings');
    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', saveSettings);
    }

    // Navigation
    elements.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            elements.navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

// ================================================
// Initialize Application
// ================================================
document.addEventListener('DOMContentLoaded', () => {
    // Initialize particle system
    new ParticleSystem(elements.particlesCanvas);
    
    // Initialize gallery
    galleryManager = new GalleryManager();
    
    // Initialize featured carousel
    initFeaturedCarousel();
    
    // Check API status
    checkApiStatus();
    
    // Initialize event listeners
    initEventListeners();
});

