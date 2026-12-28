# Cómo se escribe el contenido

Cada módulo es una carpeta numerada con tres archivos: `modulo.yml`, `basico.md` y `avanzado.md`.
Después de cambiar algo, corre `npm run contenido`: revisa todo y dice qué corregir.

## Lección

```
---
titulo: Título de la lección
resumen: Una frase que diga qué se aprende
fuentes: [scrum, swebok]
---
Texto en Markdown. Los títulos empiezan en ##.

::: caso Nombre del caso real, año
Qué pasó y qué enseña.
:::

::: diagrama nombre-del-archivo
Descripción que se lee debajo del dibujo.
:::

=== práctica ===
?1 opcion: Enunciado
- Incorrecta
* Correcta
- Incorrecta
! Explicación que se muestra al responder
```

El número de la pregunta (`?1`) identifica el progreso de cada persona: **no lo cambies ni lo reutilices**.
Para quitar una pregunta, bórrala y deja el hueco.

## Tipos de pregunta

| Tipo | Se escribe |
|---|---|
| `opcion` | `- incorrecta` y una sola `* correcta` (3 o 4 en total) |
| `ordenar` | `1. primero`, `2. segundo`, en el orden correcto |
| `conectar` | `- izquierda => derecha` (3 a 5 pares) |
| `completar` | `___` en el enunciado, `= respuesta \| otra válida` y `~ pista` |
| `clasificar` | `# Grupo: elemento \| elemento` (2 a 4 grupos) |
| `calcular` | `= 6.5 días` y `~ pista` |

Las opciones se barajan solas. Todas las preguntas llevan una línea `! explicación`.

## Fuentes y glosario

- `fuentes.yml`: cada dato que no sea de conocimiento general debe tener su fuente.
- `glosario.md`: una línea por término, `- **Término** [leccion]: definición`.
