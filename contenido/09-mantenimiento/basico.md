---
titulo: El software sigue vivo
resumen: Tipos de mantenimiento, cómo atender un error y cómo numerar versiones.
fuentes: [iso14764, semver, swebok]
---
Un programa no se gasta como un zapato, pero el mundo a su alrededor cambia: salen leyes nuevas, teléfonos nuevos y formas nuevas de usarlo. Mantener es hacer que siga sirviendo.

## Cuatro tipos de mantenimiento

| Tipo | Por qué se hace | Ejemplo |
|---|---|---|
| Correctivo | Algo falla | El total no suma el envío |
| Preventivo | Podría fallar más adelante | Corregir un defecto que nadie ha sufrido todavía |
| Adaptativo | Cambió el entorno | Una nueva versión de Android |
| Perfectivo | Se puede mejorar | Una búsqueda más rápida |

Solo el primero es "arreglar lo que se dañó". Buena parte del mantenimiento es **adaptar y mejorar**.

## Atender un error

1. **Reproducirlo.** Si no puedes provocarlo, no sabrás si lo arreglaste.
2. **Entender la causa,** no solo el síntoma.
3. **Escribir una prueba** que falle por ese error.
4. **Corregirlo** y ver la prueba pasar.
5. **Publicar** y avisar a quien lo reportó.

El paso 3 evita que el mismo error vuelva dentro de unos meses.

## Qué dice un número de versión

El **versionado semántico** usa tres números: `MAYOR.MENOR.PARCHE`. Por ejemplo, 2.4.1.

::: diagrama version
Cada número responde una pregunta distinta sobre lo que cambió.
:::

- **PARCHE:** se corrigió algo y todo lo demás sigue igual.
- **MENOR:** hay funciones nuevas y lo anterior sigue sirviendo.
- **MAYOR:** algo cambió de forma incompatible; hay que revisar antes de actualizar.

Al subir un número, los de su derecha vuelven a cero: después de 2.4.1, una función nueva da 2.5.0.

=== práctica ===
?1 clasificar: ¿Qué tipo de mantenimiento es?
# Correctivo: El recibo sale sin fecha | La aplicación se cierra al pagar
# Adaptativo: Cambió la ley de facturación | Salió una nueva versión de iOS
# Perfectivo: Hacer más rápida la búsqueda | Simplificar el formulario de registro
! La pregunta clave es el motivo: algo falla, algo cambió afuera o algo puede ser mejor.

?2 ordenar: Ordena los pasos para atender un error.
1. Reproducirlo
2. Encontrar la causa
3. Escribir una prueba que falle por ese error
4. Corregirlo
5. Publicar y avisar
! Escribir la prueba antes de corregir demuestra que atrapa el error, y se queda cuidando que no vuelva.

?3 opcion: Tu biblioteca va en la 2.4.1 y agregas una función sin romper nada. ¿Qué versión sigue?
- 2.4.2
* 2.5.0
- 3.0.0
- 2.5.1
! Función nueva y compatible: sube el número del medio y el de la derecha vuelve a cero.

?4 completar: Corregir un defecto antes de que cause un fallo es mantenimiento ___.
= Preventivo
~ Es prevenir en lugar de curar.
! Cuesta defenderlo porque su resultado no se ve: es el fallo que nunca ocurrió.

?5 opcion: Actualizas una biblioteca de la 4.9.3 a la 5.0.0. ¿Qué esperas, según el versionado semántico?
- Solo correcciones
- Funciones nuevas y nada más
* Cambios incompatibles: hay que leer las notas antes
- Que la biblioteca dejó de tener mantenimiento y hay que cambiarla
! El primer número avisa que algo de lo que usas puede haber cambiado o desaparecido.

?6 conectar: Une cada cambio con el número que sube.
- Quitar una función que otros usan => MAYOR
- Agregar una opción nueva => MENOR
- Corregir un cálculo equivocado => PARCHE
! El número es una promesa a quien usa tu código. Romperla les cuesta tiempo a otros.

?7 completar: Lo primero al atender un error es ___ el fallo: conseguir que ocurra otra vez.
= Reproducir | replicar | repetir | provocar
~ También se dice de una canción cuando la pones a sonar.
! Pide datos concretos: qué hizo la persona, en qué equipo y qué esperaba ver.

?8 opcion: Un error se corrigió en marzo y volvió en junio. ¿Qué faltó con mayor probabilidad?
- Un programador más rápido
- Cambiar el número mayor de la versión al publicar el arreglo
* Una prueba que se quedara vigilando ese caso
- Ocultar el mensaje de error
! Sin esa prueba, cualquier cambio posterior puede traer el error de vuelta sin que nadie lo note.
