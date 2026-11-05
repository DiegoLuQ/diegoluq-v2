-- ============================================================
-- MIGRACIÓN 002: PORTAFOLIO AUTOADMINISTRABLE (CON HASTA 3 IMÁGENES WEBP 4:3)
-- Base de datos: diegoluque_db
-- ============================================================

CREATE TABLE IF NOT EXISTS portafolio_proyectos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(160) NOT NULL,
  categoria VARCHAR(100) NOT NULL DEFAULT 'Software a Medida',
  descripcion TEXT NOT NULL,
  etiqueta_visual VARCHAR(100) DEFAULT 'Desarrollo a Medida',
  enlace VARCHAR(255) DEFAULT '',
  plan_sugerido VARCHAR(120) DEFAULT 'Software a Medida (Desde $250.000 CLP)',
  imagenes JSON DEFAULT NULL,
  orden INT DEFAULT 0,
  activo TINYINT(1) DEFAULT 1,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

