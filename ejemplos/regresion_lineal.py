import numpy as np
from sklearn.linear_model import LinearRegression

rng = np.random.default_rng(1)

# Haz de prueba: electrones de energía conocida (GeV)
energia = rng.uniform(10, 200, 200)
# El calorímetro responde con cuentas, más un ruido que crece con la raíz de E
cuentas = 40 + 5.2 * energia + rng.normal(0, 4.7 * np.sqrt(energia))

modelo = LinearRegression().fit(cuentas.reshape(-1, 1), energia)

print(f"E = {modelo.coef_[0]:.4f} · cuentas + {modelo.intercept_:.2f}")
print(f"600 cuentas equivalen a {modelo.predict([[600]])[0]:.1f} GeV")
