// Elementos DOM para autenticación
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginAlert = document.getElementById('login-alert');
const registerAlert = document.getElementById('register-alert');
const loginSection = document.getElementById('login-section');
const registerSection = document.getElementById('register-section');
const showRegisterBtn = document.getElementById('show-register');
const showLoginBtn = document.getElementById('show-login');

// Configurar event listeners
document.addEventListener('DOMContentLoaded', () => {
    if (loginForm) loginForm.addEventListener('submit', handleLogin);
    if (registerForm) registerForm.addEventListener('submit', handleRegister);
    if (showRegisterBtn) showRegisterBtn.addEventListener('click', showRegister);
    if (showLoginBtn) showLoginBtn.addEventListener('click', showLogin);
});

function showRegister(e) {
    e.preventDefault();
    loginSection.classList.add('hidden');
    registerSection.classList.remove('hidden');
}

function showLogin(e) {
    e.preventDefault();
    registerSection.classList.add('hidden');
    loginSection.classList.remove('hidden');
}

// Manejo de login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const response = await fetch(`${API_BASE}/usuarios/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Login exitoso
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.usuario));
            
            // Redirigir según el rol
            if (data.usuario.rol === 'admin') {
                window.location.href = '/admin.html';
            } else {
                window.location.href = '/usuario.html';
            }
        } else {
            showAlert(loginAlert, data.message || 'Error al iniciar sesión', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showAlert(loginAlert, 'Error de conexión', 'error');
    }
}

// Manejo de registro
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const rol = document.getElementById('register-role').value;
    
    try {
        const response = await fetch(`${API_BASE}/usuarios/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nombre: name, email, password, rol })
        });
        
        const data = await response.text();
        
        if (response.ok) {
            showAlert(registerAlert, 'Usuario registrado exitosamente. Ahora puedes iniciar sesión.', 'success');
            registerForm.reset();
            setTimeout(() => {
                showLogin();
            }, 2000);
        } else {
            showAlert(registerAlert, data || 'Error al registrar usuario', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showAlert(registerAlert, 'Error de conexión', 'error');
    }
}

function showAlert(alertElement, message, type) {
    alertElement.textContent = message;
    alertElement.classList.remove('alert-success', 'alert-danger', 'hidden');
    alertElement.classList.add(type === 'success' ? 'alert-success' : 'alert-danger');
    alertElement.classList.remove('hidden');
    
    setTimeout(() => {
        alertElement.classList.add('hidden');
    }, 5000);
}