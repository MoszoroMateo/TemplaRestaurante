package Templa.Tesis.App.repositories;

import Templa.Tesis.App.Enums.TipoProducto;
import Templa.Tesis.App.entities.MenuEntity;
import Templa.Tesis.App.entities.PlatoEntity;
import Templa.Tesis.App.entities.ProductoEntity;
import Templa.Tesis.App.servicies.impl.MenuCatalogueService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestExecutionListeners;
import org.springframework.test.context.support.DependencyInjectionTestExecutionListener;
import org.springframework.test.context.transaction.TransactionalTestExecutionListener;
import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.*;

@DataJpaTest(properties = {"spring.sql.init.mode=never", "spring.jpa.hibernate.ddl-auto=create-drop"})
@TestExecutionListeners(listeners = {DependencyInjectionTestExecutionListener.class, TransactionalTestExecutionListener.class},
        mergeMode = TestExecutionListeners.MergeMode.REPLACE_DEFAULTS)
class MenuCatalogueRepositoryTest {
    @Autowired MenuRepository menus;
    @Autowired PlatoRepository dishes;
    @Autowired ProductoRepository products;

    @Test
    void countsMenusAcrossPagesAndReturnsZerosWhenEmpty() {
        assertEquals(0, menus.catalogueStats().getTotal());
        assertEquals(0, menus.catalogueStats().getActive());
        assertEquals(0, menus.catalogueStats().getInactive());
        for (int i = 0; i < 16; i++) {
            MenuEntity menu = new MenuEntity();
            menu.setNombre("Menu " + i);
            menu.setActivo(i < 10);
            menus.save(menu);
        }
        var stats = menus.catalogueStats();
        assertEquals(16, stats.getTotal());
        assertEquals(10, stats.getActive());
        assertEquals(6, stats.getInactive());
    }

    @Test
    void resolvesEligibleItemsIncludingInactiveOnesButExcludesSuppliesAndRemovedDishes() {
        for (int i = 0; i < 2; i++) {
            PlatoEntity dish = new PlatoEntity();
            dish.setNombre("Dish " + i);
            dish.setDisponible(false);
            if (i == 1) dish.setFechaBaja(LocalDateTime.now());
            dishes.save(dish);
        }
        for (TipoProducto type : TipoProducto.values()) {
            ProductoEntity product = new ProductoEntity();
            product.setNombre(type.name());
            product.setTipo(type);
            product.setActivo(false);
            product.setUnidadMedida(Templa.Tesis.App.Enums.UnidadMedida.UNIDAD);
            product.setStockActual(0.0);
            product.setStockMinimo(1.0);
            product.setStockMaximo(10.0);
            products.save(product);
        }
        var items = new MenuCatalogueService(menus, dishes, products).items();
        assertEquals(3, items.size());
        assertTrue(items.stream().anyMatch(item -> item.tipo().equals("PLATO")));
        assertTrue(items.stream().noneMatch(item -> item.tipo().equals("INSUMO")));
        assertTrue(items.stream().noneMatch(item -> item.nombre().equals("Dish 1")));
        assertTrue(items.stream().noneMatch(item -> item.disponible()));
    }
}
