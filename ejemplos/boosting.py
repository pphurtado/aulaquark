import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import log_loss
from sklearn.model_selection import train_test_split

rng = np.random.default_rng(1)
n = 1000

# Jets: masa (GeV) y subestructura tau21
w = np.column_stack([rng.normal(80.4, 11, n), rng.normal(0.40, 0.13, n)])
qcd = np.column_stack([12 + rng.exponential(55, n), rng.normal(0.56, 0.14, n)])
X = np.vstack([w, qcd])
y = np.repeat([1, 0], n)
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

modelo = GradientBoostingClassifier(n_estimators=300, learning_rate=0.1, max_depth=2)
modelo.fit(X_train, y_train)

# Pérdida en la prueba después de cada ronda
perdida = [log_loss(y_test, p) for p in modelo.staged_predict_proba(X_test)]
print(f"Mejor ronda: {np.argmin(perdida) + 1}")
print(f"Aciertos con las 300 rondas: {modelo.score(X_test, y_test):.1%}")
