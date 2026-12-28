# Cuentas y sincronización

## Activar las cuentas

Las cuentas usan un proyecto de Firebase con el plan gratis (Spark), que no pide tarjeta.

1. Crea un proyecto en [console.firebase.google.com](https://console.firebase.google.com). No hace falta Google Analytics.
2. Abre [Authentication](https://console.firebase.google.com/project/_/authentication/providers), elige el proyecto y activa **Correo electrónico/contraseña**.
3. Abre [Firestore](https://console.firebase.google.com/project/_/firestore) y crea la base de datos: edición **Standard**, en modo de producción. En la pestaña **Reglas**, reemplaza todo por el contenido de [`firestore.rules`](firestore.rules) y publica.
4. Abre la [configuración del proyecto](https://console.firebase.google.com/project/_/settings/general), registra una app web (el botón `</>`) y copia el bloque `firebaseConfig`.
5. En GitHub, crea la [variable de Actions](https://github.com/bahamong/eduloop-app/settings/variables/actions/new) `NUBE` y pega el bloque. No es una clave: identifica el proyecto y va a la vista en cualquier página que use Firebase. Lo que protege los datos son las reglas del paso 3.
6. En la pestaña [Actions](https://github.com/bahamong/eduloop-app/actions), abre **Probar y publicar** y luego **Apps de Android y iPhone**, y en cada una toca **Run workflow**.

Cada publicación crea una cuenta de prueba en el sitio, la sincroniza entre dos equipos y la borra. Si falta un paso, esa revisión falla.

## Administrar Firebase desde GitHub (opcional)

El flujo [Firebase](https://github.com/bahamong/eduloop-app/actions/workflows/firebase.yml) publica solo las reglas cada vez que cambia `firestore.rules`, y revisa que las publicadas sean las del repositorio. Necesita una llave de administrador:

1. Abre [Cuentas de servicio](https://console.firebase.google.com/project/_/settings/serviceaccounts/adminsdk), elige el proyecto y toca **Generar nueva clave privada**. Se descarga un archivo `.json`.
2. Abre el archivo con el Bloc de notas, copia todo y guárdalo como [secreto de Actions](https://github.com/bahamong/eduloop-app/settings/secrets/actions/new) con el nombre `FIREBASE_ADMIN`.
3. Borra el archivo del equipo.

Esa llave **sí es secreta**: permite leer y cambiar los datos de todas las cuentas. No va en el código ni en un chat. Para anularla, abre [las cuentas de servicio en Google Cloud](https://console.cloud.google.com/iam-admin/serviceaccounts), entra en `firebase-adminsdk`, pestaña **Claves**, y bórrala. El registro de GitHub es público, así que el flujo solo escribe cantidades.

## Cómo funciona la sincronización

La app siempre guarda primero en el equipo; la cuenta es una copia que se mezcla. Cada equipo recuerda el último avance en el que estuvo de acuerdo con la cuenta. Al sincronizar compara tres versiones (ese acuerdo, lo del equipo y lo de la cuenta) y suma solo lo nuevo de cada lado, así que dos equipos pueden avanzar a la vez.

- Primero trae y guarda; después envía. Si se corta a la mitad, nada se pierde.
- Antes de enviar anota el número de envío. Si la respuesta no llega, sabe después si el envío entró o no, y no lo suma dos veces.
- Si otro equipo escribió mientras tanto, Firebase rechaza el envío y la app vuelve a traer y mezclar.
- El tema, la letra y la práctica a medias son de cada equipo y no se sincronizan.

La lógica se prueba con miles de recorridos al azar de varios equipos con cortes de red, y la aplicación completa contra el emulador oficial de Firebase.

**Por qué Firebase.** Tiene plan gratis sin tarjeta y no se apaga por falta de uso; Supabase pausa los proyectos gratis tras una semana sin actividad. Se usa por su dirección web, sin su librería, que pesaría más que toda la aplicación.
