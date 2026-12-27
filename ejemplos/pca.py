import numpy as np
from sklearn.decomposition import PCA

rng = np.random.default_rng(1)

# 500 muones rectos que cruzan 8 capas: posición inicial (mm) y pendiente
z = 40 * np.arange(1, 9)
x0 = rng.normal(0, 10, (500, 1))
pendiente = rng.normal(0, 0.1, (500, 1))
real = x0 + pendiente * z
medido = real + rng.normal(0, 3, real.shape)  # resolución de 3 mm

pca = PCA(n_components=2).fit(medido)
reconstruido = pca.inverse_transform(pca.transform(medido))

print("Varianza explicada:", pca.explained_variance_ratio_.round(3))
print(f"Error de las medidas:   {np.sqrt(np.mean((medido - real) ** 2)):.2f} mm")
print(f"Error tras reconstruir: {np.sqrt(np.mean((reconstruido - real) ** 2)):.2f} mm")
