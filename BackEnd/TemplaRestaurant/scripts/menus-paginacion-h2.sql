-- Ejecutar todo el script en H2 Console, conectado a la base del backend.
-- Cada ejecucion crea un lote nuevo; no modifica ni borra registros existentes.
-- Requiere al menos un plato disponible, sin fecha de baja.
-- Las bebidas, los acompanantes y el segundo plato son opcionales.
-- 36 menus = 3 paginas de 12. Cambiar @cantidad para generar otro volumen.

SET @cantidad = 36;
SET @lote = CONCAT('TEST-MENU-', SUBSTRING(CAST(RANDOM_UUID() AS VARCHAR), 1, 8));
SET @plato = (SELECT MIN(id) FROM platos WHERE disponible = TRUE AND fecha_baja IS NULL);
SET @otro_plato = (SELECT MIN(id) FROM platos WHERE disponible = TRUE AND fecha_baja IS NULL AND id <> @plato);
SET @bebida = (SELECT MIN(id) FROM productos WHERE tipo = 'BEBIDA' AND activo = TRUE);
SET @acompanante = (SELECT MIN(id) FROM productos WHERE tipo = 'ACOMPAÑANTE' AND activo = TRUE);

INSERT INTO menus (nombre, descripcion, precio, disponible_desde, disponible_hasta, activo)
SELECT
    CONCAT(@lote, ' / Menu ', LPAD(CAST(X AS VARCHAR), GREATEST(3, LENGTH(CAST(@cantidad AS VARCHAR))), '0')),
    CONCAT('Menu de prueba ', X, ' para revisar cards, lista, filtros y paginacion.'),
    6500 + X * 650,
    CASE MOD(X, 6)
        WHEN 0 THEN DATEADD('DAY', -30, CURRENT_DATE)
        WHEN 1 THEN DATEADD('DAY', 7, CURRENT_DATE)
        ELSE DATEADD('DAY', -7, CURRENT_DATE)
    END,
    CASE MOD(X, 6)
        WHEN 0 THEN DATEADD('DAY', -1, CURRENT_DATE)
        WHEN 1 THEN DATEADD('DAY', 30, CURRENT_DATE)
        WHEN 2 THEN NULL
        ELSE DATEADD('DAY', 14, CURRENT_DATE)
    END,
    MOD(X, 5) <> 0
FROM SYSTEM_RANGE(1, @cantidad)
WHERE @plato IS NOT NULL;

-- Los IDs de platos y productos se guardan por separado, sin datos ficticios.
INSERT INTO menu_detalle (id_menu, id_plato, id_producto)
SELECT id, @plato, NULL FROM menus WHERE nombre LIKE CONCAT(@lote, ' / %');

INSERT INTO menu_detalle (id_menu, id_plato, id_producto)
SELECT id, @otro_plato, NULL FROM menus
WHERE nombre LIKE CONCAT(@lote, ' / %') AND @otro_plato IS NOT NULL AND MOD(id, 3) = 0;

INSERT INTO menu_detalle (id_menu, id_plato, id_producto)
SELECT id, NULL, @bebida FROM menus
WHERE nombre LIKE CONCAT(@lote, ' / %') AND @bebida IS NOT NULL;

INSERT INTO menu_detalle (id_menu, id_plato, id_producto)
SELECT id, NULL, @acompanante FROM menus
WHERE nombre LIKE CONCAT(@lote, ' / %') AND @acompanante IS NOT NULL AND MOD(id, 2) = 0;

SELECT @lote AS lote_creado, COUNT(*) AS menus_agregados,
       COALESCE(SUM(CASE WHEN activo THEN 1 ELSE 0 END), 0) AS activos,
       COALESCE(SUM(CASE WHEN NOT activo THEN 1 ELSE 0 END), 0) AS inactivos,
       CASE WHEN @plato IS NULL THEN 'Sin platos disponibles: no se creo ningun menu'
            ELSE 'Lote creado correctamente' END AS resultado
FROM menus WHERE nombre LIKE CONCAT(@lote, ' / %');
