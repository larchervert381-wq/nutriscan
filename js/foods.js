/*
 * Base locale d'aliments et boissons "bruts" (sans code-barres).
 * Valeurs moyennes pour 100 g (ou 100 ml pour les boissons), inspirées des
 * tables de composition (Ciqual / USDA). Elles sont indicatives.
 *
 * `labels` : mots-clés des classes ImageNet reconnues par le modèle de
 * vision (MobileNet) qui correspondent à cet aliment.
 * `aliases` : mots supplémentaires pour la recherche.
 */
(function () {
  // f(id, nom, emoji, catégorie, portion, unité, [kcal, protéines, glucides, sucres, lipides, AG saturés, fibres, sel], extra)
  function f(id, name, emoji, cat, portion, unit, n, extra) {
    extra = extra || {};
    return {
      id: id, name: name, emoji: emoji, cat: cat, portion: portion, unit: unit,
      nutriments: {
        kcal: n[0], proteins: n[1], carbohydrates: n[2], sugars: n[3],
        fat: n[4], saturated: n[5], fiber: n[6], salt: n[7],
        caffeine: extra.caffeine || 0, alcohol: extra.alcohol || 0
      },
      labels: extra.labels || [],
      aliases: extra.aliases || [],
      facts: extra.facts || ''
    };
  }
  const M = 'manger', B = 'boire', G = 'g', ML = 'ml';

  window.FOODS = [
    // ---------- Fruits ----------
    f('banane', 'Banane', '🍌', M, 120, G, [90, 1.1, 20, 15.6, 0.3, 0.1, 2.6, 0], { labels: ['banana'], facts: 'Riche en potassium et en vitamine B6. Source d\'énergie rapide.' }),
    f('pomme', 'Pomme', '🍏', M, 150, G, [52, 0.3, 12, 10, 0.2, 0, 2.4, 0], { labels: ['granny smith'], aliases: ['apple'], facts: 'Riche en fibres (pectine) et en antioxydants, surtout dans la peau.' }),
    f('orange', 'Orange', '🍊', M, 150, G, [47, 0.9, 9, 8.5, 0.1, 0, 2.2, 0], { labels: ['orange'], aliases: ['clementine', 'mandarine'], facts: 'Excellente source de vitamine C (≈ 50 mg/100 g).' }),
    f('citron', 'Citron', '🍋', M, 60, G, [29, 1.1, 9.3, 2.5, 0.3, 0, 2.8, 0], { labels: ['lemon'], facts: 'Très riche en vitamine C, peu sucré.' }),
    f('fraise', 'Fraises', '🍓', M, 150, G, [32, 0.7, 7.7, 4.9, 0.3, 0, 2, 0], { labels: ['strawberry'], facts: 'Peu caloriques et riches en vitamine C.' }),
    f('ananas', 'Ananas', '🍍', M, 150, G, [50, 0.5, 13, 10, 0.1, 0, 1.4, 0], { labels: ['pineapple'], facts: 'Contient de la bromélaïne, une enzyme digestive.' }),
    f('grenade', 'Grenade', '🍎', M, 150, G, [83, 1.7, 19, 14, 1.2, 0.1, 4, 0], { labels: ['pomegranate'], facts: 'Riche en polyphénols antioxydants.' }),
    f('figue', 'Figue', '🟣', M, 50, G, [74, 0.8, 19, 16, 0.3, 0.1, 2.9, 0], { labels: ['fig'], facts: 'Bonne source de fibres et de calcium.' }),
    f('raisin', 'Raisin', '🍇', M, 125, G, [70, 0.7, 16, 16, 0.2, 0, 0.9, 0], { aliases: ['grape'] }),
    f('kiwi', 'Kiwi', '🥝', M, 75, G, [61, 1.1, 11, 9, 0.5, 0, 3, 0], { facts: 'Un kiwi couvre presque les besoins quotidiens en vitamine C.' }),
    f('avocat', 'Avocat', '🥑', M, 100, G, [160, 2, 1.8, 0.7, 15, 2.1, 6.7, 0], { facts: 'Riche en bonnes graisses mono-insaturées et en fibres.' }),
    f('jacquier', 'Fruit du jacquier', '🍈', M, 150, G, [95, 1.7, 23, 19, 0.6, 0.2, 1.5, 0], { labels: ['jackfruit'] }),
    f('anone', 'Anone (pomme-cannelle)', '🍈', M, 100, G, [94, 2.1, 24, 18, 0.3, 0, 4.4, 0], { labels: ['custard apple'] }),

    // ---------- Légumes ----------
    f('brocoli', 'Brocoli', '🥦', M, 150, G, [34, 2.8, 7, 1.7, 0.4, 0, 2.6, 0.08], { labels: ['broccoli'], facts: 'Riche en vitamine C, K et en folates.' }),
    f('choufleur', 'Chou-fleur', '🥬', M, 150, G, [25, 1.9, 5, 1.9, 0.3, 0.1, 2, 0.08], { labels: ['cauliflower'] }),
    f('chou', 'Chou', '🥬', M, 150, G, [25, 1.3, 5.8, 3.2, 0.1, 0, 2.5, 0.05], { labels: ['head cabbage'] }),
    f('concombre', 'Concombre', '🥒', M, 100, G, [15, 0.7, 3.6, 1.7, 0.1, 0, 0.5, 0], { labels: ['cucumber'], facts: 'Composé à 95 % d\'eau.' }),
    f('poivron', 'Poivron', '🫑', M, 120, G, [31, 1, 6, 4.2, 0.3, 0, 2.1, 0], { labels: ['bell pepper'], facts: 'Le poivron rouge contient plus de vitamine C que l\'orange.' }),
    f('champignon', 'Champignons', '🍄', M, 100, G, [22, 3.1, 3.3, 2, 0.3, 0.1, 1, 0], { labels: ['mushroom', 'agaric', 'bolete'], facts: 'Attention : ne consommez jamais un champignon sauvage sans l\'avis d\'un expert.' }),
    f('courgette', 'Courgette', '🥒', M, 150, G, [17, 1.2, 3.1, 2.5, 0.3, 0.1, 1, 0], { labels: ['zucchini'] }),
    f('courge', 'Courge (butternut, potiron)', '🎃', M, 150, G, [45, 1, 11.7, 2.2, 0.1, 0, 2, 0], { labels: ['butternut squash', 'acorn squash', 'spaghetti squash'], aliases: ['potiron', 'citrouille'], facts: 'Riche en bêta-carotène (provitamine A).' }),
    f('artichaut', 'Artichaut', '🌿', M, 120, G, [47, 3.3, 10.5, 1, 0.2, 0, 5.4, 0.24], { labels: ['artichoke'] }),
    f('mais', 'Maïs', '🌽', M, 100, G, [86, 3.3, 19, 6.3, 1.4, 0.2, 2.7, 0], { labels: ['corn', 'ear'] }),
    f('tomate', 'Tomate', '🍅', M, 120, G, [18, 0.9, 2.9, 2.6, 0.2, 0, 1.2, 0], { facts: 'Source de lycopène, un antioxydant.' }),
    f('carotte', 'Carotte', '🥕', M, 100, G, [41, 0.9, 7, 4.7, 0.2, 0, 2.8, 0.1]),
    f('salade', 'Salade verte', '🥗', M, 80, G, [15, 1.4, 2, 1, 0.2, 0, 1.3, 0], { aliases: ['laitue'] }),
    f('pdt', 'Pomme de terre cuite', '🥔', M, 200, G, [80, 2, 17, 0.8, 0.1, 0, 1.8, 0], { aliases: ['patate'] }),

    // ---------- Féculents, pains ----------
    f('baguette', 'Baguette / pain', '🥖', M, 50, G, [270, 9, 56, 2.5, 1.3, 0.3, 2.8, 1.3], { labels: ['french loaf'], aliases: ['pain'] }),
    f('bagel', 'Bagel', '🥯', M, 90, G, [257, 10, 50, 5, 1.6, 0.3, 2.3, 1.1], { labels: ['bagel'] }),
    f('bretzel', 'Bretzel', '🥨', M, 50, G, [380, 10, 80, 2.8, 3.5, 0.7, 3, 3.8], { labels: ['pretzel'] }),
    f('croissant', 'Croissant', '🥐', M, 60, G, [420, 8, 45, 9, 22, 13, 2, 1], { aliases: ['viennoiserie'] }),
    f('riz', 'Riz cuit', '🍚', M, 180, G, [130, 2.7, 28, 0.1, 0.3, 0.1, 0.4, 0]),
    f('pates', 'Pâtes cuites', '🍝', M, 200, G, [150, 5.3, 30, 0.6, 0.9, 0.2, 1.8, 0], { aliases: ['spaghetti', 'pates'] }),
    f('frites', 'Frites', '🍟', M, 150, G, [290, 3.4, 36, 0.3, 15, 1.5, 3.4, 0.6]),
    f('puree', 'Purée de pommes de terre', '🥔', M, 200, G, [88, 2, 13, 1.3, 3.3, 2, 1.3, 0.6], { labels: ['mashed potato'] }),

    // ---------- Plats ----------
    f('pizza', 'Pizza', '🍕', M, 300, G, [266, 11, 33, 3.6, 10, 4.5, 2.3, 1.5], { labels: ['pizza'], facts: 'Souvent riche en sel et en graisses saturées (fromage, charcuterie).' }),
    f('cheeseburger', 'Cheeseburger', '🍔', M, 150, G, [263, 13, 26, 5, 12, 5, 1.5, 1.4], { labels: ['cheeseburger'], aliases: ['hamburger', 'burger'] }),
    f('hotdog', 'Hot-dog', '🌭', M, 100, G, [250, 10, 24, 4, 13, 4.7, 1, 1.8], { labels: ['hotdog', 'hot dog'] }),
    f('burrito', 'Burrito', '🌯', M, 250, G, [206, 9, 25, 2, 7.5, 3, 2.5, 1.2], { labels: ['burrito'], aliases: ['wrap', 'tacos'] }),
    f('guacamole', 'Guacamole', '🥑', M, 50, G, [155, 2, 8.5, 0.7, 14, 2, 6, 0.6], { labels: ['guacamole'] }),
    f('carbonara', 'Pâtes carbonara', '🍝', M, 300, G, [180, 8, 20, 1, 7.5, 3, 1, 0.8], { labels: ['carbonara'] }),
    f('painviande', 'Pain de viande', '🍖', M, 150, G, [190, 15, 7, 2, 11, 4, 0.5, 1], { labels: ['meat loaf', 'meatloaf'] }),
    f('tourte', 'Tourte salée', '🥧', M, 200, G, [245, 7, 22, 2, 14, 5.5, 1.2, 0.9], { labels: ['potpie'], aliases: ['quiche'] }),
    f('soupe', 'Soupe / bouillon', '🍲', M, 250, G, [30, 1.5, 4, 1, 0.8, 0.3, 0.5, 0.8], { labels: ['consomme'], aliases: ['potage', 'veloute'] }),
    f('hotpot', 'Fondue / pot-au-feu', '🍲', M, 300, G, [90, 9, 5, 1.5, 4, 1.4, 1, 0.8], { labels: ['hot pot', 'hotpot'] }),

    // ---------- Protéines ----------
    f('oeuf', 'Œuf', '🥚', M, 60, G, [140, 12.5, 0.7, 0.4, 9.8, 2.8, 0, 0.36], { aliases: ['oeuf', 'oeufs'], facts: 'Protéines complètes, vitamine B12 et D.' }),
    f('poulet', 'Poulet rôti', '🍗', M, 150, G, [190, 27, 0, 0, 9, 2.5, 0, 0.2]),
    f('steak', 'Steak haché 5 %', '🥩', M, 100, G, [130, 21, 0, 0, 5, 2.2, 0, 0.17], { aliases: ['boeuf', 'viande'] }),
    f('saumon', 'Saumon', '🐟', M, 125, G, [200, 20, 0, 0, 13, 2.5, 0, 0.1], { aliases: ['poisson'], facts: 'Riche en oméga-3 (EPA, DHA) et en vitamine D.' }),
    f('amandes', 'Amandes', '🌰', M, 30, G, [600, 21, 7, 4, 52, 4, 12, 0], { aliases: ['noix', 'oleagineux'] }),

    // ---------- Produits laitiers ----------
    f('yaourt', 'Yaourt nature', '🥛', M, 125, G, [60, 4, 5, 5, 3, 2, 0, 0.12], { aliases: ['yogourt'] }),
    f('emmental', 'Fromage (emmental)', '🧀', M, 30, G, [380, 28, 0, 0, 29, 19, 0, 0.5], { aliases: ['fromage'] }),

    // ---------- Sucré ----------
    f('glace', 'Glace', '🍨', M, 80, G, [207, 3.5, 24, 21, 11, 6.8, 0.7, 0.2], { labels: ['ice cream', 'ice lolly'], aliases: ['sorbet', 'creme glacee'] }),
    f('trifle', 'Dessert à la crème', '🍮', M, 150, G, [160, 3, 22, 18, 6.5, 3.5, 0.5, 0.1], { labels: ['trifle'], aliases: ['flan', 'creme dessert'] }),
    f('sauce-choco', 'Sauce chocolat', '🍫', M, 30, G, [350, 2.5, 60, 50, 11, 6.5, 2.5, 0.1], { labels: ['chocolate sauce'] }),
    f('chocolat', 'Chocolat noir 70 %', '🍫', M, 20, G, [580, 8, 33, 28, 42, 25, 11, 0.02], { caffeine: 80, aliases: ['chocolat'] }),

    // ---------- Boissons ----------
    f('eau', 'Eau', '💧', B, 250, ML, [0, 0, 0, 0, 0, 0, 0, 0], { labels: ['water bottle', 'water jug'], aliases: ['water'], facts: 'La meilleure boisson ! Visez environ 1,5 L par jour.' }),
    f('espresso', 'Café expresso', '☕', B, 30, ML, [2, 0.1, 0, 0, 0.2, 0.1, 0, 0], { caffeine: 212, labels: ['espresso'], aliases: ['cafe', 'expresso'], facts: '≈ 64 mg de caféine par tasse. Limite conseillée : 400 mg/jour (200 mg pour la femme enceinte).' }),
    f('cafe', 'Café (tasse)', '☕', B, 200, ML, [2, 0.1, 0, 0, 0, 0, 0, 0], { caffeine: 40, labels: ['coffee mug', 'cup'], aliases: ['cafe filtre', 'coffee'] }),
    f('the', 'Thé', '🍵', B, 250, ML, [1, 0, 0.2, 0, 0, 0, 0, 0], { caffeine: 20, labels: ['teapot'], aliases: ['the vert', 'tea'] }),
    f('lait', 'Lait demi-écrémé', '🥛', B, 250, ML, [46, 3.3, 4.8, 4.8, 1.6, 1, 0, 0.1], { labels: ['milk can'], aliases: ['milk'], facts: 'Bonne source de calcium et de protéines.' }),
    f('laitpoule', 'Lait de poule', '🥛', B, 200, ML, [88, 4.5, 8, 8, 4.2, 2.6, 0, 0.1], { labels: ['eggnog'] }),
    f('jusorange', 'Jus d\'orange', '🧃', B, 200, ML, [45, 0.7, 10, 8.5, 0.2, 0, 0.2, 0], { aliases: ['jus'], facts: 'Contient autant de sucre qu\'un soda (naturel) : à limiter à un verre par jour.' }),
    f('soda', 'Soda (type cola)', '🥤', B, 330, ML, [42, 0, 10.6, 10.6, 0, 0, 0, 0], { caffeine: 10, labels: ['pop bottle'], aliases: ['coca', 'cola', 'limonade'], facts: 'Une canette = environ 7 morceaux de sucre.' }),
    f('energy', 'Boisson énergisante', '⚡', B, 250, ML, [45, 0, 11, 11, 0, 0, 0, 0.2], { caffeine: 32, aliases: ['red bull', 'monster'], facts: 'Déconseillée aux enfants, femmes enceintes et pendant le sport.' }),
    f('vin', 'Vin rouge', '🍷', B, 125, ML, [85, 0.1, 2.6, 0.6, 0, 0, 0, 0], { alcohol: 12.5, labels: ['red wine', 'wine bottle'], aliases: ['wine', 'vin blanc', 'rose'], facts: 'L\'abus d\'alcool est dangereux pour la santé. Repère : max 2 verres/jour et pas tous les jours.' }),
    f('biere', 'Bière', '🍺', B, 250, ML, [43, 0.5, 3.6, 0, 0, 0, 0, 0], { alcohol: 5, labels: ['beer bottle', 'beer glass'], aliases: ['beer'], facts: 'L\'abus d\'alcool est dangereux pour la santé. Repère : max 2 verres/jour et pas tous les jours.' })
  ];
})();
