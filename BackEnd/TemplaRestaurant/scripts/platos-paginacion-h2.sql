-- Ejecutar en H2 Console, conectado a la base del backend.
-- Cada ejecucion agrega un lote nuevo: no modifica ni borra platos existentes.
-- Requiere al menos un producto INSUMO activo (los datos iniciales ya lo incluyen).

SET @cantidad = 36;
SET @lote = CONCAT('TEST-PAG-', SUBSTRING(CAST(RANDOM_UUID() AS VARCHAR), 1, 8));
SET @insumo = (SELECT MIN(id) FROM productos WHERE tipo = 'INSUMO' AND activo = TRUE);

INSERT INTO platos (
    nombre, descripcion, precio, descuento, disponible,
    tipo_plato, foto, fecha_alta, user_alta, fecha_baja, user_baja
)
SELECT
    CONCAT(@lote, ' / Plato ', LPAD(CAST(X AS VARCHAR), 3, '0')),
    CONCAT('Plato de prueba ', X, ' para revisar tarjetas, filtros y paginacion.'),
    2500 + X * 450,
    0,
    MOD(X, 5) <> 0,
    CASE MOD(X, 4)
        WHEN 0 THEN 'ENTRADA'
        WHEN 1 THEN 'PRINCIPAL'
        WHEN 2 THEN 'POSTRE'
        ELSE 'BEBIDA'
    END,
    NULL, CURRENT_TIMESTAMP, 1, NULL, NULL
FROM SYSTEM_RANGE(1, @cantidad)
WHERE @insumo IS NOT NULL;

INSERT INTO platos_detalle (id_plato, id_producto, cantidad)
SELECT id, @insumo, 0.1
FROM platos
WHERE nombre LIKE CONCAT(@lote, ' / %');

SELECT @lote AS lote_creado, COUNT(*) AS platos_agregados
FROM platos
WHERE nombre LIKE CONCAT(@lote, ' / %');
