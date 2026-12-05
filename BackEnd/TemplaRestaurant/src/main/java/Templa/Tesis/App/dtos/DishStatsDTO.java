package Templa.Tesis.App.dtos;

public interface DishStatsDTO {
    long getTotal();
    long getAvailable();
    long getUnavailable();
    long getStarters();
    long getMains();
    long getDesserts();
    long getBeverages();
}
