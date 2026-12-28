---
titulo: Cascada, prototipos e incrementos
resumen: Tres formas de recorrer las mismas actividades y en qué caso sirve cada una.
fuentes: [pressman, royce]
---
Un **modelo de proceso** dice en qué orden se hacen las actividades y cuántas veces se repiten. Ninguno es el mejor siempre: cada uno responde a una situación distinta.

## Cascada

Las actividades van una tras otra, y cada una empieza cuando termina la anterior.

::: diagrama cascada
En la cascada el trabajo baja por los escalones. Volver a subir es posible, pero caro.
:::

**Funciona cuando** los requisitos se conocen bien y casi no van a cambiar. Por ejemplo, adaptar un sistema de nómina a una ley ya publicada.

**Sus problemas:**

- Los proyectos reales casi nunca avanzan en línea recta.
- Al cliente le cuesta decir todo lo que necesita desde el principio.
- El software que se puede usar aparece muy tarde, y con él los errores graves.

Un detalle curioso: el artículo de Winston Royce de 1970, que se suele citar como origen de la cascada, no usa esa palabra y advierte sobre el riesgo de hacerlo todo en una sola pasada.

## Prototipos

Cuando el cliente sabe qué quiere lograr pero no sabe cómo debería verse, se construye rápido una versión de prueba: un **prototipo**. Se muestra, se escucha y se ajusta.

El riesgo es enamorarse de él. Un prototipo se hace a la carrera, sin cuidar la calidad por dentro. Si pasa a producción tal cual, sus atajos se vuelven problemas.

## Incremental

El producto se entrega **por partes que ya sirven**. El primer incremento de un procesador de texto podría ser escribir y guardar; el segundo, dar formato; el tercero, revisar ortografía. La gente empieza a usarlo desde la primera entrega.

=== práctica ===
?1 opcion: ¿En qué situación encaja mejor la cascada?
- Una aplicación nueva para un mercado que nadie conoce
* Un ajuste con reglas claras que casi no van a cambiar
- Un producto que el cliente quiere ir probando cada semana
- Un proyecto donde nadie sabe todavía qué construir
! La cascada apuesta a que los requisitos no cambian. Si esa apuesta es razonable, funciona.

?2 ordenar: Ordena el trabajo con prototipos.
1. Hablar con el cliente sobre sus objetivos
2. Hacer un diseño rápido
3. Construir el prototipo
4. Mostrarlo y escuchar
5. Ajustar lo que se entendió mal
! El prototipo es una forma de hacer preguntas: las respuestas llegan cuando alguien lo usa.

?3 completar: El modelo en el que cada actividad empieza al terminar la anterior se llama modelo en ___.
= Cascada | waterfall
~ El agua baja y no vuelve a subir.
! También se le llama modelo secuencial lineal.

?4 conectar: Une cada modelo con su idea principal.
- Cascada => Una actividad después de otra
- Prototipos => Una versión rápida para aprender qué se necesita
- Incremental => Entregas parciales que ya se pueden usar
! La diferencia entre prototipo e incremento: el prototipo sirve para aprender, el incremento sirve para trabajar.

?5 opcion: Un equipo pone en producción el prototipo que hizo en tres días. ¿Cuál es el riesgo principal?
- Que el cliente no reconozca el producto
- Que el prototipo sea demasiado lento de construir
* Que los atajos tomados para ir rápido queden dentro del producto
- Que ya no se puedan agregar pantallas
! Un prototipo se hace para aprender, no para durar. Antes de usarlo en serio hay que rehacer lo que se hizo a la carrera.

?6 clasificar: ¿Ventaja o problema de la cascada?
# Ventaja: Es fácil de explicar | Cada etapa tiene entregables claros
# Problema: Los errores graves aparecen tarde | El cliente ve el producto muy al final | Cuesta aceptar cambios
! La cascada ordena bien el trabajo. Lo que no hace bien es aprender durante el camino.

?7 opcion: ¿Qué decía Royce en su artículo de 1970?
- Que la cascada era la única forma seria de trabajar
* Que hacer todo en una sola pasada era arriesgado
- Que no hacía falta documentar
- Que el cliente no debía participar
! Royce dibujó las etapas en secuencia y enseguida señaló su riesgo. Proponía volver atrás y construir una primera versión de prueba.

?8 opcion: Una tienda necesita vender en línea en un mes. El catálogo y el pago son urgentes; las reseñas pueden esperar. ¿Qué modelo ayuda más?
- Cascada, para tener todo listo a la vez
- Prototipos, para mostrar pantallas sin vender nada hasta tenerlo todo
* Incremental, para entregar primero el catálogo y el pago
! El modelo incremental permite entregar antes lo más valioso y dejar lo demás para la siguiente entrega.
