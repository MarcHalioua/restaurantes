'use strict';

// Restaurantes inventados, para ver Restaurantes con la lista larga. No se
// guardan con los de verdad ni salen en el mapa: solo se suman al dibujar la lista.
// Nombre | categorías | quién ha ido | nota. «-»: pendiente.
const EJEMPLOS = Object.entries({
  'Chino': ['Casa Lin|Informal|Los dos|7.5', 'El Farol Rojo|Informal, Picoteo|-|-', 'Jardín de Jade|Formal|Claudia|7.5', 'La Tetera Azul|Desayunos|Los dos|7'],
  'Comida rápida': ['La Esquina|Informal|Los dos|6.5', 'Pan y Prisa|Informal|-|-'],
  'Española': ['Bodega Almagre|Picoteo, Copas|Los dos|8.5', 'Casa Olmo|Informal, Picoteo|Los dos|8', 'El Almendro Viejo|Formal|-|-', 'El Candil de la Plaza|Informal|Los dos|7',
    'El Patio de Aurora|Formal|Marc|9', 'Fogón de Lucas|Informal|-|-', 'La Alacena Verde|Desayunos, Informal|Los dos|7.5', 'La Encina|Formal|-|-',
    'La Taberna de los Hermanos Quiroga|Picoteo|Marc|7.5', 'Los Porches|Desayunos, Informal|Los dos|7', 'Mesón del Prado|Formal|Los dos|9', 'Ribera Alta|Formal, Copas|-|-',
    'Sal y Romero|Informal|Los dos|8', 'Taberna Cierzo|Picoteo, Copas|Marc|7.5', 'Tres Cucharas|Informal|Claudia|8', 'Vinos Peláez|Copas, Picoteo|-|-', 'Vermú de Domingo|Copas, Picoteo|Los dos|8.5', 'Zaguán|Formal|Los dos|7'],
  'Georgiano': ['Tamada|Informal|-|-'],
  'Hamburguesa': ['Brasa Norte|Informal|Los dos|6.5', 'Doble Queso|Informal|-|-', 'Humo|Informal, Copas|Marc|8.5'],
  'Italiano': ['Forno Bruno|Informal|Claudia|9', 'La Bottega|Desayunos, Picoteo|-|-', 'Nonna Pía|Informal|Los dos|7.5', 'Sette Forchette|Formal|Los dos|8', 'Trattoria Alba|Formal, Copas|Los dos|8.5', 'Via Limone|Informal|-|-'],
  'Mediterránea': ['Azul Menta|Formal|Los dos|8.5', 'Cala Serena|Formal|-|-', 'Higuera|Informal|Los dos|7.5', 'Olivar 9|Informal, Picoteo|Claudia|8', 'Salitre|Informal, Picoteo|-|-', 'Terraza Levante|Copas|Los dos|6.5'],
  'Mexicano': ['Agave Alto|Copas, Picoteo|Los dos|8', 'Cantina Nopal|Informal, Copas|Los dos|7.5', 'Comal|Informal|-|-', 'Doña Jacinta|Informal|Los dos|9', 'El Molcajete|Informal|Marc|7', 'Maíz Morado|Picoteo|-|-', 'Milpa|Formal|Los dos|9', 'Tres Chiles|Informal|Claudia|6'],
  'Peruana': ['Lima Norte|Formal|Los dos|9.5', 'Rocoto|Informal|-|-'],
  'Poke': ['Mahalo|Informal|Claudia|6', 'Marea Baja|Informal|Los dos|7'],
  'Saludable': ['Brote|Desayunos|Los dos|7.5', 'Semilla|Desayunos, Informal|-|-', 'Verde Limón|Informal|Marc|8'],
  'Sushi': ['Kaito|Formal|-|-', 'Nori Bar|Informal|Los dos|7.5', 'Sakura 21|Formal|Los dos|9', 'Umi Barra|Informal, Picoteo|Los dos|9'],
}).flatMap(([food, items]) => items.map((line) => {
  const [name, categories, went, nota] = line.split('|');
  const who = { 'Los dos': ['Marc', 'Claudia'], '-': [] }[went] || [went];
  return { id: `ejemplo-${food}-${name}`, example: true, name, food, categories: categories.split(', '), who, scores: {}, ...(who.length && { nota: Number(nota) }) };
}));
