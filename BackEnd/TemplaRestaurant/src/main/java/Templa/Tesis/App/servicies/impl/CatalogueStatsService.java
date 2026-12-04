package Templa.Tesis.App.servicies.impl;

import Templa.Tesis.App.dtos.DishStatsDTO;
import Templa.Tesis.App.dtos.PersonaStatsDTO;
import Templa.Tesis.App.repositories.PersonaRepository;
import Templa.Tesis.App.repositories.PlatoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CatalogueStatsService {
    private final PersonaRepository personas;
    private final PlatoRepository dishes;

    public PersonaStatsDTO personas() { return personas.catalogueStats(); }
    public DishStatsDTO dishes() { return dishes.catalogueStats(); }
}
