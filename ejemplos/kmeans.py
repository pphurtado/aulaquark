import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

rng = np.random.default_rng(1)

# Tres jets en el plano (eta, phi) del calorímetro
ejes = np.array([[-1.5, 1.2], [0.8, 1.6], [0.4, -1.5]])
X = np.vstack([rng.normal(eje, 0.23, (35, 2)) for eje in ejes])
energia = 1 + rng.exponential(9, len(X))  # GeV

modelo = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X, sample_weight=energia)
for i, centro in enumerate(modelo.cluster_centers_):
    total = energia[modelo.labels_ == i].sum()
    print(f"Jet {i + 1}: eta = {centro[0]:.2f}, phi = {centro[1]:.2f}, E = {total:.0f} GeV")

# Si no sabes cuántos jets hay, compara varias k
for k in range(2, 6):
    grupos = KMeans(k, n_init=10, random_state=0).fit_predict(X)
    print(f"k = {k}: silueta = {silhouette_score(X, grupos):.2f}")
