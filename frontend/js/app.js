// Configuración global
const API_BASE = CONFIG.API_BASE;

// Estado de la aplicación
let currentUser = null;
let token = localStorage.getItem('token');

// Elementos DOM
const sections = document.querySelectorAll('.section');
const navLinks = document.querySelectorAll('.nav-link');
const loginBtn = document.getElementById('login-btn');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');
const guestButtons = document.getElementById('guest-buttons');
const userInfo = document.getElementById('user-info');
const userName = document.getElementById('user-name');
const loansLink = document.getElementById('loans-link');

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
});

function initializeApp() {
    // Verificar autenticación al cargar la página
    if (token) {
        verifyToken();
    }
    
    // Cargar libros iniciales
    loadBooks();
}

function setupEventListeners() {
    // Navegación
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const sectionId = link.getAttribute('data-section');
            showSection(sectionId);
        });
    });
    
    // Botones de autenticación
    loginBtn.addEventListener('click', () => showSection('login'));
    registerBtn.addEventListener('click', () => showSection('register'));
    logoutBtn.addEventListener('click', handleLogout);
    
    // Navegación a préstamos
    loansLink.addEventListener('click', (e) => {
        e.preventDefault();
        if (!token) {
            showSection('login');
            return;
        }
        showSection('loans');
        loadLoans();
    });
}

// Funciones de navegación
function showSection(sectionId) {
    sections.forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
}

// Verificar token JWT
async function verifyToken() {
    try {
        const response = await fetch(`${API_BASE}/libros`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            updateUIForAuthenticatedUser();
        } else {
            localStorage.removeItem('token');
            token = null;
        }
    } catch (error) {
        console.error('Error verificando token:', error);
        localStorage.removeItem('token');
        token = null;
    }
}

// Actualizar UI según estado de autenticación
function updateUIForAuthenticatedUser() {
    guestButtons.classList.add('hidden');
    userInfo.classList.remove('hidden');
    loansLink.classList.remove('hidden');
    userName.textContent = 'Usuario';
}

function updateUIForGuest() {
    guestButtons.classList.remove('hidden');
    userInfo.classList.add('hidden');
    loansLink.classList.add('hidden');
    showSection('home');
}

// Manejo de logout
function handleLogout() {
    localStorage.removeItem('token');
    token = null;
    currentUser = null;
    updateUIForGuest();
}

// Función utilitaria para hacer peticiones autenticadas
async function authenticatedFetch(url, options = {}) {
    if (!token) {
        throw new Error('No autenticado');
    }
    
    const defaultOptions = {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...options.headers
        }
    };
    
    return fetch(url, { ...defaultOptions, ...options });
}