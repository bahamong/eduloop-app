# Activar las cuentas

Las cuentas usan un proyecto de Firebase con el plan gratis (Spark), que no pide tarjeta.

1. Crea un proyecto en [console.firebase.google.com](https://console.firebase.google.com). No hace falta Google Analytics.
2. Abre [Authentication](https://console.firebase.google.com/project/_/authentication/providers), elige el proyecto y activa **Correo electrónico/contraseña**.
3. Abre [Firestore](https://console.firebase.google.com/project/_/firestore) y crea la base de datos: edición **Standard**, en modo de producción. En la pestaña **Reglas**, reemplaza todo por el contenido de [`firestore.rules`](firestore.rules) y publica.
4. Abre la [configuración del proyecto](https://console.firebase.google.com/project/_/settings/general), registra una app web (el botón `</>`) y copia el bloque `firebaseConfig`.
5. En GitHub, crea la [variable de Actions](https://github.com/bahamong/eduloop-app/settings/variables/actions/new) `NUBE` y pega el bloque. No es una clave: identifica el proyecto y va a la vista en cualquier página que use Firebase. Lo que protege los datos son las reglas del paso 3.
6. En la pestaña [Actions](https://github.com/bahamong/eduloop-app/actions), abre **Probar y publicar** y luego **Apps de Android y iPhone**, y en cada una toca **Run workflow**.

Cada publicación crea una cuenta de prueba en el sitio, la sincroniza entre dos equipos y la borra. Si falta un paso, esa revisión falla.
