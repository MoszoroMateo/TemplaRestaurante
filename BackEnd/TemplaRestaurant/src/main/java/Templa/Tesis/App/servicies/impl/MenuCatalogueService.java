package Templa.Tesis.App.servicies.impl;

import Templa.Tesis.App.Enums.TipoProducto;
import Templa.Tesis.App.dtos.MenuItemDTO;
import Templa.Tesis.App.dtos.MenuStatsDTO;
import Templa.Tesis.App.repositories.MenuRepository;
import Templa.Tesis.App.repositories.PlatoRepository;
import Templa.Tesis.App.repositories.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MenuCatalogueService {
    private final MenuRepository menus;
    private final PlatoRepository dishes;
    private final ProductoRepository products;

    public MenuStatsDTO stats() { return menus.catalogueStats(); }

    public List<MenuItemDTO> items() {
        List<MenuItemDTO> items = new ArrayList<>();
        dishes.findByFechaBajaIsNullOrderByNombreAsc().forEach(dish -> items.add(
                new MenuItemDTO(dish.getIdPlato(), dish.getNombre(), "PLATO", Boolean.TRUE.equals(dish.getDisponible()))));
        products.findByTipoNotOrderByNombreAsc(TipoProducto.INSUMO).forEach(product -> items.add(
                new MenuItemDTO(product.getId(), product.getNombre(), product.getTipo().name(), Boolean.TRUE.equals(product.getActivo()))));
        return items;
    }
}
