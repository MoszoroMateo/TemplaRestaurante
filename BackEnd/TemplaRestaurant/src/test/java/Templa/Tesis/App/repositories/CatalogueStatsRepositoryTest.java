package Templa.Tesis.App.repositories;

import Templa.Tesis.App.Enums.TipoPersona;
import Templa.Tesis.App.Enums.TipoPlato;
import Templa.Tesis.App.entities.PersonaEntity;
import Templa.Tesis.App.entities.PlatoEntity;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestExecutionListeners;
import org.springframework.test.context.support.DependencyInjectionTestExecutionListener;
import org.springframework.test.context.transaction.TransactionalTestExecutionListener;
import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.assertEquals;

@DataJpaTest(properties = {"spring.sql.init.mode=never", "spring.jpa.hibernate.ddl-auto=create-drop"})
@TestExecutionListeners(listeners = {DependencyInjectionTestExecutionListener.class, TransactionalTestExecutionListener.class},
        mergeMode = TestExecutionListeners.MergeMode.REPLACE_DEFAULTS)
class CatalogueStatsRepositoryTest {
    @Autowired PersonaRepository personas;
    @Autowired PlatoRepository dishes;

    @Test
    void emptyCataloguesReturnZeroCounts() {
        assertEquals(0, personas.catalogueStats().getTotal());
        assertEquals(0, personas.catalogueStats().getActivos());
        assertEquals(0, personas.catalogueStats().getInactivos());
        assertEquals(0, personas.catalogueStats().getStaff());
        assertEquals(0, dishes.catalogueStats().getTotal());
        assertEquals(0, dishes.catalogueStats().getAvailable());
        assertEquals(0, dishes.catalogueStats().getUnavailable());
        assertEquals(0, dishes.catalogueStats().getStarters());
        assertEquals(0, dishes.catalogueStats().getMains());
        assertEquals(0, dishes.catalogueStats().getDesserts());
        assertEquals(0, dishes.catalogueStats().getBeverages());
    }

    @Test
    void countsPeopleAcrossTypesAndIncludesInactivePeople() {
        for (int i = 0; i < 14; i++) {
            PersonaEntity person = new PersonaEntity();
            person.setNombre("Person " + i);
            person.setDni(1000 + i);
            person.setTipoPersona(i < 11 ? TipoPersona.PERSONAL : TipoPersona.CLIENTE);
            if (i >= 12) person.setFechaBaja(LocalDateTime.now());
            personas.save(person);
        }
        var stats = personas.catalogueStats();
        assertEquals(14, stats.getTotal());
        assertEquals(12, stats.getActivos());
        assertEquals(2, stats.getInactivos());
        assertEquals(11, stats.getStaff());
        assertEquals(3, stats.getClients());
    }

    @Test
    void countsDishesAcrossPagesAndExcludesLogicallyRemovedDishes() {
        for (int i = 0; i < 16; i++) {
            PlatoEntity dish = new PlatoEntity();
            dish.setNombre("Dish " + i);
            dish.setTipoPlato(new TipoPlato[]{TipoPlato.ENTRADA, TipoPlato.PRINCIPAL, TipoPlato.POSTRE, TipoPlato.BEBIDA}[i % 4]);
            dish.setDisponible(i < 10);
            if (i == 15) dish.setFechaBaja(LocalDateTime.now());
            dishes.save(dish);
        }
        var stats = dishes.catalogueStats();
        assertEquals(15, stats.getTotal());
        assertEquals(10, stats.getAvailable());
        assertEquals(5, stats.getUnavailable());
        assertEquals(4, stats.getStarters());
        assertEquals(4, stats.getMains());
        assertEquals(4, stats.getDesserts());
        assertEquals(3, stats.getBeverages());
    }
}
