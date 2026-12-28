---
titulo: De tu equipo a las personas
resumen: Ambientes, automatización y un plan para volver atrás.
fuentes: [humble, swebok, knight]
---
«En mi máquina funciona» no le sirve a nadie más. Desplegar es llevar el software a donde las personas lo usan, y conseguir que allí también funcione.

## Los ambientes

- **Desarrollo:** el equipo de cada persona. Se rompe sin consecuencias.
- **Pruebas** (*staging*): una copia lo más parecida posible a producción.
- **Producción:** el de verdad, con personas y datos reales.

Cuanto más se parecen pruebas y producción, menos sorpresas hay. Por eso se usan **contenedores**: empaquetan el programa con todo lo que necesita para correr igual en cualquier parte.

## El camino automático

Un *pipeline* repite siempre los mismos pasos, en el mismo orden:

::: diagrama pipeline
Cada paso solo empieza si el anterior salió bien. Lo que se prueba es exactamente lo que se publica.
:::

Hay dos nombres que se confunden:

- **Entrega continua:** cada cambio queda **listo** para publicarse, y una persona decide cuándo.
- **Despliegue continuo:** cada cambio que pasa las pruebas se publica **solo**.

## Volver atrás

Antes de publicar hay que poder responder: «si sale mal, ¿cómo volvemos a la versión anterior?». Ese regreso se llama **rollback**, y conviene haberlo ensayado.

::: caso Knight Capital, 2012
El 1 de agosto de 2012 esta empresa de bolsa publicó una versión nueva en ocho servidores. **En uno de ellos el código nuevo no se copió**, y nadie lo revisó. Ese servidor activó una función vieja que llevaba años sin usarse.

En 45 minutos envió millones de órdenes por error y la empresa perdió más de 460 millones de dólares. El sistema había mandado 97 correos con una alerta antes de abrir el mercado, pero nadie los atendió. Un despliegue automático y una comprobación habrían detectado la diferencia.
:::

=== práctica ===
?1 ordenar: Ordena los pasos de un pipeline.
1. Subir el cambio al repositorio
2. Compilar el programa
3. Correr las pruebas
4. Desplegar en el ambiente de pruebas
5. Publicar en producción
! Cada paso es un filtro. Si uno falla, el cambio no avanza.

?2 conectar: Une cada ambiente con su uso.
- Desarrollo => Probar ideas sin afectar a nadie
- Pruebas => Ensayar con algo casi igual a lo real
- Producción => Atender a las personas
! Un dato de producción nunca debería terminar en desarrollo sin protegerlo antes.

?3 opcion: El equipo tiene cada cambio probado y listo, pero la directora decide qué día se publica. ¿Qué practica?
* Entrega continua
- Despliegue continuo
- Integración mensual
- Rollback
! Si una persona decide el momento, es entrega continua. Si se publica solo, es despliegue continuo.

?4 completar: Regresar a la versión anterior cuando algo sale mal se llama ___.
= Rollback | reversión
~ En inglés, *roll back* es rodar hacia atrás.
! Si volver atrás es rápido y seguro, publicar deja de dar miedo.

?5 opcion: ¿Qué causó la pérdida de Knight Capital?
- Un ataque a sus servidores
- Un corte de energía en la bolsa
* Un servidor quedó sin el código nuevo y activó una función vieja
- Una base de datos sin copia de seguridad
! El paso manual se olvidó en un servidor y nadie comprobó que todos quedaran iguales.

?6 clasificar: ¿Reduce el riesgo de un despliegue o lo aumenta?
# Reduce: Automatizar los pasos | Ensayar cómo volver atrás | Publicar cambios pequeños
# Aumenta: Copiar los archivos a mano | Juntar seis meses de cambios en una sola versión
! Los cambios pequeños y frecuentes son más fáciles de revisar y de deshacer.

?7 completar: Un paquete con el programa y todo lo que necesita para correr igual en cualquier parte se llama ___.
= Contenedor | container
~ Docker popularizó esta palabra, que viene de los barcos de carga.
! Resuelve buena parte del «en mi máquina funciona».

?8 opcion: ¿Qué pregunta conviene responder antes de publicar?
- ¿Cuántas líneas cambiaron?
- ¿Quién tuvo la idea?
* ¿Cómo volvemos atrás si algo sale mal?
- ¿Qué lenguaje usa la competencia?
! Un plan de regreso escrito y ensayado convierte un desastre en un mal rato.
