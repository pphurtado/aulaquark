import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(1)
n = 1000

# Dos medidas por partícula: E/p y anchura de la cascada (cm)
electrones = np.column_stack([rng.normal(1.0, 0.10, n), rng.normal(2.3, 0.6, n)])
piones = np.column_stack([rng.normal(0.62, 0.22, n), rng.normal(4.0, 1.2, n)])
X = np.vstack([electrones, piones])
y = np.repeat([1, 0], n)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

modelo = make_pipeline(StandardScaler(), LogisticRegression()).fit(X_train, y_train)

print(f"Aciertos: {modelo.score(X_test, y_test):.1%}")
print(f"P(electrón) con E/p = 0,9 y 3 cm: {modelo.predict_proba([[0.9, 3.0]])[0, 1]:.2f}")
