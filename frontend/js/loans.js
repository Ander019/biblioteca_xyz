// Elementos DOM para préstamos
const loansList = document.getElementById('loans-list');

// Cargar préstamos del usuario
async function loadLoans() {
    if (!token) return;
    
    try {
        // Nota: Necesitaríamos implementar un endpoint en el backend para obtener los préstamos por usuario
        loansList.innerHTML = `
            <div class="alert alert-success">
                <h3>Información sobre préstamos</h3>
                <p>Para ver tus préstamos, necesitaríamos implementar un endpoint específico en el backend.</p>
                <p>Actualmente, la aplicación permite:</p>
                <ul>
                    <li>Registrar nuevos préstamos</li>
                    <li>Marcar préstamos como devueltos</li>
                    <li>Actualizar el inventario de libros automáticamente</li>
                </ul>
                <p>Para implementar la visualización de préstamos, se necesitaría crear un endpoint como <code>GET /api/prestamos/usuario/:id</code></p>
            </div>
        `;
    } catch (error) {
        console.error('Error:', error);
        loansList.innerHTML = '<p>Error al cargar los préstamos</p>';
    }
}