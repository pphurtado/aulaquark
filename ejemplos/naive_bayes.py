import numpy as np
from sklearn.naive_bayes import GaussianNB

rng = np.random.default_rng(1)
nombres = ["pion", "kaón", "protón"]
masas = np.array([0.1396, 0.4937, 0.9383])  # GeV

# Partículas de 1 GeV: tiempo de vuelo en 3,7 m (ns) y pérdida de energía
tiempo = 3.7 / 0.2998 * np.sqrt(1 + masas**2)
dedx = np.array([1.02, 0.99, 1.33])
y = rng.integers(0, 3, 3000)
X = np.column_stack([rng.normal(tiempo[y], 0.5), rng.normal(dedx[y], 0.08 * dedx[y])])

medida = [[13.3, 1.0]]
for previas in ([1/3, 1/3, 1/3], [0.85, 0.10, 0.05]):
    modelo = GaussianNB(priors=previas).fit(X, y)
    prob = modelo.predict_proba(medida)[0]
    print({n: round(float(v), 2) for n, v in zip(nombres, prob)})
