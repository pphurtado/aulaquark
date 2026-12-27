# AulaQuark

Web que explica doce técnicas de machine learning con problemas de física de partículas. Cada una tiene un laboratorio interactivo y un ejemplo en Python.

| Tipo | Técnicas |
| --- | --- |
| Regresión | Regresión lineal |
| Clasificación | Regresión logística, KNN, Naive Bayes, árbol de decisión, random forest, gradient boosting, SVM, red neuronal |
| Sin etiquetas | PCA, k-means, DBSCAN |

Los datos son simulados con modelos muy simplificados. No proceden de ningún experimento.

## Ver la web

Abre `index.html` en el navegador. No hay que instalar ni compilar nada.

## Publicarla en GitHub Pages

En **Settings > Pages**, elige **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Con una cuenta gratuita, el repositorio tiene que ser público.

## Estructura

- `index.html`: todos los textos y el código Python que se muestra.
- `js/modelos.js`: los algoritmos, escritos desde cero.
- `js/datos.js`: los generadores de datos.
- `js/graficos.js`, `js/app.js`, `js/camara.js`: gráficos, laboratorios y portada.
- `ejemplos/`: un programa por técnica. Necesitan `numpy` y `scikit-learn`. Si cambias uno, copia el cambio en `index.html`; las pruebas avisan si no coinciden.

## Pruebas

```
node --test tests/*.test.js
```

La tipografía es Familjen Grotesk, con licencia OFL (`assets/fonts/OFL.txt`).
