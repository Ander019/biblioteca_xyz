const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middlewares
app.use(cors());
app.use(bodyParser.json());

// Servir archivos estáticos CORREGIDO
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Servir archivos JS específicamente
app.use('/js', express.static(path.join(__dirname, '..', 'frontend', 'js')));
app.use('/css', express.static(path.join(__dirname, '..', 'frontend', 'css')));

// Rutas de la API
app.use('/api/libros', require('./routes/libros'));
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/prestamos', require('./routes/prestamos'));

// Rutas principales
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

app.get('/usuario.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'usuario.html'));
});

app.get('/admin.html', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'admin.html'));
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor funcionando en http://localhost:${PORT}`);
});