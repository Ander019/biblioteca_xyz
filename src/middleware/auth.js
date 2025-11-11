const jwt = require('jsonwebtoken');
const JWT_SECRET = 'tu_clave_secreta'; // Asegúrate de que esta clave sea la misma

const authenticateToken = (req, res, next) => {
  const token = req.header('Authorization');

  console.log('Token recibido en el encabezado:', token);  // Para depuración

  if (!token) {
    return res.status(403).send('Acceso denegado');
  }

  // Extraer el token del encabezado Authorization: "Bearer <token>"
  const tokenValue = token.split(' ')[1];  // Esto debería extraer solo el token después de "Bearer"

  if (!tokenValue) {
    return res.status(403).send('Acceso denegado, token mal formado');
  }

  // Verificar el token JWT
  jwt.verify(tokenValue, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).send('Token inválido');
    }
    req.user = user; // Agregar los datos del usuario a la solicitud
    next();  // Pasar a la siguiente función (ruta)
  });
};

module.exports = authenticateToken;
