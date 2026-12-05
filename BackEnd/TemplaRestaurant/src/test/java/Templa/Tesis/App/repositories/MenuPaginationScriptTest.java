package Templa.Tesis.App.repositories;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.support.EncodedResource;
import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.test.context.TestExecutionListeners;
import org.springframework.test.context.support.DependencyInjectionTestExecutionListener;
import org.springframework.test.context.transaction.TransactionalTestExecutionListener;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest(properties = {"spring.sql.init.mode=never", "spring.jpa.hibernate.ddl-auto=create-drop"})
@TestExecutionListeners(listeners = {DependencyInjectionTestExecutionListener.class, TransactionalTestExecutionListener.class},
        mergeMode = TestExecutionListeners.MergeMode.REPLACE_DEFAULTS)
class MenuPaginationScriptTest {
    @Autowired JdbcTemplate jdbc;

    private void runScript() {
        jdbc.execute((ConnectionCallback<Void>) connection -> {
            ScriptUtils.executeSqlScript(connection,
                    new EncodedResource(new FileSystemResource("scripts/menus-paginacion-h2.sql"), "UTF-8"));
            return null;
        });
    }

    @Test
    void repeatedRunsCreateDistinctBatchesWithValidCompositionAndDates() {
        jdbc.update("INSERT INTO platos(nombre, disponible, tipo_plato) VALUES ('Dish 1', true, 'PRINCIPAL'), ('Dish 2', true, 'PRINCIPAL')");
        jdbc.update("""
                INSERT INTO productos(nombre, tipo, unidad_medida, stock_actual, stock_minimo, stock_maximo, activo)
                VALUES ('Drink', 'BEBIDA', 'UNIDAD', 30, 1, 100, true),
                       ('Side', 'ACOMPAÑANTE', 'UNIDAD', 30, 1, 100, true)
                """);
        runScript();
        assertEquals(36, jdbc.queryForObject("SELECT COUNT(*) FROM menus", Integer.class));
        runScript();
        assertEquals(72, jdbc.queryForObject("SELECT COUNT(*) FROM menus", Integer.class));
        assertEquals(72, jdbc.queryForObject("SELECT COUNT(DISTINCT nombre) FROM menus", Integer.class));
        assertEquals(72, jdbc.queryForObject("SELECT COUNT(DISTINCT id_menu) FROM menu_detalle", Integer.class));
        assertEquals(58, jdbc.queryForObject("SELECT COUNT(*) FROM menus WHERE activo", Integer.class));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM menus WHERE disponible_hasta < disponible_desde", Integer.class));
        assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM menus WHERE disponible_desde > CURRENT_DATE", Integer.class) > 0);
        assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM menus WHERE disponible_hasta < CURRENT_DATE", Integer.class) > 0);
        assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM menus WHERE disponible_hasta IS NULL", Integer.class) > 0);
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM menu_detalle WHERE (id_plato IS NULL) = (id_producto IS NULL)", Integer.class));
    }

    @Test
    void missingAvailableDishesDoNotCreateEmptyMenus() {
        runScript();
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM menus", Integer.class));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM menu_detalle", Integer.class));
    }
}
