// Usar API_BASE de config.js si existe, sino definirla


// Estado
let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user'));

// Elementos DOM
const sections = document.querySelectorAll('.section');
const navLinks = document.querySelectorAll('.nav-link');
const logoutBtn = document.getElementById('logout-btn');
const userName = document.getElementById('user-name');
const booksGrid = document.getElementById('books-grid');
const featuredBooks = document.getElementById('featured-books');
const loansList = document.getElementById('loans-list');

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    console.log('✅ app-usuario.js cargado');
    
    if (!token || !user) {
        console.log('❌ No autenticado, redirigiendo...');
        window.location.href = '/';
        return;
    }

    console.log('✅ Usuario autenticado:', user);
    userName.textContent = user.nombre;
    initializeApp();
});

function initializeApp() {
    console.log('🔄 Inicializando aplicación...');
    setupEventListeners();
    loadBooks();
    loadMyLoans();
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

    // Logout
    logoutBtn.addEventListener('click', handleLogout);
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

// Cargar libros
async function loadBooks() {
    console.log('📚 Cargando libros...');
    try {
        const response = await fetch(`${API_BASE}/libros`);
        console.log('📡 Respuesta de la API:', response);
        
        const books = await response.json();
        console.log('📖 Libros recibidos:', books);
        
        if (response.ok) {
            displayBooks(books, booksGrid);
            const featured = books.slice(0, 6);
            displayBooks(featured, featuredBooks);
        } else {
            console.error('❌ Error en la respuesta:', books);
        }
    } catch (error) {
        console.error('❌ Error cargando libros:', error);
    }
}

function displayBooks(books, container) {
    console.log('🎨 Mostrando libros en contenedor:', container.id);
    console.log('📚 Libros a mostrar:', books);
    
    container.innerHTML = '';
    
    if (books.length === 0) {
        container.innerHTML = '<p>No hay libros disponibles</p>';
        console.log('📭 No hay libros para mostrar');
        return;
    }
    
    books.forEach(book => {
        const bookCard = document.createElement('div');
        bookCard.className = 'book-card';
        
        bookCard.innerHTML = `
            <div class="book-title">${book.titulo}</div>
            <div class="book-author">${book.autor}</div>
            <div class="book-quantity">Disponibles: ${book.cantidad}</div>
            <div class="book-actions">
                <button class="btn btn-primary borrow-btn" data-id="${book.id_libro}" ${book.cantidad <= 0 ? 'disabled' : ''}>
                    ${book.cantidad <= 0 ? 'No disponible' : 'Solicitar préstamo'}
                </button>
            </div>
        `;
        
        container.appendChild(bookCard);
    });
    
    // Event listeners para botones de préstamo
    document.querySelectorAll('.borrow-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const bookId = btn.getAttribute('data-id');
            borrowBook(bookId);
        });
    });
    
    console.log('✅ Libros mostrados correctamente');
}

// Solicitar préstamo
async function borrowBook(bookId) {
    console.log('🔄 Solicitando préstamo para libro ID:', bookId);
    
    const fechaPrestamo = new Date().toISOString().split('T')[0];
    const fechaDevolucion = new Date();
    fechaDevolucion.setDate(fechaDevolucion.getDate() + 14);
    const fechaDevolucionStr = fechaDevolucion.toISOString().split('T')[0];
    
    try {
        const response = await authenticatedFetch(`${API_BASE}/prestamos`, {
            method: 'POST',
            body: JSON.stringify({
                id_libro: bookId,
                fecha_prestamo: fechaPrestamo,
                fecha_devolucion: fechaDevolucionStr
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Préstamo registrado exitosamente');
            loadBooks();
            loadMyLoans();
        } else {
            alert(data.message || 'Error al registrar el préstamo');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

// Cargar préstamos del usuario
async function loadMyLoans() {
    try {
        const response = await authenticatedFetch(`${API_BASE}/prestamos/mis-prestamos`);
        const loans = await response.json();
        
        if (response.ok) {
            displayLoans(loans);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

function displayLoans(loans) {
    loansList.innerHTML = '';
    
    if (loans.length === 0) {
        loansList.innerHTML = '<p>No tienes préstamos activos</p>';
        return;
    }
    
    const table = document.createElement('table');
    table.innerHTML = `
        <thead>
            <tr>
                <th>Libro</th>
                <th>Autor</th>
                <th>Fecha Préstamo</th>
                <th>Fecha Devolución</th>
                <th>Estado</th>
                <th>Acciones</th>
            </tr>
        </thead>
        <tbody>
            ${loans.map(loan => `
                <tr>
                    <td>${loan.titulo}</td>
                    <td>${loan.autor}</td>
                    <td>${loan.fecha_prestamo}</td>
                    <td>${loan.fecha_devolucion || 'Pendiente'}</td>
                    <td>${loan.fecha_devolucion ? 'Devuelto' : 'Activo'}</td>
                    <td>
                        ${!loan.fecha_devolucion ? 
                            `<button class="btn btn-success return-btn" data-id="${loan.id_prestamo}">Devolver</button>` : 
                            '-'
                        }
                    </td>
                </tr>
            `).join('')}
        </tbody>
    `;
    
    loansList.appendChild(table);
    
    // Event listeners para botones de devolución
    document.querySelectorAll('.return-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const loanId = btn.getAttribute('data-id');
            returnBook(loanId);
        });
    });
}

// Devolver libro
async function returnBook(loanId) {
    try {
        const response = await authenticatedFetch(`${API_BASE}/prestamos/${loanId}/devolver`, {
            method: 'PUT'
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Libro devuelto exitosamente');
            loadMyLoans();
            loadBooks();
        } else {
            alert(data.message || 'Error al devolver el libro');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}