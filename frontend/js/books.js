// Elementos DOM para libros
const booksGrid = document.getElementById('books-grid');
const featuredBooks = document.getElementById('featured-books');

// Cargar libros desde la API
async function loadBooks() {
    try {
        const response = await fetch(`${API_BASE}/libros`);
        const books = await response.json();
        
        if (response.ok) {
            displayBooks(books, booksGrid);
            
            // Mostrar algunos libros destacados en la página de inicio
            const featured = books.slice(0, 6);
            displayBooks(featured, featuredBooks);
        } else {
            console.error('Error cargando libros');
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Mostrar libros en el contenedor especificado
function displayBooks(books, container) {
    container.innerHTML = '';
    
    if (books.length === 0) {
        container.innerHTML = '<p>No hay libros disponibles</p>';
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
    
    // Agregar event listeners a los botones de préstamo
    document.querySelectorAll('.borrow-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (!token) {
                showSection('login');
                return;
            }
            
            const bookId = btn.getAttribute('data-id');
            borrowBook(bookId);
        });
    });
}

// Solicitar préstamo de un libro
async function borrowBook(bookId) {
    if (!token) {
        alert('Debes iniciar sesión para solicitar un préstamo');
        showSection('login');
        return;
    }
    
    const fechaPrestamo = new Date().toISOString().split('T')[0];
    const fechaDevolucion = new Date();
    fechaDevolucion.setDate(fechaDevolucion.getDate() + 14); // 2 semanas después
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
            loadBooks(); // Recargar libros para actualizar disponibilidad
            loadLoans(); // Cargar préstamos del usuario
        } else {
            alert(data.message || 'Error al registrar el préstamo');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}