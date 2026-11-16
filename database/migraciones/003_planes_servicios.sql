-- ============================================================
-- MIGRACIÓN 003: PLANES COMERCIALES (ESTRICTAMENTE 3 PLANES FIJOS)
-- Base de datos: diegoluque_db
-- ============================================================

CREATE TABLE IF NOT EXISTS planes_servicios (
  id INT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  prefijo_precio VARCHAR(30) DEFAULT '',
  precio INT NOT NULL DEFAULT 0,
  tiene_descuento TINYINT(1) DEFAULT 0,
  precio_anterior INT DEFAULT NULL,
  etiqueta_descuento VARCHAR(40) DEFAULT '',
  subtitulo_badge VARCHAR(120) DEFAULT '',
  badge_superior VARCHAR(80) DEFAULT '',
  estilo_tarjeta ENUM('normal', 'recommended', 'software') DEFAULT 'normal',
  caracteristicas JSON NOT NULL,
  texto_boton VARCHAR(80) DEFAULT 'Cotizar este plan',
  es_software TINYINT(1) DEFAULT 0,
  actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
