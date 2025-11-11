const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

const JWT_SECRET = 'tu_clave_secreta';

// Registro de usuario CON ROL
router.post('/register', (req, res) => {
  const { nombre, email, password, rol } = req.body;

  // Verificar si el usuario ya existe
  db.query('SELECT * FROM usuarios WHERE email = ?', [email], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error en la base de datos');
    }
    if (results.length > 0) {
      return res.status(400).send('El usuario ya existe');
    }

    // Encriptar la contraseña
    bcrypt.hash(password, 10, (err, hashedPassword) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Error al encriptar la contraseña');
      }

      // Insertar el nuevo usuario CON ROL
      const query = 'INSERT INTO usuarios (nombre, email, password, rol) VALUES (?, ?, ?, ?)';
      db.query(query, [nombre, email, hashedPassword, rol || 'usuario'], (err, results) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Error al registrar el usuario');
        }
        res.status(201).send('Usuario registrado exitosamente');
      });
    });
  });
});

// Login de usuario (devuelve rol)
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  // Buscar el usuario en la base de datos
  db.query('SELECT * FROM usuarios WHERE email = ?', [email], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error en la base de datos');
    }
    if (results.length === 0) {
      return res.status(400).send('Usuario no encontrado');
    }

    const user = results[0];

    // Verificar la contraseña
    bcrypt.compare(password, user.password, (err, isMatch) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Error al verificar la contraseña');
      }
      if (!isMatch) {
        return res.status(400).send('Contraseña incorrecta');
      }

      // Crear el token JWT CON ROL
      const token = jwt.sign({ 
        id_usuario: user.id_usuario,
        rol: user.rol 
      }, JWT_SECRET, { expiresIn: '1h' });

      res.json({ 
        token,
        usuario: {
          id: user.id_usuario,
          nombre: user.nombre,
          email: user.email,
          rol: user.rol
        }
      });
    });
  });
});

// Añade esto al final del archivo, antes de module.exports

// Obtener todos los usuarios (solo admin)
router.get('/', authenticateToken, (req, res) => {
  // Verificar si es admin
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden ver los usuarios.');
  }

  db.query('SELECT id_usuario, nombre, email, rol FROM usuarios', (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener los usuarios.');
    }
    res.json(results);
  });
});

// Obtener estadísticas de usuarios (solo admin)
router.get('/estadisticas', authenticateToken, (req, res) => {
  // Verificar si es admin
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden ver las estadísticas.');
  }

  const query = `
    SELECT 
      COUNT(*) as total_usuarios,
      SUM(CASE WHEN rol = 'admin' THEN 1 ELSE 0 END) as total_admins,
      SUM(CASE WHEN rol = 'usuario' THEN 1 ELSE 0 END) as total_usuarios_normales
    FROM usuarios
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener las estadísticas de usuarios.');
    }
    res.json(results[0]);
  });
});

// Añade esto al final del archivo, antes de module.exports

// Obtener todos los usuarios (solo admin)
router.get('/', authenticateToken, (req, res) => {
  // Verificar si es admin
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden ver los usuarios.');
  }

  db.query('SELECT id_usuario, nombre, email, rol FROM usuarios', (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener los usuarios.');
    }
    res.json(results);
  });
});

// Obtener estadísticas de usuarios (solo admin)
router.get('/estadisticas', authenticateToken, (req, res) => {
  // Verificar si es admin
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden ver las estadísticas.');
  }

  const query = `
    SELECT 
      COUNT(*) as total_usuarios,
      SUM(CASE WHEN rol = 'admin' THEN 1 ELSE 0 END) as total_admins,
      SUM(CASE WHEN rol = 'usuario' THEN 1 ELSE 0 END) as total_usuarios_normales
    FROM usuarios
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener las estadísticas de usuarios.');
    }
    res.json(results[0]);
  });
});

module.exports = router;