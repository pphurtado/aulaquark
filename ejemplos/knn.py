import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(1)
masas = np.array([0.1396, 0.4937, 0.9383])  # pion, kaón y protón (GeV)

def dedx(p, m):  # Bethe-Bloch simplificada, en argón
    bg2 = (p / m) ** 2
    beta2 = bg2 / (1 + bg2)
    return (np.log(2 * 0.511e6 * bg2 / 188) - beta2) / beta2 / 11.6

y = rng.integers(0, 3, 3000)
p = rng.uniform(0.3, 1.5, y.size)
senal = dedx(p, masas[y]) * rng.normal(1, 0.09, y.size)
X = np.column_stack([p, np.log10(senal)])
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

for k in (1, 7, 51):
    modelo = make_pipeline(StandardScaler(), KNeighborsClassifier(k)).fit(X_train, y_train)
    print(f"k = {k:2d}: {modelo.score(X_test, y_test):.1%} de aciertos")
