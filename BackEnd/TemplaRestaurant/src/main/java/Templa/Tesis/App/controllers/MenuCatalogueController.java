package Templa.Tesis.App.controllers;

import Templa.Tesis.App.dtos.MenuItemDTO;
import Templa.Tesis.App.dtos.MenuStatsDTO;
import Templa.Tesis.App.servicies.impl.MenuCatalogueService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/menu")
@RequiredArgsConstructor
public class MenuCatalogueController {
    private final MenuCatalogueService catalogue;

    @GetMapping("/stats")
    public MenuStatsDTO stats() { return catalogue.stats(); }

    @GetMapping("/items")
    public List<MenuItemDTO> items() { return catalogue.items(); }
}
