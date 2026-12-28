# Activar las cuentas

Las cuentas usan un proyecto de Firebase con el plan gratis (Spark), que no pide tarjeta.

1. En [console.firebase.google.com](https://console.firebase.google.com) crea un proyecto. No hace falta Google Analytics.
2. En **Authentication**, activa el método **Correo electrónico/contraseña**.
3. En **Firestore Database**, crea la base de datos en modo de producción. En la pestaña **Reglas**, reemplaza todo por el contenido de [`firestore.rules`](firestore.rules) y publica.
4. En la configuración del proyecto, registra una app web y copia el bloque `firebaseConfig`.
5. En GitHub, crea la variable de Actions `NUBE` y pega el bloque. No es una clave: identifica el proyecto y va a la vista en cualquier página que use Firebase. Lo que protege los datos son las reglas del paso 3.
6. Vuelve a publicar desde la pestaña **Actions**.

Cada publicación crea una cuenta de prueba en el sitio, la sincroniza entre dos equipos y la borra. Si falta un paso, esa revisión falla.
