package Templa.Tesis.App.controllers;

import Templa.Tesis.App.dtos.DishStatsDTO;
import Templa.Tesis.App.dtos.PersonaStatsDTO;
import Templa.Tesis.App.servicies.impl.CatalogueStatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class CatalogueStatsController {
    private final CatalogueStatsService stats;

    @GetMapping("/api/persona/stats")
    public PersonaStatsDTO personas() { return stats.personas(); }

    @GetMapping("/api/platos/stats")
    public DishStatsDTO dishes() { return stats.dishes(); }
}
