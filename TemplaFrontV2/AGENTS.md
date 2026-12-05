# Criterio de reutilización del frontend

Antes de agregar un componente o comportamiento a una pantalla:

1. Evaluar si pertenece exclusivamente al dominio de esa pantalla o si puede servir en otras.
2. Revisar `src/app/shared` y `src/app/core` para reutilizar o extender lo existente antes de duplicarlo.
3. Colocar en `shared` los controles y comportamientos genéricos. Mantener en `features` el contenido, los modelos y las reglas de negocio de cada módulo.
4. Si hay una reutilización concreta prevista, como el selector cards/lista de Dishes y Menus, extraerla desde el principio. Evitar abstracciones que no resuelvan una necesidad identificada.

Que algo sea compartido no implica agregarlo automáticamente a otras pantallas: cada una conserva únicamente las funciones solicitadas.
