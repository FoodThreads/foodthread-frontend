# FoodThread frontend

Interfaz en español con estado real de la conexión y gestión de lotes de demostración. React + TypeScript + Vite; CSS sin librerías de interfaz.

## Desarrollo

Node **22.22.2** en local, Docker y CI. Con nvm instalado:

```sh
nvm install
nvm use
npm ci
npm run dev
```

Abrir http://localhost:5173. Vite reenvía `/api` a http://127.0.0.1:18110 por defecto: mantener activo el port-forward del frontend de Kubernetes. Para otro backend, copiar `.env.example` a `.env` y configurar `API_PROXY_TARGET` (por ejemplo, `http://127.0.0.1:8080`). Reiniciar Vite después de cambiarlo. Esta variable solo la usa el servidor de desarrollo; el navegador siempre usa la URL relativa.

```sh
npm run build
```

Genera `dist/` y comprueba los tipos. `npm run preview` permite inspeccionar los archivos compilados; la integración `/api` en producción la proporciona Nginx en Kubernetes.

## Lotes de demostración

Con `npm run dev`, abrir http://localhost:5173 y pulsar **Lotes**, o ir directamente a http://localhost:5173/#/lotes. **Registrar lote** abre el formulario; guardar lleva al detalle y el enlace de vuelta permite ver el lote en la lista. Las direcciones de detalle conservan el lote al recargar y permiten usar Atrás/Adelante del navegador.

Se incluyen dos lotes de ejemplo. ID y producto son obligatorios; la cantidad debe ser un número positivo y la única unidad disponible es kg. El custodio inicial es **Productor de demostración**. No se admiten IDs duplicados, sin distinguir mayúsculas ni espacios al principio o al final.

`src/lots.ts` contiene los datos de ejemplo y las funciones `listLots`, `readLot` y `createLot`. Los lotes registrados se guardan bajo la clave `foodthread.demo.lots.v1` de localStorage. Solo están disponibles en ese navegador y origen (dominio y puerto); no se comparten entre 5173 y 18110 y se pierden si se borra el almacenamiento. Los errores de lectura o escritura se muestran sin sobrescribir datos ilegibles ni confirmar guardados fallidos. Una colección guardada vacía muestra el estado «Aún no hay lotes».

Todas las vistas de lotes indican **Datos de demostración**: no consultan ni escriben lotes en Spring Boot o Fabric. **Estado de la conexión** sigue llamando al `GET /api/status` real; que Fabric esté listo no convierte estos lotes en registros de Fabric.

Validación de este incremento: build de producción y Chromium contra Vite; listado y detalle, registro por teclado, persistencia al recargar, ID duplicado, cantidades vacía/cero/negativa, vistas móvil/escritorio, estado vacío y errores de almacenamiento. Se comprobó también la respuesta real `{"fabric":"ready"}` al abrir y volver a Estado. Backend, chaincode, infraestructura y workflow no se modificaron.

## Docker y Minikube

Consultar `../foodthread-infra/dev/README.md` para cargar la imagen local y aplicar solo los recursos frontend. Nginx corre sin privilegios en 8080, conserva el prefijo `/api/` al reenviar a Spring Boot y resuelve el backend en tiempo de petición. `/healthz` comprueba Nginx independientemente de Fabric; `/api/status` debe devolver `{"fabric":"ready"}`.

Desde Windows: http://localhost:18110. Si el port-forward termina al reemplazar el pod:

```sh
kubectl --kubeconfig ~/.kube/foodthread-dev --context foodthread -n foodthread-dev port-forward --address 127.0.0.1 service/foodthread-frontend 18110:8080
```

## GitHub Actions

- PR a `develop` o `main`: `npm ci` y build en GitHub-hosted, permisos de lectura, sin secretos Docker ni runner local.
- Push a ambas ramas: build y publicación Docker Hub con etiqueta SHA completa, usando `DOCKER_USERNAME`, `DOCKER_TOKEN` y `DOCKER_IMAGE` del contexto secrets.
- Push a `develop`: despliegue serializado de `DOCKER_IMAGE@digest`, usando el digest devuelto por build-push. Solo se modifica el Deployment `foodthread-frontend`, contenedor `frontend`; se ajusta `imagePullPolicy` a `IfNotPresent`, incluso si antes era `Never`. Se espera el rollout y se verifica Fabric mediante un port-forward temporal en puerto libre, independiente de 18110.
- Push a `main`: publica sin desplegar DEV.

Runner registrado: `foodthread-frontend`, etiquetas `[self-hosted, Linux, X64, foodthread-frontend-dev]`. Su usuario necesita `bash`, `kubectl`, `curl` con `--retry-all-errors`, `python3`, utilidades Unix y acceso al kubeconfig `~/.kube/foodthread-dev` con contexto `foodthread`. El cluster y Fabric deben estar arrancados. Si la imagen Docker Hub es privada, el namespace necesita un imagePullSecret ya configurado; los secretos de publicación no se copian al cluster.

El workflow no aplica manifiestos de infraestructura ni cambia la API. Tras el push, revisar `build`, `publish` y `deploy-dev`; el último paso debe confirmar `FoodThread DEV: frontend y Fabric disponibles.`. La validación local no sustituye la primera ejecución remota ni prueba los secretos o la disponibilidad del runner.

## Validación local realizada (14-12-2026)

- `npm ci` y `npm run build`, tanto en local como dentro de Docker: correctos.
- Workflow validado con actionlint; sintaxis Bash y YAML comprobadas.
- Imagen cargada desde archivo Docker al perfil `foodthread`; rollout completado con un pod listo y el mismo ID que la imagen compilada.
- Chromium real contra `http://127.0.0.1:18110`: respuesta `{"fabric":"ready"}`, pantalla de éxito, tamaños 390 y 1280 px sin desbordamiento ni errores JavaScript. Carga, HTTP 503, JSON inválido, payload inesperado y reintento verificados interceptando respuestas solo en el navegador.
- Proxy Vite por defecto y comprobación con port-forward temporal del script de CI: ambos devuelven Fabric listo.
- Contenedor aislado sin backend: página y `/healthz` siguen disponibles; proceso sin privilegios (UID 101).

Pendiente tras el push: validar en GitHub Actions las credenciales de Docker Hub, la publicación con SHA completa, el digest entre jobs y la descarga/despliegue de esa imagen remota en el runner registrado.
