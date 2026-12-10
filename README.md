# CRM de prospectos · Clínica Los Altos

Página estática para dar seguimiento a psicólogos de Sonora como prospectos del convenio de referencia de pacientes con Clínica Los Altos. Funciona en GitHub Pages y no necesita servidor ni base de datos.

## Archivos

- `index.html`: la página, con tres pestañas: Prospectos, Plantillas y Cómo usarlo.
- `app.js`: la lógica (filtros, edición, plantillas, exportar e importar).
- `datos-iniciales.js`: el lote inicial de 40 registros de Hermosillo, consultado el 10 de diciembre de 2026 en Doctoralia y Psicología y Mente. Cada registro trae su fuente y su liga.
- `robots.txt` y la etiqueta `noindex`: piden a los buscadores no indexar la página.

## Privacidad

- La página en GitHub Pages es pública, aunque no se indexe. Por eso `datos-iniciales.js` solo trae datos profesionales que ya están publicados en directorios.
- Etapas, fechas, notas y prospectos nuevos se guardan solo en el navegador (localStorage). Nunca se suben al repositorio.
- Haz respaldo con «Descargar respaldo (JSON)». No subas ese archivo al repositorio.
- No anotes datos de pacientes.

## Publicar en GitHub Pages

```powershell
cd "C:\Users\user\Desktop\Clientes y negocio\Clientes\Clínica Los Altos\crm-prospectos"
git init -b main
git add index.html app.js datos-iniciales.js robots.txt README.md
git commit -m "CRM de prospectos Los Altos"
gh repo create crm-prospectos-losaltos --public --source . --push
gh api -X POST repos/{owner}/crm-prospectos-losaltos/pages -f "source[branch]=main" -f "source[path]=/"
```

La página queda en `https://<usuario>.github.io/crm-prospectos-losaltos/`. Para agregar prospectos a la lista inicial, edita `datos-iniciales.js` con un `id` nuevo y vuelve a publicar. Los navegadores que ya usan el CRM reciben los registros nuevos sin perder su seguimiento.
