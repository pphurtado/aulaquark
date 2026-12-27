import numpy as np
from sklearn.cluster import DBSCAN

rng = np.random.default_rng(1)

# Tres jets y 40 depósitos de ruido repartidos por el calorímetro
ejes = np.array([[-1.5, 1.2], [0.8, 1.6], [0.4, -1.5]])
jets = np.vstack([rng.normal(eje, 0.23, (35, 2)) for eje in ejes])
ruido = rng.uniform([-3, -np.pi], [3, np.pi], (40, 2))
X = np.vstack([jets, ruido])

grupos = DBSCAN(eps=0.3, min_samples=5).fit_predict(X)

print("Grupos encontrados:", grupos.max() + 1)
print("Depósitos marcados como ruido:", np.sum(grupos == -1))
