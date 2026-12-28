---
titulo: Elegir bien los casos
resumen: Particiones, valores límite, TDD, dobles de prueba y cobertura.
fuentes: [istqb, tdd, therac]
---
## Particiones y valores límite

Una entrada de cine cuesta menos para personas de **0 a 12 años**. Probar todas las edades no tiene sentido. Dos técnicas ayudan a elegir:

- **Partición de equivalencia:** agrupar valores que se comportan igual y probar uno por grupo. Aquí: menor que 0, de 0 a 12, mayor que 12.
- **Valores límite:** los errores se esconden en los bordes. Aquí: −1, 0, 12 y 13.

Con cuatro números bien elegidos se cubre más que con cien al azar.

## Caja negra y caja blanca

- **Caja negra:** los casos salen de lo que el programa **debe hacer**. Particiones y límites son de caja negra.
- **Caja blanca:** los casos salen del **código**: que se ejecute cada línea o cada decisión.

La **cobertura** mide qué parte del código se ejecutó. Una cobertura baja avisa que falta probar. Una alta **no garantiza** nada: una prueba puede ejecutar una línea sin comprobar su resultado.

## TDD

El desarrollo guiado por pruebas repite tres pasos muy cortos:

1. **Rojo:** escribir una prueba que falla.
2. **Verde:** escribir lo mínimo para que pase.
3. **Refactorizar:** ordenar el código con la prueba como red.

## Dobles de prueba

Para probar un pago no quieres cobrar de verdad. Se usa un **doble**, como un actor de reemplazo:

- **Stub:** devuelve respuestas preparadas.
- **Mock:** además comprueba que lo llamaron como se esperaba.
- **Fake:** una versión sencilla que funciona, como una base de datos en memoria.

::: caso Therac-25, 1985 a 1987
El Therac-25 era una máquina de radioterapia controlada por software. Hubo seis accidentes conocidos en los que pacientes recibieron dosis muy superiores a las indicadas, y varios murieron.

Una de las causas fue un defecto que aparecía solo si la operadora corregía los datos **muy rápido**. El modelo anterior tenía seguros físicos que impedían el daño; en este se confió esa tarea al software. Los reportes de las operadoras se descartaron al principio. **Las pruebas también deben buscar combinaciones raras de tiempo y uso**, y un sistema crítico necesita más de una protección.
:::

=== práctica ===
?1 opcion: Un campo acepta edades de 18 a 65. ¿Qué grupo de valores prueba mejor los límites?
- 20, 30, 40, 50
- 18, 40, 65
* 17, 18, 65, 66
- 0, 100, 1000
! A cada lado del borde hay un valor válido y uno que no lo es. Ahí se esconden los `>` que debían ser `>=`.

?2 calcular: Un descuento aplica a compras de 1 a 10 unidades. ¿Cuántas particiones de equivalencia hay para una cantidad entera, contando las no válidas?
= 3 particiones
~ Piensa en lo que hay antes, dentro y después del rango.
! Menos de 1, de 1 a 10 y más de 10. Con un valor de cada grupo ya tienes los casos básicos.

?3 ordenar: Ordena el ciclo de TDD.
1. Escribir una prueba que falla
2. Escribir lo mínimo para que pase
3. Ordenar el código sin romper la prueba
! Ver la prueba fallar primero es importante: demuestra que de verdad comprueba algo.

?4 conectar: Une cada doble de prueba con lo que hace.
- Stub => Devuelve respuestas preparadas
- Mock => Comprueba cómo lo llamaron
- Fake => Funciona de verdad, en versión sencilla
! Se usan para aislar lo que quieres probar de lo que es lento, caro o peligroso.

?5 opcion: Un proyecto tiene 100 % de cobertura de líneas. ¿Qué significa?
- Que no tiene defectos
- Que todas las combinaciones de datos y caminos posibles están probadas
* Que cada línea se ejecutó al menos una vez durante las pruebas
- Que el cliente aceptó el producto
! Ejecutar no es comprobar. La cobertura sirve para encontrar lo que falta, no para celebrar.

?6 clasificar: ¿Técnica de caja negra o de caja blanca?
# Caja negra: Valores límite | Partición de equivalencia
# Caja blanca: Cobertura de decisiones | Cobertura de líneas
! La diferencia es de dónde salen los casos: de la especificación o del código.

?7 opcion: ¿Qué enseña el Therac-25 sobre las protecciones?
- Que el software nunca debe controlar máquinas
- Que basta con probar los casos normales
* Que un sistema crítico necesita más de una protección
- Que los operadores deben recibir más formación y trabajar más despacio
! Se quitaron seguros físicos confiando en el software, y las primeras alertas no se tomaron en serio.

?8 completar: Los valores que están justo en el borde de un rango se llaman valores ___.
= Límite | límites | frontera
~ En inglés, *boundary values*.
! Un error por uno (`<` en vez de `<=`) solo se nota en esos valores.

?9 calcular: Un conjunto de pruebas ejecuta 170 de las 200 líneas de un módulo. ¿Cuál es la cobertura de líneas?
= 85 %
~ Líneas ejecutadas entre líneas totales, por cien.
! 170 / 200 = 0,85. La pregunta útil es qué hay en las 30 líneas que nadie ejecutó.
