import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, export_text

rng = np.random.default_rng(1)
n = 1500

# Pares de fotones: masa (GeV) y momento transverso (GeV)
higgs = np.column_stack([rng.normal(125, 3, n), 20 + rng.exponential(45, n)])
fondo = np.column_stack([100 + rng.exponential(45, 3 * n), rng.exponential(38, 3 * n)])
fondo = fondo[fondo[:, 0] < 160][:n]
X = np.vstack([higgs, fondo])
y = np.repeat([1, 0], n)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

for profundidad in (2, 4, None):
    modelo = DecisionTreeClassifier(max_depth=profundidad, random_state=0).fit(X_train, y_train)
    print(profundidad, f"entrenamiento {modelo.score(X_train, y_train):.1%}",
          f"prueba {modelo.score(X_test, y_test):.1%}")

modelo = DecisionTreeClassifier(max_depth=2).fit(X_train, y_train)
print(export_text(modelo, feature_names=["masa", "pT"]))
