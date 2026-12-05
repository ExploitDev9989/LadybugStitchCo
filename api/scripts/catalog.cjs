const fs = require('node:fs');
const path = require('node:path');
const source=path.join(__dirname,'../../storefront/catalog.json');
if(fs.existsSync(source)) fs.copyFileSync(source,path.join(__dirname,'../catalog.json'));
