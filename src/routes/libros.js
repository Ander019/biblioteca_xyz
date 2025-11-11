const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authenticateToken = require('../middleware/auth');

// Obtener todos los libros (público)
router.get('/', (req, res) => {
  db.query('SELECT * FROM libros', (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener los libros.');
    }
    res.json(results);
  });
});

// Obtener un libro por ID
router.get('/:id', (req, res) => {
  const { id } = req.params;
  db.query('SELECT * FROM libros WHERE id_libro = ?', [id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener el libro.');
    }
    if (results.length === 0) {
      return res.status(404).send('Libro no encontrado.');
    }
    res.json(results[0]);
  });
});

// Crear un nuevo libro (solo admin)
router.post('/', authenticateToken, (req, res) => {
  // Verificar si es admin
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden crear libros.');
  }

  const { titulo, autor, cantidad, fecha_ingreso } = req.body;
  const query = 'INSERT INTO libros (titulo, autor, cantidad, fecha_ingreso) VALUES (?, ?, ?, ?)';
  
  db.query(query, [titulo, autor, cantidad, fecha_ingreso || new Date()], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al crear el libro.');
    }
    res.status(201).json({ 
      message: 'Libro creado exitosamente', 
      id_libro: results.insertId,
      libro: { id_libro: results.insertId, titulo, autor, cantidad, fecha_ingreso }
    });
  });
});

// Actualizar un libro (solo admin)
router.put('/:id', authenticateToken, (req, res) => {
  // Verificar si es admin
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden actualizar libros.');
  }

  const { id } = req.params;
  const { titulo, autor, cantidad } = req.body;
  
  const query = 'UPDATE libros SET titulo = ?, autor = ?, cantidad = ? WHERE id_libro = ?';
  db.query(query, [titulo, autor, cantidad, id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al actualizar el libro.');
    }
    if (results.affectedRows === 0) {
      return res.status(404).send('Libro no encontrado.');
    }
    res.json({ message: 'Libro actualizado exitosamente' });
  });
});

// Eliminar un libro (solo admin)
router.delete('/:id', authenticateToken, (req, res) => {
  // Verificar si es admin
  if (req.user.rol !== 'admin') {
    return res.status(403).send('Solo los administradores pueden eliminar libros.');
  }

  const { id } = req.params;
  
  // Verificar si el libro tiene préstamos activos
  db.query('SELECT * FROM prestamos WHERE id_libro = ? AND fecha_devolucion IS NULL', [id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al verificar préstamos.');
    }
    
    if (results.length > 0) {
      return res.status(400).send('No se puede eliminar el libro porque tiene préstamos activos.');
    }
    
    // Eliminar el libro
    db.query('DELETE FROM libros WHERE id_libro = ?', [id], (err, results) => {
      if (err) {
        console.error(err);
        return res.status(500).send('Error al eliminar el libro.');
      }
      if (results.affectedRows === 0) {
        return res.status(404).send('Libro no encontrado.');
      }
      res.json({ message: 'Libro eliminado exitosamente' });
    });
  });
});

module.exports = router;