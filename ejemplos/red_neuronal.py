import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(1)

# D0 -> K- pi+ pi0 simplificado: m²(K pi) y m²(pi pi) en GeV², en un rectángulo
def resonancia(s, m0, ancho):
    return (m0 * ancho) ** 2 / ((s - m0**2) ** 2 + (m0 * ancho) ** 2)

puntos = rng.uniform([0.4, 0.1], [2.0, 1.4], (60_000, 2))
peso = np.maximum(resonancia(puntos[:, 0], 0.892, 0.06),
                  0.7 * resonancia(puntos[:, 1], 0.775, 0.149))
senal = puntos[rng.random(len(puntos)) < peso][:3000]
fondo = rng.uniform([0.4, 0.1], [2.0, 1.4], (len(senal), 2))
X = np.vstack([senal, fondo])
y = np.repeat([1, 0], len(senal))
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

for capas in ((2,), (12, 12)):
    red = make_pipeline(StandardScaler(), MLPClassifier(capas, max_iter=1000, random_state=0))
    red.fit(X_train, y_train)
    print(f"Capas {capas}: {red.score(X_test, y_test):.1%} de aciertos")
