// Usar API_BASE de config.js si existe, sino definirla
const API_BASE = window.API_BASE || '/api';

// Estado
let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user'));

// Elementos DOM
const sections = document.querySelectorAll('.section');
const navLinks = document.querySelectorAll('.nav-link');
const logoutBtn = document.getElementById('logout-btn');
const adminName = document.getElementById('admin-name');

// Elementos para gestión de libros
const addBookBtn = document.getElementById('add-book-btn');
const bookForm = document.getElementById('book-form');
const bookFormElement = document.getElementById('book-form-element');
const formTitle = document.getElementById('form-title');
const cancelFormBtn = document.getElementById('cancel-form');
const booksTableBody = document.getElementById('books-table-body');

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    console.log('✅ app-admin.js cargado');
    
    if (!token || !user || user.rol !== 'admin') {
        console.log('❌ No autenticado o no es admin, redirigiendo...');
        window.location.href = '/';
        return;
    }

    console.log('✅ Admin autenticado:', user);
    adminName.textContent = user.nombre;
    initializeApp();
});

function initializeApp() {
    console.log('🔄 Inicializando aplicación admin...');
    setupEventListeners();
    loadDashboard();
}

function setupEventListeners() {
    // Navegación
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const sectionId = link.getAttribute('data-section');
            showSection(sectionId);
            
            // Cargar datos específicos de cada sección
            if (sectionId === 'books-admin') {
                loadBooksAdmin();
            } else if (sectionId === 'reports') {
                loadReports();
            }
        });
    });

    // Logout
    logoutBtn.addEventListener('click', handleLogout);

    // Gestión de libros
    if (addBookBtn) addBookBtn.addEventListener('click', showAddBookForm);
    if (cancelFormBtn) cancelFormBtn.addEventListener('click', hideBookForm);
    if (bookFormElement) bookFormElement.addEventListener('submit', handleBookFormSubmit);
}

function showSection(sectionId) {
    sections.forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
}

function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

// Función para peticiones autenticadas
async function authenticatedFetch(url, options = {}) {
    const defaultOptions = {
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            ...options.headers
        }
    };
    return fetch(url, { ...defaultOptions, ...options });
}

// Cargar dashboard
async function loadDashboard() {
    try {
        console.log('📊 Cargando dashboard...');
        
        // Cargar todas las estadísticas en paralelo
        const [booksRes, loansStatsRes, usersStatsRes, activeLoansRes] = await Promise.all([
            fetch(`${API_BASE}/libros`),
            authenticatedFetch(`${API_BASE}/prestamos/reportes/estadisticas`),
            authenticatedFetch(`${API_BASE}/usuarios/estadisticas`),
            authenticatedFetch(`${API_BASE}/prestamos/reportes/prestamos-activos`)
        ]);

        const books = await booksRes.json();
        let loansStats = { total_prestamos: 0, prestamos_activos: 0, prestamos_completados: 0 };
        let usersStats = { total_usuarios: 0, total_admins: 0, total_usuarios_normales: 0 };
        let activeLoans = [];

        if (loansStatsRes.ok) {
            loansStats = await loansStatsRes.json();
            console.log('📈 Estadísticas de préstamos:', loansStats);
        } else {
            console.warn('⚠️ No se pudieron cargar las estadísticas de préstamos');
        }

        if (usersStatsRes.ok) {
            usersStats = await usersStatsRes.json();
            console.log('👥 Estadísticas de usuarios:', usersStats);
        } else {
            console.warn('⚠️ No se pudieron cargar las estadísticas de usuarios');
        }

        if (activeLoansRes.ok) {
            activeLoans = await activeLoansRes.json();
        }

        // Actualizar la interfaz
        document.getElementById('total-books').textContent = books.length;
        document.getElementById('active-loans').textContent = loansStats.prestamos_activos || activeLoans.length;
        document.getElementById('total-users').textContent = usersStats.total_usuarios || 'N/A';
        
        console.log('✅ Dashboard cargado correctamente');
        
    } catch (error) {
        console.error('❌ Error cargando dashboard:', error);
    }
}

// Cargar libros para administración
async function loadBooksAdmin() {
    try {
        const response = await fetch(`${API_BASE}/libros`);
        const books = await response.json();
        
        if (response.ok) {
            displayBooksAdmin(books);
        }
    } catch (error) {
        console.error('Error cargando libros admin:', error);
    }
}

function displayBooksAdmin(books) {
    booksTableBody.innerHTML = '';
    
    if (books.length === 0) {
        booksTableBody.innerHTML = '<tr><td colspan="4">No hay libros en el sistema</td></tr>';
        return;
    }
    
    books.forEach(book => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${book.titulo}</td>
            <td>${book.autor}</td>
            <td>${book.cantidad}</td>
            <td>
                <button class="btn btn-primary edit-btn" data-id="${book.id_libro}">Editar</button>
                <button class="btn btn-danger delete-btn" data-id="${book.id_libro}">Eliminar</button>
            </td>
        `;
        booksTableBody.appendChild(row);
    });
    
    // Event listeners
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const bookId = btn.getAttribute('data-id');
            editBook(bookId);
        });
    });
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const bookId = btn.getAttribute('data-id');
            deleteBook(bookId);
        });
    });
}

// Mostrar formulario para agregar libro
function showAddBookForm() {
    formTitle.textContent = 'Agregar Nuevo Libro';
    bookFormElement.reset();
    document.getElementById('book-id').value = '';
    bookForm.classList.remove('hidden');
}

// Ocultar formulario
function hideBookForm() {
    bookForm.classList.add('hidden');
}

// Manejar envío del formulario de libro
async function handleBookFormSubmit(e) {
    e.preventDefault();
    
    const bookId = document.getElementById('book-id').value;
    const titulo = document.getElementById('book-title').value;
    const autor = document.getElementById('book-author').value;
    const cantidad = document.getElementById('book-quantity').value;
    
    try {
        let response;
        if (bookId) {
            // Editar libro existente
            response = await authenticatedFetch(`${API_BASE}/libros/${bookId}`, {
                method: 'PUT',
                body: JSON.stringify({ titulo, autor, cantidad: parseInt(cantidad) })
            });
        } else {
            // Crear nuevo libro
            response = await authenticatedFetch(`${API_BASE}/libros`, {
                method: 'POST',
                body: JSON.stringify({ 
                    titulo, 
                    autor, 
                    cantidad: parseInt(cantidad), 
                    fecha_ingreso: new Date().toISOString().split('T')[0] 
                })
            });
        }
        
        const data = await response.json();
        
        if (response.ok) {
            alert(bookId ? 'Libro actualizado exitosamente' : 'Libro creado exitosamente');
            hideBookForm();
            loadBooksAdmin();
            loadDashboard(); // Actualizar estadísticas
        } else {
            alert(data.message || 'Error al guardar el libro');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

// Función para editar libro
async function editBook(bookId) {
    try {
        const response = await fetch(`${API_BASE}/libros/${bookId}`);
        const book = await response.json();
        
        if (response.ok) {
            formTitle.textContent = 'Editar Libro';
            document.getElementById('book-id').value = book.id_libro;
            document.getElementById('book-title').value = book.titulo;
            document.getElementById('book-author').value = book.autor;
            document.getElementById('book-quantity').value = book.cantidad;
            bookForm.classList.remove('hidden');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al cargar el libro');
    }
}

// Función para eliminar libro
async function deleteBook(bookId) {
    if (!confirm('¿Estás seguro de que quieres eliminar este libro?')) {
        return;
    }
    
    try {
        const response = await authenticatedFetch(`${API_BASE}/libros/${bookId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Libro eliminado exitosamente');
            loadBooksAdmin();
            loadDashboard(); // Actualizar estadísticas
        } else {
            alert(data.message || 'Error al eliminar el libro');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

// Cargar reportes
async function loadReports() {
    try {
        console.log('📊 Cargando reportes...');
        
        const response = await authenticatedFetch(`${API_BASE}/prestamos/reportes/libros-populares`);
        
        if (!response.ok) {
            console.warn('⚠️ No se pudo cargar el reporte de libros populares:', response.status);
            document.getElementById('popular-books').innerHTML = `
                <div class="alert alert-danger">
                    <p>No se pudieron cargar los reportes. El endpoint puede no estar disponible.</p>
                    <p>Estado: ${response.status} - ${response.statusText}</p>
                </div>
            `;
            return;
        }
        
        const popularBooks = await response.json();
        console.log('📚 Libros populares:', popularBooks);
        
        displayPopularBooks(popularBooks);
        
    } catch (error) {
        console.error('❌ Error cargando reportes:', error);
        document.getElementById('popular-books').innerHTML = `
            <div class="alert alert-danger">
                <p>Error al cargar los reportes: ${error.message}</p>
                <p>Verifica que el servidor esté funcionando correctamente.</p>
            </div>
        `;
    }
}

function displayPopularBooks(books) {
    const container = document.getElementById('popular-books');
    container.innerHTML = '';
    
    if (books.length === 0) {
        container.innerHTML = '<p>No hay datos de préstamos</p>';
        return;
    }
    
    const table = document.createElement('table');
    table.innerHTML = `
        <thead>
            <tr>
                <th>Libro</th>
                <th>Autor</th>
                <th>Total Préstamos</th>
            </tr>
        </thead>
        <tbody>
            ${books.map(book => `
                <tr>
                    <td>${book.titulo}</td>
                    <td>${book.autor}</td>
                    <td>${book.total_prestamos || 0}</td>
                </tr>
            `).join('')}
        </tbody>
    `;
    
    container.appendChild(table);
}