import biryaniRiceImg from '../assets/food/biryani-rice.jpg';
import grillChickenImg from '../assets/food/grill-chicken.jpg';
import paneerMasalaImg from '../assets/food/paneer-masala.jpg';
import friedRiceImg from '../assets/food/fried-rice.svg';
import vegFriedRiceImg from '../assets/food/veg-fried-rice.svg';
import noodlesImg from '../assets/food/noodles.svg';
import chicken65Img from '../assets/food/chicken-65.svg';
import chickenLollipopImg from '../assets/food/chicken-lollipop.svg';
import gobiManchurianImg from '../assets/food/gobi-manchurian.svg';
import beveragesImg from '../assets/food/beverages.svg';

export const INITIAL_PRODUCTS = [
  // 1. Rice
  {
    id: 'prod-01',
    name: 'Chicken Dum Biryani',
    description:
      'Long-grain saffron basmati rice slow-cooked on dum with tender marinated chicken, caramelized onions, and mint.',
    category: 'Rice',
    price: 240,
    image: biryaniRiceImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-02',
    name: 'Jeera Ghee Rice',
    description:
      'Fragrant basmati rice tempered with roasted cumin seeds, pure cow ghee, and toasted cashews.',
    category: 'Rice',
    price: 150,
    image: vegFriedRiceImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },
  {
    id: 'prod-03',
    name: 'Mutton Pulao',
    description:
      'Aromatic house-spiced mutton yakhni pulao simmered with whole garam masala and saffron.',
    category: 'Rice',
    price: 310,
    image: biryaniRiceImg,
    availability: true,
    stockStatus: 'Limited Stock',
    isVeg: false,
  },

  // 2. Fried Rice
  {
    id: 'prod-04',
    name: 'Chicken Fried Rice',
    description:
      'High-flame wok-tossed basmati rice with juicy shredded chicken, egg ribbons, spring onions, and soy glaze.',
    category: 'Fried Rice',
    price: 190,
    image: friedRiceImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-05',
    name: 'Egg Fried Rice',
    description:
      'Classic wok-seared rice folded with fluffy scrambled farm eggs, cracked black pepper, and scallions.',
    category: 'Fried Rice',
    price: 160,
    image: friedRiceImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-06',
    name: 'Veg Fried Rice',
    description:
      'Crisp garden carrots, French beans, sweet corn, and spring onions tossed with aromatic rice.',
    category: 'Fried Rice',
    price: 140,
    image: vegFriedRiceImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },
  {
    id: 'prod-07',
    name: 'Schezwan Fried Rice',
    description:
      'Fiery red Schezwan chili-garlic tossed rice packed with roasted peppers and smoky wok aroma.',
    category: 'Fried Rice',
    price: 180,
    image: friedRiceImg,
    availability: true,
    stockStatus: 'Limited Stock',
    isVeg: true,
  },
  {
    id: 'prod-08',
    name: 'Paneer Fried Rice',
    description:
      'Golden pan-seared paneer cubes tossed into seasoned basmati rice with bell peppers and mild soy.',
    category: 'Fried Rice',
    price: 175,
    image: vegFriedRiceImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },

  // 3. Noodles
  {
    id: 'prod-09',
    name: 'Chicken Noodles',
    description:
      'Wok-charred Hakka noodles tossed with spiced chicken strips, cabbage, carrots, and garlic soy.',
    category: 'Noodles',
    price: 190,
    image: noodlesImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-10',
    name: 'Egg Noodles',
    description:
      'Silky street-style noodles stir-fried with double scrambled eggs, scallions, and white pepper.',
    category: 'Noodles',
    price: 160,
    image: noodlesImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-11',
    name: 'Veg Noodles',
    description:
      'Crisp julienned vegetables and springy Hakka noodles finished with toasted sesame oil.',
    category: 'Noodles',
    price: 145,
    image: noodlesImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },
  {
    id: 'prod-12',
    name: 'Schezwan Hakka Noodles',
    description:
      'Extra-spicy Schezwan chili paste tossed noodles with crunchy capsicum and fried garlic.',
    category: 'Noodles',
    price: 175,
    image: noodlesImg,
    availability: false,
    stockStatus: 'Unavailable',
    isVeg: true,
  },

  // 4. Grill
  {
    id: 'prod-13',
    name: 'Grill Chicken',
    description:
      'Signature charcoal-roasted half chicken marinated in Arabic spices, garlic toum, and mint chutney.',
    category: 'Grill',
    price: 260,
    image: grillChickenImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-14',
    name: 'Pepper BBQ Grill Chicken',
    description:
      'Flame-kissed chicken basted with freshly crushed Tellicherry black pepper and smoky butter glaze.',
    category: 'Grill',
    price: 290,
    image: grillChickenImg,
    availability: true,
    stockStatus: 'Limited Stock',
    isVeg: false,
  },
  {
    id: 'prod-15',
    name: 'Tandoori Masala Grill Platter',
    description:
      'Assorted charcoal chicken cuts with spiced onions, pickled chilies, and warm kuboos.',
    category: 'Grill',
    price: 360,
    image: grillChickenImg,
    availability: false,
    stockStatus: 'Unavailable',
    isVeg: false,
  },

  // 5. Chicken 65
  {
    id: 'prod-16',
    name: 'Chicken 65',
    description:
      'Crispy South Indian boneless chicken bites tossed with curry leaves, red chili, and tangy yogurt spices.',
    category: 'Chicken 65',
    price: 220,
    image: chicken65Img,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-17',
    name: 'Hyderabadi Spicy Chicken 65',
    description:
      'Double-fried chicken medallions finished in a fiery Hyderabadi chili-garlic tempering.',
    category: 'Chicken 65',
    price: 240,
    image: chicken65Img,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-18',
    name: 'Crispy Garlic Chicken 65',
    description:
      'Crunchy golden chicken 65 infused with crisp fried garlic cloves and green chilies.',
    category: 'Chicken 65',
    price: 235,
    image: chicken65Img,
    availability: true,
    stockStatus: 'Limited Stock',
    isVeg: false,
  },

  // 6. Starters
  {
    id: 'prod-19',
    name: 'Chicken Lollipop',
    description:
      'Six crispy French-cut chicken drumettes glazed in sweet-spicy Schezwan garlic sauce.',
    category: 'Starters',
    price: 230,
    image: chickenLollipopImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-20',
    name: 'Chilli Chicken Dry',
    description:
      'Wok-tossed diced chicken with crunchy capsicum, onions, green chilies, and dark soy.',
    category: 'Starters',
    price: 210,
    image: chicken65Img,
    availability: true,
    stockStatus: 'Available',
    isVeg: false,
  },
  {
    id: 'prod-21',
    name: 'Crispy Honey Garlic Wings',
    description:
      'Golden-fried chicken wings glazed with caramelized honey, garlic, and toasted sesame.',
    category: 'Starters',
    price: 220,
    image: chickenLollipopImg,
    availability: false,
    stockStatus: 'Unavailable',
    isVeg: false,
  },

  // 7. Vegetarian
  {
    id: 'prod-22',
    name: 'Paneer Butter Masala',
    description:
      'Soft malai paneer cubes simmered in rich velvety tomato-cashew butter gravy finished with kasuri methi.',
    category: 'Vegetarian',
    price: 210,
    image: paneerMasalaImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },
  {
    id: 'prod-23',
    name: 'Gobi Manchurian Dry',
    description:
      'Crispy cauliflower florets tossed in tangy soy, ginger, garlic, and spring onion glaze.',
    category: 'Vegetarian',
    price: 165,
    image: gobiManchurianImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },
  {
    id: 'prod-24',
    name: 'Mushroom Pepper Fry',
    description:
      'Button mushrooms pan-roasted with crushed black pepper, shallots, and fragrant curry leaves.',
    category: 'Vegetarian',
    price: 185,
    image: gobiManchurianImg,
    availability: true,
    stockStatus: 'Limited Stock',
    isVeg: true,
  },

  // 8. Beverages
  {
    id: 'prod-25',
    name: 'Fresh Lime Juice',
    description:
      'Freshly squeezed chilled lime cooler lightly sweetened and served over crushed ice.',
    category: 'Beverages',
    price: 60,
    image: beveragesImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },
  {
    id: 'prod-26',
    name: 'Mint Lemon Cooler',
    description:
      'Refreshing muddled garden mint, fresh lime, sparkling soda, and black salt.',
    category: 'Beverages',
    price: 80,
    image: beveragesImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },
  {
    id: 'prod-27',
    name: 'Alphonso Mango Lassi',
    description:
      'Thick churned curd blended with ripe Alphonso mango pulp and crushed cardamom.',
    category: 'Beverages',
    price: 110,
    image: beveragesImg,
    availability: false,
    stockStatus: 'Unavailable',
    isVeg: true,
  },
  {
    id: 'prod-28',
    name: 'Rose Badam Milk',
    description:
      'Chilled creamy milk infused with rose syrup, almond slivers, and soaked basil seeds.',
    category: 'Beverages',
    price: 95,
    image: beveragesImg,
    availability: true,
    stockStatus: 'Available',
    isVeg: true,
  },
];
