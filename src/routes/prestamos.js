const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

// Registrar un préstamo
router.post('/', authenticateToken, (req, res) => {
  const { id_libro, fecha_prestamo, fecha_devolucion } = req.body;
  const id_usuario = req.user.id_usuario;

  // Verificar si el libro está disponible
  db.query('SELECT cantidad FROM libros WHERE id_libro = ?', [id_libro], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al verificar la disponibilidad del libro.');
    }

    if (results.length === 0 || results[0].cantidad <= 0) {
      return res.status(400).send('El libro no está disponible para préstamo.');
    }

    // Registrar el préstamo
    const query = 'INSERT INTO prestamos (id_usuario, id_libro, fecha_prestamo, fecha_devolucion) VALUES (?, ?, ?, ?)';
    db.query(query, [id_usuario, id_libro, fecha_prestamo, fecha_devolucion], (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Error al registrar el préstamo.');
      }

      // Reducir la cantidad del libro
      db.query('UPDATE libros SET cantidad = cantidad - 1 WHERE id_libro = ?', [id_libro], (err) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Error al actualizar la cantidad de libros.');
        }

        res.status(201).json({ message: 'Préstamo registrado exitosamente', id_prestamo: results.insertId });
      });
    });
  });
});

// Obtener préstamos del usuario actual
router.get('/mis-prestamos', authenticateToken, (req, res) => {
  const id_usuario = req.user.id_usuario;
  
  const query = `
    SELECT p.*, l.titulo, l.autor 
    FROM prestamos p 
    JOIN libros l ON p.id_libro = l.id_libro 
    WHERE p.id_usuario = ? 
    ORDER BY p.fecha_prestamo DESC
  `;
  
  db.query(query, [id_usuario], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener los préstamos.');
    }
    res.json(results);
  });
});

// Marcar préstamo como devuelto
router.put('/:id/devolver', authenticateToken, (req, res) => {
  const { id } = req.params;
  const id_usuario = req.user.id_usuario;

  // Verificar si el préstamo pertenece al usuario
  db.query('SELECT * FROM prestamos WHERE id_prestamo = ? AND id_usuario = ?', [id, id_usuario], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al verificar el préstamo.');
    }

    if (results.length === 0) {
      return res.status(400).send('Préstamo no encontrado o no pertenece a este usuario.');
    }

    const prestamo = results[0];
    const fechaDevolucion = new Date().toISOString().split('T')[0];

    // Actualizar la fecha de devolución
    db.query('UPDATE prestamos SET fecha_devolucion = ? WHERE id_prestamo = ?', [fechaDevolucion, id], (err) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Error al marcar el libro como devuelto.');
      }

      // Incrementar la cantidad de libros disponibles
      db.query('UPDATE libros SET cantidad = cantidad + 1 WHERE id_libro = ?', [prestamo.id_libro], (err) => {
        if (err) {
          console.error(err);
          return res.status(500).send('Error al actualizar la cantidad de libros.');
        }

        res.status(200).json({ message: 'Préstamo marcado como devuelto.' });
      });
    });
  });
});

// ========== REPORTES (solo admin) ==========

// Reporte de libros populares
router.get('/reportes/libros-populares', authenticateToken, (req, res) => {
  // Verificar si es admin
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden ver los reportes.');
  }

  const query = `
    SELECT l.id_libro, l.titulo, l.autor, COUNT(p.id_prestamo) as total_prestamos
    FROM libros l 
    LEFT JOIN prestamos p ON l.id_libro = p.id_libro 
    GROUP BY l.id_libro, l.titulo, l.autor 
    ORDER BY total_prestamos DESC 
    LIMIT 10
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener el reporte de libros populares.');
    }
    res.json(results);
  });
});

// Reporte de préstamos activos
router.get('/reportes/prestamos-activos', authenticateToken, (req, res) => {
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden ver los reportes.');
  }

  const query = `
    SELECT p.*, l.titulo, l.autor, u.nombre as usuario_nombre
    FROM prestamos p 
    JOIN libros l ON p.id_libro = l.id_libro 
    JOIN usuarios u ON p.id_usuario = u.id_usuario 
    WHERE p.fecha_devolucion IS NULL 
    ORDER BY p.fecha_prestamo DESC
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener los préstamos activos.');
    }
    res.json(results);
  });
});

// Reporte de estadísticas generales
router.get('/reportes/estadisticas', authenticateToken, (req, res) => {
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden ver las estadísticas.');
  }

  const query = `
    SELECT 
      COUNT(*) as total_prestamos,
      SUM(CASE WHEN fecha_devolucion IS NULL THEN 1 ELSE 0 END) as prestamos_activos,
      SUM(CASE WHEN fecha_devolucion IS NOT NULL THEN 1 ELSE 0 END) as prestamos_completados
    FROM prestamos
  `;
  
  db.query(query, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener las estadísticas de préstamos.');
    }
    res.json(results[0]);
  });
});

module.exports = router;