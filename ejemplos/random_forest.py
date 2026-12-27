import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(1)
n = 1500

# Los mismos pares de fotones que en el árbol de decisión
higgs = np.column_stack([rng.normal(125, 3, n), 20 + rng.exponential(45, n)])
fondo = np.column_stack([100 + rng.exponential(45, 3 * n), rng.exponential(38, 3 * n)])
fondo = fondo[fondo[:, 0] < 160][:n]
X = np.vstack([higgs, fondo])
y = np.repeat([1, 0], n)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

for arboles in (1, 10, 100):
    modelo = RandomForestClassifier(arboles, max_features=1, random_state=0).fit(X_train, y_train)
    print(f"{arboles:3d} árboles: {modelo.score(X_test, y_test):.1%} de aciertos")

print("Importancia de masa y pT:", modelo.feature_importances_.round(2))
