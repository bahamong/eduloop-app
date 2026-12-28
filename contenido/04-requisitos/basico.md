---
titulo: Qué debe hacer el software
resumen: Tipos de requisitos, cómo descubrirlos y cómo escribirlos para que nadie los malinterprete.
fuentes: [swebok, pressman, iso25010]
---
Un **requisito** es algo que el software debe cumplir para resolver un problema. Suena sencillo, pero un requisito mal entendido se programa perfecto y aun así no sirve.

## Dos grandes tipos

**Funcionales:** lo que el sistema **hace**.
"El estudiante puede cancelar una cita hasta dos horas antes."

**No funcionales** o de calidad: **cómo de bien** lo hace, y bajo qué límites.
"La lista de citas aparece en menos de un segundo con 5.000 usuarios conectados."

La norma ISO/IEC 25010 ayuda a no olvidar los segundos. Entre otras, habla de rendimiento, compatibilidad, facilidad de uso, fiabilidad, seguridad y facilidad de mantenimiento.

## Cómo se descubren

Preguntar "¿qué quieres?" casi nunca alcanza. Conviene combinar:

- **Entrevistas:** para conocer objetivos y problemas.
- **Observación:** para ver lo que la gente hace de verdad, que no siempre es lo que cuenta.
- **Prototipos:** para que opinen sobre algo que pueden tocar.
- **Revisión de documentos:** formularios, leyes y reportes que ya existen.

A todas las personas afectadas por el sistema se les llama **interesados** (*stakeholders*): quien paga, quien lo usa, quien da soporte y quien debe cumplir la ley.

## Cómo se escriben

Un buen requisito es claro, comprobable y no se contradice con otros. Compara:

| Ambiguo | Comprobable |
|---|---|
| Debe ser rápido | Responde en menos de 1 segundo en el 95 % de los casos |
| Debe ser fácil de usar | Una persona nueva agenda su cita en menos de 2 minutos, sin ayuda |
| Debe ser seguro | La cuenta se bloquea tras 5 intentos fallidos |

La prueba es simple: si dos personas pueden discutir sobre si se cumplió, falta precisión.

=== práctica ===
?1 clasificar: ¿Requisito funcional o no funcional?
# Funcional: Cancelar una cita | Descargar el recibo en PDF | Buscar un médico por especialidad
# No funcional: Responder en menos de un segundo | Funcionar en un celular viejo | Guardar las contraseñas cifradas
! Los funcionales nombran una acción. Los no funcionales ponen una condición de calidad a todo el sistema.

?2 opcion: ¿Cuál de estos requisitos se puede comprobar?
- El sistema debe ser moderno e intuitivo
- La búsqueda debe ser muy rápida
* El reporte se genera en menos de 10 segundos con un año de datos
- La interfaz debe gustar a la mayoría de los usuarios y ser fácil de aprender
! Tiene un número, una condición y un resultado. Cualquiera puede medirlo y llegar a la misma respuesta.

?3 completar: Las personas afectadas por el sistema, lo usen o no, se llaman ___.
= Interesados | stakeholders | partes interesadas
~ Tienen interés en el resultado.
! Olvidar a un grupo de interesados es una de las causas más comunes de requisitos que faltan.

?4 conectar: Une cada técnica con lo que aporta.
- Entrevista => Conocer objetivos y problemas
- Observación => Ver lo que la gente hace de verdad
- Prototipo => Recibir opiniones sobre algo que se puede tocar
- Revisión de documentos => Encontrar reglas y formatos que ya existen
! Cada técnica deja ver algo que las otras no muestran. Por eso se combinan.

?5 opcion: Una cajera dice que siempre pide el documento. Al observarla, ves que casi nunca lo hace. ¿Qué haces?
- Registrar lo que dijo, porque es la usuaria
- Registrar lo que viste y no comentarlo
* Preguntarle qué pasa en esos casos: ahí puede haber un requisito
- Descartar las dos versiones
! La diferencia entre lo que se dice y lo que se hace suele esconder una regla real, como "a los clientes conocidos no se les pide".

?6 completar: "Debe ser rápido" es un requisito ___ porque cada persona lo entiende distinto.
= Ambiguo | impreciso | vago
~ Significa que se puede entender de varias maneras. Empieza por A.
! Se arregla con una medida: cuánto tiempo, en qué condiciones y en qué porcentaje de los casos.

?7 opcion: ¿Cuál de estos es un requisito no funcional?
- Enviar un correo al confirmar la compra
- Permitir pagos con tarjeta
* Seguir disponible el 99,9 % del mes
- Mostrar el historial de pedidos
! La disponibilidad es una cualidad de todo el sistema, no una acción concreta que alguien pide.

?8 ordenar: Ordena el camino de un requisito.
1. Descubrirlo con los interesados
2. Analizarlo y resolver contradicciones
3. Escribirlo de forma comprobable
4. Validarlo con quien lo pidió
! Validar al final evita construir algo que quedó bien escrito pero mal entendido.
