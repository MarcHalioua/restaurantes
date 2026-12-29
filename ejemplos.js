'use strict';

// Restaurantes inventados, para ver Restaurantes con la lista larga. No se
// guardan con los de verdad ni salen en el mapa: solo se suman al dibujar la lista.
// Nombre | categorías | nota de Marc | nota de Claudia. «-»: no ha ido.
const EJEMPLOS = Object.entries({
  'Chino': ['Casa Lin|Informal|8|7', 'El Farol Rojo|Informal, Picoteo|-|-', 'Jardín de Jade|Formal|-|7.5', 'La Tetera Azul|Desayunos|7|7'],
  'Comida rápida': ['La Esquina|Informal|6|7', 'Pan y Prisa|Informal|-|-'],
  'Española': ['Bodega Almagre|Picoteo, Copas|8|9', 'Casa Olmo|Informal, Picoteo|8|8', 'El Almendro Viejo|Formal|-|-', 'El Candil de la Plaza|Informal|6.5|7',
    'El Patio de Aurora|Formal|9|-', 'Fogón de Lucas|Informal|-|-', 'La Alacena Verde|Desayunos, Informal|7|8', 'La Encina|Formal|-|-',
    'La Taberna de los Hermanos Quiroga|Picoteo|7.5|-', 'Los Porches|Desayunos, Informal|7|7', 'Mesón del Prado|Formal|9|8.5', 'Ribera Alta|Formal, Copas|-|-',
    'Sal y Romero|Informal|8|7.5', 'Taberna Cierzo|Picoteo, Copas|7.5|-', 'Tres Cucharas|Informal|-|8', 'Vinos Peláez|Copas, Picoteo|-|-', 'Vermú de Domingo|Copas, Picoteo|8|9', 'Zaguán|Formal|7|6.5'],
  'Georgiano': ['Tamada|Informal|-|-'],
  'Hamburguesa': ['Brasa Norte|Informal|6|7', 'Doble Queso|Informal|-|-', 'Humo|Informal, Copas|8.5|-'],
  'Italiano': ['Forno Bruno|Informal|-|9', 'La Bottega|Desayunos, Picoteo|-|-', 'Nonna Pía|Informal|7|8', 'Sette Forchette|Formal|8|8', 'Trattoria Alba|Formal, Copas|8|9', 'Via Limone|Informal|-|-'],
  'Mediterránea': ['Azul Menta|Formal|8|8.5', 'Cala Serena|Formal|-|-', 'Higuera|Informal|7|7.5', 'Olivar 9|Informal, Picoteo|-|8', 'Salitre|Informal, Picoteo|-|-', 'Terraza Levante|Copas|6|7'],
  'Mexicano': ['Agave Alto|Copas, Picoteo|8|8', 'Cantina Nopal|Informal, Copas|8|6.5', 'Comal|Informal|-|-', 'Doña Jacinta|Informal|9|8.5', 'El Molcajete|Informal|7|-', 'Maíz Morado|Picoteo|-|-', 'Milpa|Formal|8.5|9', 'Tres Chiles|Informal|-|6'],
  'Peruana': ['Lima Norte|Formal|9|9.5', 'Rocoto|Informal|-|-'],
  'Poke': ['Mahalo|Informal|-|6', 'Marea Baja|Informal|7|7'],
  'Saludable': ['Brote|Desayunos|7|8', 'Semilla|Desayunos, Informal|-|-', 'Verde Limón|Informal|8|-'],
  'Sushi': ['Kaito|Formal|-|-', 'Nori Bar|Informal|7|7.5', 'Sakura 21|Formal|9|9', 'Umi Barra|Informal, Picoteo|9|9'],
}).flatMap(([food, items]) => items.map((line) => {
  const [name, categories, marc, claudia] = line.split('|');
  const scores = {};
  if (marc !== '-') scores.Marc = Number(marc);
  if (claudia !== '-') scores.Claudia = Number(claudia);
  return { id: `ejemplo-${food}-${name}`, example: true, name, food, categories: categories.split(', '), who: Object.keys(scores), scores };
}));
