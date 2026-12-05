package Templa.Tesis.App.dtos;

/** Public catalogue labels, without inventory or ingredient details. */
public record MenuItemDTO(Integer id, String nombre, String tipo, boolean disponible) {}
