---
titulo: Código que se entiende
resumen: Nombres, funciones pequeñas y control de versiones con Git.
fuentes: [swebok, fowler, progit]
---
El código se escribe una vez y se lee muchas. Lo lee quien lo revisa, quien corrige un error seis meses después y, casi siempre, quien lo escribió y ya no se acuerda.

## Nombres que explican

Compara estas dos líneas. Hacen lo mismo:

```
if (d > 30 && !p) c(u)
if (diasDeMora > 30 && !tieneAcuerdo) suspenderCuenta(usuario)
```

La segunda no necesita comentario. Un buen nombre dice **para qué** sirve algo, no de qué tipo es.

## Funciones pequeñas

Una función hace **una cosa**. Si para describirla dices "valida **y** guarda **y** avisa", probablemente son tres.

Tres reglas cortas que ayudan:

- **DRY** (*don't repeat yourself*): cada regla del negocio vive en un solo lugar.
- **KISS** (*keep it simple*): entre dos soluciones que sirven, la más simple.
- **YAGNI** (*you aren't gonna need it*): no construyas hoy lo que quizá haga falta mañana.

## Los comentarios

El código ya dice **qué** hace. Un comentario vale la pena cuando explica **por qué**: "el banco rechaza montos con más de dos decimales".

## Git: la memoria del proyecto

Git guarda la historia de los cambios. Lo básico:

- **Commit:** una foto del proyecto con un mensaje que explica el cambio.
- **Rama:** una línea de trabajo separada, para no estorbar a los demás.
- **Merge:** unir una rama con otra.
- **Pull request:** pedir que alguien revise tu rama antes de unirla.

::: diagrama ramas
La rama sale de main, recibe sus commits, pasa por una revisión y vuelve.
:::

Un buen commit es pequeño y tiene un mensaje útil. "Corrige el total cuando hay descuento" ayuda; "cambios varios" no.

=== práctica ===
?1 opcion: ¿Qué nombre explica mejor para qué sirve la variable?
- `numero2`
- `datoEntero`
* `intentosRestantes`
- `variableTemporal`
! Dice qué representa. Los otros hablan del tipo o del orden, que no ayudan a entender.

?2 ordenar: Ordena el camino habitual de un cambio con Git.
1. Crear una rama
2. Hacer commits pequeños
3. Abrir un pull request
4. Recibir la revisión y ajustar
5. Unir la rama a main
! La revisión va antes de unir, cuando corregir todavía no afecta a nadie más.

?3 conectar: Une cada sigla con su consejo.
- DRY => Cada regla en un solo lugar
- KISS => La solución más simple que sirva
- YAGNI => No construir lo que quizá haga falta algún día
! Las tres apuntan a lo mismo: menos código que leer, probar y mantener.

?4 completar: Una foto del proyecto guardada en Git, con un mensaje, se llama ___.
= Commit
~ Se crea con `git ___ -m "mensaje"`.
! Conviene que cada commit tenga un solo propósito: así es fácil revisarlo o deshacerlo.

?5 opcion: ¿Qué comentario aporta algo?
- `// suma uno al contador`
- `// esta función recibe un usuario y luego lo guarda en la base`
* `// el banco rechaza montos con más de dos decimales`
- `// aquí empieza el ciclo`
! Explica el porqué, que no se ve en el código. Los demás repiten lo que ya se lee.

?6 clasificar: ¿Buen mensaje de commit o mensaje que no ayuda?
# Ayuda: Corrige el total cuando hay descuento | Permite cancelar una cita desde el celular
# No ayuda: cambios varios | arreglos finales 2 | asdf
! Dentro de un año, el mensaje será la única pista de por qué cambió esa línea.

?7 opcion: El cálculo del IVA está copiado en cuatro archivos y la tarifa cambia. ¿Qué principio se incumplió?
* DRY
- YAGNI
- KISS
- Encapsulamiento
! Con la regla en un solo lugar, el cambio sería una línea. Copiada, basta olvidar una para tener un error.

?8 completar: Pedir que alguien revise tu rama antes de unirla se hace con un ___ request.
= Pull | merge
~ En GitHub se abrevia PR.
! En GitLab el mismo paso se llama *merge request*.
