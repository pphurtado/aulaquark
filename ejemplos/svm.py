import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

rng = np.random.default_rng(1)
masas = np.array([0.1396, 0.4937, 0.9383])  # pion, kaón y protón (GeV)

# Detector RICH: momento (GeV) y ángulo Cherenkov (mrad) en un gas con n = 1,0014
tipo = rng.choice([0, 1, 2], 2000, p=[0.25, 0.5, 0.25])
p = rng.uniform(19, 50, tipo.size)
beta = 1 / np.sqrt(1 + (masas[tipo] / p) ** 2)
angulo = 1000 * np.arccos(1 / (1.0014 * beta)) + rng.normal(0, 1, tipo.size)
X = np.column_stack([p, angulo])
y = tipo == 1  # ¿es un kaón?
X_train, X_test, y_train, y_test = train_test_split(X, y, random_state=0)

for nucleo in ("linear", "rbf"):
    modelo = make_pipeline(StandardScaler(), SVC(kernel=nucleo, C=10, gamma=2))
    modelo.fit(X_train, y_train)
    print(f"{nucleo:6s}: {modelo.score(X_test, y_test):.1%} de aciertos,",
          f"{modelo[-1].n_support_.sum()} vectores de soporte")
