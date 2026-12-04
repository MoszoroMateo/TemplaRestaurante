package Templa.Tesis.App.dtos;

/** Aggregate projection; counts cover the full catalogue, independently of pagination. */
public interface PersonaStatsDTO {
    long getTotal();
    long getActivos();
    long getInactivos();
    long getStaff();
    long getClients();
}
