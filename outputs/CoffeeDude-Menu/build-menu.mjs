import fs from 'node:fs/promises';
import { SpreadsheetFile, Workbook } from 'file:///C:/Program%20Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1130-87-0_26.1130.87.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs';

const outDir = 'D:/Coffee Dude/outputs/CoffeeDude-Menu';
const menu = [];
const food = (name, price) => menu.push([name, 'Food', '—', price]);
const drink = (name, prices, sizes = ['S','M','L']) => {
  if (!Array.isArray(prices)) return menu.push([name, 'Drink', '—', prices]);
  prices.forEach((price, i) => { if (price != null) menu.push([name, 'Drink', sizes[i], price]); });
};

// Salads and sandwiches
food('Honey Almond Fruit Salad',170); food('Yogurt Fruit Salad',170); food('Paneer Salad',200); food('Avocado Cheese Salad',200);
food('Tandoori Paneer Loaded',100); food('Corn and Cheese',90); food('Mushroom Corn and Capsicum',100); food('Veg Salad Sandwich',90);
food('Cheese Loaded Sourdough',130); food('Melted Mushrooms and Onions',130);
// Shakes and mojitos
drink('Cold Chocolate',[100,130,160]); drink('Strawberry Swirl',[100,130,160]); drink('Mango Coconut',[110,140,170]);
drink('Salted Cookie Crumble',[110,140,170]); drink('Blueberry Shake',[130,160,190]); drink('Rose Faluda',[130,160,190]); drink('Salted Caramel Crunch',[130,160,190]);
drink('Mint',[80,110,140]); drink('Watermelon',[80,110,140]); drink('Mango',[90,120,150]); drink('Strawberry',[90,120,150]); drink('Blueberry',[100,130,160]);
// Lemonades, iced tea, smoothies
drink('Masala Lemonade',[50,80,110]); drink('Passion Basil',[90,120,150]); drink('Mango Anise',[100,130,160]); drink('Litchi Ginger',[100,130,160]);
drink('Peach Strawberry Litchi',[110,140,170]); drink('Mango Passion Picante',[110,140,170]); drink('Tangy Mango Twist',[110,140,170]);
drink('Lemon Iced Tea',[100,130,160]); drink('Peach Iced Tea',[100,130,160]); drink('Mango Iced Tea',[100,130,160]); drink('Strawberry Iced Tea',[100,130,160]);
drink('Mango Smoothie',[110,140,170]); drink('Strawberry Smoothie',[110,140,170]); drink('Blueberry Smoothie',[110,140,170]);
// Ciabatta, croissants, toasties and pita pockets
food('Crunchy Minty Paneer Ciabatta',150); food('Spinach Corn and Cheese Ciabatta',150); food('Tomato Cheese Croissant',120); food('Peri Paneer Croissant',150);
food('Chilli Cheese Toast',100); food('Garlic Bread with Cheese',110); food('Guacamole Sesame Toast',160); food('Cheesy Mushroom and Broccoli Toast',160); food('Peri Paneer Toast Pizza',160);
food('Classic Falafel Hummus',100); food('Schezwan Veggie Pocket',110);
// Subs, wraps and bowls
food('Veg Sub',110); food('Hummus Falafel Kebab Sub',140); food('Paneer Multigrain Sub',160);
food('Classic Paneer Wrap',130); food('Mushroom Wrap',130); food('Aloo Patty Wrap',120); food('Spinach Corn Wrap',130);
food('Peri Peri Paneer Rice Bowl',170); food('Mushroom Rice Bowl',170);
// Burgers, pasta and pizza
food('Mix Veg Aloo Tikki Burger',80); food('Classic Paneer Burger',120); food('Cheese Veg Burger',100); food('Spinach Corn and Cheese Burger',110);
food('White Sauce Pasta',110); food('Red Sauce Pasta',110); food('Pink Sauce Pasta',120); food('Aglio e Olio',150); food('Mix Veg Dry Pasta',120);
food('Margherita',150); food('Veggie Deluxe',200); food('Peppy Paneer',230); food('Mushroom Delight',230);
// Quick bites and desserts
food('Nachos Platter',120); food('Veg Maggi',80); food('Crinkle Fries',90); food('Cheese/Sauce/Dressing Add-on',30);
food('Chocolate Croissant',130); food('Butter Croissant',100); food('Affogato',110); food('Chocolate Truffle',130); food('New York Cheesecake',150);
food('Lotus Biscoff Cheesecake',130); food('Hazelnut Brownie',70); food('Blueberry Cheesecake',130);
// Warm classics. The menu prints the listed size columns only; dashes are omitted.
drink('Espresso 30ml (Single)',[25,50],['S','M']); drink('Cortado',50); drink('Espresso Con Panna',50); drink('Cappuccino',[50,80],['S','M']);
drink('Latte',[55,85],['S','M']); drink('Americano / Long Black',55); drink('Mocha',[50,80],['S','M']); drink('Masala Nimboo Chai',50); drink('Chai Latte',50);
drink('Honey Ginger Lemon Tea',50); drink('Turmeric Latte',80); drink('Green Tea with Rock Salt',50);
drink('Add Syrup (Warm Drinks)',40); drink('Add Sauce (Warm Drinks)',30); drink('Vanilla Scoop (Warm Drinks)',25);
// Signature collection and hot chocolate
drink('Hazelnut Mocha',[80,110],['S','M']); drink('Cinnamon Latte',[80,110],['S','M']); drink('Coffee',[80,110],['S','M']); drink('Vanilla Latte',[80,110],['S','M']);
drink('Caramel Latte',[80,110],['S','M']); drink('Tiramisu Mocha',[100,130],['S','M']); drink('Irish Cappuccino',[80,110],['S','M']);
drink('Brown Butter Cappuccino',[80,110],['S','M']); drink('Hazelnut Cappuccino',[80,110],['S','M']); drink('Salted Caramel Cappuccino',[80,110],['S','M']);
drink('Regular Hot Chocolate',[60,90],['S','M']); drink('Brown Butter Hot Chocolate',[100,130],['S','M']); drink('Cinnamon Hot Chocolate',[100,130],['S','M']); drink('Hazelnut Hot Chocolate',[100,130],['S','M']);
// Ice blended coffee, frappes and coffee on the rocks
drink('Coffee Cooler',[80,110,140]); drink('Mocha Dessert Cooler',[90,120,150]); drink('Hazelnut Chocolate Cooler',[100,130,160]); drink('Caramel Butterscotch Cooler',[100,130,160]);
drink('Frappe',[140,170,200]); drink('Chocolate Frappe',[170,200,230]); drink('Cinnamon Caramel Frappe',[170,200,230]); drink('Hazelnut Frappe',[170,200,230]); drink('Irish Frappe',[170,200,230]);
drink('Iced Latte',[70,100,130]); drink('Coconut Americano',[100,130,160]); drink('Iced Mocha',[70,100,130]); drink('Spanish Iced Latte',[80,110,140]);
drink('Add Syrup (Cold Coffee)',40); drink('Add Espresso (Cold Coffee)',25); drink('Vanilla Scoop (Cold Coffee)',30);
// Cloud of Coffee Dude and espresso evolution
drink('Coke Coconut Cloud',130); drink('Coke Caramel Butter Cloud',130); drink('Strawberry Vanilla Cloud',130); drink('Mont Blanc',130);
drink('Cinnamon Espresso Martini',110); drink('Cranberry Coffee',110); drink('Orange Espresso',110); drink('Litchi Coffee',110); drink('Minty Espresso',110); drink('Apple Espresso',110);

const workbook = Workbook.create();
const sheet = workbook.worksheets.add('Menu');
sheet.showGridlines = false;
sheet.getRange('A1:D1').merge();
sheet.getRange('A1').values = [['Coffee Dude Menu']];
sheet.getRange('A2:D2').merge();
sheet.getRange('A2').values = [['Menu prices transcribed from supplied photos. Prices are in ₹. “—” means no size variant is listed.']];
sheet.getRange(`A4:D${4+menu.length}`).values = [['Item','Type','Size','Price'], ...menu];
sheet.getRange(`A4:D${4+menu.length}`).format.font = {name:'Helvetica Neue',size:10,color:'#38271F'};
sheet.getRange('A1:D1').format = {fill:'#523331',font:{name:'Helvetica Neue',size:16,bold:true,color:'#FFFFFF'},verticalAlignment:'center'};
sheet.getRange('A1:D1').format.rowHeight = 30;
sheet.getRange('A2:D2').format = {font:{name:'Helvetica Neue',size:10,color:'#6B594E'},wrapText:true,verticalAlignment:'center'};
sheet.getRange('A2:D2').format.rowHeight = 30;
sheet.getRange('A4:D4').format = {fill:'#768966',font:{name:'Helvetica Neue',size:10,bold:true,color:'#FFFFFF'},horizontalAlignment:'center',verticalAlignment:'center'};
sheet.getRange(`A5:D${4+menu.length}`).format.rowHeight = 16;
sheet.getRange(`D5:D${4+menu.length}`).format.numberFormat = '₹#,##0.00';
sheet.getRange(`D5:D${4+menu.length}`).format.horizontalAlignment = 'right';
sheet.getRange('A:A').format.columnWidth = 38;
sheet.getRange('B:B').format.columnWidth = 14;
sheet.getRange('C:C').format.columnWidth = 12;
sheet.getRange('D:D').format.columnWidth = 14;
sheet.freezePanes.freezeRows(4);
sheet.tables.add(`A4:D${4+menu.length}`,true,'CoffeeDudeMenu');
workbook.recalculate();
const inspection = await workbook.inspect({kind:'table',range:`Menu!A4:D${4+menu.length}`,include:'values',tableMaxRows:8,tableMaxCols:4,maxChars:1500});
console.log(inspection.ndjson);
const preview = await workbook.render({sheetName:'Menu',range:`A1:D${Math.min(20,4+menu.length)}`,scale:1,format:'png'});
await fs.writeFile(`${outDir}/menu-preview.png`,new Uint8Array(await preview.arrayBuffer()));
const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(`${outDir}/Coffee_Dude_Menu.xlsx`);
console.log(`Created ${menu.length} menu price rows.`);
