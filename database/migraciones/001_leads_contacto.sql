-- ============================================================
-- MIGRACIÓN 001: TABLA DE LEADS / SOLICITUDES DE CONTACTO
-- Base de datos: diegoluque_db
-- ============================================================

CREATE TABLE IF NOT EXISTS leads_contacto (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  telefono VARCHAR(50) DEFAULT 'No especificado',
  servicio VARCHAR(120) DEFAULT 'General',
  mensaje TEXT NOT NULL,
  ip_origen VARCHAR(64) DEFAULT NULL,
  user_agent VARCHAR(255) DEFAULT NULL,
  estado ENUM('nuevo', 'contactado', 'cotizado', 'cerrado', 'descartado') DEFAULT 'nuevo',
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_leads_estado ON leads_contacto(estado);
CREATE INDEX idx_leads_creado_en ON leads_contacto(creado_en);

