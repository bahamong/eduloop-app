---
titulo: Lo que sostiene el proceso
resumen: Actividades de apoyo, flujos de trabajo y la diferencia entre verificar y validar.
fuentes: [pressman, swebok, ariane]
---
Las cinco actividades avanzan por turnos. Pero hay trabajo que no espera turno: ocurre durante **todo** el proyecto. Pressman lo llama *actividades sombrilla*, porque cubre a las demás.

## Actividades de apoyo

- **Seguimiento y control:** comparar lo planeado con lo real y corregir.
- **Gestión de riesgos:** pensar qué puede salir mal antes de que pase.
- **Aseguramiento de la calidad:** definir cómo se trabaja para que el resultado sea bueno.
- **Revisiones técnicas:** que otra persona mire el trabajo antes de seguir.
- **Gestión de la configuración:** saber qué cambió, quién lo cambió y poder volver atrás.
- **Medición:** recoger datos para decidir con algo más que intuición.

## Cómo fluye el trabajo

Las mismas actividades se pueden recorrer de varias formas:

| Flujo | Cómo se recorre |
|---|---|
| Lineal | Una vez, de principio a fin |
| Iterativo | Se repite una actividad antes de pasar a la siguiente |
| Evolutivo | Se dan vueltas completas y cada una deja una versión |
| Paralelo | Varias actividades ocurren al mismo tiempo |

## Verificar no es validar

Son dos preguntas distintas y hacen falta las dos:

- **Verificar:** ¿construimos bien el producto? Cumple lo que dice la especificación.
- **Validar:** ¿construimos el producto correcto? Le sirve a quien lo usa.

::: caso Ariane 5, vuelo 501, 1996
El 4 de junio de 1996 el cohete Ariane 5 se desvió y se destruyó unos 40 segundos después de iniciar su secuencia de vuelo. Una parte del software de navegación venía del Ariane 4. Al convertir un número de 64 bits en un entero de 16 bits, el valor no cupo y el sistema se detuvo.

En el Ariane 4 ese valor nunca crecía tanto, así que nadie había protegido esa conversión. El Ariane 5 volaba distinto. La función que falló ni siquiera hacía falta después del despegue. **Reutilizar también exige volver a validar:** el código era el mismo, pero el problema había cambiado.
:::

=== práctica ===
?1 clasificar: ¿Actividad del proceso o actividad de apoyo?
# Actividad del proceso: Construcción | Modelado | Comunicación
# Actividad de apoyo: Gestión de riesgos | Revisiones técnicas | Medición
! Las de apoyo no tienen turno: se hacen desde el primer día hasta el último.

?2 opcion: ¿Por qué falló el software del Ariane 5, según la comisión investigadora?
- Un ataque informático alteró los datos de vuelo
* Un número demasiado grande no cupo al convertirlo a un entero de 16 bits
- Los programadores usaron un lenguaje sin manejo de errores
- El cohete despegó con una versión vieja del plan de vuelo
! La conversión venía del Ariane 4, donde el valor siempre cabía. Con la trayectoria del Ariane 5 dejó de caber.

?3 completar: Preguntar "¿construimos el producto correcto?" es ___.
= Validar | validación | la validación
~ La otra palabra, verificar, pregunta si el producto está bien construido.
! Validar mira hacia la necesidad de las personas. Verificar mira hacia la especificación.

?4 conectar: Une cada flujo de proceso con su forma de recorrerlo.
- Lineal => Una sola pasada, de principio a fin
- Iterativo => Repetir una actividad antes de avanzar
- Evolutivo => Vueltas completas, cada una con una versión
- Paralelo => Varias actividades a la vez
! La mayoría de los equipos actuales combina el flujo evolutivo con algo de trabajo en paralelo.

?5 opcion: Un programa cumple todos los requisitos escritos, pero nadie lo usa porque no resuelve su problema. ¿Qué pasó?
- Falló la verificación y también la validación
- Falló la verificación
* Pasó la verificación, pero falló la validación
- No falló nada: cumple lo escrito
! Está bien construido según el documento, pero el documento no describía lo que la gente necesitaba.

?6 completar: Saber qué cambió, quién lo cambió y poder volver atrás es la gestión de la ___.
= Configuración | configuración del software
~ Git es la herramienta más usada para esta actividad de apoyo.
! Incluye código, documentos, configuraciones y cualquier cosa que haga falta para reconstruir una versión.

?7 opcion: Un equipo va a reutilizar un módulo que lleva años sin fallar. ¿Qué es lo más prudente?
- Usarlo tal cual, porque ya demostró que funciona
- Reescribirlo siempre desde cero
* Probarlo en las condiciones del sistema nuevo
- Quitarle las comprobaciones para que sea más rápido
! Que funcione en un contexto no garantiza que funcione en otro. Es la lección del Ariane 5.

?8 conectar: Une cada actividad de apoyo con un ejemplo.
- Gestión de riesgos => Pensar qué hacer si renuncia la única persona que conoce el pago
- Medición => Contar cuánto tarda un cambio en llegar a producción
- Revisión técnica => Pedir a una compañera que lea el diseño
- Seguimiento => Comparar lo hecho con lo planeado cada semana
! Ninguna de estas tareas produce código, pero sin ellas el código llega tarde o llega mal.
